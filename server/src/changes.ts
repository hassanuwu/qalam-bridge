// Turns two attendance lists into one alert line per changed course.
import type { CourseAttendance, Mark, Notice } from "../../shared/snapshot.ts";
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

// New or changed marks. A class average moving on its own is not news, so only the mark or its maximum counts.
export function resultChanges(before: Mark[], after: Mark[]): string[] {
  const key = (m: Mark) => `${m.course}|${m.assessment}`;
  const old = new Map(before.map((m) => [key(m), m]));
  const lines: string[] = [];
  for (const m of after) {
    const was = old.get(key(m));
    const now = `${m.obtained}/${m.max} (class average ${m.average})`;
    if (!was) lines.push(`New mark: ${m.course}, ${m.assessment}: ${now}.`);
    else if (was.obtained !== m.obtained || was.max !== m.max) {
      lines.push(`Mark changed: ${m.course}, ${m.assessment}: ${now}, was ${was.obtained}/${was.max}.`);
    }
  }
  return lines;
}

// New notices, by title only: the text is someone else's words and stays out of the alert.
export function noticeChanges(before: Notice[], after: Notice[]): string[] {
  const seen = new Set(before.map((n) => `${n.date}|${n.title}`));
  return after.filter((n) => !seen.has(`${n.date}|${n.title}`)).map((n) => `New Qalam notice: "${n.title}".`);
}
