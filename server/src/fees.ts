// Daily Cron Trigger: one reminder 3 days before an unpaid fee is due, and one the day before (Asia/Karachi dates).
// Works with the laptop off: it reads the last synced invoices and never contacts Qalam.
import type { Fee, Snapshot } from "../../shared/snapshot.ts";
import { fireAlert } from "./alert.ts";
import { karachiDate } from "./nosync.ts";
import type { SyncEnv } from "./sync.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

// Holds the last reminder stage sent for one invoice ("3" or "1"), so a stage is never sent twice.
function remindedKey(fee: Fee): string {
  return `fee_reminded:${fee.term}|${fee.kind}|${fee.due}`;
}

// "3" from three days before, "1" from the day before until the due date. A missed day still gets its reminder.
function stage(daysLeft: number): "3" | "1" | null {
  if (daysLeft < 0 || daysLeft > 3) return null;
  return daysLeft <= 1 ? "1" : "3";
}

const rupees = (amount: number) => String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const when = (daysLeft: number) => (daysLeft === 0 ? "today" : daysLeft === 1 ? "tomorrow" : `in ${daysLeft} days`);

export async function checkFees(env: SyncEnv, now: number, fetchFn: typeof fetch): Promise<"none" | "sent" | "failed"> {
  const savedText = await env.QALAM_KV.get("snapshot");
  const saved: Snapshot | null = savedText ? JSON.parse(savedText) : null;
  if (saved?.fees?.status !== "ok") return "none";

  const today = Date.parse(karachiDate(now));
  const due: { key: string; stage: "3" | "1"; line: string }[] = [];
  for (const fee of saved.fees.data) {
    if (fee.status !== "Unpaid") continue;
    const daysLeft = Math.round((Date.parse(fee.due) - today) / DAY_MS);
    const next = stage(daysLeft);
    if (!next || (await env.QALAM_KV.get(remindedKey(fee))) === next) continue;
    due.push({
      key: remindedKey(fee),
      stage: next,
      line: `Fee reminder: the ${fee.term} fee of Rs ${rupees(fee.amount)} is due ${when(daysLeft)} (${fee.due}). It was unpaid at the last sync.`,
    });
  }
  if (due.length === 0) return "none";

  const status = await fireAlert(env, due.map((d) => d.line).join("\n"), fetchFn);
  if (status !== 200) return "failed"; // not marked as sent, so the next daily run tries again
  for (const d of due) await env.QALAM_KV.put(d.key, d.stage);
  return "sent";
}
