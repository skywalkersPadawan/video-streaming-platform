"use client";

import Navbar from "@/components/Navbar";
import HeroBanner from "@/components/HeroBanner";
import VideoRow from "@/components/VideoRow";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import OriginalsRow from "@/components/OriginalsRow";
import RecommendationsRow from "@/components/RecommendationsRow";
import Footer from "@/components/Footer";
import Toast from "@/components/Toast";
import { useMyList } from "@/hooks/useMyList";
import { useKidsGuard } from "@/hooks/useKidsGuard";

export default function Home() {
  const { ready, maturity } = useKidsGuard();
  const { myListIds, setMyListIds, toast, setToast } = useMyList();

  if (!ready) {
    return <main className="bg-black text-white min-h-screen" />;
  }

  const isTeen = maturity === "teen";

  return (
    <main className="bg-black text-white min-h-screen">
      <Navbar />
      <HeroBanner
        myListIds={myListIds}
        setMyListIds={setMyListIds}
        setToast={setToast}
      />

      <div className="space-y-6 sm:space-y-8 py-6">
        <ContinueWatchingRow />
        <OriginalsRow />
        <RecommendationsRow
          maturity={maturity}
          myListIds={myListIds}
          setMyListIds={setMyListIds}
          setToast={setToast}
        />
        <VideoRow
          title="Top 10 Movies Today"
          endpoint={
            isTeen
              ? "/discover/movie?certification_country=US&certification.lte=PG-13&sort_by=popularity.desc"
              : "/trending/movie/day"
          }
          variant="top10"
          myListIds={myListIds}
          setMyListIds={setMyListIds}
          setToast={setToast}
        />
        <VideoRow
          title="Trending Now"
          endpoint={
            isTeen
              ? "/discover/movie?certification_country=US&certification.lte=PG-13&sort_by=revenue.desc"
              : "/trending/movie/week"
          }
          myListIds={myListIds}
          setMyListIds={setMyListIds}
          setToast={setToast}
        />
        <VideoRow
          title="Top Rated"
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
          title="Action Movies"
          endpoint={
            isTeen
              ? "/discover/movie?with_genres=28&certification_country=US&certification.lte=PG-13"
              : "/discover/movie?with_genres=28"
          }
          myListIds={myListIds}
          setMyListIds={setMyListIds}
          setToast={setToast}
        />
        <VideoRow
          title="Comedy Movies"
          endpoint={
            isTeen
              ? "/discover/movie?with_genres=35&certification_country=US&certification.lte=PG-13"
              : "/discover/movie?with_genres=35"
          }
          myListIds={myListIds}
          setMyListIds={setMyListIds}
          setToast={setToast}
        />
      </div>

      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
