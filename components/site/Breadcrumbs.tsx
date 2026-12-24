import Link from "next/link";
import type { BreadcrumbList, WithContext } from "schema-dts";
import { absoluteUrl } from "@/lib/site/env";
import { JsonLd } from "./JsonLd";

export type Crumb = { name: string; href: string };

/** Visual breadcrumb plus BreadcrumbList JSON-LD (public prd 8.3). The last crumb is the current page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ name: "Home", href: "/" }, ...items];
  const ld: WithContext<BreadcrumbList> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.href) })),
  };
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          {all.map((c, i) => (
            <li key={c.href} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">›</span>}
              {i === all.length - 1 ? (
                <span aria-current="page" className="line-clamp-1">
                  {c.name}
                </span>
              ) : (
                <Link href={c.href} className="hover:text-text hover:underline">
                  {c.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={ld} />
    </>
  );
}
