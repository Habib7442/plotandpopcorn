import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, readAll, siteDb } from "../client";
import { tags } from "../tags";
import { buildSeries, headlineCards, type HeadlineCard } from "../boxoffice";
import { addDays, monthRange } from "../week";
import type { Availability, BoxOfficeRow, Correction, Edition, EditionItem, Movie, MovieCardData, OttRelease, PostCardData, Review, SentimentCounts } from "../types";

// Release coverage reads (public prd 9.6 to 9.10, 9.15). Every function reads
// the published-only `site` views and tags itself for /api/revalidate.

const CARD_COLUMNS = "id, slug, title, year, kind, industry, release_status, release_date_india, release_date_precision, poster";
const ID_BATCH = 150;

type Db = ReturnType<typeof siteDb>;

/** `.in()` filters go in the URL: read long id lists in batches. */
async function inBatches<T>(ids: string[], read: (batch: string[]) => Promise<T[]>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += ID_BATCH) out.push(...(await read(ids.slice(i, i + ID_BATCH))));
  return out;
}

async function linkedPosts(db: Db, movieId: string, limit = 6): Promise<PostCardData[]> {
  const links = must(await db.from("post_movies").select("post_id").eq("movie_id", movieId), "linked posts") as { post_id: string }[];
  if (!links.length) return [];
  cacheTag(tags.postsList);
  // Newest `limit` from each batch of ids, then the newest `limit` overall.
  const rows = (
    await inBatches(links.map((l) => l.post_id), async (ids) =>
      must(
        await db
          .from("posts")
          .select("id, slug, title, answer_line, published_at, category_slug, category_name, cover, featured")
          .in("id", ids)
          .order("published_at", { ascending: false })
          .limit(limit),
        "linked posts",
      ) as Omit<PostCardData, "movie">[],
    )
  )
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
    .slice(0, limit);
  return rows.map((r) => ({ ...r, movie: null }));
}

/** Counts by tone; total is the lines that state one (video reviews may not). */
export function sentimentCounts(reviews: Pick<Review, "sentiment">[]): SentimentCounts {
  const c = { positive: 0, mixed: 0, negative: 0, total: 0 };
  for (const r of reviews) {
    if (!r.sentiment) continue;
    c[r.sentiment]++;
    c.total++;
  }
  return c;
}

// ---------------------------------------------------------------------------
// Box office
// ---------------------------------------------------------------------------

export type TrackerPage = { movie: Movie; rows: BoxOfficeRow[]; posts: PostCardData[]; corrections: Correction[] };

export async function getTracker(slug: string): Promise<TrackerPage | null> {
  "use cache";
  cacheTag(tags.tracker(slug), tags.movie(slug));
  cacheLife("days");
  const db = siteDb();
  const movie = must(await db.from("movies").select("*").eq("slug", slug).eq("has_tracker", true).maybeSingle(), "the movie") as Movie | null;
  if (!movie) return null;
  const [rows, posts, corrections] = await Promise.all([
    readAll<BoxOfficeRow>((from, to) => db.from("box_office").select("*").eq("movie_id", movie.id).order("date").order("id").range(from, to), "box office figures", 10_000),
    linkedPosts(db, movie.id),
    db.from("corrections").select("*").eq("entity_id", movie.id).eq("entity_type", "tracker").order("created_at", { ascending: false }),
  ]);
  return { movie, rows, posts, corrections: must(corrections, "corrections") as Correction[] };
}

export type TrackerSummary = {
  movie: MovieCardData & { tracker_updated_at: string | null };
  lastDate: string | null;
  lastDay: number | null;
  cards: HeadlineCard[];
};

/** Every published tracker with its latest figures, newest figure first (the order /box-office shows). */
export async function listTrackers(): Promise<TrackerSummary[]> {
  "use cache";
  cacheTag(tags.trackersList);
  cacheLife("hours");
  const db = siteDb();
  const movies = must(
    await db.from("movies").select(`${CARD_COLUMNS}, tracker_updated_at`).eq("has_tracker", true).order("tracker_updated_at", { ascending: false, nullsFirst: false }).limit(1000),
    "trackers",
  ) as (MovieCardData & { tracker_updated_at: string | null })[];
  if (!movies.length) return [];
  const rows = await inBatches(movies.map((m) => m.id), (ids) =>
    readAll<BoxOfficeRow>((from, to) => db.from("box_office").select("*").in("movie_id", ids).order("date").order("id").range(from, to), "box office figures"),
  );
  const byMovie = new Map<string, BoxOfficeRow[]>();
  for (const r of rows) {
    const list = byMovie.get(r.movie_id);
    if (list) list.push(r);
    else byMovie.set(r.movie_id, [r]);
  }
  return movies
    .map((movie) => {
      const list = byMovie.get(movie.id) ?? [];
      const last = list[list.length - 1];
      return { movie, lastDate: last?.date ?? null, lastDay: last ? Math.max(...list.map((r) => r.day_number)) : null, cards: headlineCards(buildSeries(list)).slice(0, 2) };
    })
    .sort((a, b) => (b.lastDate ?? "").localeCompare(a.lastDate ?? ""));
}

