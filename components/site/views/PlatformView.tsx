import Image from "next/image";
import Link from "next/link";
import type { CollectionPage, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import { platformPageEmpty, type PlatformPage } from "@/lib/site/queries/platforms";
import type { OttRelease } from "@/lib/site/types";
import { dayHeading, weekRangeText } from "@/lib/site/week";
import { Breadcrumbs } from "../Breadcrumbs";
import { JsonLd } from "../JsonLd";
import { MovieCard } from "../MovieCard";
import { OttCard } from "./OttWeekView";

export const platformTitle = (name: string) => `New on ${name} India`;

function Releases({ id, title, rows, dated = true, note }: { id: string; title: string; rows: OttRelease[]; dated?: boolean; note?: string }) {
  if (!rows.length) return null;
  const days = dated ? [...new Set(rows.map((r) => r.release_date ?? ""))] : [""];
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="border-b border-border pb-2 text-2xl font-bold">
        {title}
      </h2>
      {note && <p className="mt-2 text-sm text-muted">{note}</p>}
      <div className="mt-4 space-y-6">
        {days.map((d) => (
          <div key={d || "all"}>
            {dated && d && <h3 className="mb-2 text-sm font-semibold tracking-wide text-muted uppercase">{dayHeading(d)}</h3>}
            <ul className="grid gap-3 md:grid-cols-2">
              {rows
                .filter((r) => !dated || (r.release_date ?? "") === d)
                .map((r) => (
                  <OttCard key={r.id} r={r} />
                ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** One platform's releases this week, coming soon, recently added and now streaming. */
export function PlatformView({ data }: { data: PlatformPage }) {
  const { platform: p, friday } = data;
  const title = platformTitle(p.name);
  const ld: WithContext<CollectionPage> = { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: absoluteUrl(paths.platform(p.slug)) };

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "OTT this week", href: paths.ottThisWeek() }, { name: p.name, href: paths.platform(p.slug) }]} />
      <header className="mt-4 flex items-center gap-4">
        {p.logo && <Image src={p.logo.url} alt="" width={56} height={56} className="size-14 rounded-lg object-contain" />}
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
          <p className="text-muted">New films and series on {p.name} in India, with confirmed and expected dates marked.</p>
        </div>
      </header>

      {platformPageEmpty(data) ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">
          We haven&apos;t added anything on {p.name} yet.{" "}
          <Link href={paths.ottThisWeek()} className="text-link underline">
            See all OTT releases this week
          </Link>
        </p>
      ) : (
        <>
          <Releases id="this-week" title={`This week: ${weekRangeText(friday)}`} rows={data.thisWeek} />
          {data.thisWeek.length === 0 && (
            <p className="mt-10 text-muted">
              Nothing new on {p.name} this week (Friday to Thursday, {weekRangeText(friday)}).
            </p>
          )}
          <Releases id="coming-soon" title="Coming soon" rows={data.upcoming} note="The next 90 days." />
          <Releases id="date-tbc" title="Coming soon, date not confirmed" rows={data.undated} dated={false} />
          <Releases id="recent" title="Recently added" rows={data.recent} note="The last 30 days." />

          {data.streaming.length > 0 && (
            <section aria-labelledby="streaming" className="mt-10">
              <h2 id="streaming" className="border-b border-border pb-2 text-2xl font-bold">
                Now streaming on {p.name}
              </h2>
              <p className="mt-2 text-sm text-muted">
                {data.streamingTotal > data.streaming.length
                  ? `The ${data.streaming.length} newest of ${data.streamingTotal} titles we have checked.`
                  : `Titles we have checked are on ${p.name} in India.`}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {data.streaming.map((m) => (
                  <MovieCard key={m.id} movie={m} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {data.others.length > 0 && (
        <nav aria-label="Other platforms" className="mt-12">
          <h2 className="text-lg font-bold">Other platforms</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {data.others.map((o) => (
              <li key={o.id}>
                <Link href={paths.platform(o.slug)} className="inline-flex min-h-10 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2">
                  {o.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <JsonLd data={ld} />
    </div>
  );
}
