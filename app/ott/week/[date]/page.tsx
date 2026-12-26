import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { editionsForSitemap, getOttWeek } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { todayIST } from "@/lib/site/ist";
import { paths } from "@/lib/site/paths";
import { buildMetadata, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { isDate, isFriday, weekRangeText, weekStart } from "@/lib/site/week";
import { OttWeekView } from "@/components/site/views/OttWeekView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/ott/week/[date]">;

// Recent published editions prebuilt; other weeks render on first visit.
export async function generateStaticParams() {
  const editions = await editionsForSitemap();
  const dates = editions.filter((e) => e.edition_type === "ott_week").slice(0, 20).map((e) => e.period_start);
  return (dates.length ? dates : [weekStart(todayIST())]).map((date) => ({ date }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  if (!isFriday(date)) return NOT_FOUND_METADATA;
  const [week, s] = await Promise.all([getOttWeek(date), getSettings()]);
  const e = week.edition;
  return buildMetadata({
    title: e?.seo_title || pageTitle(`New OTT releases, ${weekRangeText(date)}`, s.site_name),
    description: e?.meta_description || `Films and series that came to Netflix, Prime Video, JioHotstar and other Indian OTT platforms, ${weekRangeText(date)}.`,
    path: paths.ottWeek(date),
    canonical: e?.canonical_url,
    // Archive weeks are indexable only with a published edition (public prd 9.10).
    noindex: !e || e.noindex,
    image: e?.og_image,
  });
}

async function Body({ params }: Pick<Props, "params">) {
  const { date } = await params;
  if (!isDate(date)) notFound();
  if (!isFriday(date)) permanentRedirect(paths.ottWeek(weekStart(date)));
  const week = await getOttWeek(date);
  const refs = await resolveRefs(findRefs(week.edition?.intro_md));
  return <OttWeekView week={week} current={false} refs={refs} />;
}

export default function OttWeekPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body params={params} />
    </Suspense>
  );
}
