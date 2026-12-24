import Link from "next/link";

/** Numbered page links; page 1 has no ?page (public prd 7.3). */
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  const nums = [...new Set([1, page - 1, page, page + 1, pages].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
  const cls = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 font-medium";
  return (
    <nav aria-label="Pagination" className="mt-10">
      <ul className="flex flex-wrap items-center justify-center gap-1">
        {page > 1 && (
          <li>
            <Link href={href(page - 1)} rel="prev" className={`${cls} hover:bg-surface-2`}>
              Newer
            </Link>
          </li>
        )}
        {nums.map((n, i) => (
          <li key={n} className="flex items-center gap-1">
            {i > 0 && n - nums[i - 1] > 1 && <span aria-hidden="true">…</span>}
            {n === page ? (
              <span aria-current="page" className={`${cls} bg-accent text-accent-fg`}>
                {n}
              </span>
            ) : (
              <Link href={href(n)} className={`${cls} hover:bg-surface-2`}>
                <span className="sr-only">Page </span>
                {n}
              </Link>
            )}
          </li>
        ))}
        {page < pages && (
          <li>
            <Link href={href(page + 1)} rel="next" className={`${cls} hover:bg-surface-2`}>
              Older
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
