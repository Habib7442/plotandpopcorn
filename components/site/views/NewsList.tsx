import Link from "next/link";
import type { CollectionPage, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import type { Category, PostCardData } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { JsonLd } from "../JsonLd";
import { Pagination } from "../Pagination";
import { PostCard } from "../PostCard";

/** News list and category pages (public prd 9.2). */
export function NewsList({
  heading,
  intro,
  posts,
  page,
  pages,
  categories,
  current,
}: {
  heading: string;
  intro?: string | null;
  posts: PostCardData[];
  page: number;
  pages: number;
  categories: Category[];
  current?: Category;
}) {
  const path = current ? paths.category(current.slug) : paths.news();
  const ld: WithContext<CollectionPage> = { "@context": "https://schema.org", "@type": "CollectionPage", name: heading, url: absoluteUrl(path) };
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6">
      <Breadcrumbs items={current ? [{ name: "News", href: paths.news() }, { name: current.name, href: path }] : [{ name: "News", href: path }]} />
      <h1 className="mt-4 text-3xl font-bold md:text-4xl">{heading}</h1>
      {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}

      {categories.length > 0 && (
        <nav aria-label="Categories" className="mt-6">
          <ul className="flex flex-wrap gap-2">
            <li>
              <Link href={paths.news()} aria-current={!current ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 font-medium ${!current ? "border-accent bg-accent text-accent-fg" : "border-border hover:bg-surface-2"}`}>
                All
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={paths.category(c.slug)}
                  aria-current={current?.id === c.id ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full border px-4 font-medium ${current?.id === c.id ? "border-accent bg-accent text-accent-fg" : "border-border hover:bg-surface-2"}`}
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {posts.length === 0 ? (
        <p className="mt-10">
          No stories{current ? ` in ${current.name}` : ""} yet.{" "}
          {current && (
            <Link href={paths.news()} className="text-link underline">
              See all news
            </Link>
          )}
        </p>
      ) : (
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p, i) => (
            <PostCard key={p.id} post={p} priority={page === 1 && i === 0} headingLevel={2} />
          ))}
        </div>
      )}

      <Pagination page={page} pages={pages} href={(n) => (current ? paths.category(current.slug, n) : paths.news(n))} />
      <JsonLd data={ld} />
    </div>
  );
}
