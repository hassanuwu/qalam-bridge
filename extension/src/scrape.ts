// Reads the attendance section from a Qalam page. Runs inside the Qalam tab.
import type { CourseAttendance, Section } from "../../shared/snapshot.ts";

export function scrapeAttendance(_page: Document): Section<CourseAttendance[]> {
  // shortcut: no selectors until the Qalam pages are saved (parts/00-setup.md), so every sync reports failed.
  return { status: "failed", error: "Attendance reader not written yet" };
}
