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

/** Home (public prd 9.1). Week-based sections arrive with admin Phase 2 and 3. */
export default async function HomePage() {
  const [s, { top, more }, { movies }] = await Promise.all([getSettings(), homeStories(), listMovies({ page: 1 })]);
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
