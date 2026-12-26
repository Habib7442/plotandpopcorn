import Link from "next/link";
import { MoodTags } from "../mood/MoodBits";
import type { Article, NewsArticle, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { formatDateTime, isoIST } from "@/lib/site/ist";
import { parseEmbed } from "@/lib/site/embed";
import { paths } from "@/lib/site/paths";
import type { PostPage } from "@/lib/site/queries/posts";
import type { RefMap, Settings } from "@/lib/site/types";
import { Breadcrumbs } from "../Breadcrumbs";
import { CorrectionNotes } from "../CorrectionNotes";
import { CoverImage } from "../CoverImage";
import { EmbedFacade } from "../EmbedFacade";
import { JsonLd } from "../JsonLd";
import { KeyFacts } from "../KeyFacts";
import { Markdown, readingMinutes } from "../Markdown";
import { PostCard } from "../PostCard";
import { ReportErrorLink } from "../ReportErrorLink";
import { SourceList } from "../SourceList";
import { WhereToWatch } from "../WhereToWatch";
import { YouTubeFacade } from "../YouTubeFacade";

/** News post (public prd 9.3), for the live page and the draft preview. */
export function PostView({ data, settings, refs }: { data: PostPage; settings: Settings; refs: RefMap }) {
  const { post, primary } = data;
  const updated =
    post.published_at && post.modified_at && new Date(post.modified_at).getTime() - new Date(post.published_at).getTime() > 10 * 60_000 ? post.modified_at : null;
  const embed = post.top_embed_url ? parseEmbed(post.top_embed_url, settings.embed_allowlist) : null;
  const url = absoluteUrl(paths.post(post.slug));

  const ld: WithContext<NewsArticle | Article> = {
    "@context": "https://schema.org",
    "@type": post.schema_type === "Article" ? "Article" : "NewsArticle",
    headline: post.title.slice(0, 110),
    image: [post.cover?.url ?? absoluteUrl(`/og/post/${post.slug}`)],
    datePublished: isoIST(post.published_at),
    dateModified: isoIST(post.modified_at ?? post.published_at),
    author: { "@type": "Organization", name: post.author_name, url: absoluteUrl("/about") },
    publisher: { "@type": "Organization", name: settings.site_name, logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png") } },
    mainEntityOfPage: url,
  };

  return (
    <article className="mx-auto max-w-[720px] px-4 pt-6">
      <Breadcrumbs
        items={[
          { name: "News", href: paths.news() },
          { name: post.category_name, href: paths.category(post.category_slug) },
          { name: post.title, href: paths.post(post.slug) },
        ]}
      />

      <header className="mt-5">
        <Link href={paths.category(post.category_slug)} className="text-sm font-semibold tracking-wide text-link uppercase hover:underline">
          {post.category_name}
        </Link>
        <h1 className="mt-2 text-3xl font-bold md:text-[2.6rem]">{post.title}</h1>
        {post.answer_line && <p className="mt-4 text-xl leading-relaxed font-medium md:text-[1.35rem]">{post.answer_line}</p>}
        <p className="mt-4 flex flex-wrap gap-x-2 gap-y-1 text-sm text-muted">
          <span className="font-semibold text-text">{post.author_name}</span>
          <span aria-hidden="true">·</span>
          {post.published_at ? <time dateTime={post.published_at}>{formatDateTime(post.published_at)}</time> : <span>Not published yet</span>}
          {updated && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-accent-2" aria-hidden="true" />
                Updated <time dateTime={updated}>{formatDateTime(updated)}</time>
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{readingMinutes(post.body_md)} min read</span>
        </p>
        {post.ai_assisted && <p className="mt-1 text-sm text-muted">{post.ai_note || settings.default_ai_note}</p>}
      </header>

      {(post.cover || embed) && (
        <div className="mt-6 space-y-4">
          {post.cover && <CoverImage media={post.cover} priority credit sizes="(min-width: 768px) 720px, 100vw" />}
          {embed?.kind === "youtube" && <YouTubeFacade id={embed.id} title={post.title} />}
          {embed && embed.kind !== "youtube" && <EmbedFacade kind={embed.kind} src={embed.src} url={embed.url} height={embed.kind === "spotify" ? embed.height : undefined} />}
        </div>
      )}

      {primary && (
        <div className="mt-8">
          <KeyFacts movie={primary} availability={data.availability} />
        </div>
      )}

      <div className="mt-8">
        <Markdown source={post.body_md} refs={refs} allowlist={settings.embed_allowlist} embedTitle={post.title} />
      </div>

      {(post.verdict_md || data.availability.length > 0 || post.where_to_watch_note || data.moods.length > 0) && (
        <section aria-labelledby="verdict" className="mt-10 rounded-xl border-2 border-accent bg-surface p-5">
          <h2 id="verdict" className="text-2xl font-bold">
            Should you watch?
          </h2>
          {post.verdict_md && <Markdown source={post.verdict_md} refs={refs} allowlist={[]} className="prose-site mt-3" />}
          <MoodTags moods={data.moods} />
          {(primary || post.where_to_watch_note) && (
            <div className="mt-5">
              <h3 className="mb-2 text-lg font-bold">Where to watch</h3>
              <WhereToWatch rows={data.availability} upcoming={primary ? ["announced", "upcoming"].includes(primary.release_status) : false} note={post.where_to_watch_note} />
            </div>
          )}
        </section>
      )}

      {(data.movies.length > 0 || data.people.length > 0) && (
        <section aria-labelledby="in-this-story" className="mt-10">
          <h2 id="in-this-story" className="text-xl font-bold">
            In this story
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {data.movies.map((m) => (
              <li key={m.movie_id}>
                <Link href={paths.movie(m.movie_slug)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
                  {m.movie_title} ({m.year})
                </Link>
              </li>
            ))}
            {data.people.map((p) => (
              <li key={p.person_id}>
                <Link href={paths.person(p.person_slug)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium hover:bg-surface-2">
                  {p.person_name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 space-y-8">
        <CorrectionNotes items={data.corrections} />
        <SourceList items={data.sources} />
        {settings.takedown_email && (
          <p className="text-sm">
            <ReportErrorLink email={settings.takedown_email} siteUrl={absoluteUrl("/")} className="text-link underline">
              Report an error in this story
            </ReportErrorLink>
          </p>
        )}
      </div>

      {data.related.length > 0 && (
        <section aria-labelledby="related" className="mt-12 border-t border-border pt-8">
          <h2 id="related" className="text-xl font-bold">
            Related stories
          </h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {data.related.map((p) => (
              <PostCard key={p.id} post={p} size="small" />
            ))}
          </div>
        </section>
      )}

      <JsonLd data={ld} />
    </article>
  );
}
