import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { isKnownTag, tagsForPath } from "@/lib/site/tags";

/**
 * Called by the admin's revalidation queue (admin prd 12.6, public prd 14.1):
 * POST { paths?: string[], tags?: string[] } with header x-revalidate-secret.
 * Paths are mapped to the cache tags of every read that depends on them.
 */
function secretOk(given: string | null): boolean {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || expected.length < 16 || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const PATH_RE = /^\/[a-z0-9\-/.]{0,300}$/;

export async function POST(request: Request) {
  if (!secretOk(request.headers.get("x-revalidate-secret"))) {
    return Response.json({ ok: false, error: "unauthorised" }, { status: 401 });
  }
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid JSON" }, { status: 400 });
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return Response.json({ ok: false, error: "body must be an object" }, { status: 400 });
  }
  const body = parsed as { paths?: unknown; tags?: unknown };
  const paths = (Array.isArray(body.paths) ? body.paths : []).filter((p): p is string => typeof p === "string" && PATH_RE.test(p)).slice(0, 100);
  const given = (Array.isArray(body.tags) ? body.tags : []).filter((t): t is string => typeof t === "string" && isKnownTag(t)).slice(0, 100);
  if (paths.length === 0 && given.length === 0) {
    return Response.json({ ok: false, error: "no known paths or tags" }, { status: 400 });
  }

  const all = new Set(given);
  for (const p of paths) {
    revalidatePath(p);
    for (const t of tagsForPath(p)) all.add(t);
  }
  for (const t of all) revalidateTag(t, "max");

  return Response.json({ ok: true, paths, tags: [...all] });
}
