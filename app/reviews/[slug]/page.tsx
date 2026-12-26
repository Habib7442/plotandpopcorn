import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoundup, listRoundups, sentimentCounts } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { paths } from "@/lib/site/paths";
import { buildMetadata, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { RoundupView } from "@/components/site/views/RoundupView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/reviews/[slug]">;

export async function generateStaticParams() {
  const roundups = await listRoundups();
  const slugs = roundups.slice(0, 50).map((r) => r.movie.slug);
  return (slugs.length ? slugs : ["welcome"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, s] = await Promise.all([getRoundup(slug), getSettings()]);
  if (!data) return NOT_FOUND_METADATA;
  const m = data.movie;
  const c = sentimentCounts(data.reviews);
  const n = data.reviews.length;
  const videos = data.reviews.filter((r) => r.youtube_id).length;
  return buildMetadata({
    title: m.roundup_seo_title || pageTitle(`${m.title} review roundup: what critics say`, s.site_name),
    description: m.roundup_meta_description || (n
      ? `What ${n} ${n === 1 ? "reviewer" : "reviewers"} said about ${m.title}${c.total ? `: ${c.positive} positive, ${c.mixed} mixed, ${c.negative} negative` : ""}, with a line from each review${videos ? " and the video reviews to watch" : ""}.`
      : `Critics' reviews of ${m.title}, summed up in a line each with links to the full reviews.`),
    path: paths.roundup(m.slug),
    noindex: data.reviews.length === 0,
    ogType: "article",
    image: m.og_image,
    fallbackImage: `/og/movie/${m.slug}`,
    modifiedTime: m.roundup_updated_at,
  });
}

async function RoundupBody({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [data, s] = await Promise.all([getRoundup(slug), getSettings()]);
  if (!data) notFound();
  const refs = await resolveRefs(findRefs(data.movie.roundup_intro_md, data.movie.verdict_md));
  return <RoundupView data={data} refs={refs} siteName={s.site_name} />;
}

export default function RoundupPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RoundupBody params={params} />
    </Suspense>
  );
}
