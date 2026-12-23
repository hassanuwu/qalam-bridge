// The fee reader, on the clean saved invoices page (challan IDs replaced).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseHTML } from "linkedom";
import { readFees } from "../src/fees.ts";

const html = readFileSync(new URL("../../samples/clean/fees.html", import.meta.url), "utf8");
const page = (source: string) => parseHTML(source).document as unknown as Document;

test("seven invoices; the unpaid Spring 2027 one with its amount and due date; no challan ID kept", () => {
  const fees = readFees(page(html));
  assert.equal(fees.length, 7);
  assert.deepEqual(fees[0], { term: "Spring 2025", kind: "Full Payment", due: "2025-02-04", amount: 0, status: "Paid", paid: "2025-01-31" });
  assert.deepEqual(fees[6], { term: "Spring 2027", kind: "Full Payment", due: "2027-01-04", amount: 221750, status: "Unpaid", paid: null });
  assert.doesNotMatch(JSON.stringify(fees), /0000000/);
});

test("a missing column fails clearly", () => {
  assert.throws(() => readFees(page(html.replace(">Due Date<", ">Deadline<"))), /no "Due Date" column/);
});

test("an amount that is not a number fails clearly", () => {
  assert.throws(() => readFees(page(html.replace("221,750", "N/A"))), /fee amount is not a number/);
});

test("no fee table fails clearly", () => {
  assert.throws(() => readFees(page("<html><body></body></html>")), /Fee table not found/);
});
