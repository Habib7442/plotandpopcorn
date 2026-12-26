export const SITEMAP_TYPES = ["posts", "movies", "people", "trackers", "reviews", "editions", "pages"] as const;
export type SitemapType = (typeof SITEMAP_TYPES)[number];
