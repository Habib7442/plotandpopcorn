import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, siteDb } from "../client";
import { tags } from "../tags";
import { addDays } from "../week";
import { CHARTS } from "../charts";
import { withMovies } from "./posts";
import type { Availability, ChartEntry, Correction, Edition, EditionItem, HomepageSlot, Media, Mood, MoodItem, MovieCardData, PostCardData, Song } from "../types";

// Discovery reads (public prd 9.11 to 9.14, 9.17, 20). Published-only `site` views.

type Db = ReturnType<typeof siteDb>;

const POST_CARD = "id, slug, title, answer_line, published_at, category_slug, category_name, cover, featured";
const MOVIE_CARD = "id, slug, title, year, kind, industry, release_status, release_date_india, release_date_precision, poster";
const ID_BATCH = 150;

async function inBatches<T>(ids: string[], read: (batch: string[]) => Promise<T[]>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += ID_BATCH) out.push(...(await read(ids.slice(i, i + ID_BATCH))));
  return out;
}

/** Post cards in the order of `ids` (missing or unpublished ones dropped). */
async function postCards(db: Db, ids: string[]): Promise<PostCardData[]> {
  if (!ids.length) return [];
  const rows = must(await db.from("posts").select(POST_CARD).in("id", ids), "posts") as Omit<PostCardData, "movie">[];
  const byId = new Map(rows.map((r) => [r.id, r]));
  return withMovies(ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])));
}

async function movieCards(db: Db, ids: string[]): Promise<MovieCardData[]> {
  if (!ids.length) return [];
  const rows = must(await db.from("movies").select(MOVIE_CARD).in("id", ids), "movies") as MovieCardData[];
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
}

// ---------------------------------------------------------------------------
// Moods
// ---------------------------------------------------------------------------

/** Platforms a movie streams on in India, for the mood filters. */
export type MoviePlatform = { slug: string; name: string };
export type MoodIndex = { moods: Mood[]; items: MoodItem[]; platforms: Record<string, MoviePlatform[]> };

async function platformsFor(db: Db, movieIds: string[]): Promise<{ rows: Availability[]; byMovie: Record<string, MoviePlatform[]> }> {
  const ids = [...new Set(movieIds)];
  const rows = ids.length ? await inBatches(ids, async (b) => must(await db.from("availability").select("*").in("movie_id", b), "where to watch") as Availability[]) : [];
  const byMovie: Record<string, MoviePlatform[]> = {};
  for (const a of rows) {
    if (!a.platform_slug || a.type === "theatre" || a.region !== "IN") continue;
    const list = (byMovie[a.movie_id] ??= []);
    if (!list.some((p) => p.slug === a.platform_slug)) list.push({ slug: a.platform_slug, name: a.platform_name ?? a.platform_slug });
  }
  return { rows, byMovie };
}

/** Every published mood with its live picks: the /mood page, home and /ig. */
export async function getMoodIndex(): Promise<MoodIndex> {
  "use cache";
  cacheTag(tags.moods, tags.moviesList);
  cacheLife("days");
  const db = siteDb();
  const [moodsRes, itemsRes] = await Promise.all([
    db.from("moods").select("*").order("sort_order").order("name"),
    db.from("mood_items").select("*").order("mood_id").order("position").limit(3000),
  ]);
  const moods = must(moodsRes, "moods") as Mood[];
  const items = must(itemsRes, "mood picks") as MoodItem[];
  const { byMovie } = await platformsFor(db, items.map((i) => i.movie_id));
  return { moods, items, platforms: byMovie };
}

export type MoodPage = { mood: Mood; items: MoodItem[]; availability: Availability[]; platforms: Record<string, MoviePlatform[]>; others: Mood[]; posts: PostCardData[] };

