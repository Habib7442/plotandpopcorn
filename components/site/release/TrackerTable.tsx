import { money, type Series } from "@/lib/site/boxoffice";
import { BO_LANGUAGE, BO_METRIC, BO_REGION, label } from "@/lib/site/labels";
import { dayHeading } from "@/lib/site/week";
import { FigureLabel } from "./FigureLabel";

/**
 * Day-wise table (public prd 11.3): one row per date, one column per series,
 * a "To date" footer per column and numbered footnotes for revised figures.
 */
export function TrackerTable({ series, caption, id }: { series: Series[]; caption: string; id: string }) {
  if (series.length === 0) return null;
  const dates = [...new Set(series.flatMap((s) => s.cells.map((c) => c.date)))].sort();
  const dayOf = new Map<string, number>();
  for (const s of series) for (const c of s.cells) if (!dayOf.has(c.date)) dayOf.set(c.date, c.dayNumber);

  // Footnotes, numbered in reading order.
  const notes: string[] = [];
  const noteRef = (text: string) => {
    let i = notes.indexOf(text);
    if (i === -1) i = notes.push(text) - 1;
    return i + 1;
  };

  const body = dates.map((date) => {
    const n = dayOf.get(date) ?? 0;
    return {
      date,
      label: n === 0 ? "Day 0 (paid previews)" : `Day ${n} · ${dayHeading(date)}`,
      cells: series.map((s) => {
        const c = s.cells.find((x) => x.date === date);
        if (!c) return { text: "—", refs: [] as number[], hint: undefined as string | undefined };
        const refs = c.notes.map(noteRef);
        if (c.day !== null) return { text: money(c.day, s.unit), refs, hint: c.dayDerived ? "derived from totals" : undefined };
        if (c.toDate !== null) return { text: "—", refs, hint: `to date ${money(c.toDate, s.unit)}` };
        return { text: "—", refs, hint: undefined };
      }),
    };
  });

  return (
    <div>
      <div role="region" aria-labelledby={`${id}-caption`} tabIndex={0} className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2">
        <table className="w-full min-w-[480px] border-collapse text-sm">
          <caption id={`${id}-caption`} className="sr-only">
            {caption}
          </caption>
          <thead className="bg-surface-2 align-bottom">
            <tr>
              <th scope="col" className="sticky left-0 bg-surface-2 px-3 py-2 text-left font-semibold">
                Day
              </th>
              {series.map((s) => (
                <th key={s.key} scope="col" className="px-3 py-2 text-right font-semibold">
                  <span className="block">
                    {label(BO_REGION, s.region)} {label(BO_METRIC, s.metric)}
                    {s.languageVersion !== "all" && ` (${label(BO_LANGUAGE, s.languageVersion)})`}
                  </span>
                  <span className="mt-1 flex flex-wrap justify-end gap-1 font-normal">
                    <FigureLabel kind={s.kind} />
                    <a href={s.source.url} rel="noopener" className="text-xs text-link underline">
                      {s.source.publisher}
                    </a>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {body.map((r) => (
              <tr key={r.date}>
                <th scope="row" className="sticky left-0 bg-bg px-3 py-2 text-left font-medium whitespace-nowrap">
                  {r.label}
                </th>
                {r.cells.map((c, i) => (
                  <td key={series[i].key} className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                    {c.text}
                    {c.hint && <span className="block text-xs text-muted">{c.hint}</span>}
                    {c.refs.map((n) => (
                      <sup key={n} className="ml-0.5">
                        <a href={`#${id}-note-${n}`} aria-label={`Note ${n}`} className="text-link">
                          {n}
                        </a>
                      </sup>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-border bg-surface-2">
            <tr>
              <th scope="row" className="sticky left-0 bg-surface-2 px-3 py-2 text-left font-semibold">
                To date
              </th>
              {series.map((s) => {
                const last = s.cells[s.cells.length - 1];
                return (
                  <td key={s.key} className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                    {last && last.toDate !== null ? (
                      <>
                        {money(last.toDate, s.unit)}
                        {last.toDateComputed && <span className="block text-xs font-normal text-muted">adding daily figures</span>}
                      </>
                    ) : (
                      <>
                        —
                        {last?.missingDay && <span className="block text-xs font-normal text-muted">Day {last.missingDay} not reported by {s.source.publisher}</span>}
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>
      {notes.length > 0 && (
        <ol className="mt-3 space-y-1 text-sm text-muted">
          {notes.map((n, i) => (
            <li key={n} id={`${id}-note-${i + 1}`}>
              <sup>{i + 1}</sup> {n}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
