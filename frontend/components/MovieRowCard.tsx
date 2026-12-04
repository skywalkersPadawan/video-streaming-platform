"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Movie } from "@/lib/tmdb";
import HoverPreviewCard from "./HoverPreviewCard";

type Props = {
  movie: Movie;
  isInList: boolean;
  onOpenDetails: (movie: Movie) => void;
  onToggleList: (movie: Movie) => void;
};

export default function MovieRowCard({
  movie,
  isInList,
  onOpenDetails,
  onToggleList,
}: Props) {
  const title = movie.title || movie.name || "Untitled";
  const cardRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (typeof window === "undefined" || window.innerWidth < 1024) return;
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    if (anchorRect) return;

    openTimerRef.current = window.setTimeout(() => {
      if (cardRef.current) {
        setAnchorRect(cardRef.current.getBoundingClientRect());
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
    <div
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative shrink-0 w-[130px] sm:w-[160px]"
    >
      <div
        className="relative aspect-[2/3] rounded overflow-hidden cursor-pointer shadow-md transition-transform duration-200 hover:scale-[1.03]"
        onClick={() => {
          if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
          if (cardRef.current) {
            setAnchorRect(cardRef.current.getBoundingClientRect());
          }
        }}
      >
        <Image
          src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
          alt={title}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 130px, 160px"
        />
      </div>

      {anchorRect && (
        <HoverPreviewCard
          movie={movie}
          anchorRect={anchorRect}
          isInList={isInList}
          onMouseEnter={() => {
            if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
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
  );
}
