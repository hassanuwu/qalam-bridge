// Bundled on its own as scrape.js and injected into a Qalam tab by background.ts.
// The bundle ends with `qalamBridge.run();` (see build.mjs), so injecting it returns run()'s promised result.
// It fetches Qalam's own HTML from inside the tab: Qalam's sign-in is used there and no cookie leaves the browser,
// and the pages are read as Qalam sends them, before Qalam 2.0 changes the open page.
import type { CourseAttendance, Section } from "../../shared/snapshot.ts";
import { courseUrls, isLoginPage, readCoursePage } from "./scrape.ts";

export type ReadResult = Section<CourseAttendance[]> | "signed-out";

const PAGE_TIMEOUT_MS = 15_000;
const OVERVIEW_PATH = "/student/attendance";

export async function run(): Promise<ReadResult> {
  try {
    const overview = await fetchPage(OVERVIEW_PATH);
    if (isLoginPage(overview)) return "signed-out";
    const data: CourseAttendance[] = [];
    for (const url of courseUrls(overview)) {
      const page = await fetchPage(url); // one at a time, to go easy on Qalam
      if (isLoginPage(page)) return "signed-out";
      data.push(...readCoursePage(page));
    }
    return { status: "ok", data };
  } catch (error) {
    // The server takes at most 200 characters and no control characters.
    const message = error instanceof Error ? error.message : String(error);
    return { status: "failed", error: message.replace(/[\x00-\x1f\x7f]/g, " ").slice(0, 200) };
  }
}

async function fetchPage(path: string): Promise<Document> {
  const response = await fetch(path, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Qalam answered ${response.status} for ${path}`);
  return new DOMParser().parseFromString(await response.text(), "text/html");
}
