import "server-only";
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { must } from "./client";
import type { MoviePage } from "./queries/movies";
import type { PersonPage } from "./queries/people";
import type { PostPage } from "./queries/posts";
import { getOttWeek, getReleaseMonth, type OttWeek, type ReleaseMonth } from "./queries/release";
import { getMoodIndex, getSongsWeek, type MoodPage, type SongsWeek } from "./queries/discovery";
import type { Availability, Credit, Edition, EditionItem, Media, Mood, MoodItem, Movie, Person, Post, PostCardData, PostSource, Song } from "./types";

// Draft previews (public prd 7.5, admin prd 12.4). Server only, never cached.
// The token is checked against preview_tokens.token_hash, which is
// HMAC-SHA256(PREVIEW_TOKEN_PEPPER, token) in hex: the same as the admin.

export type PreviewType = "post" | "movie" | "person" | "edition" | "mood";

function serviceDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY must be set for previews.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
type Db = ReturnType<typeof serviceDb>;

function tokenHash(token: string): string | null {
  const pepper = process.env.PREVIEW_TOKEN_PEPPER;
  if (!pepper || pepper.length < 16) return null;
  return createHmac("sha256", pepper).update(token).digest("hex");
}

/** The entity id the token opens, or null when it is unknown, revoked or expired. */
async function checkToken(db: Db, type: PreviewType, token: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const hash = tokenHash(token);
  if (!hash) return null;
  const data = must(
    await db.from("preview_tokens").select("entity_id, entity_type, expires_at, revoked_at").eq("token_hash", hash).maybeSingle(),
    "the preview link",
  );
  if (!data || data.entity_type !== type || data.revoked_at || new Date(data.expires_at).getTime() <= Date.now()) return null;
  return data.entity_id as string;
}

const MEDIA_COLUMNS = "id, sanity_url, width, height, alt_text, caption, credit, origin";
type MediaRow = { id: string; sanity_url: string; width: number; height: number; alt_text: string; caption: string | null; credit: string | null; origin: string };

async function mediaMap(db: Db, ids: (string | null | undefined)[]): Promise<(id: string | null | undefined) => Media> {
  const want = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  const rows = want.length ? (must(await db.from("media").select(MEDIA_COLUMNS).in("id", want), "images") as MediaRow[]) : [];
  const byId = new Map(rows.map((m) => [m.id, m]));
  return (id) => {
    const m = id ? byId.get(id) : undefined;
    return m ? ({ url: m.sanity_url, width: m.width, height: m.height, alt: m.alt_text, caption: m.caption, credit: m.credit, origin: m.origin } as Media) : null;
  };
}

/** Base-table movie row → the site.movies shape (drafts included). */
function toMovie(r: Record<string, unknown>, media: (id: string | null | undefined) => Media): Movie {
  return {
    ...(r as unknown as Movie),
    has_tracker: r.tracker_status === "published",
    has_roundup: r.roundup_status === "published",
    modified_at: (r.content_updated_at as string | null) ?? (r.published_at as string | null),
    poster: media(r.poster_media_id as string | null),
    backdrop: media(r.backdrop_media_id as string | null),
    og_image: media((r.og_image_id ?? r.backdrop_media_id ?? r.poster_media_id) as string | null),
  };
}

