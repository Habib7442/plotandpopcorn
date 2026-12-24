import Link from "next/link";
import { INDUSTRY, label, RELEASE_STATUS } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import type { MovieCardData } from "@/lib/site/types";
import { CoverImage } from "./CoverImage";
import { TitleCard } from "./TitleCard";

export function MovieCard({ movie, headingLevel = 3 }: { movie: MovieCardData; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  return (
    <article className="group relative flex flex-col gap-2">
      {movie.poster ? (
        <CoverImage media={movie.poster} ratio="2/3" sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw" />
      ) : (
        <TitleCard title={movie.title} label={String(movie.year)} ratio="2/3" />
      )}
      <div>
        <H className="font-display text-base font-bold leading-snug">
          <Link href={paths.movie(movie.slug)} className="after:absolute after:inset-0 group-hover:underline">
            {movie.title}
          </Link>
        </H>
        <p className="text-sm text-muted">
          {movie.year} · {label(INDUSTRY, movie.industry)}
        </p>
        <p className="mt-1">
          <span className="inline-block rounded-full border border-border px-2 py-0.5 text-xs font-medium">{label(RELEASE_STATUS, movie.release_status)}</span>
        </p>
      </div>
    </article>
  );
}
