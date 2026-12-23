// Reads graded marks from a course's grade book page. Pure: throws a clear Error when the page is not as expected.
import type { Mark } from "../../shared/snapshot.ts";
import * as S from "./selectors.ts";

// "Machine Learning (CS-471-Fall-26-MCS/BEE/2024F-A-Lab)" -> "Machine Learning (Lab)", as attendance names it.
function sectionName(tab: string): string {
  const match = /^(.+?)\s*\(([^()]*)-([A-Za-z]+)\)$/.exec(tab.replace(/\s+/g, " ").trim());
  if (!match) throw new Error("A grade book tab is not in the form 'Course (CODE-Section)'");
  return `${match[1]} (${match[3]})`;
}

function decimal(text: string, what: string): number {
  if (!/^\d+(\.\d+)?$/.test(text)) throw new Error(`A grade book ${what} is not a number`);
  return Number(text);
}

export function readGradebook(page: Document): Mark[] {
  const tabs = [...page.querySelectorAll(S.SECTION_TABS)].map((tab) => sectionName(tab.textContent!));
  const panels = [...page.querySelectorAll(S.SECTION_PANELS)];
  if (tabs.length === 0 || tabs.length !== panels.length) {
    throw new Error(`Grade book page has ${tabs.length} section tabs and ${panels.length} sections`);
  }
  const marks: Mark[] = [];
  panels.forEach((panel, i) => {
    if (!panel.querySelector("table.table_tree")) throw new Error("A grade book section has no marks table");
    let type = "";
    let weight = NaN;
    for (const row of panel.querySelectorAll(S.GRADE_ROW)) {
      if (row.classList.contains(S.GRADE_TYPE_ROW)) {
        const badge = row.querySelector(S.GRADE_WEIGHT);
        if (!badge) throw new Error("A grade book assessment type has no weight");
        weight = decimal(badge.textContent!.replace("%", "").trim(), "weight");
        type = row.querySelector("a")!.textContent!.replace(badge.textContent!, "").replace(/\s+/g, " ").trim();
        continue;
      }
      const cells = [...row.querySelectorAll("td")].map((cell) => cell.textContent!.trim());
      if (cells.length === 0) continue; // the <th> heading row of each assessment type
      if (cells.length !== 5) throw new Error(`A grade book row has ${cells.length} cells, not 5`);
      const [assessment, max, obtained, average] = cells as [string, string, string, string];
      const mark = { course: tabs[i]!, assessment, max: decimal(max, "max mark"), obtained: decimal(obtained, "mark"), average: decimal(average, "class average"), type, weight };
      if (!type) throw new Error("A grade book mark comes before any assessment type");
      if (mark.obtained === 0 && mark.average === 0) continue; // not graded yet (samples/private page_structure.md, trap 2)
      marks.push(mark);
    }
  });
  return marks;
}
