import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, siteDb } from "../client";
import { tags } from "../tags";
import type { Credit, Person, PostCardData } from "../types";

export type PersonPage = { person: Person; credits: Credit[]; posts: PostCardData[] };

export async function getPersonPage(slug: string): Promise<PersonPage | null> {
  "use cache";
  cacheTag(tags.person(slug));
  cacheLife("days");
  const db = siteDb();
  const person = must(await db.from("people").select("*").eq("slug", slug).maybeSingle(), "the person") as Person | null;
  if (!person) return null;
  const [credits, links] = await Promise.all([
    db.from("movie_credits").select("*").eq("person_id", person.id).order("year", { ascending: false }),
    db.from("post_people").select("post_id").eq("person_id", person.id),
  ]);
  const creditRows = must(credits, "filmography") as Credit[];
  // A credited movie's page changing (title, release date) changes the filmography.
  for (const slug of new Set(creditRows.map((c) => c.movie_slug))) cacheTag(tags.movie(slug));

  const postIds = (must(links, "linked posts") as { post_id: string }[]).map((l) => l.post_id);
  let posts: PostCardData[] = [];
  if (postIds.length) {
    cacheTag(tags.postsList);
    const rows = must(
      await db
        .from("posts")
        .select("id, slug, title, answer_line, published_at, category_slug, category_name, cover, featured")
        .in("id", postIds)
        .order("published_at", { ascending: false })
        .limit(20),
      "linked posts",
    ) as Omit<PostCardData, "movie">[];
    posts = rows.map((r) => ({ ...r, movie: null }));
  }
  return { person, credits: creditRows, posts };
}

/** Public prd 9.13 thin-page rule: index only with a bio and 2+ credits, or 1+ linked post. */
export function personIndexable(p: PersonPage): boolean {
  if (p.person.noindex) return false;
  const movies = new Set(p.credits.map((c) => c.movie_id)).size;
  return (Boolean(p.person.short_bio_md?.trim()) && movies >= 2) || p.posts.length >= 1;
}

export async function peopleForSitemap(): Promise<PersonPage[]> {
  "use cache";
  cacheTag(tags.sitemap);
  cacheLife("hours");
  const db = siteDb();
  const people = must(await db.from("people").select("*").limit(45000), "people") as Person[];
  if (!people.length) return [];
  const ids = people.map((p) => p.id);
  const [credits, links] = await Promise.all([
    db.from("movie_credits").select("person_id, movie_id").in("person_id", ids),
    db.from("post_people").select("person_id, post_id").in("person_id", ids),
  ]);
  const c = must(credits, "credits") as { person_id: string; movie_id: string }[];
  const l = must(links, "linked posts") as { person_id: string; post_id: string }[];
  return people.map((person) => ({
    person,
    credits: c.filter((x) => x.person_id === person.id) as unknown as Credit[],
    posts: l.filter((x) => x.person_id === person.id) as unknown as PostCardData[],
  }));
}
