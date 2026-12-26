// Box office display rules (public prd 11). Pure functions, no imports, so the
// unit tests run with plain `node --test` (boxoffice.test.ts).
//
// Rows are grouped into series by (kind, source, region, metric, language
// version, unit). Series are never added, averaged or merged.

export type BoRow = {
  id: string;
  date: string;
  day_number: number;
  region: string;
  metric: string;
  language_version: string;
  amount: number | string;
  unit: string;
  kind: string;
  is_cumulative: boolean;
  note: string | null;
  source_id: string;
  source_url: string;
  source_publisher: string;
  source_type: string;
};

export type Cell = {
  date: string;
  dayNumber: number;
  /** That day's figure; `dayDerived` when worked out from two totals. */
  day: number | null;
  dayDerived: boolean;
  /** Running total; `toDateComputed` when added up from day figures. */
  toDate: number | null;
  toDateComputed: boolean;
  /** When the total stops at a gap: the first day the source didn't report. */
  missingDay: number | null;
  notes: string[];
};

export type Series = {
  key: string;
  kind: string;
  region: string;
  metric: string;
  languageVersion: string;
  unit: string;
  source: { id: string; url: string; publisher: string; type: string };
  cells: Cell[];
  /** The last cell with a to-date value. */
  latest: Cell | null;
  rank: number;
  main: boolean;
};

const round = (n: number) => Math.round(n * 100) / 100;

function rankOf(kind: string, region: string, metric: string, languageVersion: string): number {
  if (languageVersion !== "all") return 50;
  const est = kind === "estimate";
  if (est && region === "india" && metric === "net") return 0;
  if (est && region === "india" && metric === "gross") return 10;
  if (!est && region === "worldwide" && metric === "gross") return 20;
  if (!est && region === "worldwide") return 21;
  if (!est && region === "india") return 22;
  if (est && region === "worldwide") return 30;
  if (est && region === "overseas") return 31;
  return 40;
}

const MAX_MAIN = 4;

export function buildSeries(rows: BoRow[]): Series[] {
  const groups = new Map<string, BoRow[]>();
  for (const r of rows) {
    const key = [r.kind, r.source_id, r.region, r.metric, r.language_version, r.unit].join("|");
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  }

  const out: Series[] = [];
  for (const [key, list] of groups) {
    const first = list[0];
    const byDate = new Map<string, { n: number; daily: number | null; cum: number | null; notes: string[] }>();
    for (const r of list) {
      const e = byDate.get(r.date) ?? { n: r.day_number, daily: null, cum: null, notes: [] };
      if (r.is_cumulative) e.cum = Number(r.amount);
      else e.daily = Number(r.amount);
      if (r.note) e.notes.push(r.note);
      byDate.set(r.date, e);
    }

    const cells: Cell[] = [];
    let running: number | null = null;
    let missing: number | null = null;
    let prevN: number | null = null;
    let prevToDate: number | null = null;
    for (const date of [...byDate.keys()].sort()) {
      const { n, daily, cum, notes } = byDate.get(date)!;
      const gap = prevN !== null && n > prevN + 1;
      if (prevN === null && n > 1) missing = 1; // the run doesn't start on Day 0 or Day 1
      if (gap && missing === null) missing = prevN! + 1;

      // Day figure: as reported, else derived from two consecutive totals.
      let day = daily;
      let dayDerived = false;
      if (day === null && cum !== null && prevToDate !== null && !gap) {
        const diff = round(cum - prevToDate);
        if (diff >= 0) {
          day = diff;
          dayDerived = true;
        }
      }

      // To date: a reported total wins; else add day figures while the run is unbroken.
      let toDate: number | null = null;
      let computed = false;
      if (cum !== null) {
        toDate = cum;
        running = cum;
        missing = null;
      } else if (daily !== null && missing === null) {
        running = round((running ?? 0) + daily);
        toDate = running;
        computed = true;
      }

      cells.push({ date, dayNumber: n, day, dayDerived, toDate, toDateComputed: computed, missingDay: toDate === null ? missing : null, notes });
      prevN = n;
      prevToDate = toDate;
    }

    const rank = rankOf(first.kind, first.region, first.metric, first.language_version);
    out.push({
      key,
      kind: first.kind,
      region: first.region,
      metric: first.metric,
      languageVersion: first.language_version,
      unit: first.unit,
      source: { id: first.source_id, url: first.source_url, publisher: first.source_publisher, type: first.source_type },
      cells,
      latest: [...cells].reverse().find((c) => c.toDate !== null) ?? null,
      rank,
      main: false,
    });
  }

  // Column order (public prd 11.3): India net estimates (Sacnilk first, then
  // alphabetical), India gross estimates, worldwide makers' claims, the rest.
  const sacnilk = (s: Series) => (/sacnilk/i.test(s.source.publisher) ? 0 : 1);
  out.sort((a, b) => a.rank - b.rank || sacnilk(a) - sacnilk(b) || a.source.publisher.localeCompare(b.source.publisher) || a.unit.localeCompare(b.unit));
  let mains = 0;
  for (const s of out) {
    if (s.rank < 30 && mains < MAX_MAIN) {
      s.main = true;
      mains++;
    }
  }
  return out;
}

