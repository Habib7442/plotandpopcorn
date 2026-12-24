/**
 * ?page=N (public prd 7.3): 1 for no parameter, "redirect" for ?page=1 (or a
 * non-canonical form), null for anything that isn't a page number.
 */
export function readPage(raw: string | string[] | undefined): number | "redirect" | null {
  if (raw === undefined) return 1;
  if (Array.isArray(raw)) return null;
  if (!/^\d{1,4}$/.test(raw)) return null;
  const n = Number(raw);
  if (n < 1) return null;
  if (n === 1 || String(n) !== raw) return "redirect";
  return n;
}
