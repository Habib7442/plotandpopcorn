import Link from "next/link";
import { paths } from "@/lib/site/paths";
import type { MoodIndex } from "@/lib/site/queries/discovery";
import type { Mood, MoodItem } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { CoverImage } from "../CoverImage";
import { TitleCard } from "../TitleCard";
import { FilterBar } from "../release/FilterBar";
import { filterData, itemMeta, moodFilters, MoodTile } from "../mood/MoodBits";

/** /mood, "What to watch tonight" (public prd 9.11). */
export function MoodIndexView({ data, pick }: { data: MoodIndex; pick: Mood | null }) {
  const { moods, items, platforms } = data;
  const itemsOf = (m: Mood) => items.filter((i) => i.mood_id === m.id);
  const shown = moods.filter((m) => itemsOf(m).length > 0);

  // One row per film across all moods, tagged with every mood it's in, for the combined filters.
  const byMovie = new Map<string, { item: MoodItem; moods: Mood[] }>();
  for (const m of shown) for (const i of itemsOf(m)) {
    const hit = byMovie.get(i.movie_id);
    if (hit) hit.moods.push(m);
    else byMovie.set(i.movie_id, { item: i, moods: [m] });
  }
  const films = [...byMovie.values()];
  const { groups, toggles } = moodFilters(films.map((f) => f.item), platforms);
  const moodGroup = { key: "mood", label: "Mood", options: shown.map((m) => ({ value: m.slug, label: m.name })) };

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "What to watch tonight", href: paths.moods() }]} />
      <header className="mt-4 space-y-2">
        <h1 className="text-3xl font-bold md:text-4xl">What to watch tonight</h1>
        <p className="text-lg text-muted">Pick a mood. Every film here has a reason to watch and where to stream it.</p>
      </header>

      {shown.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">Our mood lists are on the way. Check back soon.</p>
      ) : (
        <>
          {pick && itemsOf(pick).length > 0 && (
            <section aria-labelledby="mood-pick" className="mt-8">
              <h2 id="mood-pick" className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
                This week&apos;s mood pick
              </h2>
              <div className="max-w-sm">
                <MoodTile mood={pick} items={itemsOf(pick)} featured />
              </div>
            </section>
          )}

          <section aria-labelledby="moods" className="mt-10">
            <h2 id="moods" className="text-2xl font-bold">
              Pick a mood
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
              {shown.map((m) => (
                <li key={m.id}>
                  <MoodTile mood={m} items={itemsOf(m)} />
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="all-films" className="mt-12">
            <h2 id="all-films" className="text-2xl font-bold">
              Narrow it down
            </h2>
            <p className="mt-1 text-muted">Every film from the lists above. Filter by mood, language, platform or length.</p>
            <div className="mt-4">
              <FilterBar groups={[moodGroup, ...groups]} targetId="mood-films" toggles={toggles} />
            </div>
            <ul id="mood-films" className="mt-6 grid gap-3 md:grid-cols-2">
              {films.map(({ item: i, moods: ms }) => (
                <li key={i.movie_id} {...filterData(i, platforms, ms.map((m) => m.slug))} className="flex gap-3 rounded-xl border border-border bg-surface p-3">
                  <div className="w-16 shrink-0">{i.poster ? <CoverImage media={i.poster} ratio="2/3" sizes="64px" /> : <TitleCard title={i.movie_title} ratio="2/3" />}</div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-bold leading-snug">
                      <Link href={paths.movie(i.movie_slug)} className="hover:underline">
                        {i.movie_title}
                      </Link>
                    </h3>
                    <p className="text-sm text-muted">{itemMeta(i)}</p>
                    <p className="text-sm">
                      {ms.map((m, n) => (
                        <span key={m.id}>
                          {n > 0 && ", "}
                          <Link href={paths.mood(m.slug)} className="text-link underline">
                            {m.name}
                          </Link>
                        </span>
                      ))}
                      {(platforms[i.movie_id] ?? []).length > 0 && <span className="text-muted"> · {(platforms[i.movie_id] ?? []).map((p) => p.name).join(", ")}</span>}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