export type HeadlineValue = { amount: number; unit: string; publisher: string; url: string; computed: boolean };
export type HeadlineCard = { id: string; label: string; kind: string; values: HeadlineValue[]; date: string; dayNumber: number };

const value = (s: Series, c: Cell): HeadlineValue => ({ amount: c.toDate!, unit: s.unit, publisher: s.source.publisher, url: s.source.url, computed: c.toDateComputed });

/** Up to 3 headline cards (public prd 11.4). Home and movie pages use the first two. */
export function headlineCards(series: Series[]): HeadlineCard[] {
  const cards: HeadlineCard[] = [];
  const all = series.filter((s) => s.languageVersion === "all" && s.latest);

  // 1. India net to date, estimate, from the primary source; other estimate
  //    sources for the same day are shown beside it (never averaged).
  const indiaNet = all.filter((s) => s.kind === "estimate" && s.region === "india" && s.metric === "net");
  if (indiaNet.length) {
    const primary = indiaNet.find((s) => /sacnilk/i.test(s.source.publisher)) ?? [...indiaNet].sort((a, b) => b.cells.length - a.cells.length)[0];
    const c = primary.latest!;
    const others = indiaNet.filter((s) => s !== primary).flatMap((s) => {
      const same = s.cells.find((x) => x.date === c.date && x.toDate !== null);
      return same ? [value(s, same)] : [];
    });
    cards.push({ id: primary.key, label: "India net to date", kind: "estimate", values: [value(primary, c), ...others], date: c.date, dayNumber: c.dayNumber });
  }

  // 2. Worldwide gross, makers' claim.
  const claim = all.filter((s) => s.kind === "makers_claim" && s.region === "worldwide" && s.metric === "gross").sort((a, b) => b.latest!.date.localeCompare(a.latest!.date))[0];
  if (claim) cards.push({ id: claim.key, label: "Worldwide gross", kind: "makers_claim", values: [value(claim, claim.latest!)], date: claim.latest!.date, dayNumber: claim.latest!.dayNumber });

  // 3. Overseas or worldwide gross, estimate.
  const est = all
    .filter((s) => s.kind === "estimate" && s.metric === "gross" && (s.region === "overseas" || s.region === "worldwide"))
    .sort((a, b) => (a.region === "worldwide" ? 0 : 1) - (b.region === "worldwide" ? 0 : 1) || b.cells.length - a.cells.length)[0];
  if (est) cards.push({ id: est.key, label: `${est.region === "worldwide" ? "Worldwide" : "Overseas"} gross to date`, kind: "estimate", values: [value(est, est.latest!)], date: est.latest!.date, dayNumber: est.latest!.dayNumber });

  return cards;
}

/** "₹178.4 crore", "US$12.75 million". Up to 2 decimals, as stored. */
export function money(amount: number, unit: string): string {
  const n = amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return unit === "usd_million" ? `US$${n} million` : `₹${n} crore`;
}

/** Days a series covers up to its latest figure, for "after N days". */
export const daysText = (dayNumber: number) => (dayNumber <= 0 ? "from paid previews" : `after ${dayNumber} ${dayNumber === 1 ? "day" : "days"}`);
