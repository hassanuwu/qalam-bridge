// Sync now: read the open Qalam tab, send the snapshot to the server, save the result for the popup.
import type { CourseAttendance, Section, Snapshot } from "../../shared/snapshot.ts";
import { QALAM_ORIGIN } from "./config.ts";
import { describeReply } from "./reply.ts";

export type LastSync = { time: string; message: string; attendance?: Section<CourseAttendance[]> };

// Keep the device token away from content scripts (docs/security.md).
void chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

async function finish(message: string, attendance?: Section<CourseAttendance[]>): Promise<string> {
  const lastSync: LastSync = { time: new Date().toISOString(), message, attendance };
  await chrome.storage.local.set({ lastSync });
  return message;
}

async function findQalamTab(): Promise<chrome.tabs.Tab | undefined> {
  const tabs = await chrome.tabs.query({ url: `${QALAM_ORIGIN}/*` });
  return tabs.find((tab) => tab.active) ?? tabs[0];
}

async function readAttendance(tabId: number): Promise<Section<CourseAttendance[]>> {
  await chrome.scripting.executeScript({ target: { tabId }, files: ["scrape.js"] });
  const [injection] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => (globalThis as unknown as { qalamBridge: { run(): unknown } }).qalamBridge.run(),
  });
  return injection!.result as Section<CourseAttendance[]>;
}

async function syncNow(): Promise<string> {
  const { serverUrl, deviceToken } = await chrome.storage.local.get(["serverUrl", "deviceToken"]);
  if (typeof serverUrl !== "string" || typeof deviceToken !== "string" || !serverUrl || !deviceToken) {
    return finish("Set the server address and device token in Settings first.");
  }
  const tab = await findQalamTab();
  if (tab?.id === undefined) return finish("Open your Qalam attendance page, then press Sync now.");

  const attendance = await readAttendance(tab.id);
  const snapshot: Snapshot = { last_synced: new Date().toISOString(), attendance };
  let response: Response;
  try {
    response = await fetch(new URL("/sync", serverUrl), {
      method: "POST",
      credentials: "omit", // never send any cookie to the server
      headers: { Authorization: `Bearer ${deviceToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    });
  } catch {
    return finish("Could not reach the server. Check the internet connection and the server address.", attendance);
  }
  return finish(describeReply(response.status, await response.text()), attendance);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message !== "sync-now") return false;
  syncNow().then(sendResponse, (error: unknown) => finish(`Sync failed: ${String(error)}`).then(sendResponse));
  return true; // answer comes later
});
