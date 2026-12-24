"use client";

import { useSyncExternalStore } from "react";

type Theme = "system" | "light" | "dark";
const ORDER: Theme[] = ["system", "light", "dark"];
const LABEL: Record<Theme, string> = { system: "Theme: system", light: "Theme: light", dark: "Theme: dark" };

const listeners = new Set<() => void>();
const DARK_QUERY = "(prefers-color-scheme: dark)";

// The selection lives in memory; localStorage is only best-effort persistence,
// so the control still cycles through all three modes when storage is blocked.
let current: Theme | null = null;

function read(): Theme {
  if (current) return current;
  try {
    const t = localStorage.getItem("theme");
    current = t === "light" || t === "dark" ? t : "system";
  } catch {
    current = "system";
  }
  return current;
}

function apply(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  // Follow the OS setting live, but only while the choice is "system".
  const mq = matchMedia(DARK_QUERY);
  const onChange = () => {
    if (read() === "system") apply("system");
  };
  mq.addEventListener("change", onChange);
  return () => {
    listeners.delete(cb);
    mq.removeEventListener("change", onChange);
  };
}

function select(theme: Theme) {
  current = theme;
  try {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {}
  apply(theme);
  listeners.forEach((l) => l());
}

/** Light / dark / system, stored in localStorage (not a cookie). */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);

  function next() {
    select(ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length]);
  }

  return (
    <button
      type="button"
      onClick={next}
      className="inline-flex size-11 items-center justify-center rounded-full text-text hover:bg-surface-2"
      aria-label={`${LABEL[theme]}. Change theme`}
      title={LABEL[theme]}
    >
      {theme === "dark" ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      ) : theme === "light" ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </svg>
      )}
    </button>
  );
}
