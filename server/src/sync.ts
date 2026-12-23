// POST /sync: check the device token, validate, compare with the last snapshot, save, alert.
import type { Snapshot } from "../../shared/snapshot.ts";
import { fireAlert, type AlertEnv } from "./alert.ts";
import { deviceTokenMatches } from "./auth.ts";
import { attendanceChanges } from "./changes.ts";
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
// Present while the attendance reader is failing; holds the time of the last good numbers.
export const FAILING_KEY = "attendance_failing";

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

  const lines =
    saved?.attendance.status === "ok" && snapshot.attendance.status === "ok"
      ? attendanceChanges(saved.attendance.data, snapshot.attendance.data)
      : [];

  // A failed section keeps the last good numbers; FAILING_KEY records how old they are.
  const toSave: Snapshot =
    snapshot.attendance.status === "failed" && saved ? { ...snapshot, attendance: saved.attendance } : snapshot;

  // One alert when the reader starts failing, one when it works again; nothing on the syncs in between.
  const failingSince = await env.QALAM_KV.get(FAILING_KEY);
  let failingChange: (() => Promise<void>) | null = null;
  if (snapshot.attendance.status === "failed" && failingSince === null) {
    const since = saved?.attendance.status === "ok" ? saved.last_synced : "none";
    lines.push(`Attendance could not be read: ${snapshot.attendance.error}. Numbers are not updating until this is fixed.`);
    failingChange = () => env.QALAM_KV.put(FAILING_KEY, since);
  } else if (snapshot.attendance.status === "ok" && failingSince !== null) {
    lines.push("Attendance is being read again.");
    failingChange = () => env.QALAM_KV.delete(FAILING_KEY);
  }

  const pending = await env.QALAM_KV.get(PENDING_KEY);
  const text = [pending, ...lines].filter((line) => line).join("\n");

  // Pending first: if the snapshot write then fails, the next sync repeats the alert instead of losing it.
  if (lines.length > 0) await env.QALAM_KV.put(PENDING_KEY, text);
  if (failingChange) await failingChange();
  await env.QALAM_KV.put(SNAPSHOT_KEY, JSON.stringify(toSave));

  if (!text) return json(200, { saved: true, alert: "none" });

  const status = await fireAlert(env, text, fetchFn);
  if (status !== 200) return json(200, { saved: true, alert: "pending", fire_status: status });

  await env.QALAM_KV.delete(PENDING_KEY);
  return json(200, { saved: true, alert: "sent" });
}
