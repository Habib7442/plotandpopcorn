/** Grey blocks shaped like a page, no spinners (public prd 9). */
export function PageSkeleton({ variant = "article" }: { variant?: "article" | "list" | "movie" }) {
  const block = "animate-pulse rounded-lg bg-surface-2";
  if (variant === "list") {
    return (
      <div className="mx-auto max-w-[1200px] px-4 pt-6" aria-busy="true" aria-label="Loading">
        <div className={`${block} h-10 w-64`} />
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-3">
              <div className={`${block} aspect-video w-full`} />
              <div className={`${block} h-5 w-3/4`} />
              <div className={`${block} h-4 w-1/3`} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (variant === "movie") {
    return (
      <div className="mx-auto grid max-w-[1200px] gap-6 px-4 pt-12 sm:grid-cols-[260px_1fr]" aria-busy="true" aria-label="Loading">
        <div className={`${block} aspect-[2/3] w-full`} />
        <div className="space-y-4">
          <div className={`${block} h-12 w-2/3`} />
          <div className={`${block} h-6 w-1/2`} />
          <div className={`${block} h-6 w-1/3`} />
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[720px] space-y-4 px-4 pt-12" aria-busy="true" aria-label="Loading">
      <div className={`${block} h-4 w-24`} />
      <div className={`${block} h-12 w-full`} />
      <div className={`${block} h-6 w-5/6`} />
      <div className={`${block} aspect-video w-full`} />
      <div className={`${block} h-4 w-full`} />
      <div className={`${block} h-4 w-11/12`} />
    </div>
  );
}
