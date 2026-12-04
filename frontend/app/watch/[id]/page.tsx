"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Hls from "hls.js";
import { saveProgress, getProgress } from "@/lib/api";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

type TmdbVideo = {
  type: string;
  site: string;
  key: string;
};

export default function PlayerPage() {
  const { id } = useParams();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const movieId = Number(id);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || Number.isNaN(movieId)) return;

    let hls: Hls | null = null;
    let lastSaved = 0;
    let isCancelled = false;

    const handleTimeUpdate = () => {
      if (video.currentTime - lastSaved > 5) {
        lastSaved = video.currentTime;
        saveProgress(movieId, video.currentTime);
      }
    };

    const fetchTrailer = async () => {
      try {
        const res = await fetch(
          `https://api.themoviedb.org/3/movie/${movieId}/videos?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}`,
        );

        const data = (await res.json()) as { results?: TmdbVideo[] };

        const trailer = data.results?.find(
          (vid) => vid.type === "Trailer" && vid.site === "YouTube",
        );

        if (trailer && !isCancelled) {
          setTrailerKey(trailer.key);
        }
      } catch (err) {
        console.error("Trailer fetch failed:", err);
      }
    };

    const init = async () => {
      // Load previous progress
      const progressData = await getProgress(movieId);
      if (isCancelled) return;

      const savedTime = progressData?.progress || 0;

      video.onloadedmetadata = () => {
        if (savedTime > 0) {
          video.currentTime = savedTime;
        }
      };

      const streamUrl = `${BASE_URL}/streams/${movieId}/playlist.m3u8`;

      try {
        const res = await fetch(streamUrl, { method: "HEAD" });
        if (isCancelled) return;

        if (res.ok) {
          if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = streamUrl;
          } else if (Hls.isSupported()) {
            hls = new Hls();
            hls.loadSource(streamUrl);
            hls.attachMedia(video);
          }

          video.addEventListener("timeupdate", handleTimeUpdate);
        } else {
          await fetchTrailer();
        }
      } catch {
        await fetchTrailer();
      }
    };

    init();

    return () => {
      isCancelled = true;
      video.removeEventListener("timeupdate", handleTimeUpdate);
      if (hls) {
        hls.destroy();
      }
    };
  }, [movieId]);

  return (
    <div className="bg-black min-h-dvh flex items-center justify-center px-3 sm:px-4 py-4">
      {trailerKey ? (
        <iframe
          title="Movie trailer"
          className="w-full max-w-5xl aspect-video max-h-[min(80vh,100vw)] rounded-md sm:rounded"
          src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1`}
          allow="autoplay; encrypted-media"
          allowFullScreen
        />
      ) : (
        <video
          ref={videoRef}
          controls
          autoPlay
          className="w-full max-w-5xl aspect-video max-h-[min(80vh,100vw)] rounded-md"
        />
      )}
    </div>
  );
}
