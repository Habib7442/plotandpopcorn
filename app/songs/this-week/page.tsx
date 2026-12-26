import { Suspense } from "react";
import type { Metadata } from "next";
import { getSongsWeek } from "@/lib/site/queries/discovery";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { cachedToday } from "@/lib/site/clock";
import { LANGUAGE } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { songsWeekStart, weekRangeText } from "@/lib/site/week";
import { SongsWeekView } from "@/components/site/views/SongsWeekView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

/** "Hindi, Telugu and Tamil", from the languages on this week's charts (public prd 9.14 SEO). */
function languageList(langs: string[]): string {
  const names = [...new Set(langs)].slice(0, 3).map((l) => LANGUAGE[l] ?? l);
  return names.length <= 1 ? (names[0] ?? "film") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export async function generateMetadata(): Promise<Metadata> {
  const [today, s] = await Promise.all([cachedToday(), getSettings()]);
  const week = await getSongsWeek(songsWeekStart(today));
  const e = week.edition;
  const langs = languageList(week.charts.flatMap((c) => c.rows.map((r) => r.song.language)));
  return buildMetadata({
    title: e?.seo_title || pageTitle(`Trending ${langs} songs this week`, s.site_name),
    description: e?.meta_description || `The film songs on India's YouTube, Spotify and Billboard charts this week (${weekRangeText(week.monday)}), with the official videos and chart movement.`,
    path: paths.songsThisWeek(),
    noindex: week.charts.length === 0 || Boolean(e?.noindex),
    image: e?.og_image,
  });
}

async function Body() {
  const today = await cachedToday();
  const week = await getSongsWeek(songsWeekStart(today));
  const refs = await resolveRefs(findRefs(week.edition?.intro_md));
  return <SongsWeekView week={week} current refs={refs} />;
}

export default function SongsThisWeekPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body />
    </Suspense>
  );
}
