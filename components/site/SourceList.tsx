import { formatDate } from "@/lib/site/ist";
import { label, SOURCE_FIELD, SOURCE_TYPE } from "@/lib/site/labels";

export type SourceItem = {
  url: string;
  publisher: string;
  claim: string;
  checked_on: string;
  source_type: string;
  archived_url?: string | null;
  field?: string | null;
};

function ExternalIcon() {
  return (
    <svg role="img" aria-label="opens external site" viewBox="0 0 24 24" className="ml-0.5 inline size-3.5 align-baseline" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

/** "{Publisher}: {claim}. Checked {date}." with type label and link (public prd 9.3 item 10). */
export function SourceList({ items, heading = "Sources", id = "sources" }: { items: SourceItem[]; heading?: string; id?: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-xl font-bold">
        {heading}
      </h2>
      <ol className="list-decimal space-y-3 pl-6 text-base">
        {items.map((s, i) => (
          <li key={`${s.url}-${i}`}>
            <span className="mr-2 inline-block rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted">
              {s.field ? `${label(SOURCE_FIELD, s.field)} · ` : ""}
              {label(SOURCE_TYPE, s.source_type)}
            </span>
            <a href={s.url} rel="noopener" className="font-semibold text-link underline">
              {s.publisher}
              <ExternalIcon />
            </a>
            : {s.claim.replace(/\.$/, "")}. <span className="text-muted">Checked {formatDate(s.checked_on)}.</span>
            {s.archived_url && (
              <>
                {" "}
                <a href={s.archived_url} rel="noopener" className="text-sm text-link underline">
                  Archived copy
                  <ExternalIcon />
                </a>
              </>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
