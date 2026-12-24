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
};

export function refPath(type: string, slug: string): string {
  if (type === "movie") return paths.movie(slug);
  if (type === "person") return paths.person(slug);
  return paths.post(slug);
}
