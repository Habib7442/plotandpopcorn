import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, siteDb } from "../client";
import { tags } from "../tags";
import type { Media } from "../types";

export type SearchHit = { kind: "movie" | "post" | "person"; slug: string; title: string; subtitle: string | null; image: Media; score: number };

/** site.search runs over the published views only (public prd 9.16). */
export async function search(q: string): Promise<SearchHit[]> {
  "use cache";
  cacheTag(tags.postsList, tags.moviesList);
  cacheLife("minutes");
  const term = q.trim();
  if (term.length < 2 || term.length > 80) return [];
  return must(await siteDb().rpc("search", { q: term, lim: 20 }), "search results") as SearchHit[];
}
