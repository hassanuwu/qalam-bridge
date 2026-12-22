// Turns two attendance lists into one alert line per changed course.
import type { CourseAttendance } from "../../shared/snapshot.ts";
import { describeAttendance } from "./sums.ts";

function mark(before: CourseAttendance | undefined, after: CourseAttendance): string {
  if (!before) return "new course";
  if (after.total === before.total + 1 && after.attended === before.attended + 1) return "present";
  if (after.total === before.total + 1 && after.attended === before.attended) return "absent";
  return "updated";
}

export function attendanceChanges(before: CourseAttendance[], after: CourseAttendance[]): string[] {
  const old = new Map(before.map((c) => [c.course, c]));
  const lines: string[] = [];
  for (const c of after) {
    const was = old.get(c.course);
    if (was && was.attended === c.attended && was.total === c.total) continue;
    lines.push(`${c.course}: ${mark(was, c)}. ${describeAttendance(c.attended, c.total)}`);
  }
  const current = new Set(after.map((c) => c.course));
  for (const c of before) {
    if (!current.has(c.course)) lines.push(`${c.course}: no longer listed.`);
  }
  return lines;
}
