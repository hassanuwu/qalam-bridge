// Reads the weekly timetable from /student/class/schedule. Pure: throws a clear Error when the page is not as expected.
import type { ClassSlot } from "../../shared/snapshot.ts";
import * as S from "./selectors.ts";

const TIME = /^\d{2}:\d{2}$/;

export function readTimetable(page: Document): ClassSlot[] {
  const days = [...page.querySelectorAll(S.TIMETABLE_DAY)];
  if (days.length === 0) throw new Error("Timetable days not found on the class schedule page");
  const slots: ClassSlot[] = [];
  for (const group of days) {
    const day = group.querySelector(S.TIMETABLE_DAY_NAME)?.textContent?.trim();
    if (!day) throw new Error("A timetable day has no name");
    for (const link of group.querySelectorAll(S.TIMETABLE_CLASS)) {
      const [teacher, course, code, place] = [...link.querySelectorAll(S.TIMETABLE_FIELD)].map((field) => field.textContent!.replace(/\s+/g, " ").trim());
      const start = link.getAttribute("data-start") ?? "";
      const end = link.getAttribute("data-end") ?? "";
      const room = /^(.+?) \( ?(\w+) ?\)$/.exec(place ?? "");
      const shortCode = /^[A-Z]+-\d+/.exec(code ?? "");
      if (!TIME.test(start) || !TIME.test(end)) throw new Error(`A ${day} class has no start or end time`);
      if (!teacher || !course || !shortCode || !room) throw new Error(`A ${day} class is not in the form teacher, course, code, room (type)`);
      slots.push({ day, start, end, course, code: shortCode[0], kind: room[2]!, room: room[1]!, teacher });
    }
  }
  return slots;
}
