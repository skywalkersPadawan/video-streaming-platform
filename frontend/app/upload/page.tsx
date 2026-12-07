"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { createVideo, uploadVideoFile, type CustomVideo } from "@/lib/api";

const emptySubscribe = () => () => {};

const DEFAULT_THUMBNAIL =
  "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [published, setPublished] = useState<CustomVideo | null>(null);

  const isLoggedIn = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(localStorage.getItem("access_token")),
    () => false,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPublished(null);

    if (!file) {
      setError("Please select a video file (.mp4, .mov, .webm).");
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError("Title and description are required.");
      return;
    }

    setSubmitting(true);
    try {
      setStatusText("Uploading & transcoding video to HLS (.m3u8)...");
      const { streamUrl } = await uploadVideoFile(file);

      setStatusText("Publishing to NetStream Originals...");
      const created = await createVideo({
        title: title.trim(),
        description: description.trim(),
        videoUrl: streamUrl,
        thumbnail: thumbnail.trim() || DEFAULT_THUMBNAIL,
      });

      setPublished(created);
      setStatusText(null);
      setFile(null);
      setTitle("");
      setDescription("");
      setThumbnail("");
    } catch (err) {
      setStatusText(null);
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-black text-white min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-10 max-w-2xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">
            Upload to NetStream Originals
          </h1>
          <p className="text-sm text-zinc-400">
            Upload an MP4/video file to transcode it via FFmpeg into adaptive HLS
            segments (<code className="text-zinc-300">.m3u8</code>) and stream
            it on NetStream.
          </p>
        </div>

        {!isLoggedIn ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-6 text-center space-y-4">
            <p className="text-zinc-300">
              Please sign in to upload and publish videos.
            </p>
            <Link
              href="/login"
              className="inline-block rounded bg-[#E50914] hover:bg-[#f6121d] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-lg border border-zinc-800 bg-zinc-900/60 p-6"
          >
            <div>
              <label
                htmlFor="video-file"
                className="block text-sm font-medium text-zinc-200 mb-1.5"
              >
                Video File (max 500 MB)
              </label>
              <input
                id="video-file"
                type="file"
                accept="video/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-zinc-300 file:mr-4 file:rounded file:border-0 file:bg-zinc-800 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-zinc-700"
              />
              {file && (
                <p className="mt-1.5 text-xs text-zinc-400">
                  Selected: {file.name} (
                  {(file.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="video-title"
                className="block text-sm font-medium text-zinc-200 mb-1.5"
              >
                Title
              </label>
              <input
                id="video-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Big Buck Bunny"
                className="w-full rounded bg-zinc-800 border border-zinc-700 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white"
              />
            </div>

            <div>
              <label
                htmlFor="video-description"
                className="block text-sm font-medium text-zinc-200 mb-1.5"
              >
                Description
              </label>
              <textarea
                id="video-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short synopsis for this video..."
                className="w-full rounded bg-zinc-800 border border-zinc-700 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white"
              />
            </div>

            <div>
              <label
                htmlFor="video-thumbnail"
                className="block text-sm font-medium text-zinc-200 mb-1.5"
              >
                Thumbnail URL{" "}
                <span className="text-zinc-500 font-normal">(optional)</span>
              </label>
              <input
                id="video-thumbnail"
                type="url"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder={DEFAULT_THUMBNAIL}
                className="w-full rounded bg-zinc-800 border border-zinc-700 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white"
              />
            </div>

            {statusText && (
              <div className="flex items-center gap-3 rounded bg-zinc-800/90 px-4 py-3 text-sm text-zinc-200">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-[#E50914]" />
                <span>{statusText}</span>
              </div>
            )}

            {error && (
              <div className="rounded bg-red-950/60 border border-red-800 px-4 py-3 text-sm text-red-300 space-y-1">
                <p>{error}</p>
                {(error.toLowerCase().includes("restricted") ||
                  error.toLowerCase().includes("limit")) && (
                  <p className="text-xs text-red-200/80">
                    Note: Public uploads may be capped or restricted to the site
                    admin in hosted demo environments. You can still stream any
                    existing titles in NetStream Originals from the Home page.
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded bg-[#E50914] hover:bg-[#f6121d] disabled:opacity-50 px-5 py-3 text-sm font-semibold text-white transition-colors"
            >
              {submitting ? "Processing..." : "Upload & Publish"}
            </button>
          </form>
        )}

        {published && (
          <div className="mt-6 rounded-lg border border-emerald-800/70 bg-emerald-950/30 p-5 space-y-3">
            <p className="text-sm font-semibold text-emerald-300">
              Published &ldquo;{published.title}&rdquo;
            </p>
            <p className="text-xs text-zinc-400 break-all">
              HLS Stream: <code>{published.streamUrl}</code>
            </p>
            <div className="flex items-center gap-3 pt-1">
              <Link
                href={`/watch/${published.id}`}
                className="rounded bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 transition-colors"
              >
                Watch Now
              </Link>
              <Link
                href="/"
                className="rounded border border-zinc-700 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
