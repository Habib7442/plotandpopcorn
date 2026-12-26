import Link from "next/link";
import type { CollectionPage, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { INDUSTRY, KIND, label } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import type { CalendarMovie, ReleaseMonth } from "@/lib/site/queries/release";
import type { OttRelease, RefMap } from "@/lib/site/types";
import { dayHeading, monthsBetween, monthTitle, shiftMonth } from "@/lib/site/week";
import { Breadcrumbs } from "../Breadcrumbs";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { FilterBar, type FilterGroup } from "../release/FilterBar";

export const calendarTitle = (data: Pick<ReleaseMonth, "month" | "edition">) => data.edition?.title || `Movie and OTT release dates: ${monthTitle(data.month)}`;

type Entry = { key: string; date: string | null; movie?: CalendarMovie; ott?: OttRelease };

function EntryRow({ e }: { e: Entry }) {
  const where = e.movie ? "theatres" : "ott";
  const title = e.movie?.title ?? e.ott!.movie_title;
  const slug = e.movie?.slug ?? e.ott!.movie_slug;
  const industry = e.movie?.industry ?? e.ott!.industry;
  const kind = e.movie?.kind ?? e.ott!.kind;
  return (
    <li
      data-f-item=""
      data-f-where={where}
      data-f-industry={industry}
      data-f-platform={e.ott?.platform_slug ?? ""}
      data-f-confirmed={e.ott ? (e.ott.confirmed ? "1" : "0") : "1"}
      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border py-3 last:border-b-0"
    >
      <Link href={paths.movie(slug)} className="font-bold hover:underline">
        {title}
      </Link>
      {e.ott?.season_number ? <span className="text-sm text-muted">Season {e.ott.season_number}</span> : null}
      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${e.movie ? "bg-accent text-accent-fg" : "border border-border"}`}>
        {e.movie ? "In theatres" : e.ott!.platform_name}
      </span>
      <span className="text-sm text-muted">{[label(INDUSTRY, industry), label(KIND, kind)].filter(Boolean).join(" · ")}</span>
      {e.ott && <span className="text-sm font-medium">{e.ott.confirmed ? "Confirmed" : "Expected"}</span>}
    </li>
  );
}

/** Release calendar for one month (public prd 9.15). */
export function CalendarView({ data, current, refs }: { data: ReleaseMonth; current: string; refs: RefMap }) {
  const { month, movies, ott, edition } = data;
  const dated: Entry[] = [
    ...movies.filter((m) => m.release_date_precision === "day").map((m) => ({ key: `m-${m.id}`, date: m.release_date_india, movie: m })),
    ...ott.filter((o) => o.date_precision === "day").map((o) => ({ key: `o-${o.id}`, date: o.release_date, ott: o })),
  ];
  const tbc: Entry[] = [
    ...movies.filter((m) => m.release_date_precision === "month").map((m) => ({ key: `m-${m.id}`, date: null, movie: m })),
    ...ott.filter((o) => o.date_precision === "month").map((o) => ({ key: `o-${o.id}`, date: null, ott: o })),
  ];
  const days = [...new Set(dated.map((e) => e.date!))].sort().map((d) => [d, dated.filter((e) => e.date === d).sort((a, b) => Number(Boolean(a.ott)) - Number(Boolean(b.ott)))] as const);
  const all = [...dated, ...tbc];

  const uniq = <T,>(xs: T[]) => [...new Set(xs)];
  const industries = uniq(all.map((e) => e.movie?.industry ?? e.ott!.industry));
  const platforms = uniq(ott.map((o) => o.platform_slug));
  const groups: FilterGroup[] = [
    { key: "where", label: "Where", options: [...(movies.length ? [{ value: "theatres", label: "Theatres" }] : []), ...(ott.length ? [{ value: "ott", label: "OTT" }] : [])] },
    { key: "industry", label: "Industry", options: industries.map((v) => ({ value: v, label: label(INDUSTRY, v) })) },
    { key: "platform", label: "Platform", options: platforms.map((v) => ({ value: v, label: ott.find((o) => o.platform_slug === v)!.platform_name })) },
  ];

  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const inRange = (m: string) => Math.abs(monthsBetween(current, m)) <= 12;
  const ld: WithContext<CollectionPage> = { "@context": "https://schema.org", "@type": "CollectionPage", name: calendarTitle(data), url: absoluteUrl(paths.releasesMonth(month)) };

  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Release calendar", href: paths.releasesMonth(current) }, { name: monthTitle(month), href: paths.releasesMonth(month) }]} />
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">{calendarTitle(data)}</h1>
      {edition?.intro_md ? (
        <Markdown source={edition.intro_md} refs={refs} allowlist={[]} className="prose-site mt-5" />
      ) : (
        <p className="mt-3 text-muted">Theatrical and OTT release dates in India for {monthTitle(month)}, by day.</p>
      )}

      <nav aria-label="Months" className="mt-6 flex justify-between gap-4">
        {inRange(prev) ? (
          <Link href={paths.releasesMonth(prev)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
            ← {monthTitle(prev)}
          </Link>
        ) : (
          <span />
        )}
        {inRange(next) && (
          <Link href={paths.releasesMonth(next)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
            {monthTitle(next)} →
          </Link>
        )}
      </nav>

      {all.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">No release dates for {monthTitle(month)} yet.</p>
      ) : (
        <>
          <div className="mt-6">
            <FilterBar groups={groups} targetId="calendar" />
          </div>
          <div id="calendar" className="mt-6 space-y-8">
            {days.map(([d, list]) => (
              <section key={d} data-f-group="" aria-labelledby={`d-${d}`}>
                <h2 id={`d-${d}`} className="border-b-2 border-text pb-1 text-xl font-bold">
                  {dayHeading(d)}
                </h2>
                <ul>
                  {list.map((e) => (
                    <EntryRow key={e.key} e={e} />
                  ))}
                </ul>
              </section>
            ))}
            {tbc.length > 0 && (
              <section data-f-group="" aria-labelledby="tbc">
                <h2 id="tbc" className="border-b-2 border-text pb-1 text-xl font-bold">
                  This month, date to be confirmed
                </h2>
                <ul>
                  {tbc.map((e) => (
                    <EntryRow key={e.key} e={e} />
                  ))}
                </ul>
              </section>
            )}
          </div>
        </>
      )}
      <JsonLd data={ld} />
    </div>
  );
}
