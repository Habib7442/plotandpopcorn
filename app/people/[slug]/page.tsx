import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPersonPage, personIndexable } from "@/lib/site/queries/people";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { cachedToday } from "@/lib/site/clock";
import { paths } from "@/lib/site/paths";
import { buildMetadata, description, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { PersonView } from "@/components/site/views/PersonView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/people/[slug]">;

// People pages render on first visit and are cached (no list to prebuild in P1).
export async function generateStaticParams() {
  return [{ slug: "welcome" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, s] = await Promise.all([getPersonPage(slug), getSettings()]);
  if (!data) return NOT_FOUND_METADATA;
  const p = data.person;
  return buildMetadata({
    title: p.seo_title || pageTitle(`${p.name}: movies, upcoming releases and news`, s.site_name),
    description: description(p.meta_description || p.short_bio_md, `${p.name}: filmography, upcoming releases and the latest news.`),
    path: paths.person(p.slug),
    canonical: p.canonical_url,
    noindex: !personIndexable(data),
    image: p.og_image && (p.og_image.origin === "licensed" || p.og_image.origin === "press_kit" || p.og_image.origin === "own_made") ? p.og_image : null,
  });
}

async function PersonBody({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [data, settings, today] = await Promise.all([getPersonPage(slug), getSettings(), cachedToday()]);
  if (!data) notFound();
  const refs = await resolveRefs(findRefs(data.person.short_bio_md));
  return <PersonView data={data} settings={settings} refs={refs} today={today} />;
}

export default function PersonPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PersonBody params={params} />
    </Suspense>
  );
}
