import { socialProfiles } from "@/lib/site/queries/settings";
import Link from "next/link";
import { SITE_URL } from "@/lib/site/env";
import type { Settings } from "@/lib/site/types";
import { ReportErrorLink } from "./ReportErrorLink";

export const TRUST_LINKS = [
  { href: "/about", label: "About" },
  { href: "/editorial-policy", label: "Editorial policy" },
  { href: "/ai-policy", label: "AI policy" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/disclaimer", label: "Disclaimer" },
];

export function Footer({ settings, year }: { settings: Settings; year: number }) {
  const social = socialProfiles(settings);
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 md:grid-cols-[1.2fr_2fr]">
        <div className="space-y-2">
          <p className="font-display text-xl font-bold">{settings.site_name}</p>
          {settings.tagline && <p className="text-muted">{settings.tagline}</p>}
          {social.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {social.map((p) => (
                <li key={p.key}>
                  <a href={p.url} rel="noopener me" className="font-medium text-link underline">
                    {p.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label="Site information">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
            {TRUST_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
            {settings.takedown_email && (
              <li>
                <ReportErrorLink email={settings.takedown_email} siteUrl={SITE_URL} className="inline-flex min-h-11 items-center hover:underline" />
              </li>
            )}
          </ul>
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto max-w-[1200px] space-y-1 px-4 py-5 text-sm text-muted">
          <p>Box office figures are estimates from independent trackers or claims by the makers, as labelled.</p>
          <p>
            © {year} {settings.site_name}
          </p>
        </div>
      </div>
    </footer>
  );
}
