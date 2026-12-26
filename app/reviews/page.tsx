import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import type { CollectionPage, WithContext } from "schema-dts";
import { notFound, permanentRedirect } from "next/navigation";
import { listRoundups } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { absoluteUrl } from "@/lib/site/env";
import { readPage } from "@/lib/site/page-param";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CoverImage } from "@/components/site/CoverImage";
import { JsonLd } from "@/components/site/JsonLd";
import { PageSkeleton } from "@/components/site/PageSkeleton";
import { Pagination } from "@/components/site/Pagination";
import { TitleCard } from "@/components/site/TitleCard";
import { SentimentBar } from "@/components/site/release/SentimentBar";

type Props = PageProps<"/reviews">;
const PAGE_SIZE = 24;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const s = await getSettings();
  const page = readPage(sp.page);
  const n = typeof page === "number" ? page : 1;
  return buildMetadata({
    title: pageTitle(n > 1 ? `Movie reviews roundup, page ${n}` : "Movie reviews roundup: what critics say", s.site_name),
    description: "What critics said about the latest Indian films and series, summed up in a line each with links to every full review. No averaged scores.",
    path: paths.reviews(n),
  });
}

async function ReviewsBody({ searchParams }: Pick<Props, "searchParams">) {
  const sp = await searchParams;
  const page = readPage(sp.page);
  if (page === "redirect") permanentRedirect(paths.reviews());
  if (page === null) notFound();
  const all = await listRoundups();
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  if (page > pages) notFound();
  const shown = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const ld: WithContext<CollectionPage> = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Movie reviews roundup", url: absoluteUrl(paths.reviews()) };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Reviews", href: paths.reviews() }]} />
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">Movie reviews roundup</h1>
      <p className="mt-3 max-w-[70ch] text-muted">One line from each critic, in our words, with a link to the full review. We count reviews by tone and never average scores.</p>

      {shown.length === 0 ? (
        <p className="mt-8">No review roundups yet.</p>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(({ movie: m, counts, reviewCount }) => (
            <li key={m.id} className="flex gap-4 rounded-xl border border-border bg-surface p-3">
              <div className="w-20 shrink-0">
                {m.poster ? <CoverImage media={m.poster} ratio="2/3" sizes="80px" /> : <TitleCard title={m.title} label={String(m.year)} ratio="2/3" />}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <h2 className="font-bold leading-snug">
                  <Link href={paths.roundup(m.slug)} className="hover:underline">
                    {m.title} review roundup
                  </Link>
                </h2>
                <p className="text-sm text-muted">
                  {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
                </p>
                <SentimentBar counts={counts} size="sm" />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} pages={pages} href={(n) => paths.reviews(n)} />
      <JsonLd data={ld} />
    </div>
  );
}

export default function ReviewsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <ReviewsBody searchParams={searchParams} />
    </Suspense>
  );
}
