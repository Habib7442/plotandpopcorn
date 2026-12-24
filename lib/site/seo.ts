import type { Metadata } from "next";
import { absoluteUrl, IS_PRODUCTION } from "./env";
import type { Media } from "./types";

const MAX_TITLE = 60;

/** The site name is appended only when the whole title fits in 60 characters (public prd 13.1). */
export function pageTitle(title: string, siteName: string): string {
  const full = `${title} | ${siteName}`;
  if (full.length <= MAX_TITLE) return full;
  return title.length <= MAX_TITLE ? title : `${title.slice(0, MAX_TITLE - 1).trimEnd()}…`;
}

/** 50 to 160 characters, never empty. */
export function description(text: string | null | undefined, fallback: string): string {
  const t = (text ?? "").replace(/\s+/g, " ").replace(/[*_#>`[\]]/g, "").trim() || fallback;
  return t.length <= 160 ? t : `${t.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

export function buildMetadata(o: {
  title: string;
  description: string;
  path: string;
  canonical?: string | null;
  noindex?: boolean;
  ogType?: "website" | "article" | "video.movie";
  image?: Media;
  /** Generated title card path, used when there's no image. */
  fallbackImage?: string;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  section?: string;
}): Metadata {
  const url = o.canonical?.startsWith("https://") ? o.canonical : absoluteUrl(o.path);
  const images = o.image
    ? [{ url: o.image.url, width: o.image.width, height: o.image.height, alt: o.image.alt }]
    : o.fallbackImage
      ? [{ url: absoluteUrl(o.fallbackImage), width: 1200, height: 630, alt: o.title }]
      : [DEFAULT_OG_IMAGE];
  const index = IS_PRODUCTION && !o.noindex;
  return {
    title: o.title,
    description: o.description,
    // Repeats the layout's feed link: a page's `alternates` replaces the layout's whole block.
    alternates: { canonical: url, types: { "application/rss+xml": [{ url: "/feed.xml", title: "PlotandPopcorn news" }] } },
    robots: index
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } }
      : { index: false, follow: true },
    openGraph: {
      title: o.title,
      description: o.description,
      url,
      type: o.ogType === "video.movie" ? "video.movie" : (o.ogType ?? "website"),
      locale: "en_IN",
      images,
      ...(o.ogType === "article"
        ? { publishedTime: o.publishedTime ?? undefined, modifiedTime: o.modifiedTime ?? undefined, section: o.section }
        : {}),
    },
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: images.map((i) => i.url) },
  };
}

/** The site-wide share image (public/og_image.jpg), for pages with no image of their own. */
export const DEFAULT_OG_IMAGE = { url: absoluteUrl("/og_image.jpg"), width: 1200, height: 630, alt: "PlotandPopcorn: what to watch tonight" };

export const NOT_FOUND_METADATA: Metadata = { title: "Page not found", robots: { index: false, follow: true } };
