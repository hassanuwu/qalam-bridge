// Daily Cron Trigger (Monday to Friday, 19:00 Asia/Karachi): warns once when no sync arrived today.
import type { Snapshot } from "../../shared/snapshot.ts";
import { fireAlert } from "./alert.ts";
import type { SyncEnv } from "./sync.ts";

// Holds the last_synced value already warned about, so the same gap is warned about only once.
export const WARNED_KEY = "nosync_warned";

// Pakistan has no daylight saving, so a fixed +05:00 gives the Karachi date.
export function karachiDate(ms: number): string {
  return new Date(ms + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export async function checkNoSync(env: SyncEnv, now: number, fetchFn: typeof fetch): Promise<"none" | "sent" | "failed"> {
  const savedText = await env.QALAM_KV.get("snapshot");
  if (!savedText) return "none"; // nothing synced yet: setup is not finished
  const lastSynced = (JSON.parse(savedText) as Snapshot).last_synced;
  if (karachiDate(Date.parse(lastSynced)) === karachiDate(now)) return "none";
  if ((await env.QALAM_KV.get(WARNED_KEY)) === lastSynced) return "none";

  const status = await fireAlert(env, "No attendance sync arrived today. Open Qalam and press Sync now.", fetchFn);
  if (status !== 200) return "failed"; // not marked as warned, so tomorrow's check tries again
  await env.QALAM_KV.put(WARNED_KEY, lastSynced);
  return "sent";
}
