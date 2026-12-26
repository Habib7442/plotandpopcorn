import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMoodIndex, getMoodPage } from "@/lib/site/queries/discovery";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { paths } from "@/lib/site/paths";
import { buildMetadata, description, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { moodHeading } from "@/components/site/mood/MoodBits";
import { MoodView } from "@/components/site/views/MoodView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/mood/[slug]">;

export async function generateStaticParams() {
  const { moods } = await getMoodIndex();
  return (moods.length ? moods.map((m) => m.slug) : ["feel-good"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, s] = await Promise.all([getMoodPage(slug), getSettings()]);
  if (!data) return NOT_FOUND_METADATA;
  const { mood } = data;
  return buildMetadata({
    title: mood.seo_title || pageTitle(moodHeading(mood), s.site_name),
    description: mood.meta_description || description(mood.intro_md ?? mood.tagline, `${mood.name} films to watch tonight, each with a reason to watch and where to stream it in India.`),
    path: paths.mood(mood.slug),
    canonical: mood.canonical_url,
    // Below 1 visible pick the page says "being updated" and stays out of search (public prd 9.12).
    noindex: mood.noindex || data.items.length === 0,
    image: mood.og_image,
  });
}

async function Body({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const data = await getMoodPage(slug);
  if (!data) notFound();
  const refs = await resolveRefs(findRefs(data.mood.intro_md));
  return <MoodView data={data} refs={refs} />;
}

export default function MoodPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body params={params} />
    </Suspense>
  );
}
