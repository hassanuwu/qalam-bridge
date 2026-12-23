// Fee reminders from the daily Cron Trigger (parts/05-more-data.md): 3 days and 1 day before an unpaid fee is due.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Fee } from "../../shared/snapshot.ts";
import { checkFees } from "../src/fees.ts";
import type { SyncEnv } from "../src/sync.ts";

const SPRING: Fee = { term: "Spring 2027", kind: "Full Payment", due: "2027-01-04", amount: 221750, status: "Unpaid", paid: null };
const PAID: Fee = { term: "Fall 2026", kind: "Full Payment", due: "2026-08-31", amount: 0, status: "Paid", paid: "2026-08-30" };

function setup(fees: Fee[]) {
  const kv = new Map<string, string>([
    ["snapshot", JSON.stringify({ last_synced: "2026-12-23T21:00:00+05:00", attendance: { status: "ok", data: [] }, fees: { status: "ok", data: fees } })],
  ]);
  const fire = { status: 200, texts: [] as string[] };
  const env: SyncEnv = {
    DEVICE_TOKEN: "t",
    CLAUDE_TASK_URL: "https://example.invalid/fire",
    CLAUDE_TASK_TOKEN: "t",
    QALAM_KV: {
      get: async (key) => kv.get(key) ?? null,
      put: async (key, value) => void kv.set(key, value),
      delete: async (key) => void kv.delete(key),
    },
  };
  const fetchFn = (async (_url: string, init: RequestInit) => {
    fire.texts.push(JSON.parse(String(init.body)).text);
    return new Response("{}", { status: fire.status });
  }) as unknown as typeof fetch;
  // 14:00 UTC is 19:00 in Karachi, when the cron runs.
  return { kv, fire, check: (day: string) => checkFees(env, Date.parse(`${day}T14:00:00Z`), fetchFn) };
}

test("one reminder 3 days before and one the day before, nothing on the other days", async () => {
  const t = setup([SPRING, PAID]);
  const days = ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05"];
  const results = [];
  for (const day of days) results.push(await t.check(day));
  assert.deepEqual(results, ["none", "none", "sent", "none", "sent", "none", "none"]);
  assert.deepEqual(t.fire.texts, [
    "Fee reminder: the Spring 2027 fee of Rs 221,750 is due in 3 days (2027-01-04). It was unpaid at the last sync.",
    "Fee reminder: the Spring 2027 fee of Rs 221,750 is due tomorrow (2027-01-04). It was unpaid at the last sync.",
  ]);
});

test("a reminder that cannot be sent is tried again the next day", async () => {
  const t = setup([SPRING]);
  t.fire.status = 500;
  assert.equal(await t.check("2027-01-01"), "failed");
  t.fire.status = 200;
  assert.equal(await t.check("2027-01-02"), "sent");
  assert.match(t.fire.texts[1]!, /due in 2 days/);
  assert.equal(await t.check("2027-01-02"), "none"); // a retried run does not send it again
});

test("paid fees and fees with no snapshot get no reminder", async () => {
  assert.equal(await setup([{ ...SPRING, status: "Paid", paid: "2026-12-28" }]).check("2027-01-01"), "none");
  const empty = setup([]);
  empty.kv.delete("snapshot");
  assert.equal(await empty.check("2027-01-01"), "none");
});
