import Image from "next/image";
import { formatDate } from "@/lib/site/ist";
import { AVAILABILITY, label } from "@/lib/site/labels";
import type { Availability } from "@/lib/site/types";

const ORDER = ["subscription", "free", "rent", "buy", "theatre"];

/** A title link only when it's on the platform's own domain (public prd 9.5 item 3). */
function platformHref(a: Availability): string | null {
  if (!a.title_url) return null;
  try {
    const host = new URL(a.title_url).hostname.toLowerCase();
    const domain = a.platform_domain?.toLowerCase().replace(/^www\./, "");
    if (!domain) return null;
    return host === domain || host.endsWith(`.${domain}`) ? a.title_url : null;
  } catch {
    return null;
  }
}

/** Live availability grouped by type, with platform, link and checked date (public prd 10). */
export function WhereToWatch({ rows, upcoming, note }: { rows: Availability[]; upcoming?: boolean; note?: string | null }) {
  const groups = ORDER.map((type) => ({ type, items: rows.filter((r) => r.type === type) })).filter((g) => g.items.length);
  if (groups.length === 0) {
    return (
      <div className="space-y-1">
        <p className="text-muted">{upcoming ? "Not streaming yet." : "We haven't confirmed where to watch this yet."}</p>
        {note && <p>{note}</p>}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.type}>
          <h3 className="text-sm font-semibold tracking-wide text-muted uppercase">{label(AVAILABILITY, g.type)}</h3>
          <ul className="mt-2 space-y-2">
            {g.items.map((a, i) => {
              const href = platformHref(a);
              const name = a.type === "theatre" ? "In theatres" : (a.platform_name ?? "Unknown platform");
              return (
                <li key={`${a.platform_slug}-${a.type}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {a.platform_logo ? (
                    <Image src={a.platform_logo.url} alt="" width={28} height={28} className="size-7 rounded object-contain" />
                  ) : null}
                  {href ? (
                    <a href={href} rel="noopener" className="font-semibold text-link underline">
                      {name}
                      <span className="sr-only"> (opens external site)</span>
                    </a>
                  ) : (
                    <span className="font-semibold">{name}</span>
                  )}
                  {a.region !== "IN" && <span className="text-sm text-muted">({a.region})</span>}
                  <span className="text-sm text-muted">Checked {formatDate(a.verified_on)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {note && <p className="text-muted">{note}</p>}
    </div>
  );
}
