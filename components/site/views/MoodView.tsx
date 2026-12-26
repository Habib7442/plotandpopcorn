import Link from "next/link";
import type { ItemList, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { paths } from "@/lib/site/paths";
import type { MoodPage } from "@/lib/site/queries/discovery";
import type { RefMap } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { CoverImage } from "../CoverImage";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { PostCard } from "../PostCard";
import { TitleCard } from "../TitleCard";
import { FilterBar } from "../release/FilterBar";
import { filterData, itemMeta, MoodChips, moodFilters, moodHeading, WatchLine } from "../mood/MoodBits";

/** Mood page (public prd 9.12): numbered picks with why-watch, where to watch and Sponsored labels. */
export function MoodView({ data, refs }: { data: MoodPage; refs: RefMap }) {
  const { mood, items, availability, platforms, others, posts } = data;
  const title = moodHeading(mood);
  const { groups, toggles } = moodFilters(items, platforms);
  // Sponsored items stay in the list markup, with no extra markup (public prd 9.12 SEO).
  const ld: WithContext<ItemList> | null = items.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: title,
        itemListElement: items.map((i, n) => ({ "@type": "ListItem", position: n + 1, url: absoluteUrl(paths.movie(i.movie_slug)), name: i.movie_title })),
      }
    : null;

  return (
    <div className="mx-auto max-w-[900px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "What to watch tonight", href: paths.moods() }, { name: mood.name, href: paths.mood(mood.slug) }]} />
      <header className="mt-4 space-y-2">
        <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
        {mood.tagline && <p className="text-lg text-muted">{mood.tagline}</p>}
      </header>
      {mood.intro_md && <Markdown source={mood.intro_md} refs={refs} allowlist={[]} className="prose-site mt-5" />}

      {items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">
          This list is being updated.{" "}
          <Link href={paths.moods()} className="text-link underline">
            Pick another mood
          </Link>
        </p>
      ) : (
        <>
          {(groups.some((g) => g.options.length > 1) || toggles.length > 0) && (
            <div className="mt-8">
              <FilterBar groups={groups} targetId="mood-list" toggles={toggles} />
            </div>
          )}
          <ol id="mood-list" className="mt-6 space-y-5">
            {items.map((i, n) => (
              <li key={i.id} {...filterData(i, platforms)} className="flex gap-4 rounded-xl border border-border bg-surface p-4">
                <div className="w-[88px] shrink-0 sm:w-[110px]">
                  {i.poster ? <CoverImage media={i.poster} ratio="2/3" sizes="110px" /> : <TitleCard title={i.movie_title} ratio="2/3" />}
                </div>
                <div className="min-w-0 space-y-1.5">
                  {i.is_sponsored && (
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">Sponsored · {i.sponsor_name}</p>
                  )}
                  <h2 className="text-xl font-bold leading-snug">
                    <span className="mr-2 font-display text-accent-2">{n + 1}.</span>
                    <Link href={paths.movie(i.movie_slug)} className="hover:underline">
                      {i.movie_title}
                    </Link>{" "}
                    <span className="font-normal text-muted">({i.year})</span>
                  </h2>
                  <p className="text-sm text-muted">{itemMeta(i)}</p>
                  <p>
                    <span className="font-semibold">Why watch:</span> {i.blurb}
                  </p>
                  <WatchLine rows={availability.filter((a) => a.movie_id === i.movie_id)} />
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      {posts.length > 0 && (
        <section aria-labelledby="related" className="mt-12">
          <h2 id="related" className="text-xl font-bold">
            Related reading
          </h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} size="medium" />
            ))}
          </div>
        </section>
      )}

      <div className="mt-12">
        <MoodChips moods={others} />
      </div>
      {ld && <JsonLd data={ld} />}
    </div>
  );
}
