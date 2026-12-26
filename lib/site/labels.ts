// Display labels for database enums. Values match the admin's lib/movies.ts.

const map = (pairs: [string, string][]) => Object.fromEntries(pairs) as Record<string, string>;

export const KIND = map([["film", "Film"], ["series", "Series"], ["documentary", "Documentary"], ["short", "Short"]]);

export const INDUSTRY = map([
  ["bollywood", "Bollywood"],
  ["telugu", "Telugu"],
  ["tamil", "Tamil"],
  ["malayalam", "Malayalam"],
  ["kannada", "Kannada"],
  ["bengali", "Bengali"],
  ["marathi", "Marathi"],
  ["punjabi", "Punjabi"],
  ["hollywood", "Hollywood"],
  ["other", "Other"],
]);

export const LANGUAGE = map([
  ["hi", "Hindi"],
  ["te", "Telugu"],
  ["ta", "Tamil"],
  ["ml", "Malayalam"],
  ["kn", "Kannada"],
  ["bn", "Bengali"],
  ["mr", "Marathi"],
  ["pa", "Punjabi"],
  ["en", "English"],
  ["other", "Other"],
]);

export const CERTIFICATE = map([
  ["U", "U"],
  ["UA", "UA"],
  ["UA7", "UA 7+"],
  ["UA13", "UA 13+"],
  ["UA16", "UA 16+"],
  ["A", "A"],
  ["S", "S"],
  ["not_certified", "Not yet certified"],
]);

export const RELEASE_STATUS = map([
  ["announced", "Announced"],
  ["upcoming", "Coming soon"],
  ["in_theatres", "In theatres"],
  ["on_ott", "On OTT"],
  ["released", "Released"],
]);

export const ROLE = map([
  ["actor", "Actor"],
  ["director", "Director"],
  ["producer", "Producer"],
  ["writer", "Writer"],
  ["music_director", "Music director"],
  ["cinematographer", "Cinematographer"],
  ["editor", "Editor"],
  ["other", "Crew"],
]);

export const AVAILABILITY = map([
  ["subscription", "Subscription"],
  ["rent", "Rent"],
  ["buy", "Buy"],
  ["free", "Free"],
  ["theatre", "In theatres"],
]);

export const SOURCE_TYPE = map([
  ["official", "Official"],
  ["independent_tracker", "Independent tracker"],
  ["news_outlet", "News outlet"],
  ["platform_announcement", "Platform announcement"],
  ["chart", "Chart"],
  ["other_reputable", "Other source"],
]);

export const SOURCE_FIELD = map([
  ["release_date", "Release date"],
  ["cast", "Cast"],
  ["runtime", "Runtime"],
  ["certificate", "Certificate"],
  ["trailer", "Trailer"],
  ["other", "Other"],
]);

export const OTT_TYPE = map([
  ["film_premiere", "Film premiere"],
  ["film_after_theatres", "After theatres"],
  ["new_series", "New series"],
  ["new_season", "New season"],
  ["documentary", "Documentary"],
  ["special", "Special"],
]);

export const BO_REGION = map([["india", "India"], ["overseas", "Overseas"], ["worldwide", "Worldwide"]]);
export const BO_METRIC = map([["net", "net"], ["gross", "gross"]]);
export const BO_LANGUAGE = map([["all", "All languages"], ["hindi", "Hindi"], ["telugu", "Telugu"], ["tamil", "Tamil"], ["malayalam", "Malayalam"], ["kannada", "Kannada"], ["other", "Other languages"]]);
export const SENTIMENT = map([["positive", "Positive"], ["mixed", "Mixed"], ["negative", "Negative"]]);

/** OTT languages are stored as lower-case names ("hindi"). */
export const ottLanguage = (l: string) => l.charAt(0).toUpperCase() + l.slice(1);

export const label = (dict: Record<string, string>, value: string | null | undefined) => (value ? (dict[value] ?? value.replace(/_/g, " ")) : "");

/** "2 h 34 min" */
export function runtime(minutes: number | null | undefined): string {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}
