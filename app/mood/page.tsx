import { Suspense } from "react";
import type { Metadata } from "next";
import type { CollectionPage, WithContext } from "schema-dts";
import { getHomepageSlots, getMoodIndex, moodOfDay } from "@/lib/site/queries/discovery";
import { getSettings } from "@/lib/site/queries/settings";
import { cachedToday } from "@/lib/site/clock";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { MoodIndexView } from "@/components/site/views/MoodIndexView";
import { JsonLd } from "@/components/site/JsonLd";
import { PageSkeleton } from "@/components/site/PageSkeleton";

export async function generateMetadata(): Promise<Metadata> {
  const [s, data] = await Promise.all([getSettings(), getMoodIndex()]);
  return buildMetadata({
    title: pageTitle("What to watch tonight: movies by mood", s.site_name),
    description: "Pick a mood and get a short list of films you can start tonight, each with a reason to watch and where to stream it in India.",
    path: paths.moods(),
    noindex: data.items.length === 0,
  });
}

async function Body() {
  const [data, slots, today] = await Promise.all([getMoodIndex(), getHomepageSlots(), cachedToday()]);
  const withItems = data.moods.filter((m) => data.items.some((i) => i.mood_id === m.id));
  const ld: WithContext<CollectionPage> = { "@context": "https://schema.org", "@type": "CollectionPage", name: "What to watch tonight", url: absoluteUrl(paths.moods()) };
  return (
    <>
      <MoodIndexView data={data} pick={moodOfDay(withItems, slots, today)} />
      <JsonLd data={ld} />
    </>
  );
}

export default function MoodIndexPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body />
    </Suspense>
  );
}