export async function previewPost(token: string): Promise<PostPage | null> {
  const db = serviceDb();
  const id = await checkToken(db, "post", token);
  if (!id) return null;
  const p = must(await db.from("posts").select("*, categories(name, slug)").eq("id", id).maybeSingle(), "the draft post");
  if (!p) return null;
  const media = await mediaMap(db, [p.cover_media_id, p.og_image_id]);
  const cat = p.categories as { name: string; slug: string } | null;
  const post: Post = {
    ...(p as unknown as Post),
    excerpt: p.excerpt ?? p.answer_line,
    modified_at: p.updated_at_public ?? p.published_at,
    category_slug: cat?.slug ?? "",
    category_name: cat?.name ?? "",
    cover: media(p.cover_media_id),
    og_image: media(p.og_image_id ?? p.cover_media_id),
  };
  const [srcRes, pmRes, ppRes] = await Promise.all([
    db.from("post_sources").select("position, claim, checked_on, sources(url, publisher, page_title, source_type, archived_url)").eq("post_id", id).order("position"),
    db.from("post_movies").select("is_primary, movies(id, slug, title, year)").eq("post_id", id),
    db.from("post_people").select("people(id, slug, name)").eq("post_id", id),
  ]);
  const src = must(srcRes, "sources");
  const pm = must(pmRes, "linked movies");
  const pp = must(ppRes, "linked people");
  const sources: PostSource[] = (src ?? []).map((s) => ({ position: s.position, claim: s.claim, checked_on: s.checked_on, ...(s.sources as unknown as Omit<PostSource, "position" | "claim" | "checked_on">) }));
  const movies = (pm ?? [])
    .map((m) => {
      const mv = m.movies as unknown as { id: string; slug: string; title: string; year: number };
      return { movie_id: mv.id, movie_slug: mv.slug, movie_title: mv.title, year: mv.year, is_primary: m.is_primary as boolean };
    })
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  const people = (pp ?? []).map((x) => {
    const pe = x.people as unknown as { id: string; slug: string; name: string };
    return { person_id: pe.id, person_slug: pe.slug, person_name: pe.name };
  });
  let primary: Movie | null = null;
  let availability: Availability[] = [];
  if (movies[0]) {
    const m = must(await db.from("movies").select("*").eq("id", movies[0].movie_id).maybeSingle(), "the linked movie");
    if (m) {
      primary = toMovie(m, await mediaMap(db, [m.poster_media_id, m.backdrop_media_id, m.og_image_id]));
      availability = await previewAvailability(db, m.id);
    }
  }
  // Ticked mood tags, published moods only (the public page shows those).
  const tagged = must(await db.from("post_moods").select("moods(slug, name, status, sort_order)").eq("post_id", id), "mood tags") ?? [];
  const moods = tagged
    .map((r) => r.moods as unknown as { slug: string; name: string; status: string; sort_order: number } | null)
    .filter((m): m is NonNullable<typeof m> => m?.status === "published")
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(({ slug, name }) => ({ slug, name }));
  return { post, sources, movies, people, primary, availability, corrections: [], related: [], moods };
}

async function previewAvailability(db: Db, movieId: string): Promise<Availability[]> {
  const rows = must(
    await db
      .from("availability")
      .select("movie_id, type, region, title_url, verified_on, platforms(name, slug, website_domain, logo_media_id), sources(url, publisher)")
      .eq("movie_id", movieId)
      .eq("is_live", true),
    "where to watch",
  ) ?? [];
  const media = await mediaMap(db, rows.map((r) => (r.platforms as unknown as { logo_media_id: string | null } | null)?.logo_media_id));
  return rows.map((r) => {
    const pl = r.platforms as unknown as { name: string; slug: string; website_domain: string | null; logo_media_id: string | null } | null;
    const s = r.sources as unknown as { url: string; publisher: string } | null;
    return {
      movie_id: r.movie_id,
      type: r.type,
      region: r.region,
      title_url: r.title_url,
      verified_on: r.verified_on,
      platform_name: pl?.name ?? null,
      platform_slug: pl?.slug ?? null,
      platform_domain: pl?.website_domain ?? null,
      platform_logo: media(pl?.logo_media_id),
      source_url: s?.url ?? null,
      source_publisher: s?.publisher ?? null,
    };
  });
}

