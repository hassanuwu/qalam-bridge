// The grade book reader, on the clean saved Machine Learning page. Expected marks come from Hassan's
// own export (samples/private/Qalam_Bridge_Data/marks.csv): 9 graded, the 0/0 ones are not graded yet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseHTML } from "linkedom";
import { readGradebook } from "../src/grades.ts";

const html = readFileSync(new URL("../../samples/clean/gradebook-2316246.html", import.meta.url), "utf8");
const page = (source: string) => parseHTML(source).document as unknown as Document;

test("Machine Learning: the 9 graded marks, ungraded 0/0 left out, Lab table empty", () => {
  const marks = readGradebook(page(html));
  assert.deepEqual(marks.map((m) => [m.assessment, m.obtained, m.max, m.average]), [
    ["Quiz 1", 4.5, 10, 6.72],
    ["Quiz 2", 9, 10, 3.64],
    ["Quiz 3", 7.5, 10, 5.78],
    ["Assignments 1", 8, 10, 7.9],
    ["Mid Term 1", 4, 6, 4.64],
    ["Mid Term 2", 4.5, 6, 5.24],
    ["Mid Term 3", 5.5, 6, 5.33],
    ["Mid Term 5", 3.5, 6, 3.38],
    ["Mid Term 4", 4, 6, 4.81],
  ]);
  assert.ok(marks.every((m) => m.course === "Machine Learning (Lecture)"));
});

test("each mark carries its assessment type and that type's weight", () => {
  const marks = readGradebook(page(html));
  assert.deepEqual([...new Set(marks.map((m) => `${m.type} ${m.weight}`))], ["Quiz 10", "Assignments 10", "Mid Term 30"]);
});

test("a type without its weight badge fails clearly", () => {
  assert.throws(() => readGradebook(page(html.replace(/class="uk-badge[^"]*"/, 'class="gone"'))), /assessment type has no weight/);
});

test("a real zero (class average above 0) is kept", () => {
  const zero = html.replace(/(Quiz 1\s*<\/td>\s*<td[^>]*>\s*10\.0\s*<\/td>\s*<td[^>]*>\s*)4\.50/, "$10.00");
  assert.equal(readGradebook(page(zero))[0]!.obtained, 0);
});

test("a mark that is not a number fails clearly", () => {
  assert.throws(() => readGradebook(page(html.replace(/>\s*4\.50\s*</, ">N/A<"))), /grade book mark is not a number/);
});

test("sections removed: fails clearly", () => {
  assert.throws(() => readGradebook(page(html.replace('id="tabs_anim1"', 'id="gone"'))), /2 section tabs and 0 sections/);
});

test("a tab not in the form 'Course (CODE-Section)' fails clearly", () => {
  assert.throws(() => readGradebook(page(html.replace("(CS-471-Fall-26-MCS/BEE/2024F-A-Lab)", "Lab"))), /not in the form/);
});
