"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Movie } from "@/lib/tmdb";
import HoverPreviewCard from "./HoverPreviewCard";

type Props = {
  movie: Movie;
  rank: number;
  isInList: boolean;
  onOpenDetails: (movie: Movie) => void;
  onToggleList: (movie: Movie) => void;
};

export default function TopTenCard({
  movie,
  rank,
  isInList,
  onOpenDetails,
  onToggleList,
}: Props) {
  const title = movie.title || movie.name || "Untitled";
  const isDoubleDigit = rank >= 10;
  const posterRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  if (!movie.poster_path) return null;

  const handleMouseEnter = () => {
    if (typeof window === "undefined" || window.innerWidth < 1024) return;
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    if (anchorRect) return;

    openTimerRef.current = window.setTimeout(() => {
      if (posterRef.current) {
        setAnchorRect(posterRef.current.getBoundingClientRect());
      }
    }, 250);
  };

  const handleMouseLeave = () => {
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setAnchorRect(null);
    }, 150);
  };

  return (
    <div className="relative shrink-0 flex items-end">
      <span
        className={`font-black leading-none text-transparent select-none shrink-0 ${
          isDoubleDigit
            ? "text-[2.75rem] sm:text-[3.25rem] md:text-[4rem] lg:text-[4.5rem] -mr-0.5 sm:mr-0"
            : "text-[3.25rem] sm:text-[4rem] md:text-[4.75rem] lg:text-[5.5rem] mr-0 sm:mr-1"
        }`}
        style={{
          WebkitTextStroke: "2px #595959",
          paintOrder: "stroke fill",
        }}
        aria-hidden
      >
        {rank}
      </span>

      <div
        ref={posterRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="relative w-[88px] sm:w-[100px] md:w-[115px] lg:w-[130px]"
      >
        <div
          className="relative aspect-[2/3] rounded overflow-hidden cursor-pointer shadow-md transition-transform duration-200 hover:scale-[1.03]"
          onClick={() => {
            if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
            if (posterRef.current) {
              setAnchorRect(posterRef.current.getBoundingClientRect());
            }
          }}
        >
          <Image
            src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
            alt={title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 88px, 130px"
          />
        </div>

        {anchorRect && (
          <HoverPreviewCard
            movie={movie}
            anchorRect={anchorRect}
            isInList={isInList}
            onMouseEnter={() => {
              if (closeTimerRef.current)
                window.clearTimeout(closeTimerRef.current);
            }}
            onMouseLeave={() => setAnchorRect(null)}
            onClose={() => setAnchorRect(null)}
            onOpenDetails={(m) => {
              setAnchorRect(null);
              onOpenDetails(m);
            }}
            onToggleList={onToggleList}
          />
        )}
      </div>
    </div>
  );
}
