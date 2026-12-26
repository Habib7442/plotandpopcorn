import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, readAll, siteDb } from "../client";
import { tags } from "../tags";
import type { Availability, Correction, Movie, Post, PostCardData, PostSource } from "../types";
import { moodsForPost } from "./discovery";

export const PAGE_SIZE = 20;

const CARD_COLUMNS = "id, slug, title, answer_line, published_at, category_slug, category_name, cover, featured";

/** Adds the primary linked movie (if published) to each card. */
export async function withMovies(rows: Omit<PostCardData, "movie">[]): Promise<PostCardData[]> {
  if (rows.length === 0) return [];
  const links = must(
    await siteDb().from("post_movies").select("post_id, movie_slug, movie_title, is_primary").in("post_id", rows.map((r) => r.id)),
    "linked movies",
  ) as { post_id: string; movie_slug: string; movie_title: string; is_primary: boolean }[];
  return rows.map((r) => {
    const mine = links.filter((l) => l.post_id === r.id);
    const m = mine.find((l) => l.is_primary) ?? mine[0];
    return { ...r, movie: m ? { slug: m.movie_slug, title: m.movie_title } : null };
  });
}

/** Newest first, 20 a page; `category` limits to one category. */
export async function listPosts(opts: { category?: string; page?: number; limit?: number } = {}): Promise<{ posts: PostCardData[]; total: number }> {
  "use cache";
  cacheTag(tags.postsList);
  if (opts.category) cacheTag(tags.category(opts.category));
  cacheLife("days");
  const limit = opts.limit ?? PAGE_SIZE;
  const from = ((opts.page ?? 1) - 1) * limit;
  let q = siteDb().from("posts").select(CARD_COLUMNS, { count: "exact" });
  if (opts.category) q = q.eq("category_slug", opts.category);
  const res = await q.order("published_at", { ascending: false }).range(from, from + limit - 1);
  const rows = must(res, "posts") as Omit<PostCardData, "movie">[];
  return { posts: await withMovies(rows), total: res.count ?? rows.length };
}

/**
 * Home (public prd 9.1 items 1 and 2): the top_story slot, else the latest
 * featured post, else the latest post; then the secondary slots, topped up
 * with the newest other posts to 4.
 */
export async function homeStories(): Promise<{ top: PostCardData | null; more: PostCardData[] }> {
  "use cache";
  cacheTag(tags.home, tags.postsList);
  cacheLife("days");
  const db = siteDb();
  const [slotsRes, featuredRes, latestRes] = await Promise.all([
    db.from("homepage_slots").select("slot, post_id, position").in("slot", ["top_story", "secondary"]).order("position"),
    db.from("posts").select(CARD_COLUMNS).eq("featured", true).order("published_at", { ascending: false }).limit(1),
    db.from("posts").select(CARD_COLUMNS).order("published_at", { ascending: false }).limit(9),
  ]);
  const slots = must(slotsRes, "homepage slots") as { slot: string; post_id: string }[];
  const featured = must(featuredRes, "the featured post") as Omit<PostCardData, "movie">[];
  const latest = must(latestRes, "latest posts") as Omit<PostCardData, "movie">[];
  const slotIds = slots.map((s) => s.post_id);
  const slotted = slotIds.length ? (must(await db.from("posts").select(CARD_COLUMNS).in("id", slotIds), "homepage posts") as Omit<PostCardData, "movie">[]) : [];
  const byId = new Map(slotted.map((p) => [p.id, p]));
  const topSlot = slots.find((s) => s.slot === "top_story");
  const lead = (topSlot && byId.get(topSlot.post_id)) ?? featured[0] ?? latest[0] ?? null;
  if (!lead) return { top: null, more: [] };
  const picked = slots.filter((s) => s.slot === "secondary").flatMap((s) => (byId.has(s.post_id) && s.post_id !== lead.id ? [byId.get(s.post_id)!] : []));
  const fill = latest.filter((r) => r.id !== lead.id && !picked.some((p) => p.id === r.id));
  const cards = await withMovies([lead, ...[...picked, ...fill].slice(0, 4)]);
  return { top: cards[0], more: cards.slice(1) };
}

export type PostPage = {
  post: Post;
  sources: PostSource[];
  movies: { movie_id: string; movie_slug: string; movie_title: string; year: number; is_primary: boolean }[];
  people: { person_id: string; person_slug: string; person_name: string }[];
  primary: Movie | null;
  availability: Availability[];
  corrections: Correction[];
  related: PostCardData[];
  /** Mood tags (verdict box chips). */
  moods: { slug: string; name: string }[];
};

