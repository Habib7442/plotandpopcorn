// Unit tests for the box office display rules (public prd 11.6).
// Run: npm test  (node --test, Node 22.18+ strips the types)
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSeries, headlineCards, money, type BoRow } from "./boxoffice.ts";

let seq = 0;
function row(p: Partial<BoRow> & Pick<BoRow, "date" | "day_number" | "amount">): BoRow {
  return {
    id: String(++seq),
    region: "india",
    metric: "net",
    language_version: "all",
    unit: "inr_crore",
    kind: "estimate",
    is_cumulative: false,
    note: null,
    source_id: "sacnilk",
    source_url: "https://www.sacnilk.com/x",
    source_publisher: "Sacnilk",
    source_type: "independent_tracker",
    ...p,
  };
}

test("daily-only series adds up to date", () => {
  const [s] = buildSeries([row({ date: "2027-01-08", day_number: 1, amount: 10 }), row({ date: "2027-01-09", day_number: 2, amount: 12.5 })]);
  assert.deepEqual(s.cells.map((c) => [c.day, c.toDate, c.toDateComputed]), [[10, 10, true], [12.5, 22.5, true]]);
  assert.equal(s.latest?.toDate, 22.5);
});

test("cumulative-only series derives day figures from totals", () => {
  const [s] = buildSeries([
    row({ date: "2027-01-08", day_number: 1, amount: 10, is_cumulative: true }),
    row({ date: "2027-01-09", day_number: 2, amount: 25, is_cumulative: true }),
  ]);
  assert.equal(s.cells[0].day, null);
  assert.deepEqual([s.cells[1].day, s.cells[1].dayDerived, s.cells[1].toDate, s.cells[1].toDateComputed], [15, true, 25, false]);
});

test("mixed series: a reported total resets the running sum", () => {
  const [s] = buildSeries([
    row({ date: "2027-01-08", day_number: 1, amount: 10 }),
    row({ date: "2027-01-09", day_number: 2, amount: 30, is_cumulative: true }),
    row({ date: "2027-01-10", day_number: 3, amount: 5 }),
  ]);
  assert.deepEqual(s.cells.map((c) => c.toDate), [10, 30, 35]);
});

test("a missing day stops the computed total until a reported total", () => {
  const [s] = buildSeries([
    row({ date: "2027-01-08", day_number: 1, amount: 10 }),
    row({ date: "2027-01-10", day_number: 3, amount: 8 }),
    row({ date: "2027-01-11", day_number: 4, amount: 50, is_cumulative: true }),
    row({ date: "2027-01-12", day_number: 5, amount: 6 }),
  ]);
  assert.deepEqual(s.cells.map((c) => c.toDate), [10, null, 50, 56]);
  assert.equal(s.cells[1].missingDay, 2);
  assert.equal(s.cells[1].day, 8);
  assert.equal(s.cells[2].day, null, "no derived day across a gap");
});

test("a run that starts after Day 1 has no computed total", () => {
  const [s] = buildSeries([row({ date: "2027-01-10", day_number: 3, amount: 8 })]);
  assert.equal(s.cells[0].toDate, null);
  assert.equal(s.cells[0].missingDay, 1);
});

test("a downward revision keeps the totals and shows no derived day", () => {
  const [s] = buildSeries([
    row({ date: "2027-01-08", day_number: 1, amount: 30, is_cumulative: true }),
    row({ date: "2027-01-09", day_number: 2, amount: 28, is_cumulative: true, note: "Revised by Sacnilk" }),
  ]);
  assert.deepEqual([s.cells[1].day, s.cells[1].toDate], [null, 28]);
  assert.deepEqual(s.cells[1].notes, ["Revised by Sacnilk"]);
});

test("two estimate sources stay separate series; card 1 shows both values", () => {
  const series = buildSeries([
    row({ date: "2027-01-08", day_number: 1, amount: 10 }),
    row({ date: "2027-01-08", day_number: 1, amount: 11, source_id: "other", source_publisher: "Other tracker", source_url: "https://other.example/x" }),
  ]);
  assert.equal(series.length, 2);
  assert.equal(series[0].source.publisher, "Sacnilk", "Sacnilk first");
  const [card] = headlineCards(series);
  assert.deepEqual(card.values.map((v) => [v.publisher, v.amount]), [["Sacnilk", 10], ["Other tracker", 11]]);
});

test("a makers' claim is never summed with estimates", () => {
  const series = buildSeries([
    row({ date: "2027-01-08", day_number: 1, amount: 10 }),
    row({ date: "2027-01-08", day_number: 1, amount: 40, kind: "makers_claim", region: "worldwide", metric: "gross", is_cumulative: true, source_id: "official", source_publisher: "Makers", source_type: "official" }),
  ]);
  assert.equal(series.length, 2);
  const cards = headlineCards(series);
  assert.deepEqual(cards.map((c) => [c.kind, c.values[0].amount]), [["estimate", 10], ["makers_claim", 40]]);
});

test("Day 0 previews start the run", () => {
  const [s] = buildSeries([row({ date: "2027-01-07", day_number: 0, amount: 2 }), row({ date: "2027-01-08", day_number: 1, amount: 10 })]);
  assert.deepEqual(s.cells.map((c) => c.toDate), [2, 12]);
});

test("USD series stay in US$ and are not mixed with rupees", () => {
  const series = buildSeries([
    row({ date: "2027-01-08", day_number: 1, amount: 1.25, region: "overseas", metric: "gross", unit: "usd_million" }),
    row({ date: "2027-01-08", day_number: 1, amount: 9, region: "overseas", metric: "gross" }),
  ]);
  assert.equal(series.length, 2);
  assert.equal(money(1.25, "usd_million"), "US$1.25 million");
  assert.equal(money(50.5, "inr_crore"), "₹50.5 crore");
});
