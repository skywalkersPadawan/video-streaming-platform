"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Genre } from "@/lib/genres";
import { fetchMovies, fetchMovieTrailerKey, type Movie } from "@/lib/tmdb";
import { getAutoplayTrailers } from "@/lib/profile";

const CYCLE_INTERVAL_MS = 12000;

export default function GenreCard({ genre }: { genre: Genre }) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [trailerKeys, setTrailerKeys] = useState<Record<number, string | null>>(
    {},
  );
  const [hovered, setHovered] = useState(false);
  const [hasHovered, setHasHovered] = useState(false);
  const [autoplayEnabled] = useState<boolean>(() => getAutoplayTrailers());
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMovies(
      `/discover/movie?with_genres=${genre.id}&sort_by=popularity.desc`,
    )
      .then((results) => {
        if (cancelled) return;
        const picks = results.filter((m) => Boolean(m.backdrop_path)).slice(0, 4);
        setMovies(picks);
      })
      .catch(() => {
        // Keep gradient fallback
      });

    return () => {
      cancelled = true;
    };
  }, [genre.id]);

  const activeMovie = movies[activeIndex];
  const activeMovieId = activeMovie?.id;

  useEffect(() => {
    if (!hasHovered || !activeMovieId) return;
    if (Object.prototype.hasOwnProperty.call(trailerKeys, activeMovieId)) return;

    let cancelled = false;
    fetchMovieTrailerKey(activeMovieId)
      .then((key) => {
        if (!cancelled) {
          setTrailerKeys((prev) => ({ ...prev, [activeMovieId]: key }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTrailerKeys((prev) => ({ ...prev, [activeMovieId]: null }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hasHovered, activeMovieId, trailerKeys]);

  useEffect(() => {
    if (!hovered || movies.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % movies.length);
    }, CYCLE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [hovered, movies.length]);

  const handleMouseEnter = () => {
    setHovered(true);
    setHasHovered(true);
    if (iframeRef.current) {
      iframeRef.current.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "playVideo", args: [] }),
        "https://www.youtube.com",
      );
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    if (iframeRef.current) {
      iframeRef.current.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
        "https://www.youtube.com",
      );
    }
  };

  const trailerKey = activeMovieId ? (trailerKeys[activeMovieId] ?? null) : null;
  const showTrailer =
    autoplayEnabled && hasHovered && Boolean(trailerKey) && activeMovieId;
  const showVideoLayer = autoplayEnabled && hovered && Boolean(trailerKey);
  const activeTitle = activeMovie?.title || activeMovie?.name;

  return (
    <Link
      href={`/browse/${genre.id}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br ${genre.gradient} flex items-end p-4 transition-all duration-300 ease-out ${
        hovered
          ? "scale-[1.06] z-20 shadow-[0_20px_40px_rgba(0,0,0,0.85)] ring-2 ring-white/40"
          : "scale-100 z-0 ring-1 ring-white/10"
      }`}
    >
      {showTrailer && (
        <iframe
          key={activeMovieId}
          ref={iframeRef}
          title={`${genre.name} preview`}
          className="absolute -top-[65px] left-0 w-full h-[calc(100%+130px)] pointer-events-none"
          src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`}
          allow="autoplay; encrypted-media"
          onLoad={() => {
            iframeRef.current?.contentWindow?.postMessage(
              JSON.stringify({ event: "listening" }),
              "https://www.youtube.com",
            );
          }}
        />
      )}

      {activeMovie?.backdrop_path && (
        <Image
          src={`https://image.tmdb.org/t/p/w780${activeMovie.backdrop_path}`}
          alt={activeTitle || genre.name}
          fill
          className={`object-cover transition-all duration-500 ${
            hovered ? "grayscale-0" : "grayscale"
          } ${showVideoLayer ? "opacity-0" : "opacity-100"}`}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
      )}

      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          hovered
            ? "bg-gradient-to-t from-black/85 via-black/20 to-transparent"
            : "bg-gradient-to-t from-black/90 via-black/45 to-black/20"
        }`}
      />

      <div className="relative z-10 w-full flex items-end justify-between gap-2">
        <div>
          <span className="block text-base sm:text-lg font-bold text-white drop-shadow-lg">
            {genre.name}
          </span>
          {activeTitle && (
            <span
              className={`block text-xs transition-colors duration-300 truncate max-w-[200px] ${
                hovered ? "text-zinc-200" : "text-zinc-400"
              }`}
            >
              {activeTitle}
            </span>
          )}
        </div>

        {movies.length > 1 && hovered && (
          <div className="flex items-center gap-1 pb-1">
            {movies.map((m, idx) => (
              <span
                key={m.id}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex ? "w-4 bg-white" : "w-1.5 bg-white/40"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
