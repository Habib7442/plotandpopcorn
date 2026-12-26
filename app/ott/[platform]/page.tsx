import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPlatformPage, listPlatforms, platformPageEmpty } from "@/lib/site/queries/platforms";
import { getSettings } from "@/lib/site/queries/settings";
import { cachedToday } from "@/lib/site/clock";
import { paths } from "@/lib/site/paths";
import { buildMetadata, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { weekStart } from "@/lib/site/week";
import { platformTitle, PlatformView } from "@/components/site/views/PlatformView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/ott/[platform]">;

export async function generateStaticParams() {
  const platforms = await listPlatforms();
  return (platforms.length ? platforms.map((p) => p.slug) : ["netflix"]).map((platform) => ({ platform }));
}

async function load(slug: string) {
  const today = await cachedToday();
  return getPlatformPage(slug, weekStart(today), today);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { platform } = await params;
  const [data, s] = await Promise.all([load(platform), getSettings()]);
  if (!data) return NOT_FOUND_METADATA;
  const name = data.platform.name;
  return buildMetadata({
    title: pageTitle(`${platformTitle(name)} this week: films and series`, s.site_name),
    description: `What's new on ${name} in India this week, what's coming soon with confirmed and expected dates, and what's streaming now.`,
    path: paths.platform(data.platform.slug),
    noindex: platformPageEmpty(data),
  });
}

async function Body({ params }: Pick<Props, "params">) {
  const { platform } = await params;
  const data = await load(platform);
  if (!data) notFound();
  return <PlatformView data={data} />;
}

export default function PlatformPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body params={params} />
    </Suspense>
  );
}
