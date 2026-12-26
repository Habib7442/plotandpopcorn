import { NextResponse, type NextRequest } from "next/server";

// Runs before pages (public prd 7.4, 7.5):
//  1. Preview links (/news/x?preview=TOKEN) are rewritten to /preview/post/x
//     with no-store and noindex headers, so public pages stay static.
//  2. Rows in the redirects table answer with a real 301, or a real 410 for
//     removed pages (Next.js pages can't send 410 themselves).

const PREVIEW_PREFIX: Record<string, string> = { news: "post", movie: "movie", people: "person", mood: "mood" };

type Rule = { to: string | null; code: number };
let rules: Map<string, Rule> | null = null;
let loadedAt = 0;
let loading: Promise<void> | null = null;
const TTL = 60_000;

/** Redirect rules from site.redirects (anon key), kept in memory for a minute. */
async function loadRules(): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return;
  try {
    const res = await fetch(`${url}/rest/v1/redirects?select=from_path,to_path,code&limit=10000`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Accept-Profile": "site" },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = (await res.json()) as { from_path: string; to_path: string | null; code: number }[];
    rules = new Map(rows.map((r) => [r.from_path, { to: r.to_path, code: r.code }]));
    loadedAt = Date.now();
  } catch (e) {
    // Fail open: pages still work; try again on the next request after a short pause.
    console.error("[proxy] couldn't load redirects:", e);
    loadedAt = Date.now() - TTL + 10_000;
  }
}

async function rule(path: string): Promise<Rule | undefined> {
  if (Date.now() - loadedAt > TTL) {
    loading ??= loadRules().finally(() => {
      loading = null;
    });
    // Wait only for the first load; later refreshes happen in the background.
    if (!rules) await loading;
  }
  return rules?.get(path);
}

const GONE_HTML = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>This page was removed</title>
<style>body{font-family:system-ui,sans-serif;max-width:36rem;margin:15vh auto;padding:0 1rem;text-align:center;color:#1c1915;background:#fbf8f2}a{color:#8a4b00}@media(prefers-color-scheme:dark){body{color:#f4efe6;background:#14120f}a{color:#ffd36b}}</style></head>
<body><h1>This page was removed.</h1><p>It's no longer on the site.</p><p><a href="/">Go to the home page</a> · <a href="/news">Latest news</a></p></body></html>`;

function previewRewrite(url: URL) {
  const res = NextResponse.rewrite(url);
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  const token = searchParams.get("preview");
  if (token !== null) {
    const m = /^\/(news|movie|people|mood)\/([a-z0-9-]+)$/.exec(pathname);
    if (m) {
      const url = request.nextUrl.clone();
      url.pathname = `/preview/${PREVIEW_PREFIX[m[1]]}/${m[2]}`;
      url.search = `?token=${encodeURIComponent(token)}`;
      return previewRewrite(url);
    }
    // Weekly and monthly editions: /ott/week/{friday}, /songs/week/{monday}, /releases/{month-yyyy}.
    const ed = /^\/(?:(?:ott|songs)\/week\/(\d{4}-\d{2}-\d{2})|releases\/([a-z]+-\d{4}))$/.exec(pathname);
    if (ed) {
      const url = request.nextUrl.clone();
      url.pathname = `/preview/edition/${ed[1] ?? ed[2]}`;
      url.search = `?token=${encodeURIComponent(token)}`;
      return previewRewrite(url);
    }
  }

  // The preview route is only reachable through a preview link.
  if (pathname.startsWith("/preview/")) return new NextResponse(null, { status: 404 });

  const r = await rule(pathname.replace(/\/+$/, "") || "/");
  if (r?.code === 301 && r.to) {
    const url = request.nextUrl.clone();
    url.pathname = r.to;
    url.search = "";
    return NextResponse.redirect(url, 301);
  }
  if (r?.code === 410) {
    return new NextResponse(GONE_HTML, { status: 410, headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } });
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: not assets, images, API routes, feeds or sitemaps.
  matcher: ["/((?!_next/|api/|og/|favicons/|favicon\\.ico|robots\\.txt|sitemap\\.xml|sitemaps/|news-sitemap\\.xml|feed\\.xml|.*\\.(?:png|jpg|jpeg|webp|svg|ico|txt|xml|webmanifest)$).*)"],
};
