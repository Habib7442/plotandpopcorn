export const SITEMAP_TYPES = ["posts", "movies", "people", "trackers", "reviews", "moods", "editions", "pages"] as const;
export type SitemapType = (typeof SITEMAP_TYPES)[number];