export async function getMoodPage(slug: string): Promise<MoodPage | null> {
  "use cache";
  cacheTag(tags.mood(slug), tags.moods, tags.moviesList);
  cacheLife("days");
  const db = siteDb();
  const mood = must(await db.from("moods").select("*").eq("slug", slug).maybeSingle(), "the mood") as Mood | null;
  if (!mood) return null;
  const [itemsRes, othersRes, linksRes] = await Promise.all([
    db.from("mood_items").select("*").eq("mood_id", mood.id).order("position"),
    db.from("moods").select("*").neq("id", mood.id).order("sort_order").order("name"),
    db.from("post_moods").select("post_id").eq("mood_slug", slug).limit(200),
  ]);
  const items = must(itemsRes, "mood picks") as MoodItem[];
  const { rows, byMovie } = await platformsFor(db, items.map((i) => i.movie_id));
  // Related reading: the newest posts tagged with this mood.
  const postIds = (must(linksRes, "tagged posts") as { post_id: string }[]).map((l) => l.post_id);
  let posts: PostCardData[] = [];
  if (postIds.length) {
    cacheTag(tags.postsList);
    const recent = (
      await inBatches(postIds, async (b) => must(await db.from("posts").select("id, published_at").in("id", b).order("published_at", { ascending: false }).limit(4), "tagged posts") as { id: string; published_at: string }[])
    )
      .sort((a, b) => b.published_at.localeCompare(a.published_at))
      .slice(0, 4);
    posts = await postCards(db, recent.map((r) => r.id));
  }
  return { mood, items, availability: rows, platforms: byMovie, others: must(othersRes, "moods") as Mood[], posts };
}

/** Published moods that include this movie as a live pick (movie page chips). */
export async function moodsForMovie(db: Db, movieId: string): Promise<{ slug: string; name: string }[]> {
  cacheTag(tags.moods);
  const picks = must(await db.from("mood_items").select("mood_id").eq("movie_id", movieId), "moods") as { mood_id: string }[];
  if (!picks.length) return [];
  const moods = must(await db.from("moods").select("slug, name, sort_order").in("id", picks.map((p) => p.mood_id)).order("sort_order"), "moods") as { slug: string; name: string }[];
  return moods.map(({ slug, name }) => ({ slug, name }));
}

export async function moodsForPost(db: Db, postId: string): Promise<{ slug: string; name: string }[]> {
  cacheTag(tags.moods);
  const rows = must(await db.from("post_moods").select("mood_slug, mood_name").eq("post_id", postId), "moods") as { mood_slug: string; mood_name: string }[];
  return rows.map((r) => ({ slug: r.mood_slug, name: r.mood_name }));
}

// ---------------------------------------------------------------------------
// Homepage slots (admin prd 8.14)
// ---------------------------------------------------------------------------

export async function getHomepageSlots(): Promise<HomepageSlot[]> {
  "use cache";
  cacheTag(tags.home, tags.ig);
  cacheLife("days");
  return must(await siteDb().from("homepage_slots").select("*").order("slot").order("position"), "homepage slots") as HomepageSlot[];
}

/** The mood_of_day slot, else a rotation by weekday over published moods (public prd 9.1 item 6). */
export function moodOfDay(moods: Mood[], slots: HomepageSlot[], today: string): Mood | null {
  const pinned = slots.find((s) => s.slot === "mood_of_day" && s.mood_id);
  const hit = pinned && moods.find((m) => m.id === pinned.mood_id);
  if (hit) return hit;
  if (!moods.length) return null;
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return moods[weekday % moods.length];
}

/** Manual "Releasing this week" additions. */
export async function releasingOverride(): Promise<MovieCardData[]> {
  "use cache";
  cacheTag(tags.home, tags.moviesList);
  cacheLife("days");
  const db = siteDb();
  const slots = must(await db.from("homepage_slots").select("movie_id, position").eq("slot", "releasing_override").order("position"), "homepage slots") as { movie_id: string }[];
  return movieCards(db, slots.map((s) => s.movie_id));
}

// ---------------------------------------------------------------------------
// Songs weeks (public prd 9.14)
// ---------------------------------------------------------------------------

