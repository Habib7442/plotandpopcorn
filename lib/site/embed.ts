// Embeds from allowlisted official URLs (public prd 12, admin prd 5.2).

export type Embed =
  | { kind: "youtube"; id: string; url: string }
  | { kind: "instagram"; src: string; url: string }
  | { kind: "x"; src: string; url: string }
  | { kind: "spotify"; src: string; url: string; height: number };

export function hostAllowed(url: string, allowlist: string[]): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return allowlist.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export function youtubeId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "music.youtube.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else id = /^\/(?:embed|shorts|live|v)\/([^/?#]+)/.exec(u.pathname)?.[1] ?? null;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

/** The embed for an allowlisted URL, or null (then it renders as a plain link). */
export function parseEmbed(url: string, allowlist: string[]): Embed | null {
  if (!/^https:\/\//.test(url) || !hostAllowed(url, allowlist)) return null;
  const u = new URL(url);
  const host = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, "");
  const yt = youtubeId(url);
  if (yt) return { kind: "youtube", id: yt, url };
  if (host === "instagram.com") {
    const m = /^\/(p|reel|tv)\/([A-Za-z0-9_-]+)/.exec(u.pathname);
    if (m) return { kind: "instagram", src: `https://www.instagram.com/${m[1]}/${m[2]}/embed`, url };
  }
  if (host === "x.com" || host === "twitter.com") {
    const m = /\/status\/(\d{5,25})/.exec(u.pathname);
    if (m) return { kind: "x", src: `https://platform.twitter.com/embed/Tweet.html?id=${m[1]}&dnt=true`, url };
  }
  if (host === "open.spotify.com") {
    const m = /^\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/.exec(u.pathname);
    if (m) return { kind: "spotify", src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, url, height: m[1] === "track" || m[1] === "episode" ? 152 : 352 };
  }
  return null;
}
