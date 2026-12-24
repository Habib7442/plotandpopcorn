/**
 * Branded text-only stand-in when there's no cover or poster (public prd 10,
 * 15.3). Never a photo. Decorative: the title is in the text next to it.
 */
export function TitleCard({ title, label, ratio = "16/9", className = "" }: { title: string; label?: string; ratio?: "16/9" | "2/3" | "1/1"; className?: string }) {
  return (
    <div
      aria-hidden="true"
      style={{ aspectRatio: ratio }}
      className={`relative flex w-full flex-col justify-end overflow-hidden rounded-lg bg-[radial-gradient(120%_90%_at_10%_0%,var(--accent)_0%,transparent_55%),linear-gradient(135deg,#2a2018,#14120f)] p-4 text-[#f4efe6] ${className}`}
    >
      {label && <span className="mb-1 text-xs font-semibold tracking-wide text-[#ffd36b] uppercase">{label}</span>}
      <span className={`font-display font-bold leading-tight ${ratio === "2/3" ? "line-clamp-4 text-lg" : "line-clamp-3 text-xl"}`}>{title}</span>
    </div>
  );
}