export type ChartRow = ChartEntry & { song: Song };
export type ChartWeek = { chart: string; label: string; weekStart: string; sourceUrl: string; sourcePublisher: string; rows: ChartRow[] };
export type SongsWeek = {
  monday: string;
  charts: ChartWeek[];
  edition: Edition | null;
  picks: (EditionItem & { song: Song })[];
  hasPrev: boolean;
  hasNext: boolean;
};

/** A chart that hasn't been updated for this long is left out of a week. */
const STALE_DAYS = 21;

async function songsByIds(db: Db, ids: string[]): Promise<Map<string, Song>> {
  const uniq = [...new Set(ids)];
  const rows = uniq.length ? await inBatches(uniq, async (b) => must(await db.from("songs").select("*").in("id", b), "songs") as Song[]) : [];
  return new Map(rows.map((s) => [s.id, s]));
}

export async function getSongsWeek(monday: string): Promise<SongsWeek> {
  "use cache";
  cacheTag(tags.songsWeek(monday), tags.songsCurrent, tags.moviesList);
  cacheLife("hours");
  const db = siteDb();
  const end = addDays(monday, 6);
  const from = addDays(end, -STALE_DAYS);

  // Each chart: its latest live week that starts on or before Sunday (charts publish on different days).
  const latest = await Promise.all(
    CHARTS.map(async (c) => {
      const r = must(
        await db.from("chart_entries").select("week_start").eq("chart", c.value).lte("week_start", end).gte("week_start", from).order("week_start", { ascending: false }).limit(1),
        "chart weeks",
      ) as { week_start: string }[];
      return r[0] ? { chart: c, weekStart: r[0].week_start } : null;
    }),
  );
  const found = latest.filter((x): x is NonNullable<typeof x> => x !== null);
  const entries = await Promise.all(
    found.map(async ({ chart, weekStart }) => ({
      chart,
      weekStart,
      rows: must(await db.from("chart_entries").select("*").eq("chart", chart.value).eq("week_start", weekStart).order("position").limit(100), "chart rows") as ChartEntry[],
    })),
  );

  const [edRes, prevRes, nextRes] = await Promise.all([
    db.from("editions").select("*").eq("edition_type", "songs_week").eq("period_start", monday).maybeSingle(),
    db.from("chart_entries").select("week_start", { count: "exact", head: true }).lt("week_start", monday).gte("week_start", addDays(monday, -7 - STALE_DAYS)),
    db.from("chart_entries").select("week_start", { count: "exact", head: true }).gte("week_start", addDays(monday, 7)).lte("week_start", addDays(monday, 13)),
  ]);
  const edition = must(edRes, "the songs edition") as Edition | null;
  const items = edition ? (must(await db.from("edition_items").select("*").eq("edition_id", edition.id).order("position"), "top picks") as EditionItem[]) : [];

  const songs = await songsByIds(db, [...entries.flatMap((e) => e.rows.map((r) => r.song_id)), ...items.flatMap((i) => (i.song_id ? [i.song_id] : []))]);
  const charts: ChartWeek[] = entries
    .map(({ chart, weekStart, rows }) => ({
      chart: chart.value,
      label: chart.label,
      weekStart,
      sourceUrl: rows[0]?.source_url ?? "",
      sourcePublisher: rows[0]?.source_publisher ?? chart.publisher,
      rows: rows.flatMap((r) => (songs.has(r.song_id) ? [{ ...r, song: songs.get(r.song_id)! }] : [])),
    }))
    .filter((c) => c.rows.length > 0);
  const picks = items.flatMap((i) => (i.song_id && songs.has(i.song_id) ? [{ ...i, song: songs.get(i.song_id)! }] : []));
  return { monday, charts, edition, picks, hasPrev: (prevRes.count ?? 0) > 0, hasNext: (nextRes.count ?? 0) > 0 };
}

/** Songs linked to a published movie (movie page). */
export async function songsForMovie(db: Db, movieSlug: string): Promise<Song[]> {
  return must(await db.from("songs").select("*").eq("movie_slug", movieSlug).order("title").limit(30), "songs") as Song[];
}

