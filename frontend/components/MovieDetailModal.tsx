"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  fetchMovieDetails,
  fetchTvSeasonEpisodes,
  getMediaType,
  pickPreferredTrailerKey,
  type Movie,
  type MovieDetails,
  type TvEpisode,
} from "@/lib/tmdb";
import { getAutoplayTrailers } from "@/lib/profile";
import VolumeIcon from "./VolumeIcon";

type Props = {
  movie: Movie;
  isInList: boolean;
  onClose: () => void;
  onToggleList: (movie: Movie) => void;
};

function formatRuntime(minutes?: number) {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export default function MovieDetailModal({
  movie,
  isInList,
  onClose,
  onToggleList,
}: Props) {
  const router = useRouter();
  const [activeMovie, setActiveMovie] = useState<Movie>(movie);
  const [details, setDetails] = useState<MovieDetails | null>(null);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [trailerEnded, setTrailerEnded] = useState(false);
  const [muted, setMuted] = useState(true);
  const [autoplayEnabled] = useState<boolean>(() => getAutoplayTrailers());
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [episodes, setEpisodes] = useState<TvEpisode[]>([]);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;

    fetchMovieDetails(activeMovie.id, getMediaType(activeMovie))
      .then((data) => {
        if (cancelled) return;
        setDetails(data);
        setTrailerKey(pickPreferredTrailerKey(data.videos?.results ?? []));
        const regularSeasons = (data.seasons ?? []).filter(
          (s) => s.season_number > 0,
        );
        const firstSeason =
          regularSeasons[0]?.season_number ??
          data.seasons?.[0]?.season_number ??
          1;
        setSelectedSeason(firstSeason);
      })
      .catch((err) => {
        console.error("Failed to fetch movie details:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [activeMovie]);

  const isTv = getMediaType(activeMovie) === "tv";
  const seasons = (details?.seasons ?? []).filter((s) => s.season_number > 0);

  useEffect(() => {
    if (!isTv || !details) return;
    let cancelled = false;

    fetchTvSeasonEpisodes(activeMovie.id, selectedSeason)
      .then((eps) => {
        if (!cancelled) setEpisodes(eps);
      })
      .catch(() => {
        if (!cancelled) setEpisodes([]);
      });

    return () => {
      cancelled = true;
    };
  }, [activeMovie.id, isTv, details, selectedSeason]);

  const handleSelectMovie = (nextMovie: Movie) => {
    setActiveMovie(nextMovie);
    setDetails(null);
    setTrailerKey(null);
    setTrailerEnded(false);
    setMuted(true);
    setEpisodes([]);
  };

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

  const title =
    details?.title ||
    details?.name ||
    activeMovie.title ||
    activeMovie.name ||
    "Untitled";
  const year = (
    details?.release_date ||
    details?.first_air_date ||
    activeMovie.release_date ||
    activeMovie.first_air_date
  )?.slice(0, 4);
  const mediaType = getMediaType(activeMovie);
  const watchPath =
    mediaType === "tv"
      ? `/watch/${activeMovie.id}?type=tv`
      : `/watch/${activeMovie.id}`;
  const runtime = formatRuntime(details?.runtime ?? activeMovie.runtime);
  const rating = details?.vote_average
    ? `★ ${details.vote_average.toFixed(1)}`
    : null;
  const genres = details?.genres?.slice(0, 4) ?? [];
  const cast = details?.credits?.cast?.slice(0, 5) ?? [];
  const similar = (details?.similar?.results ?? [])
    .filter((m) => m.poster_path || m.backdrop_path)
    .slice(0, 6);
  const showTrailer = autoplayEnabled && Boolean(trailerKey) && !trailerEnded;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        className="relative z-10 bg-zinc-900 rounded-xl overflow-hidden shadow-2xl w-[min(100vw-1.5rem,768px)] max-h-[90vh] flex flex-col border border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-video w-full shrink-0 bg-zinc-950 overflow-hidden">
          {showTrailer ? (
            <iframe
              ref={iframeRef}
              title={`${title} trailer`}
              className="absolute inset-0 w-full h-full pointer-events-none scale-[1.2] origin-center"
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
            (activeMovie.backdrop_path || activeMovie.poster_path) && (
              <Image
                src={
                  activeMovie.backdrop_path
                    ? `https://image.tmdb.org/t/p/original${activeMovie.backdrop_path}`
                    : `https://image.tmdb.org/t/p/w500${activeMovie.poster_path}`
                }
                alt={title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 768px"
              />
            )
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/30 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black transition-colors"
            aria-label="Close"
          >
            ✕
          </button>

          {showTrailer && (
            <button
              type="button"
              onClick={handleToggleMute}
              className="absolute bottom-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-black/60 text-white hover:bg-black/80 transition-colors"
              aria-label={muted ? "Unmute trailer" : "Mute trailer"}
            >
              <VolumeIcon muted={muted} />
            </button>
          )}

          <div className="absolute bottom-4 left-4 right-16 z-10">
            <h2 className="text-xl sm:text-2xl font-bold text-white drop-shadow">
              {title}
            </h2>

            <div className="flex flex-wrap gap-2.5 mt-3">
              <button
                type="button"
                onClick={() => router.push(watchPath)}
                className="bg-white text-black font-semibold px-4 py-1.5 rounded hover:bg-gray-200 text-sm transition-colors"
              >
                ▶ Play
              </button>
              <button
                type="button"
                onClick={() => onToggleList(activeMovie)}
                className="bg-zinc-700/80 text-white font-medium px-4 py-1.5 rounded hover:bg-zinc-600 text-sm transition-colors"
              >
                {isInList ? "✓ In My List" : "+ My List"}
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto text-sm text-zinc-300">
          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            {rating && (
              <span className="font-semibold text-emerald-400">{rating}</span>
            )}
            {year && <span className="text-zinc-400">{year}</span>}
            {runtime && <span className="text-zinc-400">{runtime}</span>}
            {genres.map((genre) => (
              <span
                key={genre.id}
                className="rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-200"
              >
                {genre.name}
              </span>
            ))}
          </div>

          <p className="leading-relaxed text-zinc-200">
            {details?.overview || activeMovie.overview}
          </p>

          {cast.length > 0 && (
            <p className="text-xs text-zinc-400">
              <span className="text-zinc-500">Cast: </span>
              {cast.map((actor) => actor.name).join(", ")}
            </p>
          )}

          {isTv && seasons.length > 0 && (
            <div className="pt-2 border-t border-zinc-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">Episodes</h3>
                <select
                  aria-label="Select season"
                  value={selectedSeason}
                  onChange={(e) => setSelectedSeason(Number(e.target.value))}
                  className="rounded bg-zinc-800 border border-zinc-700 px-3 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-white"
                >
                  {seasons.map((s) => (
                    <option key={s.id} value={s.season_number}>
                      {s.name || `Season ${s.season_number}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {episodes.map((ep) => (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() =>
                      router.push(
                        `/watch/${activeMovie.id}?type=tv&season=${selectedSeason}&episode=${ep.episode_number}`,
                      )
                    }
                    className="w-full flex items-center gap-3 rounded-md bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-800 p-2.5 text-left transition-colors"
                  >
                    <span className="w-6 text-center text-sm font-bold text-zinc-400 shrink-0">
                      {ep.episode_number}
                    </span>
                    <div className="relative w-28 aspect-video rounded overflow-hidden bg-zinc-950 shrink-0">
                      {ep.still_path ? (
                        <Image
                          src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
                          alt={ep.name}
                          fill
                          className="object-cover"
                          sizes="112px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-500">
                          Ep {ep.episode_number}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-white truncate">
                          {ep.name}
                        </p>
                        {ep.runtime && (
                          <span className="text-[11px] text-zinc-400 shrink-0">
                            {ep.runtime}m
                          </span>
                        )}
                      </div>
                      {ep.overview && (
                        <p className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5">
                          {ep.overview}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {similar.length > 0 && (
            <div className="pt-2 border-t border-zinc-800">
              <h3 className="text-sm font-semibold text-white mb-3">
                More Like This
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {similar.map((item) => {
                  const itemTitle = item.title || item.name || "Untitled";
                  const imagePath = item.backdrop_path || item.poster_path;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectMovie(item)}
                      className="group text-left rounded-md overflow-hidden bg-zinc-800/70 hover:bg-zinc-800 border border-zinc-800 transition-colors"
                    >
                      <div className="relative aspect-video w-full bg-zinc-950">
                        {imagePath && (
                          <Image
                            src={`https://image.tmdb.org/t/p/w500${imagePath}`}
                            alt={itemTitle}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-200"
                            sizes="(max-width: 640px) 45vw, 230px"
                          />
                        )}
                      </div>
                      <p className="p-2 text-xs font-medium text-zinc-200 truncate">
                        {itemTitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