export async function previewMovie(token: string): Promise<MoviePage | null> {
  const db = serviceDb();
  const id = await checkToken(db, "movie", token);
  if (!id) return null;
  const m = must(await db.from("movies").select("*").eq("id", id).maybeSingle(), "the draft movie");
  if (!m) return null;
  const movie = toMovie(m, await mediaMap(db, [m.poster_media_id, m.backdrop_media_id, m.og_image_id]));
  const [srcRes, crRes] = await Promise.all([
    db.from("movie_sources").select("field, claim, checked_on, position, sources(url, publisher, source_type)").eq("movie_id", id).order("position"),
    db.from("movie_credits").select("person_id, role, character_name, billing_order, people(name, slug, status)").eq("movie_id", id).order("billing_order"),
  ]);
  const src = must(srcRes, "sources");
  const cr = must(crRes, "credits");
  const credits: Credit[] = (cr ?? []).map((c) => {
    const pe = c.people as unknown as { name: string; slug: string; status: string };
    return {
      movie_id: id,
      movie_slug: m.slug,
      movie_title: m.title,
      year: m.year,
      kind: m.kind,
      release_date_india: m.release_date_india,
      release_status: m.release_status,
      person_id: c.person_id,
      person_name: pe.name,
      person_slug: pe.status === "published" ? pe.slug : null,
      role: c.role,
      character_name: c.character_name,
      billing_order: c.billing_order,
    };
  });
  return {
    movie,
    sources: (src ?? []).map((s) => ({ field: s.field, claim: s.claim, checked_on: s.checked_on, position: s.position, ...(s.sources as unknown as { url: string; publisher: string; source_type: string }) })),
    credits,
    availability: await previewAvailability(db, id),
    posts: [],
    corrections: [],
    boxOffice: [],
    reviews: [],
    ott: [],
    moods: [],
    songs: [],
  };
}

export async function previewPerson(token: string): Promise<PersonPage | null> {
  const db = serviceDb();
  const id = await checkToken(db, "person", token);
  if (!id) return null;
  const p = must(await db.from("people").select("*").eq("id", id).maybeSingle(), "the draft person");
  if (!p) return null;
  const media = await mediaMap(db, [p.image_media_id, p.og_image_id]);
  const person: Person = { ...(p as unknown as Person), image: media(p.image_media_id), og_image: media(p.og_image_id ?? p.image_media_id) };
  const cr = must(
    await db
      .from("movie_credits")
      .select("movie_id, role, character_name, billing_order, movies!inner(slug, title, year, kind, release_date_india, release_status, status)")
      .eq("person_id", id)
      .eq("movies.status", "published"),
    "credits",
  );
  const credits: Credit[] = (cr ?? []).map((c) => {
    const mv = c.movies as unknown as { slug: string; title: string; year: number; kind: string; release_date_india: string | null; release_status: string };
    return {
      movie_id: c.movie_id,
      movie_slug: mv.slug,
      movie_title: mv.title,
      year: mv.year,
      kind: mv.kind,
      release_date_india: mv.release_date_india,
      release_status: mv.release_status,
      person_id: id,
      person_name: p.name,
      person_slug: p.slug,
      role: c.role,
      character_name: c.character_name,
      billing_order: c.billing_order,
    };
  });
  return { person, credits, posts: [] as PostCardData[] };
}

export type EditionPreview = { kind: "ott_week"; week: OttWeek } | { kind: "songs_week"; songs: SongsWeek } | { kind: "releases_month"; data: ReleaseMonth };

/**
 * A draft weekly or monthly edition laid over the live rows for its period:
 * the rows are what readers see today, the title, intro and picks are the draft's.
 */
export async function previewEdition(token: string): Promise<EditionPreview | null> {
  const db = serviceDb();
  const id = await checkToken(db, "edition", token);
  if (!id) return null;
  const e = must(await db.from("editions").select("*").eq("id", id).maybeSingle(), "the draft edition");
  if (!e) return null;
  const media = await mediaMap(db, [e.og_image_id]);
  const edition: Edition = {
    id: e.id,
    edition_type: e.edition_type,
    period_start: e.period_start,
    title: e.title,
    slug: e.slug,
    intro_md: e.intro_md,
    published_at: e.published_at,
    updated_at: e.updated_at,
    seo_title: e.seo_title,
    meta_description: e.meta_description,
    canonical_url: e.canonical_url,
    noindex: e.noindex,
    og_image: media(e.og_image_id),
  };
  if (e.edition_type === "ott_week") {
    const live = await getOttWeek(e.period_start);
    const items = must(await db.from("edition_items").select("edition_id, ott_release_id, song_id, movie_id, position, note").eq("edition_id", id).order("position"), "top picks") as EditionItem[];
    const picks = items.flatMap((i) => {
      const release = live.rows.find((r) => r.id === i.ott_release_id);
      return release ? [{ ...i, release }] : [];
    });
    return { kind: "ott_week", week: { ...live, edition, picks } };
  }
  if (e.edition_type === "songs_week") {
    const live = await getSongsWeek(e.period_start);
    const items = must(await db.from("edition_items").select("edition_id, ott_release_id, song_id, movie_id, position, note").eq("edition_id", id).order("position"), "top picks") as EditionItem[];
    const songs = new Map(live.charts.flatMap((c) => c.rows.map((r) => [r.song.id, r.song] as [string, Song])));
    const picks = items.flatMap((i) => (i.song_id && songs.has(i.song_id) ? [{ ...i, song: songs.get(i.song_id)! }] : []));
    return { kind: "songs_week", songs: { ...live, edition, picks } };
  }
  if (e.edition_type === "releases_month") {
    const live = await getReleaseMonth(String(e.period_start).slice(0, 7));
    return { kind: "releases_month", data: { ...live, edition } };
  }
  return null;
}

