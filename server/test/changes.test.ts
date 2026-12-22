import assert from "node:assert/strict";
import { test } from "node:test";
import { attendanceChanges } from "../src/changes.ts";

const EE = (attended: number, total: number) => ({ course: "EE-326", attended, total });
const MATH = (attended: number, total: number) => ({ course: "MATH-361", attended, total });

test("a course appears", () => {
  assert.deepEqual(attendanceChanges([EE(41, 50)], [EE(41, 50), MATH(1, 1)]), ["MATH-361: new course. 1/1, 100%. Can miss 0 more."]);
});

test("numbers change by more than one class: updated", () => {
  assert.deepEqual(attendanceChanges([EE(41, 50)], [EE(42, 52)]), ["EE-326: updated. 42/52, 80%. Can miss 4 more."]);
});

test("a course disappears", () => {
  assert.deepEqual(attendanceChanges([EE(41, 50), MATH(1, 1)], [EE(41, 50)]), ["MATH-361: no longer listed."]);
});

test("nothing changed: no lines", () => {
  assert.deepEqual(attendanceChanges([EE(41, 50)], [EE(41, 50)]), []);
});
