"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Hls from "hls.js";
import { saveProgress, getProgress, getVideoById } from "@/lib/api";
import { fetchMovieTrailerKey, fetchTvEpisodeTrailerKey } from "@/lib/tmdb";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type PlayerStatus = "loading" | "hls" | "youtube" | "unavailable";

function attachStreamSource(
  video: HTMLVideoElement,
  streamUrl: string,
): Hls | null {
  if (streamUrl.endsWith(".m3u8")) {
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
      return null;
    }
    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      return hls;
    }
  }
  video.src = streamUrl;
  return null;
}

function PlayerContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState<string | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const rawId = Array.isArray(id) ? id[0] : (id ?? "");
  const numericId = Number(rawId);
  const isCustomVideo = Boolean(rawId) && Number.isNaN(numericId);
  const mediaType = searchParams.get("type") === "tv" ? "tv" : "movie";
  const seasonParam = Number(searchParams.get("season"));
  const episodeParam = Number(searchParams.get("episode"));
  const hasEpisode =
    mediaType === "tv" &&
    Number.isInteger(seasonParam) &&
    seasonParam > 0 &&
    Number.isInteger(episodeParam) &&
    episodeParam > 0;

  useEffect(() => {
    const video = videoRef.current;

    let hls: Hls | null = null;
    let lastSaved = 0;
    let isCancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);

    const handleTimeUpdate = () => {
      if (!isCustomVideo && video && video.currentTime - lastSaved > 5) {
        lastSaved = video.currentTime;
        saveProgress(numericId, video.currentTime);
      }
    };

    const loadTrailerFallback = async () => {
      try {
        const key = hasEpisode
          ? await fetchTvEpisodeTrailerKey(numericId, seasonParam, episodeParam)
          : await fetchMovieTrailerKey(numericId, mediaType);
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
      if (!video || !rawId) {
        setStatus("unavailable");
        return;
      }

      setStatus("loading");
      setTrailerKey(null);
      setVideoTitle(null);

      if (isCustomVideo) {
        const customVideo = await getVideoById(rawId);
        window.clearTimeout(timeoutId);
        if (isCancelled) return;

        const rawStream = customVideo?.streamUrl || customVideo?.videoUrl;
        if (!customVideo || !rawStream) {
          setStatus("unavailable");
          return;
        }

        const resolvedUrl = rawStream.startsWith("http")
          ? rawStream
          : `${BASE_URL}${rawStream.startsWith("/") ? "" : "/"}${rawStream}`;

        setVideoTitle(customVideo.title);
        hls = attachStreamSource(video, resolvedUrl);
        setStatus("hls");
        return;
      }

      const streamUrl = `${BASE_URL}/streams/${numericId}/playlist.m3u8`;

      const [progressData, streamRes] = await Promise.all([
        getProgress(numericId).catch(() => null),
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

        hls = attachStreamSource(video, streamUrl);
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
      if (video) {
        video.removeEventListener("timeupdate", handleTimeUpdate);
      }
      if (hls) {
        hls.destroy();
      }
    };
  }, [rawId, numericId, isCustomVideo, mediaType, hasEpisode, seasonParam, episodeParam]);

  return (
    <div className="relative bg-black min-h-dvh flex items-center justify-center px-3 sm:px-4 py-4 text-white">
      <div className="absolute top-4 left-4 z-20 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-full bg-zinc-900/80 border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
        >
          ← Back
        </button>
        {(videoTitle || hasEpisode) && (
          <span className="rounded-full bg-zinc-900/80 border border-zinc-800 px-4 py-2 text-sm font-semibold text-white">
            {videoTitle ?? `Season ${seasonParam} · Episode ${episodeParam}`}
          </span>
        )}
      </div>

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
