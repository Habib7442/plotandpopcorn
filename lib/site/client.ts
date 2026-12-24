import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Public reads (public prd 6.3): anon key, `site` schema only, no cookies and
 * no session, so routes stay static. Components never call this directly.
 *
 * A new client per call on purpose: a module-level client shares its internal
 * promises across "use cache" scopes, which stalls cache fills. It holds no
 * session, so creating one is cheap.
 */
export function siteDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.");
  return createClient(url, key, {
    db: { schema: "site" },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** Throws on a failed read, so error.tsx shows and the last cached version keeps serving. */
export function must<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Couldn't load ${what}: ${res.error.message}`);
  return res.data;
}

/**
 * Reads every row of a query, a page at a time: PostgREST caps each response
 * (1000 rows by default on Supabase). `page` must build a fresh, stably
 * ordered query for the given range. Stops at an empty page or at `max`.
 */
export async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  what: string,
  max = 50_000,
): Promise<T[]> {
  const out: T[] = [];
  while (out.length < max) {
    const rows = must(await page(out.length, Math.min(out.length + 1000, max) - 1), what) ?? [];
    if (rows.length === 0) break;
    out.push(...rows);
  }
  return out;
}
