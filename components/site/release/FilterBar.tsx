"use client";

import { useEffect, useRef, useState } from "react";

export type FilterGroup = { key: string; label: string; options: { value: string; label: string }[] };
/** A checkbox that keeps only items with data-f-{key}="1". */
export type FilterToggle = { key: string; label: string };

const dataKey = (key: string) => `f${key.charAt(0).toUpperCase()}${key.slice(1)}`;

/**
 * Client-side chips that hide server-rendered items (public prd 9.10, 9.15).
 * Items carry data-f-{key}="a b" (space-separated values) and data-f-{toggle}="1";
 * containers with data-f-group hide when none of their items are visible.
 * Without JavaScript every item stays visible.
 */
export function FilterBar({
  groups,
  targetId,
  confirmedToggle = false,
  toggles: extra = [],
}: {
  groups: FilterGroup[];
  targetId: string;
  confirmedToggle?: boolean;
  toggles?: FilterToggle[];
}) {
  const [picked, setPicked] = useState<Record<string, string | null>>({});
  const [on, setOn] = useState<Record<string, boolean>>({});
  const toggles = confirmedToggle ? [{ key: "confirmed", label: "Confirmed only" }, ...extra] : extra;
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = document.getElementById(targetId);
    if (!root) return;
    let visible = 0;
    root.querySelectorAll<HTMLElement>("[data-f-item]").forEach((el) => {
      const ok =
        groups.every((g) => {
          const want = picked[g.key];
          return !want || (el.dataset[dataKey(g.key)] ?? "").split(" ").includes(want);
        }) && Object.entries(on).every(([k, v]) => !v || el.dataset[dataKey(k)] === "1");
      el.hidden = !ok;
      if (ok) visible++;
    });
    root.querySelectorAll<HTMLElement>("[data-f-group]").forEach((g) => {
      g.hidden = !g.querySelector("[data-f-item]:not([hidden])");
    });
    const active = Object.values(picked).some(Boolean) || Object.values(on).some(Boolean);
    if (status.current) status.current.textContent = !active ? "" : visible === 0 ? "Nothing matches these filters." : `Showing ${visible}`;
  }, [picked, on, groups, targetId]);

  const active = Object.values(picked).some(Boolean) || Object.values(on).some(Boolean);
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
        {toggles.map((t) => (
          <label key={t.key} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={Boolean(on[t.key])} onChange={(e) => setOn((o) => ({ ...o, [t.key]: e.target.checked }))} />
            {t.label}
          </label>
        ))}
        {active && (
          <button
            type="button"
            className="text-sm text-link underline"
            onClick={() => {
              setPicked({});
              setOn({});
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
