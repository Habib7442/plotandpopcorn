// Cache tags (public prd 14.2). Data functions tag themselves with these;
// /api/revalidate clears them.

export const tags = {
  settings: "settings",
  home: "home",
  postsList: "posts:list",
  post: (slug: string) => `post:${slug}`,
  category: (slug: string) => `category:${slug}`,
  moviesList: "movies:list",
  movie: (slug: string) => `movie:${slug}`,
  person: (slug: string) => `person:${slug}`,
  corrections: "corrections",
  redirects: "redirects",
  sitemap: "sitemap",
  ig: "ig",
};

const TAG_RE = /^(settings|home|posts:list|movies:list|corrections|redirects|sitemap|ig|(post|category|movie|person|tracker|roundup|mood|edition):[a-z0-9-]{1,80})$/;

/** Only known tag patterns are accepted from /api/revalidate (public prd 21.1). */
export const isKnownTag = (tag: string) => TAG_RE.test(tag);

/**
 * The admin's revalidation queue sends public paths (admin prd 12.6). Map each
 * path to the tags of every cached read that depends on it.
 */
export function tagsForPath(path: string): string[] {
  let m: RegExpExecArray | null;
  if (path === "/") return [tags.home, tags.postsList, tags.moviesList, tags.ig];
  if (path === "/sitemap.xml" || path === "/news-sitemap.xml") return [tags.sitemap, tags.postsList];
  if ((m = /^\/news\/([a-z0-9-]+)$/.exec(path))) return [tags.post(m[1]), tags.postsList, tags.home, tags.sitemap, tags.corrections, tags.redirects];
  if ((m = /^\/movie\/([a-z0-9-]+)$/.exec(path))) return [tags.movie(m[1]), tags.moviesList, tags.home, tags.sitemap, tags.corrections, tags.redirects];
  if ((m = /^\/people\/([a-z0-9-]+)$/.exec(path))) return [tags.person(m[1]), tags.sitemap, tags.redirects];
  return [];
}
