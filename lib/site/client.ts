import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient<any, "site"> | null = null; // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Public reads (public prd 6.3): anon key, `site` schema only, no cookies and
 * no session, so routes stay static. Components never call this directly.
 */
export function siteDb() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.");
    client = createClient(url, key, { db: { schema: "site" }, auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

/** Throws on a failed read, so error.tsx shows and the last cached version keeps serving. */
export function must<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Couldn't load ${what}: ${res.error.message}`);
  return res.data as T;
}
