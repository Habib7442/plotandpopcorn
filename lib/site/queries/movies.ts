import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, readAll, siteDb } from "../client";
import { tags } from "../tags";
import type { Availability, Correction, Credit, Movie, MovieCardData, MovieSource, PostCardData } from "../types";

export const MOVIE_PAGE_SIZE = 24;
const CARD_COLUMNS = "id, slug, title, year, kind, industry, release_status, release_date_india, release_date_precision, poster";

export type MovieFilters = { industry?: string; status?: string; kind?: string; page?: number };

export async function listMovies(f: MovieFilters = {}): Promise<{ movies: MovieCardData[]; total: number }> {
  "use cache";
  cacheTag(tags.moviesList);
  cacheLife("days");
  const page = f.page ?? 1;
  const from = (page - 1) * MOVIE_PAGE_SIZE;
  let q = siteDb().from("movies").select(CARD_COLUMNS, { count: "exact" });
  if (f.industry) q = q.eq("industry", f.industry);
  if (f.status) q = q.eq("release_status", f.status);
  if (f.kind) q = q.eq("kind", f.kind);
  const res = await q.order("release_date_india", { ascending: false, nullsFirst: false }).order("title").range(from, from + MOVIE_PAGE_SIZE - 1);
  return { movies: must(res, "movies") as MovieCardData[], total: res.count ?? 0 };
}

export type MoviePage = {
  movie: Movie;
  sources: MovieSource[];
  credits: Credit[];
  availability: Availability[];
  posts: PostCardData[];
  corrections: Correction[];
};

export async function getMoviePage(slug: string): Promise<MoviePage | null> {
  "use cache";
  cacheTag(tags.movie(slug));
  cacheLife("days");
  const db = siteDb();
  const movie = must(await db.from("movies").select("*").eq("slug", slug).maybeSingle(), "the movie") as Movie | null;
  if (!movie) return null;
  const [sources, credits, availability, links, corrections] = await Promise.all([
    db.from("movie_sources").select("*").eq("movie_id", movie.id).order("position"),
    db.from("movie_credits").select("*").eq("movie_id", movie.id).order("billing_order").order("person_name"),
    db.from("availability").select("*").eq("movie_id", movie.id).order("type"),
    db.from("post_movies").select("post_id").eq("movie_id", movie.id),
    db.from("corrections").select("*").eq("entity_id", movie.id).in("entity_type", ["movie", "tracker", "roundup"]).order("created_at", { ascending: false }),
  ]);
  const postIds = (must(links, "linked posts") as { post_id: string }[]).map((l) => l.post_id);
  let posts: PostCardData[] = [];
  if (postIds.length) {
    cacheTag(tags.postsList); // a newly linked post changes "News about"
    const rows = must(
      await db
        .from("posts")
        .select("id, slug, title, answer_line, published_at, category_slug, category_name, cover, featured")
        .in("id", postIds)
        .order("published_at", { ascending: false })
        .limit(10),
      "linked posts",
    ) as Omit<PostCardData, "movie">[];
    posts = rows.map((r) => ({ ...r, movie: null }));
  }
  return {
    movie,
    sources: must(sources, "movie sources") as MovieSource[],
    credits: must(credits, "cast and crew") as Credit[],
    availability: must(availability, "where to watch") as Availability[],
    posts,
    corrections: must(corrections, "corrections") as Correction[],
  };
}

/** generateStaticParams: movies released within the last and next 60 days (public prd 9.5). */
export async function nearReleaseMovieSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(tags.moviesList);
  cacheLife("days");
  const day = 86_400_000;
  const from = new Date(Date.now() - 60 * day).toISOString().slice(0, 10);
  const to = new Date(Date.now() + 60 * day).toISOString().slice(0, 10);
  const rows = must(
    await siteDb().from("movies").select("slug").gte("release_date_india", from).lte("release_date_india", to).limit(200),
    "movie slugs",
  ) as { slug: string }[];
  return rows.map((r) => r.slug);
}

export type FeedMovie = Pick<Movie, "slug" | "modified_at" | "noindex" | "canonical_url">;

export async function moviesForSitemap(): Promise<FeedMovie[]> {
  "use cache";
  cacheTag(tags.moviesList, tags.sitemap);
  cacheLife("hours");
  const db = siteDb();
  return readAll<FeedMovie>(
    (from, to) => db.from("movies").select("slug, modified_at, noindex, canonical_url").order("published_at", { ascending: false }).order("id").range(from, to),
    "movies",
    45000,
  );
}
