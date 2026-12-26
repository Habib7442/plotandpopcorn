/** "Estimate" or "As claimed by the makers", in words and colour (public prd 15.4, 11.5). */
export function FigureLabel({ kind, publisher }: { kind: string; publisher?: string }) {
  const claim = kind === "makers_claim";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${claim ? "border-claim text-claim" : "border-estimate text-estimate"}`}>
      {claim ? "As claimed by the makers" : "Estimate"}
      {publisher && <span className="font-normal">({publisher})</span>}
    </span>
  );
}
