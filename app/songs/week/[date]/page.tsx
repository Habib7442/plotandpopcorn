import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getSongsWeek } from "@/lib/site/queries/discovery";
import { editionsForSitemap } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { todayIST } from "@/lib/site/ist";
import { paths } from "@/lib/site/paths";
import { buildMetadata, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { isDate, isMonday, songsWeekStart, weekRangeText } from "@/lib/site/week";
import { SongsWeekView } from "@/components/site/views/SongsWeekView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/songs/week/[date]">;

export async function generateStaticParams() {
  const editions = await editionsForSitemap();
  const dates = editions.filter((e) => e.edition_type === "songs_week").slice(0, 20).map((e) => e.period_start);
  return (dates.length ? dates : [songsWeekStart(todayIST())]).map((date) => ({ date }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  if (!isMonday(date)) return NOT_FOUND_METADATA;
  const [week, s] = await Promise.all([getSongsWeek(date), getSettings()]);
  const e = week.edition;
  return buildMetadata({
    title: e?.seo_title || pageTitle(`Trending film songs, ${weekRangeText(date)}`, s.site_name),
    description: e?.meta_description || `The film songs on India's music charts, ${weekRangeText(date)}, with the official videos and chart movement.`,
    path: paths.songsWeek(date),
    canonical: e?.canonical_url,
    // Archive weeks are indexable only with a published edition (public prd 9.14).
    noindex: !e || e.noindex || week.charts.length === 0,
    image: e?.og_image,
  });
}

async function Body({ params }: Pick<Props, "params">) {
  const { date } = await params;
  if (!isDate(date)) notFound();
  if (!isMonday(date)) permanentRedirect(paths.songsWeek(songsWeekStart(date)));
  const week = await getSongsWeek(date);
  const refs = await resolveRefs(findRefs(week.edition?.intro_md));
  return <SongsWeekView week={week} current={false} refs={refs} />;
}

export default function SongsWeekPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body params={params} />
    </Suspense>
  );
}
