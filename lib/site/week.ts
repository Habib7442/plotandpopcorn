// OTT weeks (Friday to Thursday, IST) and calendar months (public prd 7.2, 9.10,
// 9.15). Dates are plain YYYY-MM-DD strings; arithmetic runs in UTC on those
// dates so the server's time zone never shifts a day. Keep in step with the
// admin's lib/admin/release.ts and public.edition_path() in SQL.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

export function isDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = utc(value);
  return !Number.isNaN(d.getTime()) && iso(d) === value;
}

export function addDays(date: string, days: number): string {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}

/** The Friday that starts the OTT week containing `date`. */
export function weekStart(date: string): string {
  const dow = utc(date).getUTCDay();
  return addDays(date, -((dow - 5 + 7) % 7));
}

export const isFriday = (date: string) => isDate(date) && utc(date).getUTCDay() === 5;

/** The Monday that starts the songs week containing `date` (admin prd 9.9). */
export function songsWeekStart(date: string): string {
  const dow = utc(date).getUTCDay();
  return addDays(date, -((dow - 1 + 7) % 7));
}

export const isMonday = (date: string) => isDate(date) && utc(date).getUTCDay() === 1;

const dm = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long" });
const dmy = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const dayHead = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const my = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });

/** "1 to 7 January 2027", "26 December 2026 to 1 January 2027". */
export function weekRangeText(friday: string): string {
  const end = addDays(friday, 6);
  const sameMonth = friday.slice(0, 7) === end.slice(0, 7);
  const sameYear = friday.slice(0, 4) === end.slice(0, 4);
  const first = sameMonth ? String(utc(friday).getUTCDate()) : sameYear ? dm.format(utc(friday)) : dmy.format(utc(friday));
  return `${first} to ${dmy.format(utc(end))}`;
}

/** "Fri, 2 Jan" */
export const dayHeading = (date: string) => dayHead.format(utc(date)).replace(" Sept", " Sep");

// ---------------------------------------------------------------------------
// Months: "2027-01" <-> "january-2027"
// ---------------------------------------------------------------------------

export function monthSlug(month: string): string {
  return `${MONTHS[Number(month.slice(5, 7)) - 1]}-${month.slice(0, 4)}`;
}

/** "january-2027" → "2027-01", or null. */
export function parseMonthSlug(slug: string): string | null {
  const m = /^([a-z]+)-(\d{4})$/.exec(slug);
  if (!m) return null;
  const i = MONTHS.indexOf(m[1]);
  return i === -1 ? null : `${m[2]}-${String(i + 1).padStart(2, "0")}`;
}

export function monthRange(month: string): { start: string; end: string } {
  const start = `${month}-01`;
  const d = utc(start);
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(0);
  return { start, end: iso(d) };
}

export function shiftMonth(month: string, by: number): string {
  const d = utc(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return iso(d).slice(0, 7);
}

/** Whole months between two YYYY-MM values (b - a). */
export function monthsBetween(a: string, b: string): number {
  return (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
}

export const monthTitle = (month: string) => my.format(utc(`${month}-01`));
