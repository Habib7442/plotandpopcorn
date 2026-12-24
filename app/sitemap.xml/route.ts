import { SITE_URL } from "@/lib/site/env";
import { xmlEscape, xmlResponse } from "@/lib/site/xml";
import { SITEMAP_TYPES } from "../sitemaps/[type]/types";

/** Sitemap index (public prd 13.3). Types for trackers, reviews, moods and editions come with later phases. */
export async function GET() {
  const items = SITEMAP_TYPES.map((t) => `  <sitemap><loc>${xmlEscape(`${SITE_URL}/sitemaps/${t}.xml`)}</loc></sitemap>`).join("\n");
  return xmlResponse(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`);
}
