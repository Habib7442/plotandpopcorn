import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { tags } from "./tags";
import type { Settings } from "./types";

export const TRUST_PAGES = ["about", "editorial-policy", "ai-policy", "contact", "privacy", "terms", "disclaimer"] as const;
export type TrustPage = { slug: string; title: string; description: string; updated: string; body: string };

/** Trust and legal pages (public prd 9.18): Markdown files with simple front matter. */
export async function getTrustPage(slug: string, settings: Settings): Promise<TrustPage | null> {
  "use cache";
  cacheTag(tags.settings);
  cacheLife("days");
  if (!(TRUST_PAGES as readonly string[]).includes(slug)) return null;
  const raw = await readFile(path.join(process.cwd(), "content", "pages", `${slug}.md`), "utf8");
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!m) return null;
  const meta = Object.fromEntries(
    m[1].split(/\r?\n/).map((line) => {
      const i = line.indexOf(":");
      return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
  );
  const email = settings.takedown_email ?? "";
  const instagram = settings.social_links.instagram ?? "";
  const fill = (s: string) =>
    // Lines that need the Instagram link are dropped when none is set.
    (instagram ? s : s.split(/\r?\n/).filter((line) => !line.includes("{instagram}")).join("\n"))
      .replaceAll("{site_name}", settings.site_name)
      .replaceAll("{email}", email ? `[${email}](mailto:${email})` : "the email address on our Contact page")
      .replaceAll("{ai_note}", settings.default_ai_note)
      .replaceAll("{instagram}", instagram);
  return { slug, title: fill(meta.title ?? slug), description: fill(meta.description ?? ""), updated: meta.updated ?? "", body: fill(m[2]) };
}
