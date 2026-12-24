import { cacheLife, cacheTag } from "next/cache";
import { absoluteUrl } from "@/lib/site/env";
import { TRUST_PAGES } from "@/lib/site/content";
import { paths } from "@/lib/site/paths";
import { postsForFeeds } from "@/lib/site/queries/posts";
import { moviesForSitemap } from "@/lib/site/queries/movies";
import { peopleForSitemap, personIndexable } from "@/lib/site/queries/people";
import { getCategories } from "@/lib/site/queries/settings";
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
  const [cats, posts] = await Promise.all([getCategories(), postsForFeeds({ limit: 1 })]);
  return urlset([
    { loc: absoluteUrl("/"), lastmod: posts[0]?.published_at },
    { loc: absoluteUrl(paths.news()) },
    { loc: absoluteUrl(paths.movies()) },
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
