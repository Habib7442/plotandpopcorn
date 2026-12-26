"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

/**
 * Chart tabs (public prd 9.14): every panel is in the HTML. Without JavaScript
 * all panels show one after another; once hydrated, only the chosen one does.
 */
export function ChartTabs({ tabs, children }: { tabs: { key: string; label: string }[]; children: ReactNode[] }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [active, setActive] = useState(0);
  const base = useId();
  if (tabs.length < 2) return <>{children}</>;

  const onKey = (e: React.KeyboardEvent) => {
    const next = e.key === "ArrowRight" ? (active + 1) % tabs.length : e.key === "ArrowLeft" ? (active - 1 + tabs.length) % tabs.length : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    document.getElementById(`${base}-tab-${next}`)?.focus();
  };

  return (
    <div>
      {hydrated && (
        <div role="tablist" aria-label="Charts" className="flex flex-wrap gap-2" onKeyDown={onKey}>
          {tabs.map((t, i) => (
            <button
              key={t.key}
              id={`${base}-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-controls={`${base}-panel-${i}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${i === active ? "border-accent bg-accent text-accent-fg" : "border-border bg-surface hover:bg-surface-2"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      {children.map((panel, i) => (
        <div
          key={tabs[i]?.key ?? i}
          id={`${base}-panel-${i}`}
          role={hydrated ? "tabpanel" : undefined}
          aria-labelledby={hydrated ? `${base}-tab-${i}` : undefined}
          hidden={hydrated && i !== active}
          className={hydrated ? "mt-6" : "mt-10 first:mt-0"}
        >
          {panel}
        </div>
      ))}
    </div>
  );
}
