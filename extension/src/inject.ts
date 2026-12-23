// Bundled on its own as scrape.js and injected into a Qalam tab by background.ts.
// The bundle ends with `qalamBridge.run();` (see build.mjs), so injecting it returns run()'s promised result.
// It fetches Qalam's own HTML from inside the tab: Qalam's sign-in is used there and no cookie leaves the browser,
// and the pages are read as Qalam sends them, before Qalam 2.0 changes the open page.
import type { ClassSlot, CourseAttendance, Fee, Mark, Notice, Section } from "../../shared/snapshot.ts";
import { readFees } from "./fees.ts";
import { readGradebook } from "./grades.ts";
import { readNotices } from "./notices.ts";
import { courseUrls, isLoginPage, readCoursePage } from "./scrape.ts";
import { ATTENDANCE_PATH, FEES_PATH, GRADEBOOK_PATH, NOTICES_PATH, TIMETABLE_PATH } from "./selectors.ts";
import { readTimetable } from "./timetable.ts";

export type ReadResult =
  | { attendance: Section<CourseAttendance[]>; results: Section<Mark[]>; fees: Section<Fee[]>; timetable: Section<ClassSlot[]>; notices: Section<Notice[]> }
  | "signed-out";

const PAGE_TIMEOUT_MS = 15_000;
const OVERVIEW_PATH = "/student/attendance";

class SignedOut extends Error {}

export async function run(): Promise<ReadResult> {
  try {
    const courses = await section(async () => courseUrls(await fetchPage(OVERVIEW_PATH)));
    // Each section reads every course page of its kind; one failing section does not stop the other.
    const perCourse = <T>(read: (page: Document) => T[], path: (url: string) => string): Promise<Section<T[]>> =>
      courses.status === "failed"
        ? Promise.resolve(courses)
        : section(async () => {
            const all: T[] = [];
            for (const url of courses.data) all.push(...read(await fetchPage(path(url)))); // one at a time, to go easy on Qalam
            return all;
          });
    const attendance = await perCourse(readCoursePage, (url) => url);
    const results = await perCourse(readGradebook, (url) => url.replace(ATTENDANCE_PATH, GRADEBOOK_PATH));
    const fees = await section(async () => readFees(await fetchPage(FEES_PATH)));
    const timetable = await section(async () => readTimetable(await fetchPage(TIMETABLE_PATH)));
    const notices = await section(async () => readNotices(await fetchPage(NOTICES_PATH)));
    return { attendance, results, fees, timetable, notices };
  } catch (error) {
    if (error instanceof SignedOut) return "signed-out";
    throw error;
  }
}

async function section<T>(read: () => Promise<T>): Promise<Section<T>> {
  try {
    return { status: "ok", data: await read() };
  } catch (error) {
    if (error instanceof SignedOut) throw error;
    // The server takes at most 200 characters and no control characters.
    const message = error instanceof Error ? error.message : String(error);
    return { status: "failed", error: message.replace(/[\x00-\x1f\x7f]/g, " ").slice(0, 200) };
  }
}

async function fetchPage(path: string): Promise<Document> {
  const response = await fetch(path, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Qalam answered ${response.status} for ${path}`);
  const page = new DOMParser().parseFromString(await response.text(), "text/html");
  if (isLoginPage(page)) throw new SignedOut();
  return page;
}
