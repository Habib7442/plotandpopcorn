// [[movie:slug]], [[person:slug]], [[post:slug]] with an optional |Label (public prd 12, N9).
export const REF_RE = /\[\[(movie|person|post):([a-z0-9-]+)(?:\|([^\]\n]{1,80}))?\]\]/g;

/** The [[type:slug]] references in one or more Markdown texts, as "type:slug". */
export function findRefs(...texts: (string | null | undefined)[]): string[] {
  const out = new Set<string>();
  for (const t of texts) for (const m of (t ?? "").matchAll(REF_RE)) out.add(`${m[1]}:${m[2]}`);
  return [...out].sort();
}
