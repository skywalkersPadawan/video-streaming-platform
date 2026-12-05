"use client";

import { useEffect, useState } from "react";
import { fetchMovieDetails } from "@/lib/tmdb";
import { getWatchHistory } from "@/lib/api";
import type { MaturityRating } from "@/lib/profile";
import VideoRow from "./VideoRow";
import type { ToastState } from "./Toast";

type Props = {
  maturity: MaturityRating;
  myListIds: number[];
  setMyListIds: React.Dispatch<React.SetStateAction<number[]>>;
  setToast: React.Dispatch<React.SetStateAction<ToastState>>;
};

export default function RecommendationsRow({
  maturity,
  myListIds,
  setMyListIds,
  setToast,
}: Props) {
  const [recommendation, setRecommendation] = useState<{
    title: string;
    endpoint: string;
  } | null>(null);

  const fallbackMyListId = myListIds[0];

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("access_token")
          : null;
      if (!token) return;

      try {
        const history = await getWatchHistory();
        const seedMovieId = history[0]?.movieId ?? fallbackMyListId;
        if (!seedMovieId || cancelled) return;

        const details = await fetchMovieDetails(seedMovieId, "movie");
        if (cancelled) return;

        const seedTitle = details.title || details.name;
        const genreIds = details.genres
          ?.slice(0, 2)
          .map((g) => g.id)
          .join(",");

        const certFilter =
          maturity === "teen"
            ? "&certification_country=US&certification.lte=PG-13"
            : "";

        const endpoint = genreIds
          ? `/discover/movie?with_genres=${genreIds}&sort_by=popularity.desc${certFilter}`
          : `/movie/${seedMovieId}/recommendations`;

        setRecommendation({
          title: seedTitle ? `Because you watched ${seedTitle}` : "Recommended for You",
          endpoint,
        });
      } catch {
        // Silently skip if seed title cannot be resolved
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fallbackMyListId, maturity]);

  if (!recommendation) return null;

  return (
    <VideoRow
      title={recommendation.title}
      endpoint={recommendation.endpoint}
      myListIds={myListIds}
      setMyListIds={setMyListIds}
      setToast={setToast}
    />
  );
}
