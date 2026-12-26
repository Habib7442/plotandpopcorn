import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTracker, listTrackers } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { buildSeries, headlineCards, money } from "@/lib/site/boxoffice";
import { paths } from "@/lib/site/paths";
import { buildMetadata, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { TrackerView } from "@/components/site/views/TrackerView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/box-office/[slug]">;

export async function generateStaticParams() {
  const trackers = await listTrackers();
  const slugs = trackers.slice(0, 50).map((t) => t.movie.slug);
  return (slugs.length ? slugs : ["welcome"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, s] = await Promise.all([getTracker(slug), getSettings()]);
  if (!data) return NOT_FOUND_METADATA;
  const m = data.movie;
  const lastDay = data.rows.reduce((n, r) => Math.max(n, r.day_number), 0);
  const card = headlineCards(buildSeries(data.rows))[0];
  const first = card?.values[0];
  return buildMetadata({
    title: m.tracker_seo_title || pageTitle(lastDay > 0 ? `${m.title} box office collection day ${lastDay}` : `${m.title} box office collection`, s.site_name),
    description: m.tracker_meta_description || (first
      ? `Day-wise box office of ${m.title}: India net estimate ${money(first.amount, first.unit)} after ${card.dayNumber} ${card.dayNumber === 1 ? "day" : "days"} (${first.publisher}) and makers' claims, each labelled with its source.`
      : `Day-wise box office collection of ${m.title}, with every figure labelled and sourced.`),
    path: paths.tracker(m.slug),
    // Indexable once it has at least one live figure (public prd 9.7).
    noindex: data.rows.length === 0,
    ogType: "article",
    image: m.og_image,
    fallbackImage: `/og/movie/${m.slug}`,
    modifiedTime: m.tracker_updated_at,
  });
}

async function TrackerBody({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [data, s] = await Promise.all([getTracker(slug), getSettings()]);
  if (!data) notFound();
  const refs = await resolveRefs(findRefs(data.movie.tracker_intro_md));
  return <TrackerView data={data} refs={refs} siteName={s.site_name} />;
}

export default function TrackerPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TrackerBody params={params} />
    </Suspense>
  );
}
