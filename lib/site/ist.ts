// IST date helpers (public prd 8.4): "24 Dec 2026", "24 Dec 2026, 9:30 AM IST".
const TZ = "Asia/Kolkata";

const dateFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
const monthFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "long", year: "numeric" });

/** A timestamp, or a plain YYYY-MM-DD date (read as that calendar day). */
function toDate(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+05:30`) : new Date(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  return dateFmt.format(toDate(value)).replace(/ Sept /, " Sep ");
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const d = toDate(value);
  return `${formatDate(value)}, ${timeFmt.format(d)} IST`;
}

export function formatMonth(value: string): string {
  return monthFmt.format(toDate(value));
}

/** Today's date in IST as YYYY-MM-DD. */
export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** ISO 8601 with the +05:30 offset, for JSON-LD. */
export function isoIST(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  const local = new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 19);
  return `${local}+05:30`;
}
