import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, siteDb } from "../client";
import { refPath } from "../paths";
import { tags } from "../tags";
import type { RefMap } from "../types";

export { findRefs } from "../refs-shared";

/**
 * Resolves internal links in one batched read (public prd 12): only targets
 * that are published come back, so drafts render as plain text.
 */
export async function resolveRefs(keys: string[]): Promise<RefMap> {
  "use cache";
  cacheLife("days");
  if (keys.length === 0) return {};
  const want = { movie: [] as string[], person: [] as string[], post: [] as string[] };
  for (const k of keys) {
    const [type, slug] = k.split(":") as [keyof typeof want, string];
    if (want[type]) want[type].push(slug);
  }
  const db = siteDb();
  const out: RefMap = {};
  if (want.movie.length) {
    cacheTag(...want.movie.map(tags.movie), tags.moviesList);
    const rows = must(await db.from("movies").select("slug, title, year").in("slug", want.movie), "linked movies") as { slug: string; title: string; year: number }[];
    for (const r of rows) out[`movie:${r.slug}`] = { title: r.title, path: refPath("movie", r.slug) };
  }
  if (want.person.length) {
    cacheTag(...want.person.map(tags.person));
    const rows = must(await db.from("people").select("slug, name").in("slug", want.person), "linked people") as { slug: string; name: string }[];
    for (const r of rows) out[`person:${r.slug}`] = { title: r.name, path: refPath("person", r.slug) };
  }
  if (want.post.length) {
    cacheTag(...want.post.map(tags.post), tags.postsList);
    const rows = must(await db.from("posts").select("slug, title").in("slug", want.post), "linked posts") as { slug: string; title: string }[];
    for (const r of rows) out[`post:${r.slug}`] = { title: r.title, path: refPath("post", r.slug) };
  }
  return out;
}
