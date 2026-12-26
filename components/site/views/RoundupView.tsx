import Link from "next/link";
import type { Article, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { formatDate, formatDateTime, isoIST } from "@/lib/site/ist";
import { label, SENTIMENT } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import { sentimentCounts, type RoundupPage } from "@/lib/site/queries/release";
import type { RefMap, Review } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { CorrectionNotes } from "../CorrectionNotes";
import { JsonLd } from "../JsonLd";
import { Markdown } from "../Markdown";
import { PostCard } from "../PostCard";
import { WhereToWatch } from "../WhereToWatch";
import { YouTubeFacade } from "../YouTubeFacade";
import { MovieChip } from "../release/MovieChip";
import { SentimentBar } from "../release/SentimentBar";

const SENTIMENT_CLASS: Record<NonNullable<Review["sentiment"]>, string> = {
  positive: "border-[#2f7d32] text-[#2f7d32]",
  mixed: "border-[#8a6100] text-[#8a6100]",
  negative: "border-accent-2 text-accent-2",
};

/** A score as the outlet gave it: "3.5/5". Never converted or averaged (public prd 9.9). */
export function scoreText(r: Pick<Review, "rating_value" | "rating_scale">): string | null {
  if (r.rating_value === null || r.rating_scale === null) return null;
  return `${Number(r.rating_value)}/${Number(r.rating_scale)}`;
}

export function ReviewLine({ review: r }: { review: Review }) {
  const score = scoreText(r);
  return (
    <li className="space-y-2 border-b border-border py-5 last:border-b-0">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <strong className="text-lg">{r.outlet}</strong>
        {r.critic_name && <span className="text-muted">{r.critic_name}</span>}
        {r.sentiment && <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${SENTIMENT_CLASS[r.sentiment]}`}>{label(SENTIMENT, r.sentiment)}</span>}
        {score && <span className="text-sm font-semibold">{score}</span>}
        {r.published_on && <span className="text-sm text-muted">{formatDate(r.published_on)}</span>}
      </p>
      <p>{r.verdict_line}</p>
      {r.quote && (
        <p className="text-muted">
          &ldquo;{r.quote}
          {/[.!?…]$/.test(r.quote.trim()) ? "" : ","}&rdquo; wrote {r.outlet}.
        </p>
      )}
      <a href={r.url} rel="noopener" className="inline-block text-sm font-semibold text-link underline">
        Read the full review on {r.outlet}
      </a>
    </li>
  );
}

/** A video review: click-to-load YouTube embed, the creator, our one-line summary. */
export function VideoReview({ review: r }: { review: Review }) {
  return (
    <li className="space-y-3">
      <YouTubeFacade id={r.youtube_id!} title={`${r.outlet} reviews the film`} label="Play video review" />
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <strong>{r.outlet}</strong>
        {r.critic_name && <span className="text-muted">{r.critic_name}</span>}
        {r.sentiment && <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${SENTIMENT_CLASS[r.sentiment]}`}>{label(SENTIMENT, r.sentiment)}</span>}
        {r.published_on && <span className="text-sm text-muted">{formatDate(r.published_on)}</span>}
      </p>
      <p>{r.verdict_line}</p>
      <a href={r.url} rel="noopener" className="inline-block text-sm font-semibold text-link underline">
        Watch on YouTube
      </a>
    </li>
  );
}

