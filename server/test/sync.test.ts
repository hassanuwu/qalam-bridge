// The Part 1 test table (parts/01-the-ding.md), run against handleSync with an in-memory store and a fake Claude task.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { CourseAttendance } from "../../shared/snapshot.ts";
import { handleSync, type SyncEnv } from "../src/sync.ts";

const TOKEN = "test-device-token";

function setup() {
  const kv = new Map<string, string>();
  const fire = { status: 200, throws: false, texts: [] as string[], requests: [] as { url: string; init: RequestInit }[] };
  const env: SyncEnv = {
    DEVICE_TOKEN: TOKEN,
    CLAUDE_TASK_URL: "https://example.invalid/fire",
    CLAUDE_TASK_TOKEN: "test-task-token",
    QALAM_KV: {
      get: async (key) => kv.get(key) ?? null,
      put: async (key, value) => void kv.set(key, value),
      delete: async (key) => void kv.delete(key),
    },
  };
  const fetchFn = (async (url: string, init: RequestInit) => {
    if (fire.throws) throw new TypeError("network down");
    fire.requests.push({ url, init });
    fire.texts.push(JSON.parse(String(init.body)).text);
    return new Response("{}", { status: fire.status });
  }) as unknown as typeof fetch;
  async function sync(body: unknown, token = TOKEN) {
    const request = new Request("https://worker.test/sync", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
    const response = await handleSync(request, env, fetchFn);
    return { status: response.status, body: await response.json() };
  }
  return { kv, fire, sync };
}

function snap(time: string, data: CourseAttendance[]) {
  return { last_synced: `2027-01-07T${time}:00+05:00`, attendance: { status: "ok", data } };
}

const EE = (attended: number, total: number) => ({ course: "EE-326", attended, total });
const MATH = (attended: number, total: number) => ({ course: "MATH-361", attended, total });

test("first snapshot: saved, no ding", async () => {
  const t = setup();
  const r = await t.sync(snap("10:00", [EE(41, 49)]));
  assert.deepEqual(r, { status: 200, body: { saved: true, alert: "none" } });
  assert.ok(t.kv.has("snapshot"));
  assert.equal(t.fire.texts.length, 0);
});

test("same snapshot again: no ding", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49)]));
  const r = await t.sync(snap("10:00", [EE(41, 49)]));
  assert.equal(r.body.alert, "none");
  assert.equal(t.fire.texts.length, 0);
});

test("one course changes: one ding with the right numbers", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49), MATH(30, 30)]));
  const r = await t.sync(snap("10:15", [EE(41, 50), MATH(30, 30)]));
  assert.equal(r.body.alert, "sent");
  assert.deepEqual(t.fire.texts, ["EE-326: absent. 41/50, 82%. Can miss 4 more."]);
  assert.equal(t.kv.has("pending_alert"), false);
});

test("two courses change: one ding covering both", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49), MATH(29, 29)]));
  await t.sync(snap("10:15", [EE(41, 50), MATH(30, 30)]));
  assert.deepEqual(t.fire.texts, [
    "EE-326: absent. 41/50, 82%. Can miss 4 more.\nMATH-361: present. 30/30, 100%. Can miss 10 more.",
  ]);
});

test("attendance section failed: no ding, old numbers kept", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49)]));
  const r = await t.sync({ last_synced: "2027-01-07T10:15:00+05:00", attendance: { status: "failed", error: "Attendance table not found" } });
  assert.equal(r.body.alert, "none");
  assert.equal(t.fire.texts.length, 0);
  const saved = JSON.parse(t.kv.get("snapshot")!);
  assert.deepEqual(saved.attendance, { status: "ok", data: [EE(41, 49)] });
});

test("wrong device token: 401, nothing saved", async () => {
  const t = setup();
  const r = await t.sync(snap("10:00", [EE(41, 49)]), "wrong-token");
  assert.equal(r.status, 401);
  assert.equal(t.kv.size, 0);
});

test("missing device token: 401, nothing saved", async () => {
  const t = setup();
  const r = await t.sync(snap("10:00", [EE(41, 49)]), "");
  assert.equal(r.status, 401);
  assert.equal(t.kv.size, 0);
});

test("body over 64 KB: 413, nothing saved", async () => {
  const t = setup();
  const r = await t.sync("x".repeat(64 * 1024 + 1));
  assert.equal(r.status, 413);
  assert.equal(t.kv.size, 0);
});

test("invalid snapshot: 400, nothing saved", async () => {
  const t = setup();
  const r = await t.sync(snap("10:00", [EE(51, 50)]));
  assert.equal(r.status, 400);
  assert.match(r.body.error, /more than total/);
  assert.equal(t.kv.size, 0);
});

test("snapshot older than the saved one: 409, nothing saved", async () => {
  const t = setup();
  await t.sync(snap("10:15", [EE(41, 49)]));
  const before = t.kv.get("snapshot");
  const r = await t.sync(snap("10:00", [EE(40, 49)]));
  assert.equal(r.status, 409);
  assert.equal(t.kv.get("snapshot"), before);
  assert.equal(t.fire.texts.length, 0);
});

test("wrong Claude task token: alert stays pending and goes out on the next sync", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49)]));
  t.fire.status = 401;
  const first = await t.sync(snap("10:15", [EE(41, 50)]));
  assert.deepEqual(first.body, { saved: true, alert: "pending", fire_status: 401 });
  assert.equal(t.kv.get("pending_alert"), "EE-326: absent. 41/50, 82%. Can miss 4 more.");

  t.fire.status = 200; // token fixed
  const second = await t.sync(snap("10:30", [EE(41, 50)]));
  assert.equal(second.body.alert, "sent");
  assert.equal(t.fire.texts.at(-1), "EE-326: absent. 41/50, 82%. Can miss 4 more.");
  assert.equal(t.kv.has("pending_alert"), false);
});

test("pending alert and a new change go out together in one ding", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49), MATH(29, 29)]));
  t.fire.status = 500;
  await t.sync(snap("10:15", [EE(41, 50), MATH(29, 29)]));
  t.fire.status = 200;
  await t.sync(snap("10:30", [EE(41, 50), MATH(30, 30)]));
  assert.equal(
    t.fire.texts.at(-1),
    "EE-326: absent. 41/50, 82%. Can miss 4 more.\nMATH-361: present. 30/30, 100%. Can miss 10 more.",
  );
});

for (const status of [429, 500]) {
  test(`fire endpoint returns ${status}: alert stays pending`, async () => {
    const t = setup();
    await t.sync(snap("10:00", [EE(41, 49)]));
    t.fire.status = status;
    const r = await t.sync(snap("10:15", [EE(41, 50)]));
    assert.deepEqual(r.body, { saved: true, alert: "pending", fire_status: status });
    assert.ok(t.kv.has("pending_alert"));
  });
}

test("network failure: alert stays pending", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49)]));
  t.fire.throws = true;
  const r = await t.sync(snap("10:15", [EE(41, 50)]));
  assert.deepEqual(r.body, { saved: true, alert: "pending", fire_status: 0 });
  assert.ok(t.kv.has("pending_alert"));
});

test("fire request matches the official docs", async () => {
  const t = setup();
  await t.sync(snap("10:00", [EE(41, 49)]));
  await t.sync(snap("10:15", [EE(41, 50)]));
  const { url, init } = t.fire.requests[0]!;
  assert.equal(url, "https://example.invalid/fire");
  assert.equal(init.method, "POST");
  assert.deepEqual(init.headers, {
    Authorization: "Bearer test-task-token",
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
  });
});
