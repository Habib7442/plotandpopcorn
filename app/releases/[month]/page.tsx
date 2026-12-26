import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getReleaseMonth } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { cachedToday } from "@/lib/site/clock";
import { todayIST } from "@/lib/site/ist";
import { paths } from "@/lib/site/paths";
import { buildMetadata, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { monthSlug, monthsBetween, monthTitle, parseMonthSlug, shiftMonth } from "@/lib/site/week";
import { CalendarView } from "@/components/site/views/CalendarView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/releases/[month]">;

// The month slug, if it is within 12 months of the current IST month (public prd 9.15).
async function readMonth(slug: string): Promise<{ month: string; current: string } | null> {
  const month = parseMonthSlug(slug);
  if (!month) return null;
  const current = (await cachedToday()).slice(0, 7);
  return Math.abs(monthsBetween(current, month)) <= 12 ? { month, current } : null;
}

export async function generateStaticParams() {
  const now = todayIST().slice(0, 7);
  return [-1, 0, 1, 2].map((by) => ({ month: monthSlug(shiftMonth(now, by)) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const read = await readMonth((await params).month);
  if (!read) return NOT_FOUND_METADATA;
  const [data, s] = await Promise.all([getReleaseMonth(read.month), getSettings()]);
  const e = data.edition;
  return buildMetadata({
    title: e?.seo_title || pageTitle(`${monthTitle(read.month)} movie release dates: theatres and OTT`, s.site_name),
    description: e?.meta_description || `Every film releasing in theatres and on OTT in India in ${monthTitle(read.month)}, by date, with confirmed and expected OTT dates marked.`,
    path: paths.releasesMonth(read.month),
    canonical: e?.canonical_url,
    // Indexable only when the month's edition is published.
    noindex: !e || e.noindex,
    image: e?.og_image,
  });
}

async function Body({ params }: Pick<Props, "params">) {
  const read = await readMonth((await params).month);
  if (!read) notFound();
  const data = await getReleaseMonth(read.month);
  const refs = await resolveRefs(findRefs(data.edition?.intro_md));
  return <CalendarView data={data} current={read.current} refs={refs} />;
}

export default function ReleaseMonthPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body params={params} />
    </Suspense>
  );
}
