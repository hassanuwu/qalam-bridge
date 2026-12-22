// Until selectors exist, the reader must report failed, never empty data as if it were real (AGENTS.md).
import assert from "node:assert/strict";
import { test } from "node:test";
import { scrapeAttendance } from "../src/scrape.ts";

test("without selectors the attendance section is failed with a clear reason", () => {
  assert.deepEqual(scrapeAttendance({} as Document), { status: "failed", error: "Attendance reader not written yet" });
});
