"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import VideoRow from "@/components/VideoRow";
import Toast from "@/components/Toast";
import { useMyList } from "@/hooks/useMyList";
import { getGenreById } from "@/lib/genres";
import { getMaturityRating, type MaturityRating } from "@/lib/profile";

const RESTRICTED_IN_KIDS = new Set([80, 27, 53, 10749]);

export default function GenrePage({
  params,
}: {
  params: Promise<{ genreId: string }>;
}) {
  const { genreId } = use(params);
  const genre = getGenreById(Number(genreId));
  const { myListIds, setMyListIds, toast, setToast } = useMyList();
  const [maturity, setMaturity] = useState<MaturityRating>("all");

  useEffect(() => {
    Promise.resolve().then(() => setMaturity(getMaturityRating()));
    const onUpdate = () => setMaturity(getMaturityRating());
    window.addEventListener("profile-updated", onUpdate);
    return () => window.removeEventListener("profile-updated", onUpdate);
  }, []);

  if (!genre) {
    return (
      <main className="bg-black text-white min-h-screen">
        <Navbar />
        <div className="pt-24 px-4 text-center">
          <p className="text-zinc-400 mb-4">Genre not found.</p>
          <Link href="/browse" className="text-white hover:underline">
            Back to browse
          </Link>
        </div>
      </main>
    );
  }

  if (maturity === "kids" && RESTRICTED_IN_KIDS.has(genre.id)) {
    return (
      <main className="bg-black text-white min-h-screen flex flex-col">
        <Navbar variant="kids" />
        <div className="flex-1 pt-28 px-4 text-center max-w-md mx-auto space-y-4">
          <h1 className="text-2xl font-bold">Kids Mode Restriction</h1>
          <p className="text-sm text-zinc-400">
            {genre.name} is hidden while Kids Mode is active.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/kids"
              className="bg-sky-500 hover:bg-sky-600 text-white px-5 py-2.5 rounded font-semibold text-sm transition-colors"
            >
              Go to Kids Home
            </Link>
            <Link
              href="/browse"
              className="bg-zinc-800 hover:bg-zinc-700 text-white px-5 py-2.5 rounded font-medium text-sm transition-colors"
            >
              Browse Kids Genres
            </Link>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  const certFilter =
    maturity === "kids"
      ? "&certification_country=US&certification.lte=PG"
      : maturity === "teen"
        ? "&certification_country=US&certification.lte=PG-13"
        : "";

  return (
    <main className="bg-black text-white min-h-screen">
      <Navbar />
      <div className="pt-24 px-4 sm:px-6 lg:px-10 pb-10">
        <Link
          href="/browse"
          className="text-sm text-zinc-400 hover:text-white mb-4 inline-block"
        >
          ← All Genres
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold mb-8">{genre.name}</h1>

        <div className="space-y-6 sm:space-y-8">
          <VideoRow
            title={`Popular ${genre.name}`}
            endpoint={`/discover/movie?with_genres=${genre.id}&sort_by=popularity.desc${certFilter}`}
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
          <VideoRow
            title={`Top Rated ${genre.name}`}
            endpoint={`/discover/movie?with_genres=${genre.id}&sort_by=vote_average.desc&vote_count.gte=200${certFilter}`}
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
          <VideoRow
            title={`New ${genre.name} Releases`}
            endpoint={`/discover/movie?with_genres=${genre.id}&sort_by=release_date.desc${certFilter}`}
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
        </div>
      </div>
      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
