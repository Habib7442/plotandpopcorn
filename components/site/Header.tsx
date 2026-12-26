"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

// Main nav (public prd 8.1). Sections that arrive in later phases stay out
// until their pages exist.
const NAV = [
  { href: "/news", label: "News" },
  { href: "/movies", label: "Movies" },
  { href: "/ott/this-week", label: "OTT" },
  { href: "/mood", label: "Moods" },
  { href: "/songs/this-week", label: "Songs" },
  { href: "/box-office", label: "Box office" },
  { href: "/reviews", label: "Reviews" },
  { href: "/releases", label: "Releases" },
];

export function Header({ siteName }: { siteName: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const lastY = useRef(0);

  // Mobile: hide while scrolling down, show while scrolling up.
  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      setHidden(y > 120 && y > lastY.current && window.innerWidth < 768);
      lastY.current = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur transition-transform duration-200 ${hidden && !menuOpen && !searchOpen ? "-translate-y-full md:translate-y-0" : ""}`}
      onFocus={() => setHidden(false)}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-4">
        <Link href="/" className="mr-auto inline-flex min-h-11 items-center" onClick={() => setMenuOpen(false)}>
          {/* Dark letters on the light theme, the neon original on the dark theme. */}
          <Image src="/brand/logo-light.png" alt={siteName} width={521} height={108} loading="eager" className="h-7 w-auto md:h-8 dark:hidden" />
          <Image src="/brand/logo-dark.png" alt={siteName} width={521} height={108} loading="eager" className="hidden h-7 w-auto md:h-8 dark:block" />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="inline-flex min-h-11 items-center rounded-full px-2.5 font-medium hover:bg-surface-2 xl:px-3">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          aria-label="Search"
          aria-expanded={searchOpen}
          onClick={() => setSearchOpen((v) => !v)}
          className="inline-flex size-11 items-center justify-center rounded-full hover:bg-surface-2"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
        <ThemeToggle />
        <button
          type="button"
          className="inline-flex min-h-11 items-center rounded-full border border-border px-4 font-medium lg:hidden"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </div>

      {searchOpen && (
        <form action="/search" role="search" className="mx-auto flex max-w-[1200px] gap-2 px-4 pb-3">
          <label htmlFor="header-search" className="sr-only">
            Search movies, news and people
          </label>
          <input
            ref={searchRef}
            id="header-search"
            name="q"
            type="search"
            minLength={2}
            maxLength={80}
            placeholder="Search movies, news and people"
            className="h-11 min-w-0 flex-1 rounded-full border border-border bg-surface px-4 text-base"
          />
          <button type="submit" className="h-11 rounded-full bg-accent px-5 font-semibold text-accent-fg">
            Search
          </button>
        </form>
      )}

      {menuOpen && (
        <nav id={menuId} aria-label="Main" className="border-t border-border lg:hidden">
          <ul className="mx-auto max-w-[1200px] px-2 py-2">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center rounded-lg px-3 text-lg font-medium hover:bg-surface-2">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
