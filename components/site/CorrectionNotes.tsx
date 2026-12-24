import { formatDate } from "@/lib/site/ist";
import type { Correction } from "@/lib/site/types";

/** "Corrected on {date}: {note}" (public prd 10). Shown above Sources. */
export function CorrectionNotes({ items }: { items: Correction[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="corrections" className="rounded-xl border border-border bg-surface-2 p-4">
      <h2 id="corrections" className="text-lg font-bold">
        Corrections
      </h2>
      <ul className="mt-2 space-y-1.5">
        {items.map((c) => (
          <li key={c.id}>
            <span className="font-semibold">Corrected on {formatDate(c.created_at)}:</span> {c.note}
          </li>
        ))}
      </ul>
    </section>
  );
}
