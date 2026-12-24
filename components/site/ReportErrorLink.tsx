"use client";

import { usePathname } from "next/navigation";

/** mailto: the takedown email with the page URL in the subject (public prd 8.2). */
export function ReportErrorLink({ email, siteUrl, className, children = "Report an error" }: { email: string; siteUrl: string; className?: string; children?: React.ReactNode }) {
  const path = usePathname();
  const subject = encodeURIComponent(`Error on ${siteUrl}${path === "/" ? "" : path}`);
  return (
    <a href={`mailto:${email}?subject=${subject}`} className={className}>
      {children}
    </a>
  );
}
