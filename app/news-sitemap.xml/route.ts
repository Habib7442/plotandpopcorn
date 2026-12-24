import { cacheLife, cacheTag } from "next/cache";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import { postsForFeeds } from "@/lib/site/queries/posts";
import { getSettings } from "@/lib/site/queries/settings";
import { tags } from "@/lib/site/tags";
import { xmlEscape, xmlResponse } from "@/lib/site/xml";

/** Google News sitemap: posts published in the last 48 hours (public prd 13.3). */
async function newsSitemap(): Promise<string> {
  "use cache";
  cacheTag(tags.sitemap, tags.postsList);
  cacheLife("minutes");
  const since = new Date(Date.now() - 48 * 3600_000).toISOString();
  const [posts, s] = await Promise.all([postsForFeeds({ since, limit: 1000 }), getSettings()]);
  const items = posts
    .filter((p) => !p.noindex && p.published_at)
    .map(
      (p) => `  <url>
    <loc>${xmlEscape(absoluteUrl(paths.post(p.slug)))}</loc>
    <news:news>
      <news:publication><news:name>${xmlEscape(s.site_name)}</news:name><news:language>${xmlEscape(p.language || "en")}</news:language></news:publication>
      <news:publication_date>${new Date(p.published_at!).toISOString()}</news:publication_date>
      <news:title>${xmlEscape(p.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items}
</urlset>
`;
}

export async function GET() {
  return xmlResponse(await newsSitemap());
}
