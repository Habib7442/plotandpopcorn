import Link from "next/link";
import type { Person as PersonLd, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { label, ROLE } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import type { PersonPage } from "@/lib/site/queries/people";
import type { Credit, RefMap, Settings } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { CoverImage } from "../CoverImage";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { PostCard } from "../PostCard";

const LINK_LABEL: Record<string, string> = { website: "Official website", instagram: "Instagram", x: "X", youtube: "YouTube", facebook: "Facebook", imdb: "IMDb" };

function Filmography({ title, credits }: { title: string; credits: Credit[] }) {
  if (!credits.length) return null;
  // One line per movie, with every role the person had on it.
  const byMovie = new Map<string, Credit[]>();
  for (const c of credits) byMovie.set(c.movie_id, [...(byMovie.get(c.movie_id) ?? []), c]);
  return (
    <div>
      <h3 className="mb-2 text-lg font-bold">{title}</h3>
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {[...byMovie.values()].map((cs) => (
          <li key={cs[0].movie_id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
            <Link href={paths.movie(cs[0].movie_slug)} className="font-semibold text-link underline">
              {cs[0].movie_title} ({cs[0].year})
            </Link>
            <span className="text-sm text-muted">
              {cs.map((c) => (c.role === "actor" && c.character_name ? `as ${c.character_name}` : label(ROLE, c.role))).join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Person page (public prd 9.13): filmography and news, never personal life. */
export function PersonView({ data, refs, today }: { data: PersonPage; settings: Settings; refs: RefMap; today: string }) {
  const { person: p } = data;
  const upcoming = data.credits.filter((c) => ["announced", "upcoming"].includes(c.release_status) || (c.release_date_india && c.release_date_india > today));
  const released = data.credits.filter((c) => !upcoming.includes(c));
  const links = Object.entries(p.official_links ?? {}).filter(([, v]) => typeof v === "string" && v.startsWith("https://"));
  const showImage = p.image && (p.image.origin === "licensed" || p.image.origin === "press_kit" || p.image.origin === "own_made");
  const initials = p.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const ld: WithContext<PersonLd> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: p.name,
    url: absoluteUrl(paths.person(p.slug)),
    ...(links.length ? { sameAs: links.map(([, v]) => v) } : {}),
    ...(p.image && (p.image.origin === "licensed" || p.image.origin === "press_kit") ? { image: p.image.url } : {}),
  };

  return (
    <div className="mx-auto max-w-[900px] px-4 pt-6">
      <Breadcrumbs items={[{ name: p.name, href: paths.person(p.slug) }]} />
      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="w-32 shrink-0">
          {showImage ? (
            <CoverImage media={p.image!} ratio="1/1" credit priority sizes="128px" />
          ) : (
            <div aria-hidden="true" className="flex aspect-square w-32 items-center justify-center rounded-full bg-surface-2 font-display text-4xl font-bold text-muted">
              {initials}
            </div>
          )}
        </div>
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">{p.name}</h1>
          {p.also_known_as.length > 0 && <p className="mt-1 text-muted">Also known as {p.also_known_as.join(", ")}</p>}
          {links.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {links.map(([k, v]) => (
                <li key={k}>
                  <a href={v} rel="noopener" className="text-link underline">
                    {LINK_LABEL[k] ?? k}
                    <span className="sr-only"> (opens external site)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      {p.short_bio_md && (
        <div className="mt-8">
          <Markdown source={p.short_bio_md} refs={refs} allowlist={[]} />
        </div>
      )}

      {data.credits.length > 0 && (
        <section aria-labelledby="filmography" className="mt-10 space-y-6">
          <h2 id="filmography" className="text-2xl font-bold">
            Filmography
          </h2>
          <Filmography title="Upcoming" credits={upcoming} />
          <Filmography title="Released" credits={released} />
        </section>
      )}

      {data.posts.length > 0 && (
        <section aria-labelledby="news" className="mt-10">
          <h2 id="news" className="mb-4 text-2xl font-bold">
            News
          </h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {data.posts.map((post) => (
              <PostCard key={post.id} post={post} size="small" />
            ))}
          </div>
        </section>
      )}

      <JsonLd data={ld} />
    </div>
  );
}
