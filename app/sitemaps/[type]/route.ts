import { cacheLife, cacheTag } from "next/cache";
import { absoluteUrl } from "@/lib/site/env";
import { TRUST_PAGES } from "@/lib/site/content";
import { paths } from "@/lib/site/paths";
import { postsForFeeds } from "@/lib/site/queries/posts";
import { moviesForSitemap } from "@/lib/site/queries/movies";
import { peopleForSitemap, personIndexable } from "@/lib/site/queries/people";
import { getCategories } from "@/lib/site/queries/settings";
import { editionsForSitemap, listRoundups, listTrackers } from "@/lib/site/queries/release";
import { moodsForSitemap } from "@/lib/site/queries/discovery";
import { getPlatformPage, listPlatforms, platformPageEmpty } from "@/lib/site/queries/platforms";
import { todayIST } from "@/lib/site/ist";
import { monthsBetween, weekStart } from "@/lib/site/week";
import { tags } from "@/lib/site/tags";
import { urlset, xmlResponse } from "@/lib/site/xml";
import { SITEMAP_TYPES, type SitemapType } from "./types";

export function generateStaticParams() {
  return SITEMAP_TYPES.map((type) => ({ type: `${type}.xml` }));
}

/** Only indexable URLs: published, not noindex, no custom canonical elsewhere (public prd 13.3). */
async function sitemapXml(type: SitemapType): Promise<string> {
  "use cache";
  cacheTag(tags.sitemap);
  cacheLife("hours");
  const own = (canonical: string | null, path: string) => !canonical || canonical === absoluteUrl(path);
  if (type === "posts") {
    const posts = await postsForFeeds();
    return urlset(posts.filter((p) => !p.noindex && own(p.canonical_url, paths.post(p.slug))).map((p) => ({ loc: absoluteUrl(paths.post(p.slug)), lastmod: p.modified_at ?? p.published_at })));
  }
  if (type === "movies") {
    const movies = await moviesForSitemap();
    return urlset(movies.filter((m) => !m.noindex && own(m.canonical_url, paths.movie(m.slug))).map((m) => ({ loc: absoluteUrl(paths.movie(m.slug)), lastmod: m.modified_at })));
  }
  if (type === "people") {
    const people = await peopleForSitemap();
    return urlset(
      people
        .filter((p) => personIndexable(p) && own(p.person.canonical_url, paths.person(p.person.slug)))
        .map((p) => ({ loc: absoluteUrl(paths.person(p.person.slug)), lastmod: p.person.published_at })),
    );
  }
  if (type === "trackers") {
    // Only trackers with at least one live figure are indexable (public prd 9.7).
    const trackers = await listTrackers();
    return urlset(trackers.filter((t) => t.lastDate).map((t) => ({ loc: absoluteUrl(paths.tracker(t.movie.slug)), lastmod: t.movie.tracker_updated_at })));
  }
  if (type === "reviews") {
    const roundups = await listRoundups();
    return urlset(roundups.filter((r) => r.reviewCount > 0).map((r) => ({ loc: absoluteUrl(paths.roundup(r.movie.slug)), lastmod: r.movie.roundup_updated_at })));
  }
  if (type === "moods") {
    // A mood with no visible picks says "being updated" and is noindex (public prd 9.12).
    const moods = await moodsForSitemap();
    return urlset(moods.filter((m) => m.items > 0 && !m.noindex && own(m.canonical_url, paths.mood(m.slug))).map((m) => ({ loc: absoluteUrl(paths.mood(m.slug)), lastmod: m.updated_at })));
  }
  if (type === "editions") {
    // Published editions only (the view hides the rest); months outside the calendar's range 404.
    const month = todayIST().slice(0, 7);
    const editions = await editionsForSitemap();
    return urlset(
      editions
        .map((e) => ({
          e,
          path:
            e.edition_type === "ott_week" ? paths.ottWeek(e.period_start) : e.edition_type === "songs_week" ? paths.songsWeek(e.period_start) : paths.releasesMonth(e.period_start.slice(0, 7)),
        }))
        .filter(({ e, path }) => !e.noindex && own(e.canonical_url, path) && (e.edition_type !== "releases_month" || Math.abs(monthsBetween(month, e.period_start.slice(0, 7))) <= 12))
        .map(({ e, path }) => ({ loc: absoluteUrl(path), lastmod: e.updated_at })),
    );
  }
  const today = todayIST();
  const [cats, posts, platforms] = await Promise.all([getCategories(), postsForFeeds({ limit: 1 }), listPlatforms()]);
  // Platform pages with something on them (empty ones are noindex).
  const platformPages = (await Promise.all(platforms.map((p) => getPlatformPage(p.slug, weekStart(today), today)))).filter((d): d is NonNullable<typeof d> => d !== null && !platformPageEmpty(d));
  return urlset([
    { loc: absoluteUrl("/"), lastmod: posts[0]?.published_at },
    { loc: absoluteUrl(paths.news()) },
    { loc: absoluteUrl(paths.movies()) },
    { loc: absoluteUrl(paths.boxOffice()) },
    { loc: absoluteUrl(paths.reviews()) },
    { loc: absoluteUrl(paths.ottThisWeek()) },
    { loc: absoluteUrl(paths.moods()) },
    { loc: absoluteUrl(paths.songsThisWeek()) },
    { loc: absoluteUrl(paths.corrections()) },
    ...platformPages.map((d) => ({ loc: absoluteUrl(paths.platform(d.platform.slug)) })),
    ...cats.map((c) => ({ loc: absoluteUrl(paths.category(c.slug)) })),
    ...TRUST_PAGES.map((p) => ({ loc: absoluteUrl(paths.page(p)) })),
  ]);
}

export async function GET(_req: Request, { params }: RouteContext<"/sitemaps/[type]">) {
  const { type } = await params;
  const name = type.replace(/\.xml$/, "") as SitemapType;
  if (!type.endsWith(".xml") || !SITEMAP_TYPES.includes(name)) return new Response("Not found", { status: 404 });
  return xmlResponse(await sitemapXml(name));
}
