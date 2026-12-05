"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getVideos, type CustomVideo } from "@/lib/api";

export default function OriginalsRow() {
  const [videos, setVideos] = useState<CustomVideo[]>([]);

  useEffect(() => {
    getVideos(1, 20).then(setVideos);
  }, []);

  if (videos.length === 0) return null;

  return (
    <section className="px-4 sm:px-6 lg:px-10">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg sm:text-xl font-bold text-white">
          NetStream Originals
        </h2>
        <Link
          href="/upload"
          className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
        >
          + Upload Video
        </Link>
      </div>

      <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 scrollbar-hide">
        {videos.map((video) => (
          <Link
            key={video.id}
            href={`/watch/${video.id}`}
            className="group relative flex-none w-56 sm:w-64 rounded-md overflow-hidden bg-zinc-900 border border-zinc-800/80 hover:border-zinc-500 transition-all"
          >
            <div className="relative aspect-video w-full overflow-hidden bg-zinc-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={video.thumbnail}
                alt={video.title}
                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute top-2 left-2 rounded bg-[#E50914] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                HLS
              </span>
            </div>
            <div className="p-2.5">
              <p className="text-sm font-semibold text-white truncate">
                {video.title}
              </p>
              <p className="text-xs text-zinc-400 line-clamp-1 mt-0.5">
                {video.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
