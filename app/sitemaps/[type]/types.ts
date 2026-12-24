export const SITEMAP_TYPES = ["posts", "movies", "people", "pages"] as const;
export type SitemapType = (typeof SITEMAP_TYPES)[number];
