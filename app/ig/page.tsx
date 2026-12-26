import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getHomepageSlots, getIgData, getMoodIndex, moodOfDay } from "@/lib/site/queries/discovery";
import { getSettings } from "@/lib/site/queries/settings";
import { cachedToday } from "@/lib/site/clock";
import { paths } from "@/lib/site/paths";
import { buildMetadata } from "@/lib/site/seo";
import { CoverImage } from "@/components/site/CoverImage";
import { TitleCard } from "@/components/site/TitleCard";
import { PageSkeleton } from "@/components/site/PageSkeleton";

// Instagram link-in-bio (public prd 20): server-rendered only, no client
// components, no ads, big tap targets. noindex: it repeats the home page.

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return buildMetadata({
    title: `${s.site_name}: links from Instagram`,
    description: "What to watch tonight, today's stories, new OTT releases, box office and trending songs.",
    path: paths.ig(),
    noindex: true,
  });
}

const BIG = "flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-surface p-3 font-semibold hover:bg-surface-2";

async function Body() {
  const today = await cachedToday();
  const [s, ig, slots, moods] = await Promise.all([getSettings(), getIgData(today), getHomepageSlots(), getMoodIndex()]);
  const withItems = moods.moods.filter((m) => moods.items.some((i) => i.mood_id === m.id));
  const pick = moodOfDay(withItems, slots, today);
  const moodTiles = pick ? [pick, ...withItems.filter((m) => m.id !== pick.id)] : withItems;
  const instagram = s.social_links.instagram;

  return (
    <div className="mx-auto max-w-md px-4 pt-8 pb-6">
      <header className="text-center">
        <p className="font-display text-3xl font-bold">{s.site_name}</p>
        <p className="mt-1 text-muted">What to watch tonight, sorted by mood</p>
        <Link href="/" className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold text-link underline">
          Visit the full site
        </Link>
      </header>
      <h1 className="sr-only">{s.site_name} links</h1>

      {ig.pinned.length > 0 && (
        <section aria-labelledby="ig-pinned" className="mt-6">
          <h2 id="ig-pinned" className="sr-only">
            Pinned
          </h2>
          <ul className="space-y-3">
            {ig.pinned.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className={`${BIG} border-2 border-accent`}>
                  <span className="w-14 shrink-0">{p.image ? <CoverImage media={p.image} ratio="1/1" sizes="56px" /> : <TitleCard title={p.title} ratio="1/1" />}</span>
                  <span className="leading-snug">{p.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ig.today.length > 0 && (
        <section aria-labelledby="ig-today" className="mt-8">
          <h2 id="ig-today" className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
            {ig.latest ? "Latest stories" : "Today"}
          </h2>
          <ul className="space-y-3">
            {ig.today.map((p) => (
              <li key={p.id}>
                <Link href={paths.post(p.slug)} className={BIG}>
                  <span className="w-20 shrink-0">{p.cover ? <CoverImage media={p.cover} sizes="80px" /> : <TitleCard title={p.title} />}</span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold tracking-wide text-muted uppercase">{p.category_name}</span>
                    <span className="block leading-snug">{p.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {moodTiles.length > 0 && (
        <section aria-labelledby="ig-moods" className="mt-8">
          <h2 id="ig-moods" className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
            Watch tonight
          </h2>
          <ul className="grid grid-cols-2 gap-3">
            {moodTiles.map((m) => (
              <li key={m.id}>
                <Link href={paths.mood(m.slug)} className={`flex min-h-20 flex-col justify-center rounded-2xl border p-3 hover:bg-surface-2 ${m.id === pick?.id ? "border-2 border-accent bg-surface" : "border-border bg-surface"}`}>
                  <span className="font-display font-bold">{m.name}</span>
                  {m.tagline && <span className="text-xs text-muted">{m.tagline}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="ig-week" className="mt-8">
        <h2 id="ig-week" className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
          This week
        </h2>
        <ul className="space-y-3">
          <li>
            <Link href={paths.ottThisWeek()} className={BIG}>
              New on OTT this week
            </Link>
          </li>
          <li>
            <Link href={paths.boxOffice()} className={BIG}>
              Box office now
            </Link>
          </li>
          <li>
            <Link href={paths.songsThisWeek()} className={BIG}>
              Trending songs
            </Link>
          </li>
        </ul>
      </section>

      <footer className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
        {instagram && (
          <a href={instagram} rel="noopener me" className="inline-flex min-h-12 items-center text-link underline">
            Instagram
          </a>
        )}
        <Link href="/about" className="inline-flex min-h-12 items-center text-link underline">
          About
        </Link>
        <Link href="/privacy" className="inline-flex min-h-12 items-center text-link underline">
          Privacy
        </Link>
      </footer>
    </div>
  );
}

export default function IgPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <Body />
    </Suspense>
  );
}
