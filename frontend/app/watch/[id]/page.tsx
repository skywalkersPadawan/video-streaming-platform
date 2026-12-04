"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Hls from "hls.js";
import { saveProgress, getProgress } from "@/lib/api";
import { fetchMovieTrailerKey } from "@/lib/tmdb";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type PlayerStatus = "loading" | "hls" | "youtube" | "unavailable";

function PlayerContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const movieId = Number(id);
  const mediaType = searchParams.get("type") === "tv" ? "tv" : "movie";

  useEffect(() => {
    const video = videoRef.current;
    if (!video || Number.isNaN(movieId)) {
      setStatus("unavailable");
      return;
    }

    let hls: Hls | null = null;
    let lastSaved = 0;
    let isCancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);

    const handleTimeUpdate = () => {
      if (video.currentTime - lastSaved > 5) {
        lastSaved = video.currentTime;
        saveProgress(movieId, video.currentTime);
      }
    };

    const loadTrailerFallback = async () => {
      try {
        const key = await fetchMovieTrailerKey(movieId, mediaType);
        if (isCancelled) return;

        if (key) {
          setTrailerKey(key);
          setStatus("youtube");
        } else {
          setStatus("unavailable");
        }
      } catch (err) {
        console.error("Trailer fetch failed:", err);
        if (!isCancelled) {
          setStatus("unavailable");
        }
      }
    };

    const init = async () => {
      setStatus("loading");
      setTrailerKey(null);

      const streamUrl = `${BASE_URL}/streams/${movieId}/playlist.m3u8`;

      const [progressData, streamRes] = await Promise.all([
        getProgress(movieId).catch(() => null),
        fetch(streamUrl, {
          method: "HEAD",
          signal: controller.signal,
        }).catch(() => null),
      ]);

      window.clearTimeout(timeoutId);
      if (isCancelled) return;

      const savedTime = progressData?.progress || 0;

      if (streamRes && streamRes.ok) {
        video.onloadedmetadata = () => {
          if (savedTime > 0) {
            video.currentTime = savedTime;
          }
        };

        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = streamUrl;
        } else if (Hls.isSupported()) {
          hls = new Hls();
          hls.loadSource(streamUrl);
          hls.attachMedia(video);
        }

        video.addEventListener("timeupdate", handleTimeUpdate);
        setStatus("hls");
      } else {
        await loadTrailerFallback();
      }
    };

    init();

    return () => {
      isCancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
      video.removeEventListener("timeupdate", handleTimeUpdate);
      if (hls) {
        hls.destroy();
      }
    };
  }, [movieId, mediaType]);

  return (
    <div className="relative bg-black min-h-dvh flex items-center justify-center px-3 sm:px-4 py-4 text-white">
      <button
        type="button"
        onClick={() => router.back()}
        className="absolute top-4 left-4 z-20 rounded-full bg-zinc-900/80 border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
      >
        ← Back
      </button>

      {status === "loading" && (
        <div className="flex flex-col items-center gap-3 text-zinc-400">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-700 border-t-red-600" />
          <p className="text-sm">Loading video...</p>
        </div>
      )}

      {status === "youtube" && trailerKey && (
        <iframe
          title="Movie trailer"
          className="w-full max-w-5xl aspect-video max-h-[min(80vh,100vw)] rounded-md sm:rounded"
          src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0`}
          allow="autoplay; encrypted-media"
          allowFullScreen
        />
      )}

      {status === "unavailable" && (
        <div className="text-center space-y-4 max-w-md">
          <p className="text-xl font-semibold">Video unavailable</p>
          <p className="text-sm text-zinc-400">
            No stream or trailer was found for this title.
          </p>
          <button
            type="button"
            onClick={() => router.back()}
            className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded font-medium text-sm transition-colors"
          >
            Go Back
          </button>
        </div>
      )}

      <video
        ref={videoRef}
        controls
        autoPlay
        className={
          status === "hls"
            ? "w-full max-w-5xl aspect-video max-h-[min(80vh,100vw)] rounded-md"
            : "hidden"
        }
      />
    </div>
  );
}

export default function PlayerPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-black min-h-dvh flex items-center justify-center text-zinc-400">
          Loading video...
        </div>
      }
    >
      <PlayerContent />
    </Suspense>
  );
}