export async function getPostPage(slug: string): Promise<PostPage | null> {
  "use cache";
  cacheTag(tags.post(slug));
  cacheLife("days");
  const db = siteDb();
  const post = must(await db.from("posts").select("*").eq("slug", slug).maybeSingle(), "the post") as Post | null;
  if (!post) return null;

  const [sources, movies, people, corrections] = await Promise.all([
    db.from("post_sources").select("*").eq("post_id", post.id).order("position"),
    db.from("post_movies").select("*").eq("post_id", post.id),
    db.from("post_people").select("*").eq("post_id", post.id).order("person_name"),
    db.from("corrections").select("*").eq("entity_type", "post").eq("entity_id", post.id).order("created_at", { ascending: false }),
  ]);
  const movieRows = must(movies, "linked movies") as PostPage["movies"];
  movieRows.sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  const primaryLink = movieRows[0] ?? null;

  let primary: Movie | null = null;
  let availability: Availability[] = [];
  if (primaryLink) {
    cacheTag(tags.movie(primaryLink.movie_slug)); // the facts box reads the movie
    const [m, a] = await Promise.all([
      db.from("movies").select("*").eq("id", primaryLink.movie_id).maybeSingle(),
      db.from("availability").select("*").eq("movie_id", primaryLink.movie_id),
    ]);
    primary = must(m, "the linked movie") as Movie | null;
    availability = must(a, "where to watch") as Availability[];
  }

  return {
    post,
    sources: must(sources, "sources") as PostSource[],
    movies: movieRows,
    people: must(people, "linked people") as PostPage["people"],
    primary,
    availability,
    corrections: must(corrections, "corrections") as Correction[],
    related: await relatedPosts(post, primaryLink?.movie_id ?? null),
    moods: await moodsForPost(db, post.id),
  };
}

/** Up to 4 other posts: same primary movie first, then the same category. */
async function relatedPosts(post: Post, movieId: string | null): Promise<PostCardData[]> {
  const db = siteDb();
  let ids: string[] = [];
  if (movieId) {
    const links = must(await db.from("post_movies").select("post_id").eq("movie_id", movieId).neq("post_id", post.id).limit(8), "related posts") as { post_id: string }[];
    ids = links.map((l) => l.post_id);
  }
  const byMovie = ids.length
    ? (must(await db.from("posts").select(CARD_COLUMNS).in("id", ids).order("published_at", { ascending: false }).limit(4), "related posts") as Omit<PostCardData, "movie">[])
    : [];
  let rows = byMovie;
  if (rows.length < 4) {
    const same = must(
      await db.from("posts").select(CARD_COLUMNS).eq("category_slug", post.category_slug).neq("id", post.id).order("published_at", { ascending: false }).limit(8),
      "related posts",
    ) as Omit<PostCardData, "movie">[];
    rows = [...rows, ...same.filter((s) => !rows.some((r) => r.id === s.id))].slice(0, 4);
  }
  return withMovies(rows);
}

/** generateStaticParams: the latest 100 posts (public prd 9.3). */
export async function recentPostSlugs(limit = 100): Promise<string[]> {
  "use cache";
  cacheTag(tags.postsList);
  cacheLife("days");
  const rows = must(await siteDb().from("posts").select("slug").order("published_at", { ascending: false }).limit(limit), "post slugs") as { slug: string }[];
  return rows.map((r) => r.slug);
}

export type FeedPost = Pick<Post, "id" | "slug" | "title" | "answer_line" | "excerpt" | "published_at" | "modified_at" | "category_name" | "noindex" | "canonical_url" | "language">;

/** Sitemaps and feeds. */
export async function postsForFeeds(opts: { since?: string; limit?: number } = {}): Promise<FeedPost[]> {
  "use cache";
  cacheTag(tags.postsList, tags.sitemap);
  cacheLife("hours");
  const db = siteDb();
  return readAll<FeedPost>(
    (from, to) => {
      let q = db.from("posts").select("id, slug, title, answer_line, excerpt, published_at, modified_at, category_name, noindex, canonical_url, language");
      if (opts.since) q = q.gte("published_at", opts.since);
      return q.order("published_at", { ascending: false }).order("id").range(from, to);
    },
    "posts",
    opts.limit ?? 45000,
  );
}
