import Link from "next/link";
import type { Metadata } from "next";
import type { Organization, WebSite, WithContext } from "schema-dts";
import { homeStories } from "@/lib/site/queries/posts";
import { getSettings, socialProfiles } from "@/lib/site/queries/settings";
import { listMovies } from "@/lib/site/queries/movies";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import { buildMetadata, description } from "@/lib/site/seo";
import { PostCard } from "@/components/site/PostCard";
import { MovieCard } from "@/components/site/MovieCard";
import { JsonLd } from "@/components/site/JsonLd";
import { TRUST_LINKS } from "@/components/site/Footer";
import { getOttWeek, listRoundups, listTrackers, releasingInWeek, splitTrackers } from "@/lib/site/queries/release";
import { cachedToday } from "@/lib/site/clock";
import { addDays, weekStart } from "@/lib/site/week";
import { daysText } from "@/lib/site/boxoffice";
import { CoverImage } from "@/components/site/CoverImage";
import { TitleCard } from "@/components/site/TitleCard";
import { HeadlineCards } from "@/components/site/release/HeadlineCards";
import { SentimentBar } from "@/components/site/release/SentimentBar";

function SectionHead({ id, title, href, more }: { id: string; title: string; href: string; more: string }) {
  return (
    <div className="mb-5 flex items-baseline justify-between gap-4">
      <h2 id={id} className="font-display text-xl font-bold">
        {title}
      </h2>
      <Link href={href} className="text-sm font-semibold text-link hover:underline">
        {more} →
      </Link>
    </div>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const [s, { top }] = await Promise.all([getSettings(), homeStories()]);
  const full = `${s.site_name}: what to watch tonight, OTT releases, box office and reviews`;
  return buildMetadata({
    title: full.length <= 60 ? full : `${s.site_name}: what to watch tonight, OTT and box office`.slice(0, 60),
    description: description(s.tagline, "What to watch tonight, new OTT releases, box office and reviews for Indian viewers."),
    path: "/",
    // No live posts yet (pre-launch): keep the home out of search (public prd 9.1).
    noindex: !top,
  });
}

/** Home (public prd 9.1). Mood and songs sections arrive with admin Phase 3. */
export default async function HomePage() {
  const today = await cachedToday();
  const friday = weekStart(today);
  const [s, { top, more }, { movies }, releasing, ottWeek, trackers, roundups] = await Promise.all([
    getSettings(),
    homeStories(),
    listMovies({ page: 1 }),
    releasingInWeek(friday),
    getOttWeek(friday),
    listTrackers(),
    listRoundups(),
  ]);
  const running = splitTrackers(trackers, today).running.slice(0, 3);
  const since = addDays(today, -14);
  const freshRoundups = roundups.filter((r) => r.counts.total > 0 && (r.movie.roundup_updated_at ?? "").slice(0, 10) >= since).slice(0, 3);
  const ottItems = [...ottWeek.rows].sort((a, b) => a.platform_name.localeCompare(b.platform_name)).slice(0, 8);
  const ld: WithContext<WebSite | Organization>[] = [
    { "@context": "https://schema.org", "@type": "WebSite", name: s.site_name, url: absoluteUrl("/") },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: s.site_name,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/logo.png"),
      ...(socialProfiles(s).length ? { sameAs: socialProfiles(s).map((p) => p.url) } : {}),
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6 pb-4 md:pt-8">
      <h1 className="sr-only">{s.site_name}: what to watch tonight</h1>

      {!top ? (
        <section className="mx-auto max-w-2xl py-16 text-center">
          <p className="font-display text-4xl font-bold md:text-5xl">{s.site_name}</p>
          {s.tagline && <p className="mt-3 text-xl text-muted">{s.tagline}</p>}
          <p className="mt-8">Our first stories are on the way.</p>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2">
            {TRUST_LINKS.slice(0, 3).map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-link underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="space-y-12">
          <section aria-labelledby="top-story">
            <h2 id="top-story" className="sr-only">
              Top story
            </h2>
            <PostCard post={top} size="hero" priority headingLevel={3} />
          </section>

          {more.length > 0 && (
            <section aria-labelledby="latest-news" className="border-t border-border pt-8">
              <div className="mb-5 flex items-baseline justify-between gap-4">
                <h2 id="latest-news" className="font-display text-xl font-bold">
                  Latest news
                </h2>
                <Link href={paths.news()} className="text-sm font-semibold text-link hover:underline">
                  All news →
                </Link>
              </div>
              <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                {more.map((p) => (
                  <PostCard key={p.id} post={p} size="medium" />
                ))}
              </div>
            </section>
          )}

          {releasing.length > 0 && (
            <section aria-labelledby="releasing" className="border-t border-border pt-8">
              <SectionHead id="releasing" title="Releasing this week" href={paths.releasesMonth(today.slice(0, 7))} more="Full release calendar" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {releasing.map((m) => (
                  <div key={m.id}>
                    <MovieCard movie={m} />
                    {m.trailer_youtube_id && (
                      <Link href={`${paths.movie(m.slug)}#trailer`} className="mt-1 inline-block rounded-full border border-border px-2 py-0.5 text-xs font-semibold hover:bg-surface-2">
                        Trailer
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {ottItems.length > 0 && (
            <section aria-labelledby="ott-week" className="border-t border-border pt-8">
              <SectionHead id="ott-week" title="New on OTT this week" href={paths.ottThisWeek()} more="All OTT releases this week" />
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {ottItems.map((r) => (
                  <li key={r.id} className="flex gap-3 rounded-xl border border-border bg-surface p-2.5">
                    <div className="w-14 shrink-0">
                      {r.poster ? <CoverImage media={r.poster} ratio="2/3" sizes="56px" /> : <TitleCard title={r.movie_title} ratio="2/3" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{r.platform_name}</p>
                      <h3 className="font-bold leading-snug">
                        <Link href={paths.movie(r.movie_slug)} className="hover:underline">
                          {r.movie_title}
                        </Link>
                      </h3>
                      {!r.confirmed && <p className="text-xs font-medium text-muted">Expected</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {running.length > 0 && (
            <section aria-labelledby="bo-now" className="border-t border-border pt-8">
              <SectionHead id="bo-now" title="Box office now" href={paths.boxOffice()} more="All trackers" />
              <div className="grid gap-5 md:grid-cols-3">
                {running.map((t) => (
                  <article key={t.movie.id} className="space-y-3">
                    <h3 className="font-bold">
                      <Link href={paths.tracker(t.movie.slug)} className="hover:underline">
                        {t.movie.title}
                      </Link>
                      {t.lastDay !== null && <span className="font-normal text-muted"> · {daysText(t.lastDay)}</span>}
                    </h3>
                    <HeadlineCards cards={t.cards.slice(0, 1)} compact />
                  </article>
                ))}
              </div>
            </section>
          )}

          {freshRoundups.length > 0 && (
            <section aria-labelledby="latest-reviews" className="border-t border-border pt-8">
              <SectionHead id="latest-reviews" title="Latest reviews" href={paths.reviews()} more="All review roundups" />
              <div className="grid gap-5 md:grid-cols-3">
                {freshRoundups.map(({ movie: m, counts }) => (
                  <article key={m.id} className="space-y-2 rounded-xl border border-border bg-surface p-4">
                    <h3 className="font-bold">
                      <Link href={paths.roundup(m.slug)} className="hover:underline">
                        {m.title}: what critics say
                      </Link>
                    </h3>
                    <SentimentBar counts={counts} size="sm" />
                  </article>
                ))}
              </div>
            </section>
          )}

          {movies.length > 0 && (
            <section aria-labelledby="new-movies" className="border-t border-border pt-8">
              <div className="mb-5 flex items-baseline justify-between gap-4">
                <h2 id="new-movies" className="font-display text-xl font-bold">
                  New in movies
                </h2>
                <Link href={paths.movies()} className="text-sm font-semibold text-link hover:underline">
                  All movies →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {movies.slice(0, 6).map((m) => (
                  <MovieCard key={m.id} movie={m} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <JsonLd data={ld} />
    </div>
  );
}
