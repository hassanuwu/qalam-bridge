import assert from "node:assert/strict";
import { test } from "node:test";
import { isCheckTime } from "../src/schedule.ts";

const at = (karachi: string) => Date.parse(`${karachi}+05:00`);

test("checks Monday to Friday from 08:00 up to 19:00 Karachi time", () => {
  assert.equal(isCheckTime(at("2026-12-28T08:00:00")), true); // Monday, first minute
  assert.equal(isCheckTime(at("2026-12-28T18:59:00")), true);
  assert.equal(isCheckTime(at("2027-01-01T12:00:00")), true); // Friday
});

test("no checks before 08:00, from 19:00, or at the weekend", () => {
  assert.equal(isCheckTime(at("2026-12-28T07:59:00")), false);
  assert.equal(isCheckTime(at("2026-12-28T19:00:00")), false);
  assert.equal(isCheckTime(at("2026-12-26T12:00:00")), false); // Saturday
  assert.equal(isCheckTime(at("2026-12-27T12:00:00")), false); // Sunday
});
