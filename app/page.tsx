import Link from "next/link";
import type { Metadata } from "next";
import type { Organization, WebSite, WithContext } from "schema-dts";
import { homeStories } from "@/lib/site/queries/posts";
import { getSettings } from "@/lib/site/queries/settings";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import { buildMetadata, description } from "@/lib/site/seo";
import { PostCard } from "@/components/site/PostCard";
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
  const [s, { top, more }] = await Promise.all([getSettings(), homeStories()]);
  const ld: WithContext<WebSite | Organization>[] = [
    { "@context": "https://schema.org", "@type": "WebSite", name: s.site_name, url: absoluteUrl("/") },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: s.site_name,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/logo.png"),
      ...(s.social_links.instagram ? { sameAs: [s.social_links.instagram] } : {}),
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6">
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
        <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <section aria-labelledby="top-story">
            <h2 id="top-story" className="sr-only">
              Top story
            </h2>
            <PostCard post={top} size="large" priority headingLevel={3} />
          </section>
          {more.length > 0 && (
            <section aria-labelledby="more-stories">
              <h2 id="more-stories" className="mb-4 text-xl font-bold">
                More stories
              </h2>
              <div className="space-y-5">
                {more.map((p) => (
                  <PostCard key={p.id} post={p} size="small" />
                ))}
              </div>
              <p className="mt-6">
                <Link href={paths.news()} className="font-semibold text-link underline">
                  All news
                </Link>
              </p>
            </section>
          )}
        </div>
      )}

      <JsonLd data={ld} />
    </div>
  );
}
