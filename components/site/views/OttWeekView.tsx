import Link from "next/link";
import type { ItemList, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { formatDateTime } from "@/lib/site/ist";
import { KIND, label, LANGUAGE, OTT_TYPE, ottLanguage } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import type { OttWeek } from "@/lib/site/queries/release";
import type { OttRelease, RefMap } from "@/lib/site/types";
import { addDays, dayHeading, weekRangeText } from "@/lib/site/week";
import { Breadcrumbs } from "../Breadcrumbs";
import { CoverImage } from "../CoverImage";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { TitleCard } from "../TitleCard";
import { FilterBar, type FilterGroup } from "../release/FilterBar";

export function ottWeekTitle(week: Pick<OttWeek, "friday" | "edition">, current: boolean): string {
  return week.edition?.title || (current ? `New on OTT this week: ${weekRangeText(week.friday)}` : `New on OTT: ${weekRangeText(week.friday)}`);
}

const langName = (l: string) => LANGUAGE[l] ?? ottLanguage(l);

/** "Confirmed by Netflix" with its source, or the fixed "Expected" line (public prd 9.10). */
export function OttStatus({ r }: { r: Pick<OttRelease, "confirmed" | "platform_name" | "source_url"> }) {
  if (!r.confirmed) return <span className="text-sm font-medium text-muted">Expected, not confirmed by the platform</span>;
  return (
    <span className="text-sm font-medium">
      {r.source_url ? (
        <a href={r.source_url} rel="noopener" className="text-link underline">
          Confirmed by {r.platform_name}
        </a>
      ) : (
        <>Confirmed by {r.platform_name}</>
      )}
    </span>
  );
}

export function OttCard({ r }: { r: OttRelease }) {
  return (
    <li
      data-f-item=""
      data-f-platform={r.platform_slug}
      data-f-language={r.languages.join(" ")}
      data-f-type={r.release_type}
      data-f-confirmed={r.confirmed ? "1" : "0"}
      className="flex gap-3 rounded-xl border border-border bg-surface p-3"
    >
      <div className="w-[72px] shrink-0">
        {r.poster ? <CoverImage media={r.poster} ratio="2/3" sizes="72px" /> : <TitleCard title={r.movie_title} ratio="2/3" />}
      </div>
      <div className="min-w-0 space-y-1">
        <h4 className="font-bold leading-snug">
          <Link href={paths.movie(r.movie_slug)} className="hover:underline">
            {r.movie_title}
          </Link>
          {r.season_number ? <span className="font-normal text-muted"> · Season {r.season_number}</span> : null}
        </h4>
        <p className="text-sm text-muted">
          {[label(OTT_TYPE, r.release_type), label(KIND, r.kind), r.languages.map(langName).join(", ")].filter(Boolean).join(" · ")}
        </p>
        <OttStatus r={r} />
        {r.note && <p className="text-sm">{r.note}</p>}
      </div>
    </li>
  );
}

function byPlatform(rows: OttRelease[]): [string, OttRelease[]][] {
  const map = new Map<string, OttRelease[]>();
  for (const r of rows) map.set(r.platform_name, [...(map.get(r.platform_name) ?? []), r]);
  return [...map.entries()];
}

function PlatformGroups({ rows }: { rows: OttRelease[] }) {
  return (
    <div className="space-y-5">
      {byPlatform(rows).map(([platform, list]) => (
        <div key={platform} data-f-group="">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
            <Link href={paths.platform(list[0].platform_slug)} className="hover:text-text hover:underline">
              {platform}
            </Link>
          </h3>
          <ul className="grid gap-3 md:grid-cols-2">
            {list.map((r) => (
              <OttCard key={r.id} r={r} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** OTT this week and archive weeks (public prd 9.10). */
export function OttWeekView({ week, current, refs }: { week: OttWeek; current: boolean; refs: RefMap }) {
  const { friday, rows, undated, edition, picks } = week;
  const all = [...rows, ...undated];
  const days = Array.from({ length: 7 }, (_, i) => addDays(friday, i)).map((d) => [d, rows.filter((r) => r.release_date === d)] as const);
  const title = ottWeekTitle(week, current);
  const selfPath = current ? paths.ottThisWeek() : paths.ottWeek(friday);

  const uniq = <T,>(xs: T[]) => [...new Set(xs)];
  const groups: FilterGroup[] = [
    { key: "platform", label: "Platform", options: uniq(all.map((r) => r.platform_slug)).map((v) => ({ value: v, label: all.find((r) => r.platform_slug === v)!.platform_name })) },
    { key: "language", label: "Language", options: uniq(all.flatMap((r) => r.languages)).sort().map((v) => ({ value: v, label: langName(v) })) },
    { key: "type", label: "Type", options: Object.keys(OTT_TYPE).filter((t) => all.some((r) => r.release_type === t)).map((v) => ({ value: v, label: OTT_TYPE[v] })) },
  ];
  const sources = [...new Map(all.filter((r) => r.source_url).map((r) => [r.source_url!, r.source_publisher || r.platform_name])).entries()];

  const ordered = [...picks.map((p) => p.release), ...all.filter((r) => !picks.some((p) => p.release.id === r.id))];
  const ld: WithContext<ItemList> | null = edition
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: title,
        itemListElement: ordered.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(paths.movie(r.movie_slug)), name: r.movie_title })),
      }
    : null;

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "OTT this week", href: paths.ottThisWeek() }, ...(current ? [] : [{ name: weekRangeText(friday), href: selfPath }])]} />
      <header className="mt-4 space-y-2">
        <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
        <p className="text-muted">
          Friday to Thursday, {weekRangeText(friday)}
          {edition && <> · Updated {formatDateTime(edition.updated_at)}</>}
        </p>
      </header>

      {edition?.intro_md ? (
        <Markdown source={edition.intro_md} refs={refs} allowlist={[]} className="prose-site mt-5" />
      ) : (
        <p className="mt-5">New films and series on Indian OTT platforms this week.</p>
      )}

      {picks.length > 0 && (
        <section aria-labelledby="picks" className="mt-8 rounded-xl bg-surface-2 p-5">
          <h2 id="picks" className="text-xl font-bold">
            Top picks
          </h2>
          <ol className="mt-3 space-y-3">
            {picks.slice(0, 5).map((p, i) => (
              <li key={p.release.id} className="flex gap-3">
                <span className="font-display text-2xl font-bold text-accent-2">{i + 1}</span>
                <div>
                  <Link href={paths.movie(p.release.movie_slug)} className="font-bold hover:underline">
                    {p.release.movie_title}
                  </Link>{" "}
                  <span className="text-sm text-muted">on {p.release.platform_name}</span>
                  {p.note && <p className="text-sm">{p.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {all.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">
          We haven&apos;t added this week&apos;s OTT releases yet.{" "}
          <Link href={paths.ottWeek(addDays(friday, -7))} className="text-link underline">
            See last week
          </Link>
        </p>
      ) : (
        <>
          <div className="mt-8">
            <FilterBar groups={groups} targetId="ott-list" confirmedToggle />
          </div>
          <div id="ott-list" className="mt-6 space-y-10">
            {days
              .filter(([, list]) => list.length > 0)
              .map(([d, list]) => (
                <section key={d} data-f-group="" aria-labelledby={`d-${d}`}>
                  <h2 id={`d-${d}`} className="mb-3 border-b border-border pb-2 text-2xl font-bold">
                    {dayHeading(d)}
                  </h2>
                  <PlatformGroups rows={list} />
                </section>
              ))}
            {undated.length > 0 && (
              <section data-f-group="" aria-labelledby="undated">
                <h2 id="undated" className="mb-3 border-b border-border pb-2 text-2xl font-bold">
                  Date not confirmed
                </h2>
                <PlatformGroups rows={undated} />
              </section>
            )}
          </div>
        </>
      )}

      <nav aria-label="Other weeks" className="mt-10 flex justify-between gap-4">
        {week.hasPrev ? (
          <Link href={paths.ottWeek(addDays(friday, -7))} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
            ← Previous week
          </Link>
        ) : (
          <span />
        )}
        {week.hasNext && (
          <Link href={paths.ottWeek(addDays(friday, 7))} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
            Next week →
          </Link>
        )}
      </nav>

      {sources.length > 0 && (
        <section aria-labelledby="ott-sources" className="mt-10">
          <h2 id="ott-sources" className="text-xl font-bold">
            Sources
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {sources.map(([url, publisher]) => (
              <li key={url}>
                <a href={url} rel="noopener" className="text-link underline">
                  {publisher}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {ld && <JsonLd data={ld} />}
    </div>
  );
}
