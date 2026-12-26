import { Suspense } from "react";
import type { Metadata } from "next";
import { getOttWeek } from "@/lib/site/queries/release";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { cachedToday } from "@/lib/site/clock";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { weekRangeText, weekStart } from "@/lib/site/week";
import { OttWeekView } from "@/components/site/views/OttWeekView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

export async function generateMetadata(): Promise<Metadata> {
  const [today, s] = await Promise.all([cachedToday(), getSettings()]);
  const week = await getOttWeek(weekStart(today));
  const e = week.edition;
  const empty = week.rows.length + week.undated.length === 0;
  return buildMetadata({
    title: e?.seo_title || pageTitle(`New OTT releases this week (${weekRangeText(week.friday)}): Netflix, Prime Video, JioHotstar`, s.site_name),
    description:
      e?.meta_description ||
      `New films and series on Netflix, Prime Video, JioHotstar and other Indian OTT platforms, ${weekRangeText(week.friday)}, with confirmed and expected dates marked.`,
    path: paths.ottThisWeek(),
    // Indexable when it has rows (public prd 9.10).
    noindex: empty || Boolean(e?.noindex),
    image: e?.og_image,
  });
}

async function Body() {
  const today = await cachedToday();
  const week = await getOttWeek(weekStart(today));
  const refs = await resolveRefs(findRefs(week.edition?.intro_md));
  return <OttWeekView week={week} current refs={refs} />;
}

export default function OttThisWeekPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body />
    </Suspense>
  );
}
