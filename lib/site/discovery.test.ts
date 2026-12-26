// Unit tests for the songs week and chart movement helpers (public prd 9.14).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { movement } from "./charts.ts";
import { isMonday, songsWeekStart, weekRangeText } from "./week.ts";

test("songs weeks start on Monday", () => {
  assert.equal(songsWeekStart("2026-12-21"), "2026-12-21"); // Monday
  assert.equal(songsWeekStart("2026-12-27"), "2026-12-21"); // Sunday
  assert.equal(songsWeekStart("2027-01-01"), "2026-12-28"); // Friday, across the year
  assert.ok(isMonday("2026-12-28"));
  assert.ok(!isMonday("2026-12-26"));
  assert.ok(!isMonday("2026-02-30"));
  assert.equal(weekRangeText("2026-12-28"), "28 December 2026 to 3 January 2027");
});

test("movement is text, not only arrows", () => {
  assert.deepEqual(movement(3, null), { text: "New", sr: "New this week" });
  assert.equal(movement(2, 5).text, "↑ 3");
  assert.equal(movement(6, 4).text, "↓ 2");
  assert.equal(movement(4, 4).text, "=");
  assert.equal(movement(6, 4).sr, "Down 2 from 4");
});
