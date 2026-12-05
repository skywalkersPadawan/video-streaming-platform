import Link from "next/link";

const footerSections = [
  {
    heading: "Browse",
    links: [
      { label: "Home", href: "/" },
      { label: "Movies", href: "/movies" },
      { label: "TV Shows", href: "/tv-shows" },
      { label: "Browse Genres", href: "/browse" },
      { label: "Kids Mode", href: "/kids" },
    ],
  },
  {
    heading: "Account",
    links: [
      { label: "Switch Profiles", href: "/profiles" },
      { label: "Account & Parental", href: "/profile" },
      { label: "My List", href: "/my-list" },
      { label: "Search", href: "/search" },
    ],
  },
  {
    heading: "Creator Studio",
    links: [
      { label: "Upload Video (HLS)", href: "/upload" },
      { label: "NetStream Originals", href: "/" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-12 sm:mt-16 px-4 sm:px-6 lg:px-10 pt-8 sm:pt-10 pb-14 border-t border-zinc-800/80 bg-black">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span className="text-base font-extrabold tracking-wider text-[#E50914]">
          NETSTREAM
        </span>
        <p className="text-xs text-zinc-500">
          Catalog &amp; trailers powered by TMDB &bull; Adaptive HLS streaming
          via FFmpeg &amp; HLS.js
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 mb-8">
        {footerSections.map((section) => (
          <div key={section.heading}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
              {section.heading}
            </h3>
            <ul className="space-y-2">
              {section.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-500 hover:text-zinc-200 hover:underline transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-6 border-t border-zinc-900">
        <p className="text-xs text-zinc-600">
          &copy; {new Date().getFullYear()} NetStream
        </p>
        <span className="inline-block w-fit rounded border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px] text-zinc-500">
          Next.js &middot; NestJS &middot; Prisma &middot; PostgreSQL
        </span>
      </div>
    </footer>
  );
}
