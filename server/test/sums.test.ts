import assert from "node:assert/strict";
import { test } from "node:test";
import { describeAttendance } from "../src/sums.ts";

test("example from docs/architecture.md: 41 of 50", () => {
  assert.equal(describeAttendance(41, 50), "41/50, 82%. Can miss 4 more.");
});

test("no classes yet", () => {
  assert.equal(describeAttendance(0, 0), "no classes yet.");
});

test("exactly 75% can miss none", () => {
  assert.equal(describeAttendance(3, 4), "3/4, 75%. Can miss 0 more.");
});

test("just under 75% must attend in a row", () => {
  // 74/99 is 74.7%: 3*99 - 4*74 = 1 class to recover
  assert.equal(describeAttendance(74, 99), "74/99, 74%. Below 75%: attend the next 1 in a row.");
});

test("100%", () => {
  assert.equal(describeAttendance(20, 20), "20/20, 100%. Can miss 6 more.");
});
