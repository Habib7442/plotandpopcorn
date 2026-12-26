import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { WebPage, WithContext } from "schema-dts";
import { CORRECTIONS_PAGE_SIZE, listCorrections } from "@/lib/site/queries/discovery";
import { getSettings } from "@/lib/site/queries/settings";
import { absoluteUrl } from "@/lib/site/env";
import { formatDate } from "@/lib/site/ist";
import { readPage } from "@/lib/site/page-param";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import type { Correction } from "@/lib/site/types";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { Pagination } from "@/components/site/Pagination";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/corrections">;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [s, sp] = await Promise.all([getSettings(), searchParams]);
  const page = readPage(sp.page);
  const n = typeof page === "number" ? page : 1;
  return buildMetadata({
    title: pageTitle(n > 1 ? `Corrections, page ${n}` : "Corrections", s.site_name),
    description: `Every correction we have made to a published story or movie page on ${s.site_name}, newest first.`,
    path: paths.corrections(n),
  });
}

/** The public page a correction belongs to (trackers and roundups use the movie's slug). */
function itemPath(c: Correction): string | null {
  if (!c.entity_slug) return null;
  if (c.entity_type === "post") return paths.post(c.entity_slug);
  if (c.entity_type === "tracker") return paths.tracker(c.entity_slug);
  if (c.entity_type === "roundup") return paths.roundup(c.entity_slug);
  return paths.movie(c.entity_slug);
}

function itemTitle(c: Correction): string {
  const t = c.entity_title ?? "Untitled";
  if (c.entity_type === "tracker") return `${t}: box office`;
  if (c.entity_type === "roundup") return `${t}: review roundup`;
  return t;
}

async function Body({ searchParams }: Props) {
  const sp = await searchParams;
  const page = readPage(sp.page);
  if (page === "redirect") permanentRedirect(paths.corrections());
  if (page === null) notFound();
  const { items, total } = await listCorrections(page);
  const pages = Math.max(1, Math.ceil(total / CORRECTIONS_PAGE_SIZE));
  if (page > pages) notFound();
  const ld: WithContext<WebPage> = { "@context": "https://schema.org", "@type": "WebPage", name: "Corrections", url: absoluteUrl(paths.corrections()) };

  return (
    <div className="mx-auto max-w-[800px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Corrections", href: paths.corrections() }]} />
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">Corrections</h1>
      <p className="mt-3">
        When we get a fact wrong, we fix it and say so on the page. This is the full list, newest first. See our{" "}
        <Link href="/editorial-policy" className="text-link underline">
          editorial policy
        </Link>
        .
      </p>
      {items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">No corrections so far.</p>
      ) : (
        <ol className="mt-8 divide-y divide-border">
          {items.map((c) => {
            const href = itemPath(c);
            return (
              <li key={c.id} className="space-y-1 py-4">
                <p className="text-sm text-muted">{formatDate(c.created_at)}</p>
                <h2 className="font-bold">
                  {href ? (
                    <Link href={href} className="hover:underline">
                      {itemTitle(c)}
                    </Link>
                  ) : (
                    itemTitle(c)
                  )}
                </h2>
                <p>{c.note}</p>
              </li>
            );
          })}
        </ol>
      )}
      <Pagination page={page} pages={pages} href={(p) => paths.corrections(p)} />
      <JsonLd data={ld} />
    </div>
  );
}

export default function CorrectionsPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body {...props} />
    </Suspense>
  );
}
