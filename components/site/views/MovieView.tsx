import Link from "next/link";
import type { Movie as MovieLd, TVSeries, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { CERTIFICATE, INDUSTRY, KIND, label, LANGUAGE, ROLE, runtime } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import type { MoviePage } from "@/lib/site/queries/movies";
import { releaseLine } from "@/lib/site/release";
import type { Credit, RefMap } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { CorrectionNotes } from "../CorrectionNotes";
import { CoverImage } from "../CoverImage";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { PostCard } from "../PostCard";
import { SourceList } from "../SourceList";
import { TitleCard } from "../TitleCard";
import { WhereToWatch } from "../WhereToWatch";
import { YouTubeFacade } from "../YouTubeFacade";

const CREW_ORDER = ["director", "music_director", "writer", "producer", "cinematographer", "editor", "other"];
const LINK_LABEL: Record<string, string> = { website: "Official website", instagram: "Instagram", x: "X", youtube: "YouTube", facebook: "Facebook" };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

function PersonName({ c }: { c: Credit }) {
  return c.person_slug ? (
    <Link href={paths.person(c.person_slug)} className="font-semibold text-link underline">
      {c.person_name}
    </Link>
  ) : (
    <span className="font-semibold">{c.person_name}</span>
  );
}

const isoDuration = (min: number) => `PT${Math.floor(min / 60) ? `${Math.floor(min / 60)}H` : ""}${min % 60 ? `${min % 60}M` : ""}`;

/** Movie or series page (public prd 9.5), for the live page and the draft preview. */
export function MovieView({ data, refs }: { data: MoviePage; refs: RefMap }) {
  const { movie: m } = data;
  const actors = data.credits.filter((c) => c.role === "actor");
  const crew = data.credits.filter((c) => c.role !== "actor").sort((a, b) => CREW_ORDER.indexOf(a.role) - CREW_ORDER.indexOf(b.role) || a.billing_order - b.billing_order);
  const releaseSource = data.sources.find((s) => s.field === "release_date");
  const upcoming = ["announced", "upcoming"].includes(m.release_status);
  const links = Object.entries(m.official_links ?? {}).filter(([, v]) => typeof v === "string" && v.startsWith("https://"));
  const chips = [
    label(KIND, m.kind),
    label(INDUSTRY, m.industry),
    m.certificate ? label(CERTIFICATE, m.certificate) : "",
    runtime(m.runtime_minutes),
    m.season_count ? `${m.season_count} season${m.season_count > 1 ? "s" : ""}` : "",
    ...(m.languages.length ? m.languages : [m.original_language]).map((l) => label(LANGUAGE, l)),
    ...m.genres,
  ].filter(Boolean);

  const url = absoluteUrl(paths.movie(m.slug));
  const ld: WithContext<MovieLd | TVSeries> = {
    "@context": "https://schema.org",
    "@type": m.kind === "series" ? "TVSeries" : "Movie",
    name: m.title,
    url,
    ...(m.poster ? { image: m.poster.url } : {}),
    ...(m.release_date_india && m.release_date_precision === "day" ? { dateCreated: m.release_date_india } : {}),
    director: crew.filter((c) => c.role === "director").map((c) => ({ "@type": "Person" as const, name: c.person_name, ...(c.person_slug ? { url: absoluteUrl(paths.person(c.person_slug)) } : {}) })),
    actor: actors.slice(0, 10).map((c) => ({ "@type": "Person" as const, name: c.person_name, ...(c.person_slug ? { url: absoluteUrl(paths.person(c.person_slug)) } : {}) })),
    ...(m.genres.length ? { genre: m.genres } : {}),
    inLanguage: m.original_language,
    ...(m.runtime_minutes && m.kind !== "series" ? { duration: isoDuration(m.runtime_minutes) } : {}),
    ...(m.certificate && m.certificate !== "not_certified" ? { contentRating: label(CERTIFICATE, m.certificate) } : {}),
    ...(m.official_links?.website?.startsWith("https://") ? { sameAs: m.official_links.website } : {}),
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Movies", href: paths.movies() }, { name: `${m.title} (${m.year})`, href: paths.movie(m.slug) }]} />

      {/* 1. Hero */}
      <header className="mt-6 grid gap-6 sm:grid-cols-[220px_1fr] md:grid-cols-[260px_1fr]">
        <div className="mx-auto w-48 sm:w-full">
          {m.poster ? <CoverImage media={m.poster} ratio="2/3" priority credit sizes="(min-width: 768px) 260px, 192px" /> : <TitleCard title={m.title} label={String(m.year)} ratio="2/3" />}
        </div>
        <div>
          <h1 className="text-3xl font-bold md:text-5xl">
            {m.title} <span className="font-sans text-2xl font-normal text-muted md:text-3xl">({m.year})</span>
          </h1>
          {m.original_title && m.original_title !== m.title && (
            <p lang={m.original_language === "other" ? undefined : m.original_language} className="mt-1 text-lg text-muted">
              {m.original_title}
            </p>
          )}
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Details">
            {chips.map((c) => (
              <li key={c} className="rounded-full border border-border px-3 py-1 text-sm">
                {c}
              </li>
            ))}
          </ul>
          {/* 2. Release line */}
          <p className="mt-5 text-xl font-semibold">{releaseLine(m, data.availability)}</p>
          {releaseSource && (
            <p className="mt-1 text-sm text-muted">
              Source:{" "}
              <a href={releaseSource.url} rel="noopener" className="text-link underline">
                {releaseSource.publisher}
              </a>
            </p>
          )}
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-10">
          {/* 4. Should you watch? */}
          {m.verdict_md && (
            <section aria-labelledby="verdict" className="rounded-xl border-2 border-accent bg-surface p-5">
              <h2 id="verdict" className="text-2xl font-bold">
                Should you watch?
              </h2>
              <Markdown source={m.verdict_md} refs={refs} allowlist={[]} className="prose-site mt-3" />
            </section>
          )}

          {/* 5. Trailer */}
          {m.trailer_youtube_id && (
            <section aria-labelledby="trailer">
              <h2 id="trailer" className="mb-3 text-2xl font-bold">
                Trailer
              </h2>
              <YouTubeFacade id={m.trailer_youtube_id} title={m.title} label="Play trailer" />
            </section>
          )}

          {/* 6. Synopsis */}
          {m.synopsis_md && (
            <section aria-labelledby="synopsis">
              <h2 id="synopsis" className="mb-3 text-2xl font-bold">
                Synopsis
              </h2>
              <Markdown source={m.synopsis_md} refs={refs} allowlist={[]} />
            </section>
          )}

          {/* 9. Cast and crew */}
          {data.credits.length > 0 && (
            <section aria-labelledby="cast">
              <h2 id="cast" className="mb-4 text-2xl font-bold">
                Cast and crew
              </h2>
              {actors.length > 0 && (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {actors.map((c) => (
                    <li key={`${c.person_id}-${c.character_name}`} className="flex items-center gap-3">
                      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold text-muted">
                        {initials(c.person_name)}
                      </span>
                      <span>
                        <PersonName c={c} />
                        {c.character_name && <span className="block text-sm text-muted">as {c.character_name}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {crew.length > 0 && (
                <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                  {CREW_ORDER.filter((r) => crew.some((c) => c.role === r)).map((r) => (
                    <div key={r} className="contents">
                      <dt className="text-muted">{label(ROLE, r)}</dt>
                      <dd>
                        {crew
                          .filter((c) => c.role === r)
                          .map((c, i) => (
                            <span key={c.person_id}>
                              {i > 0 && ", "}
                              <PersonName c={c} />
                            </span>
                          ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}

          {/* 11. News */}
          {data.posts.length > 0 && (
            <section aria-labelledby="news">
              <h2 id="news" className="mb-4 text-2xl font-bold">
                News about {m.title}
              </h2>
              <div className="grid gap-6 sm:grid-cols-2">
                {data.posts.map((p) => (
                  <PostCard key={p.id} post={p} size="small" />
                ))}
              </div>
            </section>
          )}

          <CorrectionNotes items={data.corrections} />
          <SourceList
            heading="Sources for these facts"
            id="movie-sources"
            items={data.sources.map((s) => ({ url: s.url, publisher: s.publisher, claim: s.claim, checked_on: s.checked_on, source_type: s.source_type, field: s.field }))}
          />
        </div>

        <aside className="space-y-8">
          {/* 3. Where to watch */}
          <section aria-labelledby="where" className="rounded-xl border border-border bg-surface p-5">
            <h2 id="where" className="mb-3 text-xl font-bold">
              Where to watch
            </h2>
            <WhereToWatch rows={data.availability} upcoming={upcoming} />
          </section>

          {/* 12. Official links */}
          {links.length > 0 && (
            <section aria-labelledby="links">
              <h2 id="links" className="mb-2 text-lg font-bold">
                Official links
              </h2>
              <ul className="space-y-1">
                {links.map(([k, v]) => (
                  <li key={k}>
                    <a href={v} rel="noopener" className="text-link underline">
                      {LINK_LABEL[k] ?? k}
                      <span className="sr-only"> (opens external site)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 13. Production */}
          {m.production_houses.length > 0 && (
            <section aria-labelledby="production">
              <h2 id="production" className="mb-2 text-lg font-bold">
                Production
              </h2>
              <p>{m.production_houses.join(", ")}</p>
            </section>
          )}
        </aside>
      </div>

      <JsonLd data={ld} />
    </div>
  );
}
