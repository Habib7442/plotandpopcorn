import { daysText, money, type HeadlineCard } from "@/lib/site/boxoffice";
import { formatDate } from "@/lib/site/ist";
import { FigureLabel } from "./FigureLabel";

/** Headline figures (public prd 11.4): each with its label, date and source. Never summed. */
export function HeadlineCards({ cards, compact = false }: { cards: HeadlineCard[]; compact?: boolean }) {
  if (cards.length === 0) return null;
  return (
    <ul className={`grid gap-3 ${compact ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
      {cards.map((c) => (
        <li key={c.id} className="rounded-xl border border-border bg-surface p-4">
          <p className="text-sm font-medium text-muted">{c.label}</p>
          <p className={`mt-1 font-display font-bold ${compact ? "text-xl" : "text-2xl md:text-3xl"}`}>
            {c.values.map((v, i) => (
              <span key={v.publisher} className={i > 0 ? "mt-1 block text-lg font-semibold" : "block"}>
                {money(v.amount, v.unit)}
                {c.values.length > 1 && <span className="ml-1 text-sm font-normal text-muted">({v.publisher})</span>}
              </span>
            ))}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <FigureLabel kind={c.kind} />
            <span>{c.kind === "makers_claim" ? `as of ${formatDate(c.date)}` : daysText(c.dayNumber)}</span>
          </p>
          <p className="mt-2 text-sm">
            Source:{" "}
            {c.values.map((v, i) => (
              <span key={v.url}>
                {i > 0 && ", "}
                <a href={v.url} rel="noopener" className="text-link underline">
                  {v.publisher}
                </a>
              </span>
            ))}
            {c.values.some((v) => v.computed) && <span className="text-muted"> · total adds up the daily figures</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}
