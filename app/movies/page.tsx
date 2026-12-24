import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import type { CollectionPage, WithContext } from "schema-dts";
import { notFound, permanentRedirect } from "next/navigation";
import { listMovies, MOVIE_PAGE_SIZE, type MovieFilters } from "@/lib/site/queries/movies";
import { getSettings } from "@/lib/site/queries/settings";
import { absoluteUrl } from "@/lib/site/env";
import { INDUSTRY, KIND, RELEASE_STATUS } from "@/lib/site/labels";
import { readPage } from "@/lib/site/page-param";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { MovieCard } from "@/components/site/MovieCard";
import { PageSkeleton } from "@/components/site/PageSkeleton";
import { Pagination } from "@/components/site/Pagination";

type Props = PageProps<"/movies">;
type SP = Awaited<Props["searchParams"]>;

function readFilters(sp: SP): Omit<MovieFilters, "page"> {
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const industry = one(sp.industry);
  const status = one(sp.status);
  const kind = one(sp.kind);
  return {
    industry: industry && industry in INDUSTRY ? industry : undefined,
    status: status && status in RELEASE_STATUS ? status : undefined,
    kind: kind && kind in KIND ? kind : undefined,
  };
}

function href(f: Omit<MovieFilters, "page">, page = 1) {
  const q = new URLSearchParams();
  if (f.industry) q.set("industry", f.industry);
  if (f.status) q.set("status", f.status);
  if (f.kind) q.set("kind", f.kind);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/movies?${s}` : "/movies";
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const f = readFilters(sp);
  const filtered = Boolean(f.industry || f.status || f.kind);
  const s = await getSettings();
  const page = readPage(sp.page);
  const n = typeof page === "number" ? page : 1;
  return buildMetadata({
    title: pageTitle(n > 1 ? `Movies and series, page ${n}` : "Movies and series", s.site_name),
    description: "Bollywood, South Indian, Hollywood and OTT films and series: release dates, cast and where to watch in India.",
    // Filtered views are noindex with a canonical to the plain list (public prd 7.3).
    path: filtered ? paths.movies() : href({}, n),
    noindex: filtered,
  });
}

const STATUS_LINKS = [
  { label: "In theatres", status: "in_theatres" },
  { label: "Coming soon", status: "upcoming" },
  { label: "On OTT", status: "on_ott" },
];

async function MoviesBody({ searchParams }: Pick<Props, "searchParams">) {
  const sp = await searchParams;
  const f = readFilters(sp);
  const page = readPage(sp.page);
  if (page === "redirect") permanentRedirect(href(f));
  if (page === null) notFound();
  const { movies, total } = await listMovies({ ...f, page });
  const pages = Math.max(1, Math.ceil(total / MOVIE_PAGE_SIZE));
  if (page > pages) notFound();
  const ld: WithContext<CollectionPage> = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Movies and series", url: absoluteUrl(paths.movies()) };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Movies", href: paths.movies() }]} />
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">Movies and series</h1>

      <nav aria-label="Quick links" className="mt-5">
        <ul className="flex flex-wrap gap-2">
          {STATUS_LINKS.map((l) => (
            <li key={l.status}>
              <Link
                href={href({ status: l.status })}
                aria-current={f.status === l.status && !f.industry && !f.kind ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 font-medium ${f.status === l.status ? "border-accent bg-accent text-accent-fg" : "border-border hover:bg-surface-2"}`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Plain GET form: works without JavaScript. */}
      <form action="/movies" className="mt-5 flex flex-wrap items-end gap-3">
        {(
          [
            ["industry", "Industry", INDUSTRY, f.industry],
            ["status", "Release status", RELEASE_STATUS, f.status],
            ["kind", "Kind", KIND, f.kind],
          ] as const
        ).map(([name, labelText, dict, value]) => (
          <div key={name}>
            <label htmlFor={`f-${name}`} className="mb-1 block text-sm font-medium">
              {labelText}
            </label>
            <select id={`f-${name}`} name={name} defaultValue={value ?? ""} className="h-11 rounded-lg border border-border bg-surface px-3">
              <option value="">All</option>
              {Object.entries(dict).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        ))}
        <button type="submit" className="h-11 rounded-full bg-accent px-5 font-semibold text-accent-fg">
          Show
        </button>
        {(f.industry || f.status || f.kind) && (
          <Link href="/movies" className="inline-flex h-11 items-center px-2 text-link underline">
            Clear filters
          </Link>
        )}
      </form>

      <p className="mt-6 text-sm text-muted" aria-live="polite">
        {total.toLocaleString("en-IN")} {total === 1 ? "title" : "titles"}
      </p>
      {movies.length === 0 ? (
        <p className="mt-6">No movies match these filters yet.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {movies.map((m) => (
            <MovieCard key={m.id} movie={m} headingLevel={2} />
          ))}
        </div>
      )}
      <Pagination page={page} pages={pages} href={(n) => href(f, n)} />
      <JsonLd data={ld} />
    </div>
  );
}

export default function MoviesPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <MoviesBody searchParams={searchParams} />
    </Suspense>
  );
}