/** Running trackers (a figure in the last 7 days) and the rest (public prd 9.6). */
export function splitTrackers(all: TrackerSummary[], today: string) {
  const since = addDays(today, -7);
  const isRunning = (t: TrackerSummary) => Boolean(t.lastDate && t.lastDate >= since);
  return { running: all.filter(isRunning), recent: all.filter((t) => !isRunning(t)) };
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export type RoundupPage = { movie: Movie; reviews: Review[]; availability: Availability[]; posts: PostCardData[]; corrections: Correction[] };

export async function getRoundup(slug: string): Promise<RoundupPage | null> {
  "use cache";
  cacheTag(tags.roundup(slug), tags.movie(slug));
  cacheLife("days");
  const db = siteDb();
  const movie = must(await db.from("movies").select("*").eq("slug", slug).eq("has_roundup", true).maybeSingle(), "the movie") as Movie | null;
  if (!movie) return null;
  const [reviews, availability, posts, corrections] = await Promise.all([
    db.from("reviews").select("*").eq("movie_id", movie.id).order("position").order("published_on", { ascending: false, nullsFirst: false }),
    db.from("availability").select("*").eq("movie_id", movie.id).order("type"),
    linkedPosts(db, movie.id),
    db.from("corrections").select("*").eq("entity_id", movie.id).eq("entity_type", "roundup").order("created_at", { ascending: false }),
  ]);
  return {
    movie,
    reviews: must(reviews, "reviews") as Review[],
    availability: must(availability, "where to watch") as Availability[],
    posts,
    corrections: must(corrections, "corrections") as Correction[],
  };
}

export type RoundupSummary = { movie: MovieCardData & { roundup_updated_at: string | null }; counts: SentimentCounts; reviewCount: number };

export async function listRoundups(): Promise<RoundupSummary[]> {
  "use cache";
  cacheTag(tags.roundupsList);
  cacheLife("hours");
  const db = siteDb();
  const movies = must(
    await db.from("movies").select(`${CARD_COLUMNS}, roundup_updated_at`).eq("has_roundup", true).order("roundup_updated_at", { ascending: false, nullsFirst: false }).limit(1000),
    "roundups",
  ) as (MovieCardData & { roundup_updated_at: string | null })[];
  if (!movies.length) return [];
  const reviews = await inBatches(movies.map((m) => m.id), (ids) =>
    readAll<Pick<Review, "movie_id" | "sentiment">>((from, to) => db.from("reviews").select("movie_id, sentiment, id").in("movie_id", ids).order("id").range(from, to), "reviews"),
  );
  return movies.map((movie) => {
    const mine = reviews.filter((r) => r.movie_id === movie.id);
    return { movie, counts: sentimentCounts(mine), reviewCount: mine.length };
  });
}

// ---------------------------------------------------------------------------
// OTT weeks
// ---------------------------------------------------------------------------

export type OttWeek = {
  friday: string;
  rows: OttRelease[];
  /** Month-precision releases in a month this week touches ("Date not confirmed"). */
  undated: OttRelease[];
  edition: Edition | null;
  picks: (EditionItem & { release: OttRelease })[];
  hasPrev: boolean;
  hasNext: boolean;
};

async function weekHasContent(db: Db, friday: string): Promise<boolean> {
  const [rows, ed] = await Promise.all([
    db.from("ott_releases").select("id", { count: "exact", head: true }).eq("date_precision", "day").gte("release_date", friday).lte("release_date", addDays(friday, 6)),
    db.from("editions").select("id", { count: "exact", head: true }).eq("edition_type", "ott_week").eq("period_start", friday),
  ]);
  return (rows.count ?? 0) + (ed.count ?? 0) > 0;
}

export async function getOttWeek(friday: string): Promise<OttWeek> {
  "use cache";
  cacheTag(tags.ottWeek(friday), tags.ottCurrent);
  cacheLife("hours");
  const db = siteDb();
  const end = addDays(friday, 6);
  const [rowsRes, undatedRes, edRes, hasPrev, hasNext] = await Promise.all([
    db.from("ott_releases").select("*").eq("date_precision", "day").gte("release_date", friday).lte("release_date", end).order("release_date").order("platform_name").order("movie_title"),
    db.from("ott_releases").select("*").eq("date_precision", "month").gte("release_date", `${friday.slice(0, 7)}-01`).lte("release_date", `${end.slice(0, 7)}-01`).order("platform_name").order("movie_title"),
    db.from("editions").select("*").eq("edition_type", "ott_week").eq("period_start", friday).maybeSingle(),
    weekHasContent(db, addDays(friday, -7)),
    weekHasContent(db, addDays(friday, 7)),
  ]);
  const rows = must(rowsRes, "OTT releases") as OttRelease[];
  const edition = must(edRes, "the weekly edition") as Edition | null;
  let picks: OttWeek["picks"] = [];
  if (edition) {
    const items = must(await db.from("edition_items").select("*").eq("edition_id", edition.id).order("position"), "top picks") as EditionItem[];
    picks = items.flatMap((i) => {
      const release = rows.find((r) => r.id === i.ott_release_id);
      return release ? [{ ...i, release }] : [];
    });
  }
  return { friday, rows, undated: must(undatedRes, "OTT releases") as OttRelease[], edition, picks, hasPrev, hasNext };
}

// ---------------------------------------------------------------------------
// Release calendar
// ---------------------------------------------------------------------------

export type CalendarMovie = MovieCardData;
export type ReleaseMonth = { month: string; movies: CalendarMovie[]; ott: OttRelease[]; edition: Edition | null };

export async function getReleaseMonth(month: string): Promise<ReleaseMonth> {
  "use cache";
  cacheTag(tags.releases(month), tags.releasesCurrent, tags.moviesList);
  cacheLife("hours");
  const db = siteDb();
  const { start, end } = monthRange(month);
  const [movies, ott, ed] = await Promise.all([
    db.from("movies").select(CARD_COLUMNS).in("release_date_precision", ["day", "month"]).gte("release_date_india", start).lte("release_date_india", end).order("release_date_india").order("title").limit(500),
    db.from("ott_releases").select("*").in("date_precision", ["day", "month"]).gte("release_date", start).lte("release_date", end).order("release_date").order("platform_name").limit(500),
    db.from("editions").select("*").eq("edition_type", "releases_month").eq("period_start", start).maybeSingle(),
  ]);
  return {
    month,
    movies: must(movies, "release dates") as CalendarMovie[],
    ott: must(ott, "OTT dates") as OttRelease[],
    edition: must(ed, "the month edition") as Edition | null,
  };
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

export type ReleasingMovie = MovieCardData & { trailer_youtube_id: string | null };

/** Theatrical releases dated in the OTT week starting `friday` (public prd 9.1 item 3). */
export async function releasingInWeek(friday: string): Promise<ReleasingMovie[]> {
  "use cache";
  cacheTag(tags.home, tags.moviesList);
  cacheLife("hours");
  const rows = must(
    await siteDb()
      .from("movies")
      .select(`${CARD_COLUMNS}, trailer_youtube_id`)
      .eq("release_date_precision", "day")
      .gte("release_date_india", friday)
      .lte("release_date_india", addDays(friday, 6))
      .order("release_date_india")
      .limit(12),
    "this week's releases",
  );
  return rows as ReleasingMovie[];
}

// ---------------------------------------------------------------------------
// Sitemaps
// ---------------------------------------------------------------------------

export type SitemapEdition = Pick<Edition, "edition_type" | "period_start" | "updated_at" | "noindex" | "canonical_url">;

export async function editionsForSitemap(): Promise<SitemapEdition[]> {
  "use cache";
  cacheTag(tags.sitemap);
  cacheLife("hours");
  const db = siteDb();
  return readAll<SitemapEdition>(
    (from, to) => db.from("editions").select("edition_type, period_start, updated_at, noindex, canonical_url").in("edition_type", ["ott_week", "songs_week", "releases_month"]).order("period_start", { ascending: false }).range(from, to),
    "editions",
    10_000,
  );
}
