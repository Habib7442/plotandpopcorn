import { formatDate, formatMonth } from "./ist";
import type { Availability, Movie } from "./types";

const QUARTER = (d: string) => `Q${Math.floor(Number(d.slice(5, 7)) / 3.01) + 1} ${d.slice(0, 4)}`;

/** The release date as precise as it's known (public prd 9.3 / 9.5). */
export function releaseDateText(m: Pick<Movie, "release_date_india" | "release_date_precision">): string | null {
  const d = m.release_date_india;
  if (!d || m.release_date_precision === "tba") return null;
  if (m.release_date_precision === "day") return formatDate(d);
  if (m.release_date_precision === "month") return formatMonth(d);
  if (m.release_date_precision === "quarter") return QUARTER(d);
  return d.slice(0, 4);
}

/** "In theatres from 24 Dec 2026" / "Releasing January 2027" / "Streaming on Netflix" / "Release date not announced". */
export function releaseLine(m: Pick<Movie, "release_date_india" | "release_date_precision" | "release_status">, availability: Availability[] = []): string {
  const when = releaseDateText(m);
  const streaming = availability.find((a) => a.type !== "theatre" && a.platform_name);
  if (m.release_status === "in_theatres") return when && m.release_date_precision === "day" ? `In theatres from ${when}` : "In theatres now";
  if (m.release_status === "on_ott" && streaming) return `Streaming on ${streaming.platform_name}`;
  if (m.release_status === "on_ott") return "Streaming now";
  if (m.release_status === "released") return when ? `Released ${when}` : "Released";
  return when ? `Releasing ${when}` : "Release date not announced";
}
