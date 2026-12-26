import { parseMonthSlug } from "./week";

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
  trackersList: "trackers:list",
  tracker: (slug: string) => `tracker:${slug}`,
  roundupsList: "roundups:list",
  roundup: (slug: string) => `roundup:${slug}`,
  ottCurrent: "ott:current",
  ottWeek: (friday: string) => `ott:week:${friday}`,
  releasesCurrent: "releases:current",
  releases: (month: string) => `releases:${month}`,
  moods: "moods",
  mood: (slug: string) => `mood:${slug}`,
  songsCurrent: "songs:current",
  songsWeek: (monday: string) => `songs:week:${monday}`,
  platforms: "platforms",
  platform: (slug: string) => `platform:${slug}`,
};

const TAG_RE =
  /^(settings|home|posts:list|movies:list|corrections|redirects|sitemap|ig|trackers:list|roundups:list|ott:current|releases:current|moods|songs:current|platforms|(?:ott|songs):week:\d{4}-\d{2}-\d{2}|releases:\d{4}-\d{2}|(post|category|movie|person|tracker|roundup|mood|edition|platform):[a-z0-9-]{1,80})$/;

/** Only known tag patterns are accepted from /api/revalidate (public prd 21.1). */
export const isKnownTag = (tag: string) => TAG_RE.test(tag);

/**
 * The admin's revalidation queue sends public paths (admin prd 12.6). Map each
 * path to the tags of every cached read that depends on it.
 */
export function tagsForPath(path: string): string[] {
  let m: RegExpExecArray | null;
  if (path === "/") return [tags.home, tags.postsList, tags.moviesList, tags.ig];
  if (path === "/ig") return [tags.ig];
  if (path === "/corrections") return [tags.corrections];
  if (path === "/sitemap.xml" || path === "/news-sitemap.xml") return [tags.sitemap, tags.postsList];
  if ((m = /^\/news\/([a-z0-9-]+)$/.exec(path))) return [tags.post(m[1]), tags.postsList, tags.home, tags.sitemap, tags.corrections, tags.redirects];
  if ((m = /^\/movie\/([a-z0-9-]+)$/.exec(path))) return [tags.movie(m[1]), tags.tracker(m[1]), tags.roundup(m[1]), tags.moviesList, tags.home, tags.sitemap, tags.corrections, tags.redirects];
  if ((m = /^\/people\/([a-z0-9-]+)$/.exec(path))) return [tags.person(m[1]), tags.sitemap, tags.redirects];
  // Release coverage (public prd 14.2). Home sections carry these tags too.
  if (path === "/box-office") return [tags.trackersList, tags.home];
  if ((m = /^\/box-office\/([a-z0-9-]+)$/.exec(path))) return [tags.tracker(m[1]), tags.trackersList, tags.movie(m[1]), tags.home, tags.sitemap, tags.corrections];
  if (path === "/reviews") return [tags.roundupsList, tags.home];
  if ((m = /^\/reviews\/([a-z0-9-]+)$/.exec(path))) return [tags.roundup(m[1]), tags.roundupsList, tags.movie(m[1]), tags.home, tags.sitemap, tags.corrections];
  if (path === "/ott/this-week") return [tags.ottCurrent, tags.home, tags.platforms];
  if ((m = /^\/ott\/week\/(\d{4}-\d{2}-\d{2})$/.exec(path))) return [tags.ottWeek(m[1]), tags.ottCurrent, tags.sitemap];
  // Platform pages (/ott/{slug}): name and logo changes; their rows also carry ott:current and movies:list.
  if ((m = /^\/ott\/([a-z0-9-]+)$/.exec(path))) return [tags.platform(m[1]), tags.platforms, tags.sitemap];
  if (path === "/releases") return [tags.releasesCurrent, tags.home];
  if ((m = /^\/releases\/([a-z]+-\d{4})$/.exec(path))) {
    const month = parseMonthSlug(m[1]);
    return month ? [tags.releases(month), tags.releasesCurrent, tags.sitemap] : [];
  }
  // Discovery (public prd 9.11, 9.12, 9.14). Movie and post pages show mood chips, so they carry "moods" too.
  if (path === "/mood") return [tags.moods, tags.home, tags.ig];
  if ((m = /^\/mood\/([a-z0-9-]+)$/.exec(path))) return [tags.mood(m[1]), tags.moods, tags.home, tags.ig, tags.sitemap, tags.redirects];
  if (path === "/songs/this-week") return [tags.songsCurrent, tags.home, tags.ig];
  if ((m = /^\/songs\/week\/(\d{4}-\d{2}-\d{2})$/.exec(path))) return [tags.songsWeek(m[1]), tags.songsCurrent, tags.sitemap];
  return [];
}
