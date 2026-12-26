// Song charts (admin prd 8.13). Keep in step with the admin's lib/admin/songs.ts.
// The order here is the tab order; the first chart with rows feeds the home section.

export const CHARTS = [
  { value: "youtube_india", label: "YouTube Charts India", publisher: "YouTube Charts" },
  { value: "spotify_india", label: "Spotify India", publisher: "Spotify Charts" },
  { value: "billboard_india", label: "Billboard India Songs", publisher: "Billboard" },
] as const;

/** Movement as text, not only arrows (public prd 9.14). */
export function movement(position: number, previous: number | null): { text: string; sr: string } {
  if (previous === null) return { text: "New", sr: "New this week" };
  const d = previous - position;
  if (d > 0) return { text: `↑ ${d}`, sr: `Up ${d} from ${previous}` };
  if (d < 0) return { text: `↓ ${-d}`, sr: `Down ${-d} from ${previous}` };
  return { text: "=", sr: `Same as last week (${previous})` };
}
