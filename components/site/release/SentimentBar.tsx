import type { SentimentCounts } from "@/lib/site/types";

/** "6 positive · 3 mixed · 1 negative" with a bar; numbers are always in text (public prd 9.9). */
export function SentimentBar({ counts, size = "md" }: { counts: SentimentCounts; size?: "sm" | "md" }) {
  if (counts.total === 0) return null;
  const parts = [
    { key: "positive", n: counts.positive, cls: "bg-[#2f7d32]" },
    { key: "mixed", n: counts.mixed, cls: "bg-[#c48a00]" },
    { key: "negative", n: counts.negative, cls: "bg-accent-2" },
  ] as const;
  return (
    <div>
      <div aria-hidden="true" className={`flex overflow-hidden rounded-full bg-surface-2 ${size === "sm" ? "h-1.5" : "h-2.5"}`}>
        {parts.map((p) => (p.n ? <span key={p.key} className={p.cls} style={{ width: `${(p.n / counts.total) * 100}%` }} /> : null))}
      </div>
      <p className={`mt-1.5 ${size === "sm" ? "text-xs" : "text-sm"} text-muted`}>
        {parts.map((p) => `${p.n} ${p.key}`).join(" · ")}
      </p>
    </div>
  );
}