/**
 * A draft mood (or a published one with unsaved-to-live picks): every pick that
 * would show once the mood and its rows are live, i.e. live picks of published
 * movies. Pending picks stay out, as they would on the public page.
 */
export async function previewMood(token: string): Promise<MoodPage | null> {
  const db = serviceDb();
  const id = await checkToken(db, "mood", token);
  if (!id) return null;
  const mo = must(await db.from("moods").select("*").eq("id", id).maybeSingle(), "the draft mood");
  if (!mo) return null;
  const rows =
    must(
      await db
        .from("mood_items")
        .select("id, mood_id, position, blurb, is_sponsored, sponsor_name, movies!inner(id, slug, title, year, kind, industry, original_language, languages, genres, runtime_minutes, certificate, poster_media_id, status)")
        .eq("mood_id", id)
        .eq("is_live", true)
        .eq("movies.status", "published")
        .order("position"),
      "mood picks",
    ) ?? [];
  type M = { id: string; slug: string; title: string; year: number; kind: string; industry: string; original_language: string | null; languages: string[]; genres: string[]; runtime_minutes: number | null; certificate: string | null; poster_media_id: string | null };
  const media = await mediaMap(db, [mo.og_image_id, ...rows.map((r) => (r.movies as unknown as M).poster_media_id)]);
  const items: MoodItem[] = rows.map((r) => {
    const m = r.movies as unknown as M;
    return {
      id: r.id,
      mood_id: r.mood_id,
      position: r.position,
      blurb: r.blurb,
      is_sponsored: r.is_sponsored,
      sponsor_name: r.sponsor_name,
      movie_id: m.id,
      movie_slug: m.slug,
      movie_title: m.title,
      year: m.year,
      kind: m.kind,
      industry: m.industry,
      original_language: m.original_language,
      languages: m.languages,
      genres: m.genres,
      runtime_minutes: m.runtime_minutes,
      certificate: m.certificate,
      poster: media(m.poster_media_id),
    };
  });
  const mood: Mood = {
    id: mo.id,
    slug: mo.slug,
    name: mo.name,
    tagline: mo.tagline,
    sort_order: mo.sort_order,
    intro_md: mo.intro_md,
    published_at: mo.published_at,
    updated_at: mo.updated_at,
    seo_title: mo.seo_title,
    meta_description: mo.meta_description,
    canonical_url: mo.canonical_url,
    noindex: mo.noindex,
    og_image: media(mo.og_image_id),
  };
  const availability = (await Promise.all(items.map((i) => previewAvailability(db, i.movie_id)))).flat();
  const index = await getMoodIndex();
  const platforms: MoodPage["platforms"] = {};
  for (const a of availability) {
    if (!a.platform_slug || a.type === "theatre" || a.region !== "IN") continue;
    const list = (platforms[a.movie_id] ??= []);
    if (!list.some((p) => p.slug === a.platform_slug)) list.push({ slug: a.platform_slug, name: a.platform_name ?? a.platform_slug });
  }
  return { mood, items, availability, platforms, others: index.moods.filter((m) => m.id !== id), posts: [] };
}
