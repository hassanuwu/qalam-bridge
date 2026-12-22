import assert from "node:assert/strict";
import { test } from "node:test";
import { InvalidSnapshot, parseSnapshot } from "../src/validate.ts";

const good = {
  last_synced: "2027-01-07T10:15:00+05:00",
  attendance: { status: "ok", data: [{ course: "EE-326", attended: 41, total: 50 }] },
};

function withCourse(course: object): string {
  return JSON.stringify({ ...good, attendance: { status: "ok", data: [course] } });
}

function rejects(body: string, message: RegExp): void {
  assert.throws(() => parseSnapshot(body), (e: unknown) => e instanceof InvalidSnapshot && message.test(e.message));
}

test("a good snapshot passes unchanged", () => {
  assert.deepEqual(parseSnapshot(JSON.stringify(good)), good);
});

test("a failed section passes", () => {
  const failed = { ...good, attendance: { status: "failed", error: "Attendance table not found" } };
  assert.deepEqual(parseSnapshot(JSON.stringify(failed)), failed);
});

test("bad JSON", () => rejects("{not json", /not valid JSON/));
test("attended above total", () => rejects(withCourse({ course: "EE-326", attended: 51, total: 50 }), /more than total/));
test("negative count", () => rejects(withCourse({ course: "EE-326", attended: -1, total: 50 }), /whole number/));
test("fractional count", () => rejects(withCourse({ course: "EE-326", attended: 40.5, total: 50 }), /whole number/));
test("count as a string", () => rejects(withCourse({ course: "EE-326", attended: "41", total: 50 }), /whole number/));

test("duplicate course", () => {
  const c = { course: "EE-326", attended: 41, total: 50 };
  rejects(JSON.stringify({ ...good, attendance: { status: "ok", data: [c, c] } }), /duplicate course/);
});

test("ok section with an empty list", () => {
  rejects(JSON.stringify({ ...good, attendance: { status: "ok", data: [] } }), /1 to 30 courses/);
});

test("course name too long", () => rejects(withCourse({ course: "X".repeat(81), attended: 1, total: 1 }), /1 to 80 characters/));
test("control character in course name", () => rejects(withCourse({ course: "EE-326\n", attended: 1, total: 1 }), /control characters/));

test("error message too long", () => {
  rejects(JSON.stringify({ ...good, attendance: { status: "failed", error: "x".repeat(201) } }), /1 to 200 characters/);
});

test("unknown field", () => rejects(JSON.stringify({ ...good, name: "someone" }), /unknown field "name"/));
test("time without offset", () => rejects(JSON.stringify({ ...good, last_synced: "2027-01-07T10:15:00" }), /offset/));
test("course name of only spaces", () => rejects(withCourse({ course: "   ", attended: 1, total: 1 }), /not only spaces/));
test("31 February", () => rejects(JSON.stringify({ ...good, last_synced: "2027-02-31T10:00:00+05:00" }), /ISO 8601/));
test("29 February in a leap year passes", () => assert.equal(parseSnapshot(JSON.stringify({ ...good, last_synced: "2028-02-29T10:00:00+05:00" })).last_synced, "2028-02-29T10:00:00+05:00"));
test("unknown status", () => rejects(JSON.stringify({ ...good, attendance: { status: "maybe" } }), /"ok" or "failed"/));
