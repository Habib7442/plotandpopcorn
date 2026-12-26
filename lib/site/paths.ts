import { monthSlug } from "./week";

// The one place that builds public URLs (public prd 6.3). Keep in step with
// the admin's lib/admin/editor.ts publicPath() and public.public_path() in SQL.

export const paths = {
  home: () => "/",
  news: (page = 1) => (page > 1 ? `/news?page=${page}` : "/news"),
  category: (slug: string, page = 1) => (page > 1 ? `/category/${slug}?page=${page}` : `/category/${slug}`),
  post: (slug: string) => `/news/${slug}`,
  movies: () => "/movies",
  movie: (slug: string) => `/movie/${slug}`,
  person: (slug: string) => `/people/${slug}`,
  search: (q?: string) => (q ? `/search?q=${encodeURIComponent(q)}` : "/search"),
  page: (slug: string) => `/${slug}`,
  boxOffice: (page = 1) => (page > 1 ? `/box-office?page=${page}` : "/box-office"),
  tracker: (slug: string) => `/box-office/${slug}`,
  reviews: (page = 1) => (page > 1 ? `/reviews?page=${page}` : "/reviews"),
  roundup: (slug: string) => `/reviews/${slug}`,
  ottThisWeek: () => "/ott/this-week",
  ottWeek: (friday: string) => `/ott/week/${friday}`,
  platform: (slug: string) => `/ott/${slug}`,
  releases: () => "/releases",
  /** month = "2027-01" → /releases/january-2027 */
  releasesMonth: (month: string) => `/releases/${monthSlug(month)}`,
  moods: () => "/mood",
  mood: (slug: string) => `/mood/${slug}`,
  songsThisWeek: () => "/songs/this-week",
  songsWeek: (monday: string) => `/songs/week/${monday}`,
  ig: () => "/ig",
  corrections: (page = 1) => (page > 1 ? `/corrections?page=${page}` : "/corrections"),
};

export function refPath(type: string, slug: string): string {
  if (type === "movie") return paths.movie(slug);
  if (type === "person") return paths.person(slug);
  return paths.post(slug);
}
