import Link from "next/link";
import { CERTIFICATE, INDUSTRY, label, LANGUAGE, runtime } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import type { MoviePlatform } from "@/lib/site/queries/discovery";
import type { Availability, Mood, MoodItem } from "@/lib/site/types";
import type { FilterGroup, FilterToggle } from "../release/FilterBar";
import { CoverImage } from "../CoverImage";
import { TitleCard } from "../TitleCard";

/** U, UA and UA 7+ count as family-safe (public prd 9.11: "Family-safe (U / UA)"). */
const FAMILY = new Set(["U", "UA", "UA7"]);

/** data-f-* attributes the mood filters read (public prd 9.11 item 3). */
export function filterData(item: Pick<MoodItem, "movie_id" | "languages" | "runtime_minutes" | "certificate">, platforms: Record<string, MoviePlatform[]>, moods?: string[]) {
  return {
    "data-f-item": "",
    "data-f-language": item.languages.join(" "),
    "data-f-platform": (platforms[item.movie_id] ?? []).map((p) => p.slug).join(" "),
    "data-f-short": item.runtime_minutes && item.runtime_minutes < 120 ? "1" : "0",
    "data-f-family": item.certificate && FAMILY.has(item.certificate) ? "1" : "0",
    ...(moods ? { "data-f-mood": moods.join(" ") } : {}),
  };
}

export function moodFilters(items: MoodItem[], platforms: Record<string, MoviePlatform[]>): { groups: FilterGroup[]; toggles: FilterToggle[] } {
  const langs = [...new Set(items.flatMap((i) => i.languages))].sort((a, b) => label(LANGUAGE, a).localeCompare(label(LANGUAGE, b)));
  const plats = new Map<string, string>();
  for (const i of items) for (const p of platforms[i.movie_id] ?? []) plats.set(p.slug, p.name);
  return {
    groups: [
      { key: "language", label: "Language", options: langs.map((v) => ({ value: v, label: label(LANGUAGE, v) })) },
      { key: "platform", label: "Platform", options: [...plats.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([value, name]) => ({ value, label: name })) },
    ],
    toggles: [
      ...(items.some((i) => i.runtime_minutes && i.runtime_minutes < 120) ? [{ key: "short", label: "Under 2 hours" }] : []),
      ...(items.some((i) => i.certificate && FAMILY.has(i.certificate)) ? [{ key: "family", label: "Family-safe (U / UA)" }] : []),
    ],
  };
}

export function moodHeading(mood: Pick<Mood, "name">): string {
  return `${mood.name} movies to watch tonight`;
}

/** "2023 · Hindi · 2 h 14 min · UA 13+" */
export function itemMeta(i: Pick<MoodItem, "year" | "industry" | "runtime_minutes" | "certificate">): string {
  return [String(i.year), label(INDUSTRY, i.industry), runtime(i.runtime_minutes), i.certificate ? label(CERTIFICATE, i.certificate) : ""].filter(Boolean).join(" · ");
}

/** Compact where to watch for a mood pick (public prd 9.12 item 3). */
export function WatchLine({ rows }: { rows: Availability[] }) {
  const inIndia = rows.filter((r) => r.region === "IN");
  const theatre = inIndia.some((r) => r.type === "theatre");
  const streams = [...new Map(inIndia.filter((r) => r.type !== "theatre" && r.platform_name).map((r) => [r.platform_slug, r])).values()];
  if (!theatre && streams.length === 0) return <p className="text-sm text-muted">Not streaming in India right now</p>;
  return (
    <p className="text-sm">
      <span className="font-semibold">Where to watch:</span>{" "}
      {[...(theatre ? ["In theatres"] : []), ...streams.map((r) => r.platform_name!)].join(", ")}
    </p>
  );
}

export function MoodChips({ moods, title = "Other moods" }: { moods: Pick<Mood, "slug" | "name">[]; title?: string }) {
  if (!moods.length) return null;
  return (
    <nav aria-label={title}>
      <h2 className="text-lg font-bold">{title}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {moods.map((m) => (
          <li key={m.slug}>
            <Link href={paths.mood(m.slug)} className="inline-flex min-h-10 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2">
              {m.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Inline mood links for verdict boxes (public prd 9.3 item 8, 9.5 item 4). */
export function MoodTags({ moods }: { moods: { slug: string; name: string }[] }) {
  if (!moods.length) return null;
  return (
    <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold">Good for:</span>
      {moods.map((m) => (
        <Link key={m.slug} href={paths.mood(m.slug)} className="inline-flex min-h-9 items-center rounded-full border border-border px-3 font-medium hover:bg-surface-2">
          {m.name}
        </Link>
      ))}
    </p>
  );
}

/** A tappable mood tile: name, tagline, 3 small posters, pick count (public prd 9.11 item 2). */
export function MoodTile({ mood, items, featured = false, headingLevel = 3 }: { mood: Mood; items: MoodItem[]; featured?: boolean; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  return (
    <article className={`group relative flex h-full flex-col gap-3 rounded-xl border p-4 ${featured ? "border-accent border-2 bg-surface" : "border-border bg-surface"} hover:bg-surface-2`}>
      <div className="grid grid-cols-3 gap-1.5">
        {items.slice(0, 3).map((i) => (
          <div key={i.id}>{i.poster ? <CoverImage media={i.poster} ratio="2/3" sizes="96px" /> : <TitleCard title={i.movie_title} ratio="2/3" />}</div>
        ))}
      </div>
      <div>
        <H className="font-display text-lg font-bold leading-snug">
          <Link href={paths.mood(mood.slug)} className="after:absolute after:inset-0 group-hover:underline">
            {mood.name}
          </Link>
        </H>
        {mood.tagline && <p className="text-sm text-muted">{mood.tagline}</p>}
        <p className="mt-1 text-sm font-medium">
          {items.length} {items.length === 1 ? "pick" : "picks"}
        </p>
      </div>
    </article>
  );
}
