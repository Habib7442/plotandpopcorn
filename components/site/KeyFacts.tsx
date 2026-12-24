import Link from "next/link";
import { CERTIFICATE, label, LANGUAGE, runtime } from "@/lib/site/labels";
import { paths } from "@/lib/site/paths";
import { releaseLine } from "@/lib/site/release";
import type { Availability, Movie } from "@/lib/site/types";

/** Facts from the primary linked movie (public prd 9.3 item 6), as a <dl>. */
export function KeyFacts({ movie, availability }: { movie: Movie; availability: Availability[] }) {
  const watch =
    movie.release_status === "in_theatres"
      ? "In theatres"
      : [...new Set(availability.filter((a) => a.type !== "theatre" && a.platform_name).map((a) => a.platform_name))].join(", ");
  const languages = (movie.languages.length ? movie.languages : [movie.original_language]).map((l) => label(LANGUAGE, l)).join(", ");
  const rows: [string, string][] = [
    ["Release", releaseLine(movie, availability)],
    ["Runtime", runtime(movie.runtime_minutes)],
    ["Language", languages],
    ["Certificate", label(CERTIFICATE, movie.certificate)],
    ["Where to watch", watch],
  ];
  return (
    <aside aria-labelledby="key-facts" className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <h2 id="key-facts" className="text-lg font-bold">
        Key facts: {movie.title} ({movie.year})
      </h2>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
      </dl>
      <p className="mt-3">
        <Link href={paths.movie(movie.slug)} className="font-semibold text-link underline">
          Full details on {movie.title}
        </Link>
      </p>
    </aside>
  );
}
