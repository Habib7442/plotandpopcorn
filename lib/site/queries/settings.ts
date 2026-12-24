import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { must, siteDb } from "../client";
import { tags } from "../tags";
import type { Category, Settings } from "../types";

const FALLBACK: Settings = {
  site_name: "PlotandPopcorn",
  tagline: "What to watch tonight, sorted by mood",
  site_url: null,
  default_author_name: "PlotandPopcorn Desk",
  default_ai_note: "Written with AI help, checked by PlotandPopcorn",
  enabled_languages: ["en"],
  embed_allowlist: ["youtube.com", "youtu.be", "instagram.com", "x.com", "twitter.com", "open.spotify.com"],
  takedown_email: null,
  social_links: { instagram: "https://www.instagram.com/plotandpopcorn.official/" },
};

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag(tags.settings);
  cacheLife("days");
  const row = must(await siteDb().from("settings").select("*").maybeSingle(), "site settings") as Settings | null;
  if (!row) return FALLBACK;
  return {
    ...row,
    tagline: row.tagline || FALLBACK.tagline,
    social_links: { ...FALLBACK.social_links, ...(row.social_links ?? {}) },
  };
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(tags.settings, tags.postsList);
  cacheLife("days");
  return must(await siteDb().from("categories").select("*").order("sort_order").order("name"), "categories") as Category[];
}
