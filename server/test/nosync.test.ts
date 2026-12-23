// The "no sync on a class day" warning from parts/02-read-attendance.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkNoSync } from "../src/nosync.ts";
import type { SyncEnv } from "../src/sync.ts";

function setup(lastSynced?: string) {
  const kv = new Map<string, string>();
  if (lastSynced) kv.set("snapshot", JSON.stringify({ last_synced: lastSynced, attendance: { status: "ok", data: [] } }));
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
  return { kv, fire, check: (now: string) => checkNoSync(env, Date.parse(now), fetchFn) };
}

const MON_19 = "2026-12-21T14:00:00Z"; // Monday 19:00 in Karachi
const TUE_19 = "2026-12-22T14:00:00Z";

test("synced today: no warning", async () => {
  const t = setup("2026-12-21T09:30:00+05:00");
  assert.equal(await t.check(MON_19), "none");
  assert.equal(t.fire.texts.length, 0);
});

test("synced just after midnight Karachi time counts as today", async () => {
  const t = setup("2026-12-20T19:30:00Z"); // 00:30 Monday in Karachi
  assert.equal(await t.check(MON_19), "none");
});

test("no sync today: one warning, not repeated the next day", async () => {
  const t = setup("2026-12-18T16:00:00+05:00");
  assert.equal(await t.check(MON_19), "sent");
  assert.equal(await t.check(TUE_19), "none");
  assert.deepEqual(t.fire.texts, ["No attendance sync arrived today. Open Qalam and press Sync now."]);
});

test("a new sync, then another gap: warns again", async () => {
  const t = setup("2026-12-18T16:00:00+05:00");
  await t.check(MON_19);
  t.kv.set("snapshot", JSON.stringify({ last_synced: "2026-12-21T10:00:00+05:00", attendance: { status: "ok", data: [] } }));
  assert.equal(await t.check(TUE_19), "sent");
  assert.equal(t.fire.texts.length, 2);
});

test("warning cannot be sent: tried again the next day", async () => {
  const t = setup("2026-12-18T16:00:00+05:00");
  t.fire.status = 500;
  assert.equal(await t.check(MON_19), "failed");
  t.fire.status = 200;
  assert.equal(await t.check(TUE_19), "sent");
});

test("nothing synced yet: no warning", async () => {
  const t = setup();
  assert.equal(await t.check(MON_19), "none");
  assert.equal(t.fire.texts.length, 0);
});
