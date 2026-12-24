import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { WebPage, WithContext } from "schema-dts";
import { getTrustPage, TRUST_PAGES } from "@/lib/site/content";
import { getSettings } from "@/lib/site/queries/settings";
import { absoluteUrl } from "@/lib/site/env";
import { formatDate } from "@/lib/site/ist";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { Markdown } from "@/components/site/Markdown";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/[page]">;

// Only the seven trust pages exist here; getTrustPage returns null for anything else (404).
export function generateStaticParams() {
  return TRUST_PAGES.map((page) => ({ page }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const s = await getSettings();
  const p = await getTrustPage(page, s);
  if (!p) return {};
  return buildMetadata({ title: pageTitle(p.title, s.site_name), description: p.description, path: paths.page(p.slug) });
}

export default function TrustPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TrustBody params={params} />
    </Suspense>
  );
}

async function TrustBody({ params }: Pick<Props, "params">) {
  const { page } = await params;
  const s = await getSettings();
  const p = await getTrustPage(page, s);
  if (!p) notFound();
  const ld: WithContext<WebPage> = { "@context": "https://schema.org", "@type": "WebPage", name: p.title, url: absoluteUrl(paths.page(p.slug)), ...(p.updated ? { dateModified: p.updated } : {}) };
  return (
    <article className="mx-auto max-w-[720px] px-4 pt-6">
      <Breadcrumbs items={[{ name: p.title, href: paths.page(p.slug) }]} />
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">{p.title}</h1>
      {p.updated && <p className="mt-2 text-sm text-muted">Last updated {formatDate(p.updated)}</p>}
      <div className="mt-8">
        <Markdown source={p.body} allowlist={[]} />
      </div>
      <JsonLd data={ld} />
    </article>
  );
}
