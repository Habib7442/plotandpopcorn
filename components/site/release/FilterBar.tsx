"use client";

import { useEffect, useRef, useState } from "react";

export type FilterGroup = { key: string; label: string; options: { value: string; label: string }[] };

/**
 * Client-side chips that hide server-rendered items (public prd 9.10, 9.15).
 * Items carry data-f-{key}="a b" (space-separated values) and data-f-confirmed="1";
 * containers with data-f-group hide when none of their items are visible.
 * Without JavaScript every item stays visible.
 */
export function FilterBar({ groups, targetId, confirmedToggle = false }: { groups: FilterGroup[]; targetId: string; confirmedToggle?: boolean }) {
  const [picked, setPicked] = useState<Record<string, string | null>>({});
  const [confirmedOnly, setConfirmedOnly] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = document.getElementById(targetId);
    if (!root) return;
    let visible = 0;
    root.querySelectorAll<HTMLElement>("[data-f-item]").forEach((el) => {
      const ok =
        groups.every((g) => {
          const want = picked[g.key];
          return !want || (el.dataset[`f${g.key.charAt(0).toUpperCase()}${g.key.slice(1)}`] ?? "").split(" ").includes(want);
        }) &&
        (!confirmedOnly || el.dataset.fConfirmed === "1");
      el.hidden = !ok;
      if (ok) visible++;
    });
    root.querySelectorAll<HTMLElement>("[data-f-group]").forEach((g) => {
      g.hidden = !g.querySelector("[data-f-item]:not([hidden])");
    });
    const active = Object.values(picked).some(Boolean) || confirmedOnly;
    if (status.current) status.current.textContent = !active ? "" : visible === 0 ? "Nothing matches these filters." : `Showing ${visible}`;
  }, [picked, confirmedOnly, groups, targetId]);

  const active = Object.values(picked).some(Boolean) || confirmedOnly;
  const chip = (on: boolean) =>
    `inline-flex min-h-10 items-center rounded-full border px-3 text-sm font-medium ${on ? "border-accent bg-accent text-accent-fg" : "border-border bg-surface hover:bg-surface-2"}`;

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      {groups
        .filter((g) => g.options.length > 1)
        .map((g) => (
          <fieldset key={g.key}>
            <legend className="mb-2 text-sm font-semibold">{g.label}</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!picked[g.key]} className={chip(!picked[g.key])} onClick={() => setPicked((p) => ({ ...p, [g.key]: null }))}>
                All
              </button>
              {g.options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={picked[g.key] === o.value}
                  className={chip(picked[g.key] === o.value)}
                  onClick={() => setPicked((p) => ({ ...p, [g.key]: p[g.key] === o.value ? null : o.value }))}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      <div className="flex flex-wrap items-center gap-4">
        {confirmedToggle && (
          <label className="inline-flex min-h-10 items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={confirmedOnly} onChange={(e) => setConfirmedOnly(e.target.checked)} />
            Confirmed only
          </label>
        )}
        {active && (
          <button
            type="button"
            className="text-sm text-link underline"
            onClick={() => {
              setPicked({});
              setConfirmedOnly(false);
            }}
          >
            Clear filters
          </button>
        )}
        <p ref={status} aria-live="polite" className="text-sm text-muted" />
      </div>
    </div>
  );
}
