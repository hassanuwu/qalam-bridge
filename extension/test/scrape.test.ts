// The reader, tested on the clean saved pages. Expected counts come from Hassan's own export
// (samples/private/Qalam_Bridge_Data/attendance.csv), not from the reader.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { DOMParser, parseHTML } from "linkedom";
import { courseUrls, isLoginPage, readCoursePage } from "../src/scrape.ts";
import { run } from "../src/inject.ts";

const html = (name: string) => readFileSync(new URL(`../../samples/clean/${name}`, import.meta.url), "utf8");
const page = (source: string) => parseHTML(source).document as unknown as Document;
const sample = (name: string) => page(html(name));

test("overview lists the five course pages in page order", () => {
  assert.deepEqual(courseUrls(sample("attendance-overview.html")), [2316249, 2316246, 2316245, 2316248, 2316247].map(
    (id) => `/student/course/attendance/${id}`,
  ));
});

test("Machine Learning, Lab tab first: sections matched by tab name", () => {
  assert.deepEqual(readCoursePage(sample("attendance-2316246.html")), [
    { course: "Machine Learning (Lab)", attended: 8, total: 12 },
    { course: "Machine Learning (Lecture)", attended: 28, total: 39 },
  ]);
});

test("Signals and Systems, Lecture tab first", () => {
  assert.deepEqual(readCoursePage(sample("attendance-2316245.html")), [
    { course: "Signals And Systems (Lecture)", attended: 30, total: 42 },
    { course: "Signals And Systems (Lab)", attended: 10, total: 13 },
  ]);
});

test("the login page is recognised, a course page is not", () => {
  assert.equal(isLoginPage(sample("login.html")), true);
  assert.equal(isLoginPage(sample("attendance-2316246.html")), false);
});

test("a page without course links fails clearly", () => {
  assert.throws(() => courseUrls(sample("login.html")), /No courses found/);
});

test("sections removed: fails clearly", () => {
  const broken = html("attendance-2316246.html").replace('id="tabs_anim1"', 'id="gone"');
  assert.throws(() => readCoursePage(page(broken)), /2 section tabs and 0 sections/);
});

test("a count that is not a whole number fails clearly", () => {
  const broken = html("attendance-2316246.html").replace("<span>12</span>", "<span>N/A</span>");
  assert.throws(() => readCoursePage(page(broken)), /"Number of classes Conducted" is not a whole number/);
});

test("a missing count fails clearly", () => {
  const broken = html("attendance-2316246.html").replace("Number of classes Attended", "Something else");
  assert.throws(() => readCoursePage(page(broken)), /"Number of classes Attended" not found/);
});

// run() as injected into the tab, with Qalam's answers served from the clean pages.
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
function serve(pages: Record<string, string>) {
  Object.assign(globalThis, { DOMParser });
  globalThis.fetch = (async (path: string) =>
    path in pages ? new Response(pages[path]) : new Response("", { status: 404 })) as typeof fetch;
}

test("run fails the section when Qalam does not serve a course page", async () => {
  serve({ "/student/attendance": html("attendance-overview.html") });
  assert.deepEqual(await run(), {
    status: "failed",
    error: "Qalam answered 404 for /student/course/attendance/2316249",
  });
});

test("run returns all sections when every page reads", async () => {
  const pages: Record<string, string> = { "/student/attendance": html("attendance-overview.html") };
  for (const id of [2316249, 2316246, 2316245, 2316248, 2316247]) {
    // Only two course pages were saved; the others reuse them with the course name changed.
    const source = id === 2316246 ? html("attendance-2316246.html") : html("attendance-2316245.html");
    pages[`/student/course/attendance/${id}`] = id === 2316245 || id === 2316246 ? source : source.replaceAll("Signals And Systems", `Course ${id}`);
  }
  serve(pages);
  const result = await run();
  assert.ok(result !== "signed-out" && result.status === "ok");
  assert.equal(result.data.length, 10);
  assert.deepEqual(result.data.slice(2, 4), [
    { course: "Machine Learning (Lab)", attended: 8, total: 12 },
    { course: "Machine Learning (Lecture)", attended: 28, total: 39 },
  ]);
});

test("run stops with signed-out when Qalam sends its login page", async () => {
  serve({ "/student/attendance": html("login.html") });
  assert.equal(await run(), "signed-out");
});
