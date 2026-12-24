import Link from "next/link";

/** Public prd 9.19. Next.js adds noindex to not-found responses. */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">We couldn&apos;t find that page.</h1>
      <p className="mt-3 text-muted">It may have moved, or the link may be wrong.</p>
      <form action="/search" role="search" className="mx-auto mt-8 flex max-w-md gap-2">
        <label htmlFor="nf-q" className="sr-only">
          Search movies, news and people
        </label>
        <input id="nf-q" name="q" type="search" maxLength={80} placeholder="Search movies, news and people" className="h-12 min-w-0 flex-1 rounded-full border border-border bg-surface px-5" />
        <button type="submit" className="h-12 rounded-full bg-accent px-6 font-semibold text-accent-fg">
          Search
        </button>
      </form>
      <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2">
        <li>
          <Link href="/" className="text-link underline">
            Home
          </Link>
        </li>
        <li>
          <Link href="/news" className="text-link underline">
            Latest news
          </Link>
        </li>
        <li>
          <Link href="/movies" className="text-link underline">
            Movies
          </Link>
        </li>
      </ul>
    </div>
  );
}
