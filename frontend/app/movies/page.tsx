"use client";

import Navbar from "@/components/Navbar";
import VideoRow from "@/components/VideoRow";
import Footer from "@/components/Footer";
import Toast from "@/components/Toast";
import { useMyList } from "@/hooks/useMyList";
import { useKidsGuard } from "@/hooks/useKidsGuard";
import Link from "next/link";

export default function MoviesPage() {
  const { ready, maturity } = useKidsGuard();
  const { myListIds, setMyListIds, toast, setToast } = useMyList();

  if (!ready) {
    return <main className="bg-black text-white min-h-screen" />;
  }

  const isTeen = maturity === "teen";

  return (
    <main className="bg-black text-white min-h-screen">
      <Navbar />
      <div className="pt-24 pb-10">
        <div className="px-4 sm:px-6 lg:px-10 mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">Movies</h1>
          <p className="text-zinc-400">
            Blockbusters, indie gems, and everything in between.{" "}
            <Link href="/browse" className="text-white hover:underline">
              Browse by genre
            </Link>
          </p>
        </div>

        <div className="space-y-6 sm:space-y-8">
          <VideoRow
            title="Trending Movies"
            endpoint={
              isTeen
                ? "/discover/movie?certification_country=US&certification.lte=PG-13&sort_by=popularity.desc"
                : "/trending/movie/week"
            }
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
          <VideoRow
            title="Popular on NetStream"
            endpoint={
              isTeen
                ? "/discover/movie?certification_country=US&certification.lte=PG-13&sort_by=revenue.desc"
                : "/movie/popular"
            }
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
          <VideoRow
            title="Now Playing in Theaters"
            endpoint={
              isTeen
                ? "/discover/movie?certification_country=US&certification.lte=PG-13&sort_by=primary_release_date.desc"
                : "/movie/now_playing"
            }
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
          <VideoRow
            title="Top Rated Movies"
            endpoint={
              isTeen
                ? "/discover/movie?certification_country=US&certification.lte=PG-13&sort_by=vote_average.desc&vote_count.gte=500"
                : "/movie/top_rated"
            }
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
          <VideoRow
            title="Action & Adventure"
            endpoint={
              isTeen
                ? "/discover/movie?with_genres=28,12&certification_country=US&certification.lte=PG-13"
                : "/discover/movie?with_genres=28,12"
            }
            myListIds={myListIds}
            setMyListIds={setMyListIds}
            setToast={setToast}
          />
          <VideoRow
            title="Drama"
            endpoint={
              isTeen
                ? "/discover/movie?with_genres=18&certification_country=US&certification.lte=PG-13"
                : "/discover/movie?with_genres=18"
            }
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
