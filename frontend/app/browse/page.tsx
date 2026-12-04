"use client";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GenreCard from "@/components/GenreCard";
import { MOVIE_GENRES } from "@/lib/genres";

export default function BrowsePage() {
  return (
    <main className="bg-black text-white min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 pt-24 px-4 sm:px-6 lg:px-10 pb-12">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Browse by Genre</h1>
        <p className="text-zinc-400 mb-8">
          Hover over a genre to preview top titles, or click to explore.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {MOVIE_GENRES.map((genre) => (
            <GenreCard key={genre.id} genre={genre} />
          ))}
        </div>
      </div>
      <Footer />
    </main>
  );
}
