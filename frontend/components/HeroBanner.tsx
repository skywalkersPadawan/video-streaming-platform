"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  fetchMovies,
  fetchMovieTrailerKey,
  type Movie,
} from "@/lib/tmdb";
import { addToMyList, removeFromMyList } from "@/lib/api";
import { getAutoplayTrailers, getMaturityRating } from "@/lib/profile";
import MovieDetailModal from "./MovieDetailModal";
import VolumeIcon from "./VolumeIcon";
import type { ToastState } from "./Toast";

type Props = {
  myListIds: number[];
  setMyListIds: React.Dispatch<React.SetStateAction<number[]>>;
  setToast: React.Dispatch<React.SetStateAction<ToastState>>;
};

const HERO_COUNT = 4;
const SLIDE_INTERVAL_MS = 7000;

export default function HeroBanner({
  myListIds,
  setMyListIds,
  setToast,
}: Props) {
  const [featuredList, setFeaturedList] = useState<Movie[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [trailerKeys, setTrailerKeys] = useState<Record<number, string | null>>(
    {},
  );
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [autoplayEnabled, setAutoplayEnabled] = useState(true);
  const [trailerEnded, setTrailerEnded] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setAutoplayEnabled(getAutoplayTrailers());
        const maturity = getMaturityRating();
        const endpoint =
          maturity === "kids"
            ? "/discover/movie?certification_country=US&certification.lte=PG&with_genres=16,10751&sort_by=popularity.desc"
            : maturity === "teen"
              ? "/discover/movie?certification_country=US&certification.lte=PG-13&sort_by=popularity.desc"
              : "/trending/movie/day";
        const movies = await fetchMovies(endpoint);
        const picks = movies.filter((m) => m.backdrop_path).slice(0, HERO_COUNT);
        if (picks.length === 0) return;

        setFeaturedList(picks);

        const keys = await Promise.all(
          picks.map(async (m) => [m.id, await fetchMovieTrailerKey(m.id)] as const),
        );
        setTrailerKeys(Object.fromEntries(keys));
      } catch (err) {
        console.error("Hero fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    if (featuredList.length <= 1 || showModal || isPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featuredList.length);
      setTrailerEnded(false);
      setIsPaused(false);
      setMuted(true);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [featuredList.length, activeIndex, showModal, isPaused]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.youtube.com") return;
      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.event === "onStateChange" && data.info === 0) {
          setTrailerEnded(true);
        }
      } catch {
        // Ignore non-JSON YouTube messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleSelectSlide = (index: number) => {
    if (index === activeIndex) return;
    setActiveIndex(index);
    setTrailerEnded(false);
    setIsPaused(false);
    setMuted(true);
  };

  const handleTogglePlayPause = () => {
    if (!autoplayEnabled || !trailerKeys[featuredList[activeIndex]?.id ?? -1] || trailerEnded) {
      return;
    }
    setIsPaused((prev) => {
      const next = !prev;
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({
          event: "command",
          func: next ? "pauseVideo" : "playVideo",
          args: [],
        }),
        "https://www.youtube.com",
      );
      return next;
    });
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({
          event: "command",
          func: next ? "mute" : "unMute",
          args: [],
        }),
        "https://www.youtube.com",
      );
      return next;
    });
  };

  const handleToggleList = async (movie: Movie) => {
    const inList = myListIds.includes(movie.id);

    try {
      if (inList) {
        await removeFromMyList(movie.id);
        setMyListIds((prev) => prev.filter((id) => id !== movie.id));
        setToast({ message: "Removed from My List", type: "success" });
      } else {
        await addToMyList(movie.id);
        setMyListIds((prev) =>
          prev.includes(movie.id) ? prev : [...prev, movie.id],
        );
        setToast({ message: "Added to My List", type: "success" });
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update My List";
      setToast({ message, type: "error" });
    }
  };

  if (loading) {
    return (
      <div className="relative min-h-[50vh] sm:min-h-[60vh] md:h-[75vh] w-full bg-zinc-900 flex items-end">
        <div className="p-4 sm:p-6 md:p-10 w-full max-w-2xl space-y-4">
          <div className="h-10 sm:h-14 w-3/4 skeleton-shimmer rounded" />
          <div className="h-5 w-full skeleton-shimmer rounded" />
          <div className="h-5 w-2/3 skeleton-shimmer rounded" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-28 skeleton-shimmer rounded" />
            <div className="h-11 w-32 skeleton-shimmer rounded" />
          </div>
        </div>
      </div>
    );
  }

  const featured = featuredList[activeIndex];

  if (!featured?.backdrop_path) {
    return (
      <div className="relative min-h-[50vh] sm:min-h-[60vh] md:h-[75vh] w-full bg-zinc-900" />
    );
  }

  const title = featured.title || featured.name || "Featured";
  const trailerKey = trailerKeys[featured.id] ?? null;
  const showTrailer = autoplayEnabled && Boolean(trailerKey) && !trailerEnded;
  const showBackdropOverlay = !showTrailer;

  return (
    <>
      <div
        onClick={handleTogglePlayPause}
        className={`relative min-h-[50vh] sm:min-h-[60vh] md:h-[75vh] w-full flex items-end text-white overflow-hidden ${
          showTrailer ? "cursor-pointer" : ""
        }`}
      >
        {showTrailer && (
          <iframe
            key={featured.id}
            ref={iframeRef}
            title={`${title} trailer`}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[max(100%,177.78vh)] h-[max(100%,56.25vw)] pointer-events-none"
            src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1`}
            allow="autoplay; encrypted-media"
            onLoad={() => {
              iframeRef.current?.contentWindow?.postMessage(
                JSON.stringify({ event: "listening" }),
                "https://www.youtube.com",
              );
            }}
          />
        )}

        <Image
          src={`https://image.tmdb.org/t/p/original${featured.backdrop_path}`}
          alt={title}
          fill
          priority
          className={`object-cover object-top transition-opacity duration-500 pointer-events-none ${
            showBackdropOverlay ? "opacity-100" : "opacity-0"
          }`}
          sizes="100vw"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-transparent pointer-events-none" />

        {showTrailer && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleMute();
            }}
            className="absolute bottom-24 right-4 sm:right-10 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white hover:bg-black/70 transition-colors"
            aria-label={muted ? "Unmute trailer" : "Mute trailer"}
          >
            <VolumeIcon muted={muted} />
          </button>
        )}

        <div className="relative z-10 p-4 sm:p-6 md:p-10 pb-12 sm:pb-14 max-w-2xl w-full">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight drop-shadow-lg">
            {title}
          </h1>

          <p className="mt-3 sm:mt-4 text-base sm:text-lg text-gray-300 line-clamp-3">
            {featured.overview}
          </p>

          <div className="mt-4 sm:mt-6 flex flex-wrap gap-3 sm:gap-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/watch/${featured.id}`);
              }}
              className="bg-white text-black px-5 sm:px-6 py-2 rounded font-semibold hover:bg-gray-200 text-sm sm:text-base min-h-[44px] flex items-center gap-2"
            >
              ▶ Play
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowModal(true);
              }}
              className="bg-gray-700/70 px-5 sm:px-6 py-2 rounded font-semibold hover:bg-gray-600 text-sm sm:text-base min-h-[44px] flex items-center gap-2"
            >
              ℹ More Info
            </button>
          </div>
        </div>

        {featuredList.length > 1 && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2"
            role="tablist"
            aria-label="Featured titles"
          >
            {featuredList.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show ${item.title || item.name || `slide ${idx + 1}`}`}
                  onClick={() => handleSelectSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive
                      ? "w-6 bg-white"
                      : "w-2 bg-white/40 hover:bg-white/75"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <MovieDetailModal
          movie={featured}
          isInList={myListIds.includes(featured.id)}
          onClose={() => setShowModal(false)}
          onToggleList={handleToggleList}
        />
      )}
    </>
  );
}
