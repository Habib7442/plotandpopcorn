import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import type { CollectionPage, WithContext } from "schema-dts";
import { notFound, permanentRedirect } from "next/navigation";
import { listTrackers, splitTrackers, type TrackerSummary } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { cachedToday } from "@/lib/site/clock";
import { absoluteUrl } from "@/lib/site/env";
import { readPage } from "@/lib/site/page-param";
import { paths } from "@/lib/site/paths";
import { daysText } from "@/lib/site/boxoffice";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { PageSkeleton } from "@/components/site/PageSkeleton";
import { Pagination } from "@/components/site/Pagination";
import { HeadlineCards } from "@/components/site/release/HeadlineCards";
import { MovieChip } from "@/components/site/release/MovieChip";

type Props = PageProps<"/box-office">;
const PAGE_SIZE = 20;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const s = await getSettings();
  const page = readPage(sp.page);
  const n = typeof page === "number" ? page : 1;
  return buildMetadata({
    title: pageTitle(n > 1 ? `Box office tracker, page ${n}` : "Box office tracker: day-wise collections", s.site_name),
    description: "Day-wise box office collections of Indian films, with independent estimates and makers' claims shown separately and every figure sourced.",
    path: paths.boxOffice(n),
  });
}

function TrackerCard({ t, headingLevel }: { t: TrackerSummary; headingLevel: 2 | 3 }) {
  const H = `h${headingLevel}` as const;
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <H className="text-lg font-bold">
        <Link href={paths.tracker(t.movie.slug)} className="hover:underline">
          {t.movie.title} box office collection
        </Link>
      </H>
      <MovieChip movie={t.movie} />
      {t.lastDay !== null && <p className="text-sm text-muted">{daysText(t.lastDay)} reported</p>}
      {t.cards.length > 0 ? <HeadlineCards cards={t.cards} compact /> : <p className="text-sm text-muted">Figures coming soon.</p>}
    </article>
  );
}

async function BoxOfficeBody({ searchParams }: Pick<Props, "searchParams">) {
  const sp = await searchParams;
  const page = readPage(sp.page);
  if (page === "redirect") permanentRedirect(paths.boxOffice());
  if (page === null) notFound();
  const [all, today] = await Promise.all([listTrackers(), cachedToday()]);
  const { running, recent } = splitTrackers(all, today);
  const pages = Math.max(1, Math.ceil(recent.length / PAGE_SIZE));
  if (page > pages) notFound();
  const shown = recent.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const ld: WithContext<CollectionPage> = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Box office tracker", url: absoluteUrl(paths.boxOffice()) };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Box office", href: paths.boxOffice() }]} />
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">Box office tracker</h1>
      <p className="mt-3 max-w-[70ch] text-muted">
        Estimates come from independent trackers such as Sacnilk. Makers&apos; claims come from the production house. We show both separately and never add them together.
      </p>

      {all.length === 0 && <p className="mt-8">No box office trackers yet. They start on a film&apos;s first day in theatres.</p>}

      {page === 1 && running.length > 0 && (
        <section aria-labelledby="running" className="mt-8">
          <h2 id="running" className="text-2xl font-bold">
            Running now
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {running.map((t) => (
              <TrackerCard key={t.movie.id} t={t} headingLevel={3} />
            ))}
          </div>
        </section>
      )}

      {shown.length > 0 && (
        <section aria-labelledby="recent" className="mt-10">
          <h2 id="recent" className="text-2xl font-bold">
            Recent
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((t) => (
              <TrackerCard key={t.movie.id} t={t} headingLevel={3} />
            ))}
          </div>
        </section>
      )}
      <Pagination page={page} pages={pages} href={(n) => paths.boxOffice(n)} />
      <JsonLd data={ld} />
    </div>
  );
}

export default function BoxOfficePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <BoxOfficeBody searchParams={searchParams} />
    </Suspense>
  );
}
