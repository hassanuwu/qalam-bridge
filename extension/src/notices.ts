// Reads notices from /student/notifications as plain text. Pure: throws a clear Error when the page is not as expected.
// Only textContent is read, so no markup or script from a notice is ever kept.
import type { Notice } from "../../shared/snapshot.ts";
import * as S from "./selectors.ts";

const MAX_TEXT = 1000;
const DATE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
const clean = (value: string) => value.replace(/\s+/g, " ").trim();

// A page with no notices is real, so an empty list is not an error.
export function readNotices(page: Document): Notice[] {
  if (!page.querySelector("a[href='/student/notifications']")) throw new Error("This is not the Qalam notifications page");
  return [...page.querySelectorAll(S.NOTICE_DATE)].map((meta) => {
    const date = clean(meta.textContent!);
    const title = clean(meta.parentElement!.querySelector("b")?.textContent ?? "");
    const body = meta.closest(S.NOTICE_CARD)?.querySelector(S.NOTICE_BODY);
    if (!DATE.test(date)) throw new Error("A notice date is not YYYY-MM-DD HH:MM:SS");
    if (!title || !body) throw new Error("A notice has no title or text");
    return { date, title: title.slice(0, 200), text: clean(body.textContent!).slice(0, MAX_TEXT) };
  });
}
