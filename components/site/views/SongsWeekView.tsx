import Link from "next/link";
import type { WebPage, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { formatDate, formatDateTime } from "@/lib/site/ist";
import { movement } from "@/lib/site/charts";
import { paths } from "@/lib/site/paths";
import type { ChartRow, ChartWeek, SongsWeek } from "@/lib/site/queries/discovery";
import type { RefMap, Song } from "@/lib/site/types";
import { addDays, weekRangeText } from "@/lib/site/week";
import { Breadcrumbs } from "../Breadcrumbs";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { YouTubeFacade } from "../YouTubeFacade";
import { ChartTabs } from "../songs/ChartTabs";

/** Rows past this position get a plain YouTube link instead of a player. */
const FACADE_ROWS = 10;

export function songsWeekTitle(week: Pick<SongsWeek, "monday" | "edition">, current: boolean): string {
  return week.edition?.title || (current ? `Trending film songs this week (${weekRangeText(week.monday)})` : `Trending film songs: ${weekRangeText(week.monday)}`);
}

/** "Arijit Singh, Shreya Ghoshal · Music: Pritam · from Saiyaara" */
export function SongCredits({ song }: { song: Song }) {
  return (
    <p className="text-sm text-muted">
      {song.singers.length > 0 && song.singers.join(", ")}
      {song.composer && <> · Music: {song.composer}</>}
      {song.movie_or_album_title && (
        <>
          {" · "}
          {song.movie_slug ? (
            <>
              from{" "}
              <Link href={paths.movie(song.movie_slug)} className="text-link underline">
                {song.movie_or_album_title}
              </Link>
            </>
          ) : (
            <>from {song.movie_or_album_title}</>
          )}
        </>
      )}
    </p>
  );
}

function Listen({ song, withYouTube }: { song: Song; withYouTube: boolean }) {
  if (!song.spotify_url && !(withYouTube && song.youtube_video_id)) return null;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {withYouTube && song.youtube_video_id && (
        <a href={`https://www.youtube.com/watch?v=${song.youtube_video_id}`} rel="noopener" className="font-medium text-link underline">
          Watch on YouTube
        </a>
      )}
      {song.spotify_url && (
        <a href={song.spotify_url} rel="noopener" className="font-medium text-link underline">
          Listen on Spotify
        </a>
      )}
    </p>
  );
}

function Row({ r }: { r: ChartRow }) {
  const mv = movement(r.position, r.previous_position);
  const player = r.position <= FACADE_ROWS && r.song.youtube_video_id;
  return (
    <li className="grid gap-3 border-b border-border py-4 last:border-b-0 md:grid-cols-[1fr_260px] md:items-center">
      <div className="flex gap-4">
        <div className="w-12 shrink-0 text-center">
          <p className="font-display text-2xl font-bold">{r.position}</p>
          <p className={`text-xs font-semibold ${mv.text === "New" ? "text-accent-2" : "text-muted"}`}>
            <span aria-hidden="true">{mv.text}</span>
            <span className="sr-only">{mv.sr}</span>
          </p>
        </div>
        <div className="min-w-0 space-y-1">
          <h3 className="font-bold leading-snug">{r.song.title}</h3>
          <SongCredits song={r.song} />
          <Listen song={r.song} withYouTube={!player} />
        </div>
      </div>
      {player && <YouTubeFacade id={r.song.youtube_video_id!} title={r.song.title} label="Play song video" />}
    </li>
  );
}

function ChartPanel({ c }: { c: ChartWeek }) {
  return (
    <section aria-labelledby={`chart-${c.chart}`}>
      <h2 id={`chart-${c.chart}`} className="text-2xl font-bold">
        {c.label}
      </h2>
      <ol className="mt-2">
        {c.rows.map((r) => (
          <Row key={`${r.chart}-${r.position}`} r={r} />
        ))}
      </ol>
      <p className="mt-3 text-sm text-muted">
        Source:{" "}
        {c.sourceUrl ? (
          <a href={c.sourceUrl} rel="noopener" className="text-link underline">
            {c.sourcePublisher}
          </a>
        ) : (
          c.sourcePublisher
        )}
        , chart week of {formatDate(c.weekStart)}
      </p>
    </section>
  );
}

/** Songs this week and archive weeks (public prd 9.14). No lyrics anywhere. */
export function SongsWeekView({ week, current, refs }: { week: SongsWeek; current: boolean; refs: RefMap }) {
  const { monday, charts, edition, picks } = week;
  const title = songsWeekTitle(week, current);
  const selfPath = current ? paths.songsThisWeek() : paths.songsWeek(monday);
  const ld: WithContext<WebPage> = { "@context": "https://schema.org", "@type": "WebPage", name: title, url: absoluteUrl(selfPath) };

  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Songs this week", href: paths.songsThisWeek() }, ...(current ? [] : [{ name: weekRangeText(monday), href: selfPath }])]} />
      <header className="mt-4 space-y-2">
        <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
        <p className="text-muted">
          Monday to Sunday, {weekRangeText(monday)}
          {edition && <> · Updated {formatDateTime(edition.updated_at)}</>}
        </p>
      </header>

      {edition?.intro_md ? (
        <Markdown source={edition.intro_md} refs={refs} allowlist={[]} className="prose-site mt-5" />
      ) : (
        <p className="mt-5">The film songs topping India&apos;s music charts this week, with the official videos.</p>
      )}

      {picks.length > 0 && (
        <section aria-labelledby="picks" className="mt-8 rounded-xl bg-surface-2 p-5">
          <h2 id="picks" className="text-xl font-bold">
            Top picks
          </h2>
          <ol className="mt-3 space-y-3">
            {picks.slice(0, 5).map((p, i) => (
              <li key={p.song.id} className="flex gap-3">
                <span className="font-display text-2xl font-bold text-accent-2">{i + 1}</span>
                <div>
                  <p className="font-bold">{p.song.title}</p>
                  <SongCredits song={p.song} />
                  {p.note && <p className="text-sm">{p.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="mt-8">
        {charts.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-5">This week&apos;s chart will appear here soon.</p>
        ) : (
          <ChartTabs tabs={charts.map((c) => ({ key: c.chart, label: c.label }))}>
            {charts.map((c) => (
              <ChartPanel key={c.chart} c={c} />
            ))}
          </ChartTabs>
        )}
      </div>

      <nav aria-label="Other weeks" className="mt-10 flex justify-between gap-4">
        {week.hasPrev ? (
          <Link href={paths.songsWeek(addDays(monday, -7))} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
            ← Previous week
          </Link>
        ) : (
          <span />
        )}
        {week.hasNext && (
          <Link href={paths.songsWeek(addDays(monday, 7))} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
            Next week →
          </Link>
        )}
      </nav>
      <JsonLd data={ld} />
    </div>
  );
}
