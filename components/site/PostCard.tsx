import Link from "next/link";
import { formatDate } from "@/lib/site/ist";
import { paths } from "@/lib/site/paths";
import type { PostCardData } from "@/lib/site/types";
import { CoverImage } from "./CoverImage";
import { TitleCard } from "./TitleCard";

/**
 * Post card (public prd 10): the whole card is one link, the title is its name.
 * Large shows the answer line; small is a compact row.
 */
export function PostCard({ post, size = "medium", priority = false, headingLevel = 3 }: { post: PostCardData; size?: "hero" | "large" | "medium" | "small"; priority?: boolean; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  const image = post.cover ? (
    <CoverImage media={post.cover} priority={priority} sizes={size === "hero" ? "(min-width: 1200px) 680px, (min-width: 768px) 58vw, 100vw" : size === "large" ? "(min-width: 1200px) 760px, 100vw" : size === "small" ? "128px" : "(min-width: 768px) 360px, 100vw"} />
  ) : (
    <TitleCard title={post.title} label={post.category_name} />
  );

  if (size === "hero") {
    return (
      <article className="group relative grid items-center gap-5 md:grid-cols-[1.4fr_1fr] md:gap-8">
        {image}
        <div>
          <p className="text-xs font-semibold tracking-wide text-link uppercase">{post.category_name}</p>
          <H className="mt-2 font-display text-2xl leading-tight font-bold md:text-[1.75rem] lg:text-3xl">
            <Link href={paths.post(post.slug)} className="after:absolute after:inset-0 group-hover:underline">
              {post.title}
            </Link>
          </H>
          {post.answer_line && <p className="mt-3 line-clamp-4 text-[0.95rem] leading-relaxed text-muted">{post.answer_line}</p>}
          <p className="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
            {post.movie && (
              <>
                <span aria-hidden="true">·</span>
                <span>{post.movie.title}</span>
              </>
            )}
          </p>
          <span aria-hidden="true" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-link">
            Read the story <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </div>
      </article>
    );
  }

  if (size === "small") {
    return (
      <article className="group relative flex gap-3">
        <div className="w-32 shrink-0">{image}</div>
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-link uppercase">{post.category_name}</p>
          <H className="mt-0.5 line-clamp-3 font-display text-base font-bold">
            <Link href={paths.post(post.slug)} className="after:absolute after:inset-0 group-hover:underline">
              {post.title}
            </Link>
          </H>
          <p className="mt-1 text-sm text-muted">
            <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col gap-3">
      {image}
      <div>
        <p className="text-xs font-semibold tracking-wide text-link uppercase">{post.category_name}</p>
        <H className={`mt-1 font-display font-bold ${size === "large" ? "text-2xl md:text-3xl" : "text-lg"}`}>
          <Link href={paths.post(post.slug)} className="after:absolute after:inset-0 group-hover:underline">
            {post.title}
          </Link>
        </H>
        {size === "large" && post.answer_line && <p className="mt-2 text-muted">{post.answer_line}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
          {post.movie && (
            <>
              <span aria-hidden="true">·</span>
              <span>{post.movie.title}</span>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
