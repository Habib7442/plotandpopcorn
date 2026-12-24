import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Image from "next/image";
import { search, type SearchHit } from "@/lib/site/queries/search";
import { listMovies } from "@/lib/site/queries/movies";
import { getSettings } from "@/lib/site/queries/settings";
import { paths, refPath } from "@/lib/site/paths";
import { pageTitle } from "@/lib/site/seo";
import { MovieCard } from "@/components/site/MovieCard";

type Props = PageProps<"/search">;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: pageTitle("Search", s.site_name), robots: { index: false, follow: true } };
}

const GROUPS: { kind: SearchHit["kind"]; title: string }[] = [
  { kind: "movie", title: "Movies" },
  { kind: "post", title: "News" },
  { kind: "person", title: "People" },
];

async function Results({ searchParams }: Pick<Props, "searchParams">) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim() : "";
  if (!q) return null;
  if (q.length < 2) return <p className="mt-6">Type at least 2 letters.</p>;
  if (q.length > 80) return <p className="mt-6">That search is too long. Use 80 characters or fewer.</p>;
  const hits = await search(q);
  if (hits.length === 0) {
    const { movies } = await listMovies({ page: 1 });
    return (
      <div className="mt-6">
        <p>Nothing found for &lsquo;{q}&rsquo;.</p>
        <p className="mt-2">
          Try{" "}
          <Link href={paths.movies()} className="text-link underline">
            Movies
          </Link>{" "}
          or{" "}
          <Link href={paths.news()} className="text-link underline">
            News
          </Link>
          .
        </p>
        {movies.length > 0 && (
          <section aria-labelledby="newest" className="mt-8">
            <h2 id="newest" className="mb-4 text-xl font-bold">
              Newest movies
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {movies.slice(0, 6).map((m) => (
                <MovieCard key={m.id} movie={m} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }
  return (
    <div className="mt-6 space-y-8">
      <p className="text-sm text-muted" aria-live="polite">
        {hits.length} {hits.length === 1 ? "result" : "results"} for &lsquo;{q}&rsquo;
      </p>
      {GROUPS.map((g) => {
        const items = hits.filter((h) => h.kind === g.kind);
        if (!items.length) return null;
        return (
          <section key={g.kind} aria-labelledby={`r-${g.kind}`}>
            <h2 id={`r-${g.kind}`} className="mb-3 text-xl font-bold">
              {g.title}
            </h2>
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {items.map((h) => (
                <li key={`${h.kind}-${h.slug}`} className="relative flex items-center gap-3 px-4 py-3">
                  {h.image ? (
                    <Image src={h.image.url} alt="" width={48} height={48} className="size-12 rounded object-cover" />
                  ) : (
                    <span aria-hidden="true" className="size-12 rounded bg-surface-2" />
                  )}
                  <span className="min-w-0">
                    <Link href={refPath(h.kind, h.slug)} className="font-semibold after:absolute after:inset-0 hover:underline">
                      {h.title}
                    </Link>
                    {h.subtitle && <span className="block text-sm text-muted">{h.subtitle}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

async function SearchForm({ searchParams }: Pick<Props, "searchParams">) {
  const raw = (await searchParams).q;
  return (
    <form action="/search" role="search" className="mt-5 flex max-w-xl gap-2">
      <label htmlFor="q" className="sr-only">
        Search movies, news and people
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={typeof raw === "string" ? raw : ""}
        maxLength={80}
        placeholder="Search movies, news and people"
        className="h-12 min-w-0 flex-1 rounded-full border border-border bg-surface px-5 text-base"
      />
      <button type="submit" className="h-12 rounded-full bg-accent px-6 font-semibold text-accent-fg">
        Search
      </button>
    </form>
  );
}

/** Search (public prd 9.16): plain GET, works without JavaScript; noindex. */
export default function SearchPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-[900px] px-4 pt-8">
      <h1 className="text-3xl font-bold">Search</h1>
      <Suspense fallback={<div className="mt-5 h-12 max-w-xl rounded-full bg-surface-2" />}>
        <SearchForm searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p className="mt-6 text-muted">Searching…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