// ---------------------------------------------------------------------------
// /ig link-in-bio (public prd 20)
// ---------------------------------------------------------------------------

export type IgPinned = { title: string; href: string; image: Media };
export type IgData = { pinned: IgPinned[]; today: PostCardData[]; latest: boolean };

export async function getIgData(today: string): Promise<IgData> {
  "use cache";
  cacheTag(tags.ig, tags.home, tags.postsList, tags.moods);
  cacheLife("hours");
  const db = siteDb();
  const startOfDay = new Date(`${today}T00:00:00+05:30`).toISOString();
  const [slotsRes, todayRes] = await Promise.all([
    db.from("homepage_slots").select("*").eq("slot", "ig_pinned").order("position"),
    db.from("posts").select(POST_CARD).gte("published_at", startOfDay).order("published_at", { ascending: false }).limit(10),
  ]);
  const slots = must(slotsRes, "pinned links") as HomepageSlot[];
  let posts = must(todayRes, "today's posts") as Omit<PostCardData, "movie">[];
  const latest = posts.length === 0;
  if (latest) posts = must(await db.from("posts").select(POST_CARD).order("published_at", { ascending: false }).limit(3), "latest posts") as Omit<PostCardData, "movie">[];

  const [pPosts, pMovies, pMoods] = await Promise.all([
    postCards(db, slots.flatMap((s) => (s.post_id ? [s.post_id] : []))),
    movieCards(db, slots.flatMap((s) => (s.movie_id ? [s.movie_id] : []))),
    (async () => {
      const ids = slots.flatMap((s) => (s.mood_id ? [s.mood_id] : []));
      return ids.length ? (must(await db.from("moods").select("id, slug, name, og_image").in("id", ids), "moods") as Pick<Mood, "id" | "slug" | "name" | "og_image">[]) : [];
    })(),
  ]);
  const pinned = slots.flatMap((s): IgPinned[] => {
    if (s.post_id) {
      const p = pPosts.find((x) => x.id === s.post_id);
      return p ? [{ title: s.override_title || p.title, href: `/news/${p.slug}`, image: p.cover }] : [];
    }
    if (s.movie_id) {
      const m = pMovies.find((x) => x.id === s.movie_id);
      return m ? [{ title: s.override_title || m.title, href: `/movie/${m.slug}`, image: m.poster }] : [];
    }
    const mo = pMoods.find((x) => x.id === s.mood_id);
    return mo ? [{ title: s.override_title || `${mo.name} movies to watch tonight`, href: `/mood/${mo.slug}`, image: mo.og_image }] : [];
  });
  return { pinned, today: await withMovies(posts), latest };
}

// ---------------------------------------------------------------------------
// Corrections log (public prd 9.17)
// ---------------------------------------------------------------------------

export const CORRECTIONS_PAGE_SIZE = 50;

export async function listCorrections(page: number): Promise<{ items: Correction[]; total: number }> {
  "use cache";
  cacheTag(tags.corrections);
  cacheLife("days");
  const from = (page - 1) * CORRECTIONS_PAGE_SIZE;
  const res = await siteDb().from("corrections").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(from, from + CORRECTIONS_PAGE_SIZE - 1);
  return { items: must(res, "corrections") as Correction[], total: res.count ?? 0 };
}

// ---------------------------------------------------------------------------
// Sitemaps
// ---------------------------------------------------------------------------

export async function moodsForSitemap(): Promise<(Pick<Mood, "slug" | "updated_at" | "noindex" | "canonical_url"> & { items: number })[]> {
  "use cache";
  cacheTag(tags.moods, tags.sitemap);
  cacheLife("hours");
  const { moods, items } = await getMoodIndex();
  return moods.map((m) => ({ slug: m.slug, updated_at: m.updated_at, noindex: m.noindex, canonical_url: m.canonical_url, items: items.filter((i) => i.mood_id === m.id).length }));
}
