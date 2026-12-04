"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MovieRowCard from "@/components/MovieRowCard";
import MovieDetailModal from "@/components/MovieDetailModal";
import Toast, { type ToastState } from "@/components/Toast";
import { addToMyList, getMyList, removeFromMyList } from "@/lib/api";
import { fetchMovieById, type Movie } from "@/lib/tmdb";

export default function MyListPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [myListIds, setMyListIds] = useState<number[]>([]);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => {
    const load = async () => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("access_token")
          : null;

      if (!token) {
        setNeedsAuth(true);
        setLoading(false);
        return;
      }

      try {
        const list = (await getMyList()) as Array<{ movieId: number }>;
        const movieIds = list.map((item) => item.movieId);
        setMyListIds(movieIds);

        const results = await Promise.all(
          movieIds.map((id) => fetchMovieById(id).catch(() => null)),
        );

        setMovies(
          results.filter(
            (m): m is Movie => Boolean(m && m.id && m.poster_path),
          ),
        );
      } catch (err) {
        console.error(err);
        setError("Failed to load your list. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleToggleList = async (movie: Movie) => {
    const inList = myListIds.includes(movie.id);

    try {
      if (inList) {
        await removeFromMyList(movie.id);
        setMyListIds((prev) => prev.filter((id) => id !== movie.id));
        setMovies((prev) => prev.filter((m) => m.id !== movie.id));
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

  return (
    <main className="bg-black text-white min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 pt-24 px-4 sm:px-6 lg:px-10 pb-12">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">My List</h1>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[2/3] rounded skeleton-shimmer"
              />
            ))}
          </div>
        ) : needsAuth ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-8 text-center max-w-md mx-auto my-12 space-y-4">
            <p className="text-lg font-semibold">Sign in to view your list</p>
            <p className="text-sm text-zinc-400">
              Save movies and TV shows to watch anytime.
            </p>
            <Link
              href="/login"
              className="inline-block bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded transition-colors"
            >
              Sign In
            </Link>
          </div>
        ) : error ? (
          <p className="text-red-500">{error}</p>
        ) : movies.length === 0 ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-8 text-center max-w-md mx-auto my-12 space-y-4">
            <p className="text-lg font-semibold">Your list is empty</p>
            <p className="text-sm text-zinc-400">
              Click the + button on any title to add it to your list.
            </p>
            <Link
              href="/"
              className="inline-block bg-white text-black hover:bg-gray-200 font-semibold px-6 py-2.5 rounded transition-colors"
            >
              Browse Titles
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap gap-4 sm:gap-5">
            {movies.map((movie) => (
              <MovieRowCard
                key={movie.id}
                movie={movie}
                isInList={myListIds.includes(movie.id)}
                onOpenDetails={setSelectedMovie}
                onToggleList={handleToggleList}
              />
            ))}
          </div>
        )}
      </div>

      {selectedMovie && (
        <MovieDetailModal
          movie={selectedMovie}
          isInList={myListIds.includes(selectedMovie.id)}
          onClose={() => setSelectedMovie(null)}
          onToggleList={handleToggleList}
        />
      )}

      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
