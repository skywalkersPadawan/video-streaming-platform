"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { fetchMovieTrailerKey, getMediaType, type Movie } from "@/lib/tmdb";
import { getAutoplayTrailers } from "@/lib/profile";
import VolumeIcon from "./VolumeIcon";

type Props = {
  movie: Movie;
  anchorRect: DOMRect;
  isInList: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClose: () => void;
  onOpenDetails: (movie: Movie) => void;
  onToggleList: (movie: Movie) => void;
};

const CARD_WIDTH = 340;
const VIEWPORT_PADDING = 16;

export default function HoverPreviewCard({
  movie,
  anchorRect,
  isInList,
  onMouseEnter,
  onMouseLeave,
  onClose,
  onOpenDetails,
  onToggleList,
}: Props) {
  const router = useRouter();
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [trailerEnded, setTrailerEnded] = useState(false);
  const [muted, setMuted] = useState(true);
  const [autoplayEnabled] = useState<boolean>(() => getAutoplayTrailers());
  const cardContainerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMovieTrailerKey(movie.id, getMediaType(movie))
      .then((key) => {
        if (!cancelled) setTrailerKey(key);
      })
      .catch(() => {
        // Fallback to backdrop image
      });

    return () => {
      cancelled = true;
    };
  }, [movie]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.youtube.com") return;
      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.event === "onStateChange" && data?.info === 0) {
          setTrailerEnded(true);
        }
      } catch {
        // Ignore non-JSON messages
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  useEffect(() => {
    const handleDismiss = () => onClose();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handleMouseDown = (e: MouseEvent) => {
      if (
        cardContainerRef.current &&
        !cardContainerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    window.addEventListener("scroll", handleDismiss, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", handleDismiss);
    window.addEventListener("blur", handleDismiss);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", handleDismiss);
      window.removeEventListener("blur", handleDismiss);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const title = movie.title || movie.name || "Untitled";
  const year = (movie.release_date || movie.first_air_date)?.slice(0, 4);
  const mediaType = getMediaType(movie);
  const watchPath =
    mediaType === "tv" ? `/watch/${movie.id}?type=tv` : `/watch/${movie.id}`;
  const showTrailer = autoplayEnabled && Boolean(trailerKey) && !trailerEnded;
  const imagePath = movie.backdrop_path || movie.poster_path;

  const centeredLeft =
    anchorRect.left + anchorRect.width / 2 - CARD_WIDTH / 2;
  const maxLeft = window.innerWidth - CARD_WIDTH - VIEWPORT_PADDING;
  const left = Math.max(VIEWPORT_PADDING, Math.min(centeredLeft, maxLeft));
  const top = Math.max(VIEWPORT_PADDING, anchorRect.top - 16);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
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

  return createPortal(
    <div
      ref={cardContainerRef}
      style={{
        position: "fixed",
        top,
        left,
        width: CARD_WIDTH,
        zIndex: 60,
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={() => onOpenDetails(movie)}
      className="rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.85)] cursor-pointer animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="relative aspect-video w-full bg-zinc-950 overflow-hidden">
        {showTrailer ? (
          <iframe
            ref={iframeRef}
            title={`${title} preview`}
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
        ) : (
          imagePath && (
            <Image
              src={`https://image.tmdb.org/t/p/w500${imagePath}`}
              alt={title}
              fill
              className="object-cover"
              sizes="340px"
            />
          )
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />

        {showTrailer && (
          <button
            type="button"
            onClick={handleToggleMute}
            className="absolute top-2.5 right-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-black/60 text-white hover:bg-black/80 transition-colors"
            aria-label={muted ? "Unmute preview" : "Mute preview"}
          >
            <VolumeIcon muted={muted} />
          </button>
        )}
      </div>

      <div className="p-4 pb-5 space-y-2.5">
        <h3 className="text-base font-bold text-white truncate">{title}</h3>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              router.push(watchPath);
            }}
            className="flex-1 bg-white text-black font-semibold py-2 px-3 rounded-md text-xs hover:bg-gray-200 transition-colors flex items-center justify-center gap-1.5"
          >
            <span>▶</span>
            <span>Play</span>
          </button>
          <button
            type="button"
            aria-label={isInList ? "Remove from My List" : "Add to My List"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleList(movie);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 border border-zinc-600 text-sm text-white hover:border-white transition-colors"
          >
            {isInList ? "✓" : "+"}
          </button>
          <button
            type="button"
            aria-label={`More info about ${title}`}
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(movie);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 border border-zinc-600 text-xs text-white hover:border-white transition-colors"
          >
            ℹ
          </button>
        </div>

        {year && <p className="text-xs font-medium text-zinc-400">{year}</p>}

        {movie.overview && (
          <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed overflow-hidden">
            {movie.overview}
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}
