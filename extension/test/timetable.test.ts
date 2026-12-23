// The timetable reader, on the clean saved class schedule page.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseHTML } from "linkedom";
import { readTimetable } from "../src/timetable.ts";

const html = readFileSync(new URL("../../samples/clean/timetable.html", import.meta.url), "utf8");
const page = (source: string) => parseHTML(source).document as unknown as Document;

test("16 classes Monday to Friday, with times, code, type, room and teacher", () => {
  const slots = readTimetable(page(html));
  assert.equal(slots.length, 16);
  assert.deepEqual(slots.map((s) => s.day).filter((d, i, all) => all.indexOf(d) === i), ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  assert.deepEqual(slots[0], { day: "Monday", start: "08:00", end: "10:50", course: "Machine Learning", code: "CS-471", kind: "Lab", room: "CAD Lab", teacher: "Teacher A" });
  assert.deepEqual(slots[2], { day: "Monday", start: "12:15", end: "13:05", course: "Probability & Statistics for Engine..", code: "EE-326", kind: "Lecture", room: "CR 28", teacher: "Teacher C" });
});

test("a class without a start time fails clearly", () => {
  assert.throws(() => readTimetable(page(html.replace('data-start="08:00"', 'data-start=""'))), /Monday class has no start or end time/);
});

test("no day groups fails clearly", () => {
  assert.throws(() => readTimetable(page("<html><body></body></html>")), /Timetable days not found/);
});
