import { Suspense } from "react";
import type { Metadata } from "next";
import { previewEdition, previewMood, previewMovie, previewPerson, previewPost } from "@/lib/site/preview";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { cachedToday } from "@/lib/site/clock";
import { PostView } from "@/components/site/views/PostView";
import { MovieView } from "@/components/site/views/MovieView";
import { PersonView } from "@/components/site/views/PersonView";
import { OttWeekView } from "@/components/site/views/OttWeekView";
import { CalendarView } from "@/components/site/views/CalendarView";
import { MoodView } from "@/components/site/views/MoodView";
import { SongsWeekView } from "@/components/site/views/SongsWeekView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

// Draft preview (public prd 7.5). proxy.ts rewrites /news/x?preview=… here and
// sets X-Robots-Tag: noindex, nofollow and Cache-Control: private, no-store.

type Props = PageProps<"/preview/[type]/[slug]">;

export const metadata: Metadata = { title: "Draft preview", robots: { index: false, follow: false } };

export function generateStaticParams() {
  return [{ type: "post", slug: "preview" }];
}

function Expired() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">This preview link has expired</h1>
      <p className="mt-3 text-muted">Ask for a new preview link from the admin panel.</p>
    </div>
  );
}

function Banner() {
  return (
    <div role="status" className="sticky top-0 z-50 bg-[#b3261e] px-4 py-2 text-center font-semibold text-white">
      Draft preview, not public
    </div>
  );
}

async function PreviewBody({ params, searchParams }: Props) {
  const [{ type }, sp] = await Promise.all([params, searchParams]);
  const token = typeof sp.token === "string" ? sp.token : "";
  const settings = await getSettings();

  if (type === "post") {
    const data = token ? await previewPost(token) : null;
    if (!data) return <Expired />;
    const refs = await resolveRefs(findRefs(data.post.body_md, data.post.verdict_md));
    return (
      <>
        <Banner />
        <PostView data={data} settings={settings} refs={refs} />
      </>
    );
  }
  if (type === "movie") {
    const data = token ? await previewMovie(token) : null;
    if (!data) return <Expired />;
    const refs = await resolveRefs(findRefs(data.movie.synopsis_md, data.movie.verdict_md));
    return (
      <>
        <Banner />
        <MovieView data={data} refs={refs} />
      </>
    );
  }
  if (type === "person") {
    const data = token ? await previewPerson(token) : null;
    if (!data) return <Expired />;
    const [refs, today] = await Promise.all([resolveRefs(findRefs(data.person.short_bio_md)), cachedToday()]);
    return (
      <>
        <Banner />
        <PersonView data={data} settings={settings} refs={refs} today={today} />
      </>
    );
  }
  if (type === "edition") {
    const data = token ? await previewEdition(token) : null;
    if (!data) return <Expired />;
    if (data.kind === "ott_week") {
      const refs = await resolveRefs(findRefs(data.week.edition?.intro_md));
      return (
        <>
          <Banner />
          <OttWeekView week={data.week} current={false} refs={refs} />
        </>
      );
    }
    if (data.kind === "songs_week") {
      const refs = await resolveRefs(findRefs(data.songs.edition?.intro_md));
      return (
        <>
          <Banner />
          <SongsWeekView week={data.songs} current={false} refs={refs} />
        </>
      );
    }
    const [refs, today] = await Promise.all([resolveRefs(findRefs(data.data.edition?.intro_md)), cachedToday()]);
    return (
      <>
        <Banner />
        <CalendarView data={data.data} current={today.slice(0, 7)} refs={refs} />
      </>
    );
  }
  if (type === "mood") {
    const data = token ? await previewMood(token) : null;
    if (!data) return <Expired />;
    const refs = await resolveRefs(findRefs(data.mood.intro_md));
    return (
      <>
        <Banner />
        <MoodView data={data} refs={refs} />
      </>
    );
  }
  return <Expired />;
}

export default function PreviewPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PreviewBody {...props} />
    </Suspense>
  );
}
