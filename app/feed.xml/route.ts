import { cacheLife, cacheTag } from "next/cache";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import { postsForFeeds } from "@/lib/site/queries/posts";
import { getSettings } from "@/lib/site/queries/settings";
import { tags } from "@/lib/site/tags";
import { xmlEscape, xmlResponse } from "@/lib/site/xml";

/** RSS 2.0 of the latest 50 posts (public prd 13.3). */
async function feed(): Promise<string> {
  "use cache";
  cacheTag(tags.postsList, tags.sitemap);
  cacheLife("hours");
  const [posts, s] = await Promise.all([postsForFeeds({ limit: 50 }), getSettings()]);
  const items = posts
    .map(
      (p) => `    <item>
      <title>${xmlEscape(p.title)}</title>
      <link>${xmlEscape(absoluteUrl(paths.post(p.slug)))}</link>
      <guid isPermaLink="false">${p.id}</guid>
      ${p.published_at ? `<pubDate>${new Date(p.published_at).toUTCString()}</pubDate>` : ""}
      ${p.answer_line || p.excerpt ? `<description>${xmlEscape(p.answer_line || p.excerpt || "")}</description>` : ""}
      <category>${xmlEscape(p.category_name)}</category>
    </item>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(s.site_name)}</title>
    <link>${xmlEscape(absoluteUrl("/"))}</link>
    <description>${xmlEscape(s.tagline ?? "Entertainment news for Indian viewers")}</description>
    <language>en-in</language>
    <atom:link href="${xmlEscape(absoluteUrl("/feed.xml"))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export async function GET() {
  return xmlResponse(await feed(), "application/rss+xml");
}
