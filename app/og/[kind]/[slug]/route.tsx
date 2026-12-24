import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import { getPostPage } from "@/lib/site/queries/posts";
import { getMoviePage } from "@/lib/site/queries/movies";
import { getSettings } from "@/lib/site/queries/settings";
import { tags } from "@/lib/site/tags";

// Branded title card used when a post or movie has no image of its own
// (public prd 13.7). 1200×630, brand colours, no photos.

export function generateStaticParams() {
  return [{ kind: "post", slug: "welcome" }];
}

async function card(kind: string, slug: string): Promise<{ title: string; label: string; site: string } | null> {
  "use cache";
  cacheLife("days");
  const s = await getSettings();
  if (kind === "post") {
    cacheTag(tags.post(slug));
    const d = await getPostPage(slug);
    return d ? { title: d.post.title, label: d.post.category_name, site: s.site_name } : null;
  }
  if (kind === "movie") {
    cacheTag(tags.movie(slug));
    const d = await getMoviePage(slug);
    return d ? { title: `${d.movie.title} (${d.movie.year})`, label: d.movie.kind === "series" ? "Series" : "Movie", site: s.site_name } : null;
  }
  return null;
}

export async function GET(_req: Request, { params }: RouteContext<"/og/[kind]/[slug]">) {
  const { kind, slug } = await params;
  const c = await card(kind, slug);
  if (!c) notFound();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          color: "#f4efe6",
          background: "radial-gradient(circle at 8% 0%, #ffc83d 0%, rgba(255,200,61,0) 45%), linear-gradient(135deg, #2a2018 0%, #14120f 100%)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>
          {c.site}
          <span style={{ color: "#ff6b5e" }}>.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: "#ffd36b", textTransform: "uppercase", letterSpacing: 2 }}>{c.label}</div>
          <div style={{ display: "flex", marginTop: 16, fontSize: c.title.length > 60 ? 58 : 70, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{c.title}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