/** Reviews roundup (public prd 9.9), for the live page and the draft preview. */
export function RoundupView({ data, refs, siteName }: { data: RoundupPage; refs: RefMap; siteName: string }) {
  const { movie: m, reviews } = data;
  const counts = sentimentCounts(reviews);
  const written = reviews.filter((r) => !r.youtube_id);
  const videos = reviews.filter((r) => r.youtube_id);
  const url = absoluteUrl(paths.roundup(m.slug));
  const upcoming = m.release_status === "upcoming" || m.release_status === "announced";

  const ld: WithContext<Article> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${m.title} review roundup: what critics say`,
    ...(m.roundup_updated_at ? { dateModified: isoIST(m.roundup_updated_at) } : {}),
    publisher: { "@type": "Organization", name: siteName, logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png") } },
    about: { "@type": m.kind === "series" ? "TVSeries" : "Movie", name: m.title, url: absoluteUrl(paths.movie(m.slug)) },
    mainEntityOfPage: url,
  };

  return (
    <article className="mx-auto max-w-[860px] px-4 pt-6">
      <Breadcrumbs items={[{ name: "Reviews", href: paths.reviews() }, { name: m.title, href: paths.roundup(m.slug) }]} />

      <header className="mt-5 space-y-4">
        <h1 className="text-3xl font-bold md:text-[2.6rem]">{m.title} review roundup: what critics say</h1>
        <div className="flex flex-wrap items-center gap-4">
          <MovieChip movie={m} />
          {m.roundup_updated_at && <p className="text-sm text-muted">Updated {formatDateTime(m.roundup_updated_at)}</p>}
        </div>
      </header>

      {m.roundup_intro_md && <Markdown source={m.roundup_intro_md} refs={refs} allowlist={[]} className="prose-site mt-6" />}

      {reviews.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-surface p-5">Reviews will appear here as they&apos;re published.</p>
      ) : (
        <>
          <section aria-labelledby="glance" className="mt-8 rounded-xl border border-border bg-surface p-5">
            <h2 id="glance" className="text-xl font-bold">
              At a glance
            </h2>
            <p className="mt-1 text-sm text-muted">
              {[written.length ? `${written.length} written ${written.length === 1 ? "review" : "reviews"}` : "", videos.length ? `${videos.length} video ${videos.length === 1 ? "review" : "reviews"}` : ""].filter(Boolean).join(" and ")}
              . We don&apos;t average scores: reviewers rate on different scales.
              {counts.total < reviews.length && counts.total > 0 && " The bar counts the reviews that state a clear verdict."}
            </p>
            <div className="mt-3">
              <SentimentBar counts={counts} />
            </div>
          </section>

          {written.length > 0 && (
            <section aria-labelledby="lines" className="mt-8">
              <h2 id="lines" className="text-2xl font-bold">
                What critics say
              </h2>
              <ul className="mt-2">
                {written.map((r) => (
                  <ReviewLine key={r.id} review={r} />
                ))}
              </ul>
            </section>
          )}

          {videos.length > 0 && (
            <section aria-labelledby="videos" className="mt-10">
              <h2 id="videos" className="text-2xl font-bold">
                Video reviews
              </h2>
              <p className="mt-1 text-sm text-muted">Reviews from creators&apos; own YouTube channels. Each summary is in our words; the video loads only when you press play.</p>
              <ul className="mt-5 grid gap-8 sm:grid-cols-2">
                {videos.map((r) => (
                  <VideoReview key={r.id} review={r} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {m.verdict_md && (
        <section aria-labelledby="verdict" className="mt-10 rounded-xl border-l-4 border-accent bg-surface-2 p-5">
          <h2 id="verdict" className="text-xl font-bold">
            Should you watch?
          </h2>
          <p className="mt-1 text-sm text-muted">Our view, separate from the critics above.</p>
          <Markdown source={m.verdict_md} refs={refs} allowlist={[]} className="prose-site mt-3" />
        </section>
      )}

      <section aria-labelledby="watch" className="mt-10">
        <h2 id="watch" className="text-xl font-bold">
          Where to watch
        </h2>
        <WhereToWatch rows={data.availability} upcoming={upcoming} />
      </section>

      <section aria-labelledby="related" className="mt-10 space-y-4">
        <h2 id="related" className="text-xl font-bold">
          More on {m.title}
        </h2>
        <ul className="flex flex-wrap gap-3">
          <li>
            <Link href={paths.movie(m.slug)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
              Movie page
            </Link>
          </li>
          {m.has_tracker && (
            <li>
              <Link href={paths.tracker(m.slug)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
                Box office collection
              </Link>
            </li>
          )}
        </ul>
        {data.posts.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {data.posts.map((p) => (
              <PostCard key={p.id} post={p} size="small" />
            ))}
          </div>
        )}
      </section>

      <div className="mt-10">
        <CorrectionNotes items={data.corrections} />
      </div>
      <JsonLd data={ld} />
    </article>
  );
}
