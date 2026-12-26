import Link from "next/link";
import type { Article, WithContext } from "schema-dts";
import { buildSeries, headlineCards } from "@/lib/site/boxoffice";
import { absoluteUrl } from "@/lib/site/env";
import { formatDateTime, isoIST } from "@/lib/site/ist";
import { label, SOURCE_TYPE } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import type { TrackerPage } from "@/lib/site/queries/release";
import type { RefMap } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { CorrectionNotes } from "../CorrectionNotes";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { PostCard } from "../PostCard";
import { HeadlineCards } from "../release/HeadlineCards";
import { MovieChip } from "../release/MovieChip";
import { TrackerTable } from "../release/TrackerTable";

/** Box office tracker (public prd 9.7), for the live page and the draft preview. */
export function TrackerView({ data, refs, siteName }: { data: TrackerPage; refs: RefMap; siteName: string }) {
  const { movie: m, rows } = data;
  const series = buildSeries(rows);
  const main = series.filter((s) => s.main);
  const more = series.filter((s) => !s.main);
  const cards = headlineCards(series);
  const sources = [...new Map(rows.map((r) => [r.source_id, { url: r.source_url, publisher: r.source_publisher, type: r.source_type }])).values()];
  const firstLive = rows.map((r) => r.went_live_at).filter((x): x is string => Boolean(x)).sort()[0];
  const url = absoluteUrl(paths.tracker(m.slug));

  const ld: WithContext<Article> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${m.title} box office collection`,
    ...(firstLive ? { datePublished: isoIST(firstLive) } : {}),
    ...(m.tracker_updated_at ? { dateModified: isoIST(m.tracker_updated_at) } : {}),
    publisher: { "@type": "Organization", name: siteName, logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png") } },
    about: { "@type": m.kind === "series" ? "TVSeries" : "Movie", name: m.title, url: absoluteUrl(paths.movie(m.slug)) },
    mainEntityOfPage: url,
  };

  return (
    <article className="mx-auto max-w-[1000px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Box office", href: paths.boxOffice() }, { name: m.title, href: paths.tracker(m.slug) }]} />

      <header className="mt-5 space-y-4">
        <h1 className="text-3xl font-bold md:text-[2.6rem]">{m.title} box office collection</h1>
        <div className="flex flex-wrap items-center gap-4">
          <MovieChip movie={m} />
          {m.tracker_updated_at && <p className="text-sm text-muted">Updated {formatDateTime(m.tracker_updated_at)}</p>}
        </div>
      </header>

      {m.tracker_intro_md && <Markdown source={m.tracker_intro_md} refs={refs} allowlist={[]} className="prose-site mt-6" />}

      {rows.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">Figures will appear here after the first day&apos;s collections are reported.</p>
      ) : (
        <div className="mt-8 space-y-10">
          <section aria-labelledby="headline">
            <h2 id="headline" className="sr-only">
              Headline figures
            </h2>
            <HeadlineCards cards={cards} />
          </section>

          {main.length > 0 && (
            <section aria-labelledby="daywise" className="space-y-3">
              <h2 id="daywise" className="text-2xl font-bold">
                Day-wise collection
              </h2>
              <TrackerTable series={main} caption={`${m.title}: day-wise box office by source`} id="main" />
            </section>
          )}

          {more.length > 0 && (
            <details className="rounded-xl border border-border p-4" open={main.length === 0}>
              <summary className="cursor-pointer text-lg font-bold">More figures</summary>
              <div className="mt-4">
                <TrackerTable series={more} caption={`${m.title}: overseas, per-language and other figures`} id="more" />
              </div>
            </details>
          )}
        </div>
      )}

      <section aria-labelledby="how" className="mt-10 rounded-xl bg-surface-2 p-5">
        <h2 id="how" className="text-xl font-bold">
          How to read these numbers
        </h2>
        <p className="mt-2">
          <strong>Net</strong> is the India collection after GST and other taxes; <strong>gross</strong> is before taxes. An <strong>estimate</strong> comes from an independent tracker such as
          Sacnilk; a <strong>makers&apos; claim</strong> is the figure the production house announced. Trackers count differently and revise their numbers, so we show each source in its own column
          and never add estimates and claims together.{" "}
          <Link href="/editorial-policy" className="text-link underline">
            Our editorial policy
          </Link>
        </p>
      </section>

      {sources.length > 0 && (
        <section aria-labelledby="bo-sources" className="mt-10">
          <h2 id="bo-sources" className="text-xl font-bold">
            Sources
          </h2>
          <ul className="mt-3 space-y-2">
            {sources.map((s) => (
              <li key={s.url}>
                <span className="mr-2 inline-block rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted">{label(SOURCE_TYPE, s.type)}</span>
                <a href={s.url} rel="noopener" className="font-semibold text-link underline">
                  {s.publisher}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="related" className="mt-10 space-y-4">
        <h2 id="related" className="text-xl font-bold">
          More on {m.title}
        </h2>
        <ul className="flex flex-wrap gap-3">
          <li>
            <Link href={paths.movie(m.slug)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
              Movie page
            </Link>
          </li>
          {m.has_roundup && (
            <li>
              <Link href={paths.roundup(m.slug)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
                Reviews roundup
              </Link>
            </li>
          )}
        </ul>
        {data.posts.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {data.posts.map((p) => (
              <PostCard key={p.id} post={p} size="small" />
            ))}
          </div>
        )}
      </section>

      <div className="mt-10">
        <CorrectionNotes items={data.corrections} />
      </div>
      <JsonLd data={ld} />
    </article>
  );
}
