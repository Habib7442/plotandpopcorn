import { NextResponse, type NextRequest } from "next/server";
import { todayIST } from "@/lib/site/ist";
import { paths } from "@/lib/site/paths";

/** /releases → the current month's calendar, as a temporary redirect (public prd 9.15). */
export function GET(request: NextRequest) {
  // Read the request first so the handler is never prerendered with a build-time date.
  const base = request.url;
  return NextResponse.redirect(new URL(paths.releasesMonth(todayIST().slice(0, 7)), base), 307);
}
