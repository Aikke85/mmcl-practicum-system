// Dates shown to people are Asia/Manila, and a plain YYYY-MM-DD never shifts a day, whatever the
// server's time zone (Vercel runs on UTC). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
const { formatDate, formatDateTime, formatDay, todayManila, mondayOf } = await import("../lib/time.ts");

test("a calendar date is shown as that same day", () => {
  assert.equal(formatDate("2026-09-21"), "Sep 21, 2026");
  assert.equal(formatDate("2026-01-01"), "Jan 1, 2026");
});

test("a UTC timestamp late in the evening is the next day in Manila", () => {
  // 2026-09-21 17:30 UTC = 2026-09-22 01:30 in Manila
  assert.equal(formatDate("2026-09-21T17:30:00Z"), "Sep 22, 2026");
  assert.match(formatDateTime("2026-09-21T17:30:00Z"), /Sep 22, 2026.*1:30/);
});

test("empty values show a dash", () => {
  assert.equal(formatDate(null), "—");
  assert.equal(formatDateTime(undefined), "—");
});

test("day names and Mondays", () => {
  assert.equal(formatDay("2026-09-21"), "Mon, Sep 21");
  assert.equal(mondayOf("2026-09-24"), "2026-09-21");
  assert.equal(mondayOf("2026-09-21"), "2026-09-21");
});

test("today is Manila's date, not UTC's", () => {
  // 2026-11-16 20:00 UTC is already Nov 17 in Manila
  assert.equal(todayManila(new Date("2026-11-16T20:00:00Z")), "2026-11-17");
});
