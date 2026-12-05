const API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

export type Movie = {
  id: number;
  poster_path: string | null;
  backdrop_path?: string | null;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  media_type?: "movie" | "tv";
  runtime?: number;
};

export function getMediaType(movie: Movie): "movie" | "tv" {
  if (movie.media_type === "tv") return "tv";
  if (movie.media_type === "movie") return "movie";
  if (movie.first_air_date || (!movie.title && Boolean(movie.name))) {
    return "tv";
  }
  return "movie";
}

export const fetchMovies = async (endpoint: string): Promise<Movie[]> => {
  const url = endpoint.includes("?")
    ? `${BASE_URL}${endpoint}&api_key=${API_KEY}`
    : `${BASE_URL}${endpoint}?api_key=${API_KEY}`;

  const res = await fetch(url);
  const data = await res.json();
  return data.results ?? [];
};

export const fetchMovieById = async (id: number): Promise<Movie> => {
  const res = await fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}`);
  return res.json();
};

export const searchMovies = async (
  query: string,
  maturityRating: "all" | "teen" | "kids" = "all",
): Promise<Movie[]> => {
  if (!query.trim()) return [];

  const res = await fetch(
    `${BASE_URL}/search/movie?api_key=${API_KEY}&include_adult=false&query=${encodeURIComponent(query)}`,
  );
  const data = await res.json();
  const results = (data.results ?? []) as Array<
    Movie & { adult?: boolean; genre_ids?: number[] }
  >;

  if (maturityRating === "kids") {
    const kidsAllowedGenres = new Set([16, 10751, 12, 35, 14]);
    return results.filter(
      (m) =>
        !m.adult &&
        (!m.genre_ids ||
          m.genre_ids.length === 0 ||
          m.genre_ids.some((id) => kidsAllowedGenres.has(id))),
    );
  }

  return results.filter((m) => !m.adult);
};

export type TmdbVideo = {
  type: string;
  site: string;
  key: string;
};

export type TvSeasonSummary = {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
};

export type TvEpisode = {
  id: number;
  name: string;
  overview?: string;
  episode_number: number;
  season_number: number;
  runtime?: number;
  still_path?: string | null;
};

export type MovieDetails = Movie & {
  vote_average?: number;
  number_of_seasons?: number;
  seasons?: TvSeasonSummary[];
  genres?: Array<{ id: number; name: string }>;
  credits?: {
    cast?: Array<{ id: number; name: string; character?: string }>;
  };
  similar?: {
    results?: Movie[];
  };
  videos?: {
    results?: TmdbVideo[];
  };
};

export const fetchMovieVideos = async (
  movieId: number,
  mediaType: "movie" | "tv" = "movie",
): Promise<TmdbVideo[]> => {
  const res = await fetch(
    `${BASE_URL}/${mediaType}/${movieId}/videos?api_key=${API_KEY}`,
  );
  const data = await res.json();
  return data.results ?? [];
};

export const pickPreferredTrailerKey = (videos: TmdbVideo[]): string | null => {
  const ytVideos = videos.filter((v) => v.site === "YouTube");
  const preferred =
    ytVideos.find((v) => v.type === "Trailer") ??
    ytVideos.find((v) => v.type === "Teaser") ??
    ytVideos.find((v) => v.type === "Clip") ??
    ytVideos[0];
  return preferred?.key ?? null;
};

export const fetchMovieTrailerKey = async (
  movieId: number,
  mediaType: "movie" | "tv" = "movie",
): Promise<string | null> => {
  const videos = await fetchMovieVideos(movieId, mediaType);
  return pickPreferredTrailerKey(videos);
};

export const fetchMovieDetails = async (
  movieId: number,
  mediaType: "movie" | "tv" = "movie",
): Promise<MovieDetails> => {
  const res = await fetch(
    `${BASE_URL}/${mediaType}/${movieId}?api_key=${API_KEY}&append_to_response=credits,similar,videos`,
  );
  return res.json();
};

export const fetchTvSeasonEpisodes = async (
  tvId: number,
  seasonNumber: number,
): Promise<TvEpisode[]> => {
  const res = await fetch(
    `${BASE_URL}/tv/${tvId}/season/${seasonNumber}?api_key=${API_KEY}`,
  );
  const data = await res.json();
  return data.episodes ?? [];
};

export const fetchTvEpisodeTrailerKey = async (
  tvId: number,
  seasonNumber: number,
  episodeNumber: number,
): Promise<string | null> => {
  const res = await fetch(
    `${BASE_URL}/tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}/videos?api_key=${API_KEY}`,
  );
  const data = await res.json();
  const epKey = pickPreferredTrailerKey(data.results ?? []);
  return epKey ?? fetchMovieTrailerKey(tvId, "tv");
};
