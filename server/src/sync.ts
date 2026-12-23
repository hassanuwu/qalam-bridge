// POST /sync: check the device token, validate, compare with the last snapshot, save, alert.
import type { Section, Snapshot } from "../../shared/snapshot.ts";
import { fireAlert, type AlertEnv } from "./alert.ts";
import { deviceTokenMatches } from "./auth.ts";
import { attendanceChanges, noticeChanges, resultChanges } from "./changes.ts";
import { InvalidSnapshot, parseSnapshot } from "./validate.ts";

// The part of Workers KV this file uses. A KVNamespace fits it, and so does a Map in tests.
export type Store = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
};

export type SyncEnv = AlertEnv & {
  DEVICE_TOKEN: string;
  QALAM_KV: Store;
};

const MAX_BODY_BYTES = 64 * 1024;
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const SNAPSHOT_KEY = "snapshot";
const PENDING_KEY = "pending_alert";
// The last 30 snapshots that changed something, one key each (history:0 to history:29, reused in turn),
// so a wrong or missed alert can be checked afterwards. HISTORY_NEXT holds the slot to write next.
export const HISTORY_SIZE = 30;
const HISTORY_NEXT = "history_next";
const SECTIONS = ["attendance", "results", "fees", "timetable", "notices"] as const;
const LABELS = { attendance: "Attendance", results: "Results", fees: "Fees", timetable: "The timetable", notices: "Notices" };

// Present while a section's reader is failing; holds the time of its last good numbers.
export function failingKey(name: (typeof SECTIONS)[number]): string {
  return `${name}_failing`;
}

function keepGood<T>(incoming: Section<T> | undefined, saved: Section<T> | undefined): Section<T> | undefined {
  return incoming?.status === "ok" || !saved ? incoming : saved;
}

function json(status: number, body: object): Response {
  return Response.json(body, { status });
}

export async function handleSync(request: Request, env: SyncEnv, fetchFn: typeof fetch): Promise<Response> {
  if (!env.CLAUDE_TASK_URL || !env.CLAUDE_TASK_TOKEN) {
    throw new Error("CLAUDE_TASK_URL and CLAUDE_TASK_TOKEN secrets must be set");
  }
  if (!(await deviceTokenMatches(request.headers.get("Authorization"), env.DEVICE_TOKEN))) {
    return json(401, { error: "wrong or missing device token" });
  }

  // Checked before reading, so a large body is never loaded. HTTP framing holds the body to this length.
  const length = request.headers.get("Content-Length");
  if (length === null || !/^\d+$/.test(length)) return json(411, { error: "Content-Length header is required" });
  if (Number(length) > MAX_BODY_BYTES) return json(413, { error: "body is over 64 KB" });
  const body = await request.arrayBuffer();

  let snapshot: Snapshot;
  try {
    snapshot = parseSnapshot(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch (error) {
    if (error instanceof InvalidSnapshot) return json(400, { error: error.message });
    if (error instanceof TypeError) return json(400, { error: "body is not valid UTF-8" });
    throw error;
  }

  // A future time would block every later sync with 409, so it is refused.
  if (Date.parse(snapshot.last_synced) > Date.now() + FUTURE_TOLERANCE_MS) {
    return json(400, { error: "last_synced is in the future" });
  }

  const savedText = await env.QALAM_KV.get(SNAPSHOT_KEY);
  const saved: Snapshot | null = savedText ? JSON.parse(savedText) : null;
  if (saved && Date.parse(snapshot.last_synced) < Date.parse(saved.last_synced)) {
    return json(409, { error: "snapshot is older than the saved one" });
  }

  const lines: string[] = [];
  if (saved?.attendance.status === "ok" && snapshot.attendance.status === "ok") {
    lines.push(...attendanceChanges(saved.attendance.data, snapshot.attendance.data));
  }
  if (saved?.results?.status === "ok" && snapshot.results?.status === "ok") {
    lines.push(...resultChanges(saved.results.data, snapshot.results.data));
  }
  if (saved?.notices?.status === "ok" && snapshot.notices?.status === "ok") {
    lines.push(...noticeChanges(saved.notices.data, snapshot.notices.data));
  }

  // A failed or missing section keeps the last good one; its failing key records how old that is.
  const toSave: Snapshot = { ...snapshot, attendance: keepGood(snapshot.attendance, saved?.attendance)! };
  const results = keepGood(snapshot.results, saved?.results);
  if (results) toSave.results = results;
  const fees = keepGood(snapshot.fees, saved?.fees);
  if (fees) toSave.fees = fees;
  const timetable = keepGood(snapshot.timetable, saved?.timetable);
  if (timetable) toSave.timetable = timetable;
  const notices = keepGood(snapshot.notices, saved?.notices);
  if (notices) toSave.notices = notices;

  // One alert when a section starts failing, one when it works again; nothing on the syncs in between.
  const failingChanges: (() => Promise<void>)[] = [];
  for (const name of SECTIONS) {
    const incoming = snapshot[name];
    if (!incoming) continue; // an older extension that does not send this section
    const key = failingKey(name);
    const failingSince = await env.QALAM_KV.get(key);
    if (incoming.status === "failed" && failingSince === null) {
      const since = saved?.[name]?.status === "ok" ? saved.last_synced : "none";
      lines.push(`${LABELS[name]} could not be read: ${incoming.error}. Numbers are not updating until this is fixed.`);
      failingChanges.push(() => env.QALAM_KV.put(key, since));
    } else if (incoming.status === "ok" && failingSince !== null) {
      lines.push(`${LABELS[name]} ${name === "attendance" || name === "timetable" ? "is" : "are"} being read again.`);
      failingChanges.push(() => env.QALAM_KV.delete(key));
    }
  }

  const pending = await env.QALAM_KV.get(PENDING_KEY);
  const text = [pending, ...lines].filter((line) => line).join("\n");

  // Pending first: if the snapshot write then fails, the next sync repeats the alert instead of losing it.
  if (lines.length > 0) await env.QALAM_KV.put(PENDING_KEY, text);
  for (const change of failingChanges) await change();
  await env.QALAM_KV.put(SNAPSHOT_KEY, JSON.stringify(toSave));
  if (lines.length > 0) {
    const slot = Number((await env.QALAM_KV.get(HISTORY_NEXT)) ?? "0");
    await env.QALAM_KV.put(`history:${slot}`, JSON.stringify(toSave));
    await env.QALAM_KV.put(HISTORY_NEXT, String((slot + 1) % HISTORY_SIZE));
  }

  if (!text) return json(200, { saved: true, alert: "none" });

  const status = await fireAlert(env, text, fetchFn);
  if (status !== 200) return json(200, { saved: true, alert: "pending", fire_status: status });

  await env.QALAM_KV.delete(PENDING_KEY);
  return json(200, { saved: true, alert: "sent" });
}
