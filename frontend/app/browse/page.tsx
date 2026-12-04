"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GenreCard from "@/components/GenreCard";
import { MOVIE_GENRES } from "@/lib/genres";
import { getMaturityRating, type MaturityRating } from "@/lib/profile";

const KIDS_SAFE_GENRE_IDS = new Set([12, 16, 35, 10751, 14]);

export default function BrowsePage() {
  const [maturity, setMaturity] = useState<MaturityRating>("all");

  useEffect(() => {
    Promise.resolve().then(() => setMaturity(getMaturityRating()));
    const onUpdate = () => setMaturity(getMaturityRating());
    window.addEventListener("profile-updated", onUpdate);
    return () => window.removeEventListener("profile-updated", onUpdate);
  }, []);

  const visibleGenres =
    maturity === "kids"
      ? MOVIE_GENRES.filter((g) => KIDS_SAFE_GENRE_IDS.has(g.id))
      : MOVIE_GENRES;

  return (
    <main className="bg-black text-white min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 pt-24 px-4 sm:px-6 lg:px-10 pb-12">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Browse by Genre</h1>
        <p className="text-zinc-400 mb-8">
          {maturity === "kids"
            ? "Showing family-friendly genres for Kids Mode."
            : "Hover over a genre to preview top titles, or click to explore."}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {visibleGenres.map((genre) => (
            <GenreCard key={genre.id} genre={genre} />
          ))}
        </div>
      </div>
      <Footer />
    </main>
  );
}
