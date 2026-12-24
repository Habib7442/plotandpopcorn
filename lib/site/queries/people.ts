import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, readAll, siteDb } from "../client";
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
  const people = await readAll<Person>((from, to) => db.from("people").select("*").order("id").range(from, to), "people", 45000);
  if (!people.length) return [];
  // All credit and post links, paged (an .in() over every person id would overflow the URL).
  const [c, l] = await Promise.all([
    readAll<{ person_id: string; movie_id: string }>(
      (from, to) => db.from("movie_credits").select("person_id, movie_id").order("person_id").order("movie_id").order("role").range(from, to),
      "credits",
      500_000,
    ),
    readAll<{ person_id: string; post_id: string }>(
      (from, to) => db.from("post_people").select("person_id, post_id").order("person_id").order("post_id").range(from, to),
      "linked posts",
      500_000,
    ),
  ]);
  const group = <T extends { person_id: string }>(rows: T[]) => {
    const m = new Map<string, T[]>();
    for (const r of rows) {
      const list = m.get(r.person_id);
      if (list) list.push(r);
      else m.set(r.person_id, [r]);
    }
    return m;
  };
  const credits = group(c);
  const posts = group(l);
  return people.map((person) => ({
    person,
    credits: (credits.get(person.id) ?? []) as unknown as Credit[],
    posts: (posts.get(person.id) ?? []) as unknown as PostCardData[],
  }));
}
