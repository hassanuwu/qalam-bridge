// Reads fee invoices from /student/invoices. Pure: throws a clear Error when the page is not as expected.
// The challan ID column is never read (docs/security.md).
import type { Fee } from "../../shared/snapshot.ts";
import * as S from "./selectors.ts";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function readFees(page: Document): Fee[] {
  const table = page.querySelector(S.FEE_TABLE);
  if (!table) throw new Error("Fee table not found on the invoices page");
  const headings = [...table.querySelectorAll("thead th")].map((th) => th.textContent!.trim());
  const column = Object.fromEntries(
    Object.entries(S.FEE_COLUMNS).map(([field, heading]) => {
      const index = headings.indexOf(heading);
      if (index < 0) throw new Error(`Fee table has no "${heading}" column`);
      return [field, index];
    }),
  ) as Record<keyof typeof S.FEE_COLUMNS, number>;

  return [...table.querySelectorAll("tbody > tr")].map((row) => {
    const cells = [...row.querySelectorAll("td")].map((cell) => cell.textContent!.replace(/\s+/g, " ").trim());
    if (cells.length !== headings.length) throw new Error(`A fee row has ${cells.length} cells, not ${headings.length}`);
    const cell = (field: keyof typeof S.FEE_COLUMNS) => cells[column[field]]!;
    const amount = cell("amount").replaceAll(",", "");
    if (!DATE.test(cell("due"))) throw new Error("A fee due date is not YYYY-MM-DD");
    if (!/^\d+(\.\d+)?$/.test(amount)) throw new Error("A fee amount is not a number");
    if (cell("paid") !== "" && !DATE.test(cell("paid"))) throw new Error("A fee paid date is not YYYY-MM-DD");
    if (!cell("term") || !cell("status")) throw new Error("A fee row has no term or status");
    return { term: cell("term"), kind: cell("kind"), due: cell("due"), amount: Number(amount), status: cell("status"), paid: cell("paid") || null };
  });
}
