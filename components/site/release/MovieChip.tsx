import Link from "next/link";
import { paths } from "@/lib/site/paths";
import { releaseDateText } from "@/lib/site/release";
import type { Movie } from "@/lib/site/types";
import { CoverImage } from "../CoverImage";
import { TitleCard } from "../TitleCard";

/** Small poster + title link to the movie page, used in tracker and roundup headers. */
export function MovieChip({ movie }: { movie: Pick<Movie, "slug" | "title" | "year" | "poster" | "release_date_india" | "release_date_precision"> }) {
  const when = releaseDateText(movie);
  return (
    <Link href={paths.movie(movie.slug)} className="inline-flex items-center gap-3 rounded-xl border border-border bg-surface p-2 pr-4 hover:bg-surface-2">
      <span className="w-12 shrink-0">
        {movie.poster ? <CoverImage media={movie.poster} ratio="2/3" sizes="48px" /> : <TitleCard title={movie.title} ratio="2/3" />}
      </span>
      <span>
        <span className="block font-semibold">
          {movie.title} ({movie.year})
        </span>
        {when && <span className="block text-sm text-muted">Release: {when}</span>}
      </span>
    </Link>
  );
}
