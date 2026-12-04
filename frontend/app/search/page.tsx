"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MovieRowCard from "@/components/MovieRowCard";
import MovieDetailModal from "@/components/MovieDetailModal";
import Toast from "@/components/Toast";
import RowSkeleton from "@/components/RowSkeleton";
import { useMyList } from "@/hooks/useMyList";
import { addToMyList, removeFromMyList } from "@/lib/api";
import { searchMovies, type Movie } from "@/lib/tmdb";
import { getMaturityRating } from "@/lib/profile";

function SearchResults() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const [results, setResults] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const { myListIds, setMyListIds, toast, setToast } = useMyList();

  useEffect(() => {
    if (!query.trim()) {
      Promise.resolve().then(() => setResults([]));
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const movies = await searchMovies(query, getMaturityRating());
        setResults(movies.filter((m) => Boolean(m.poster_path)));
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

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

  if (!query.trim()) {
    return (
      <div className="text-zinc-400 text-center py-20">
        <p className="text-lg">Search for movies, TV shows, and more.</p>
        <Link
          href="/"
          className="inline-block mt-4 text-sm text-white hover:underline"
        >
          Back to home
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] rounded skeleton-shimmer" />
        ))}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-zinc-400 text-center py-20">
        <p className="text-lg">No results found for &ldquo;{query}&rdquo;</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-zinc-400 mb-6">
        {results.length} result{results.length !== 1 ? "s" : ""} for &ldquo;
        {query}&rdquo;
      </p>
      <div className="flex flex-wrap gap-4 sm:gap-5">
        {results.map((movie) => (
          <MovieRowCard
            key={movie.id}
            movie={movie}
            isInList={myListIds.includes(movie.id)}
            onOpenDetails={setSelectedMovie}
            onToggleList={handleToggleList}
          />
        ))}
      </div>

      {selectedMovie && (
        <MovieDetailModal
          movie={selectedMovie}
          isInList={myListIds.includes(selectedMovie.id)}
          onClose={() => setSelectedMovie(null)}
          onToggleList={handleToggleList}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default function SearchPage() {
  return (
    <main className="bg-black text-white min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 pt-24 px-4 sm:px-6 lg:px-10 pb-10">
        <h1 className="text-2xl sm:text-3xl font-bold mb-8">Search</h1>
        <Suspense
          fallback={
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              <RowSkeleton count={10} />
            </div>
          }
        >
          <SearchResults />
        </Suspense>
      </div>
      <Footer />
    </main>
  );
}
