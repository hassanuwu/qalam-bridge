// Reads attendance from Qalam pages. Pure: takes parsed pages, throws a clear Error when a page is not as expected.
import type { CourseAttendance } from "../../shared/snapshot.ts";
import * as S from "./selectors.ts";

export function isLoginPage(page: Document): boolean {
  return page.querySelector(S.LOGIN_FORM) !== null;
}

// The course page addresses listed on /student/attendance, in page order.
export function courseUrls(overview: Document): string[] {
  const hrefs = [...overview.querySelectorAll(S.COURSE_LINK)].map((link) => link.getAttribute("href")!);
  if (hrefs.length === 0) throw new Error("No courses found on the Qalam attendance page");
  return [...new Set(hrefs)];
}

// One entry per section, e.g. "Machine Learning (Lab)". Matched by tab name, because the tab order differs by course.
export function readCoursePage(page: Document): CourseAttendance[] {
  const tabs = [...page.querySelectorAll(S.SECTION_TABS)].map((tab) => tab.textContent!.trim());
  const panels = [...page.querySelectorAll(S.SECTION_PANELS)];
  if (tabs.length === 0 || tabs.length !== panels.length) {
    throw new Error(`Course attendance page has ${tabs.length} section tabs and ${panels.length} sections`);
  }
  return panels.map((panel, i) => ({
    course: `${summary(panel, S.SUMMARY_COURSE)} (${tabs[i]})`,
    attended: wholeNumber(panel, S.SUMMARY_ATTENDED),
    total: wholeNumber(panel, S.SUMMARY_HELD),
  }));
}

function summary(panel: Element, label: string): string {
  for (const item of panel.querySelectorAll(S.SUMMARY_ITEM)) {
    if (item.querySelector("b")?.textContent?.replace(":", "").trim() !== label) continue;
    const value = item.querySelector("span")?.textContent?.trim();
    if (value) return value;
  }
  throw new Error(`"${label}" not found on a course attendance page`);
}

function wholeNumber(panel: Element, label: string): number {
  const text = summary(panel, label);
  if (!/^\d+$/.test(text)) throw new Error(`"${label}" is not a whole number on a course attendance page`);
  return Number(text);
}
