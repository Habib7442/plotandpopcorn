import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, siteDb } from "../client";
import { tags } from "../tags";
import { addDays } from "../week";
import type { MovieCardData, OttRelease, Platform } from "../types";

// Platform pages, /ott/{platform-slug} (public prd 6.2 optional routes, Phase P4).

const MOVIE_CARD = "id, slug, title, year, kind, industry, release_status, release_date_india, release_date_precision, poster";
const ID_BATCH = 150;
const STREAMING_SHOWN = 24;
const STREAM_TYPES = ["subscription", "free", "rent", "buy"];

export async function listPlatforms(): Promise<Platform[]> {
  "use cache";
  cacheTag(tags.platforms);
  cacheLife("days");
  return must(await siteDb().from("platforms").select("*").order("sort_order").order("name"), "platforms") as Platform[];
}

export type PlatformPage = {
  platform: Platform;
  friday: string;
  thisWeek: OttRelease[];
  upcoming: OttRelease[];
  undated: OttRelease[];
  recent: OttRelease[];
  streaming: MovieCardData[];
  streamingTotal: number;
  others: Platform[];
};

/** `friday` is the current OTT week (IST) and `today` the current date; both come from the caller so the cache key rolls daily. */
export async function getPlatformPage(slug: string, friday: string, today: string): Promise<PlatformPage | null> {
  "use cache";
  cacheTag(tags.platform(slug), tags.platforms, tags.ottCurrent, tags.moviesList);
  cacheLife("hours");
  const db = siteDb();
  const all = await listPlatforms();
  const platform = all.find((p) => p.slug === slug);
  if (!platform) return null;
  const weekEnd = addDays(friday, 6);
  const ott = () => db.from("ott_releases").select("*").eq("platform_slug", slug);
  const [weekRes, upRes, undatedRes, recentRes, availRes] = await Promise.all([
    ott().eq("date_precision", "day").gte("release_date", friday).lte("release_date", weekEnd).order("release_date").order("movie_title"),
    ott().eq("date_precision", "day").gt("release_date", weekEnd).lte("release_date", addDays(today, 90)).order("release_date").order("movie_title").limit(30),
    ott().eq("date_precision", "month").gte("release_date", `${today.slice(0, 7)}-01`).order("release_date").order("movie_title").limit(20),
    ott().eq("date_precision", "day").gte("release_date", addDays(today, -30)).lt("release_date", friday).order("release_date", { ascending: false }).limit(20),
    db.from("availability").select("movie_id").eq("platform_slug", slug).eq("region", "IN").in("type", STREAM_TYPES).limit(2000),
  ]);
  // Now streaming: the newest published titles with a live availability row here.
  const ids = [...new Set((must(availRes, "where to watch") as { movie_id: string }[]).map((a) => a.movie_id))];
  const movies: MovieCardData[] = [];
  for (let i = 0; i < ids.length; i += ID_BATCH) {
    movies.push(...(must(await db.from("movies").select(MOVIE_CARD).in("id", ids.slice(i, i + ID_BATCH)), "movies") as MovieCardData[]));
  }
  movies.sort((a, b) => (b.release_date_india ?? "").localeCompare(a.release_date_india ?? "") || a.title.localeCompare(b.title));
  return {
    platform,
    friday,
    thisWeek: must(weekRes, "this week's releases") as OttRelease[],
    upcoming: must(upRes, "upcoming releases") as OttRelease[],
    undated: must(undatedRes, "upcoming releases") as OttRelease[],
    recent: must(recentRes, "recent releases") as OttRelease[],
    streaming: movies.slice(0, STREAMING_SHOWN),
    streamingTotal: movies.length,
    others: all.filter((p) => p.id !== platform.id),
  };
}

export const platformPageEmpty = (d: PlatformPage) => d.thisWeek.length + d.upcoming.length + d.undated.length + d.recent.length + d.streamingTotal === 0;
