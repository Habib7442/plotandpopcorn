import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { todayIST } from "./ist";
import { tags } from "./tags";

/** Today in IST, cached for an hour (and cleared by the daily rollover's "home" tag). */
export async function cachedToday(): Promise<string> {
  "use cache";
  cacheLife("hours");
  cacheTag(tags.home);
  return todayIST();
}
