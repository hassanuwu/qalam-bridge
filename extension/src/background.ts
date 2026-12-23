// Sync now and the automatic checks: read Qalam, send the snapshot to the server, save the result for the popup.
import type { CourseAttendance, Section, Snapshot } from "../../shared/snapshot.ts";
import { QALAM_ORIGIN } from "./config.ts";
import { describeReply } from "./reply.ts";
import type { ReadResult } from "./inject.ts";
import { CHECK_EVERY_MINUTES, isCheckTime } from "./schedule.ts";
import { ATTENDANCE_PATH } from "./selectors.ts";

// Every press of Sync now updates lastAttempt. Only a sync the server accepted updates lastSuccess,
// so a failure never makes old numbers look fresh or wipes them from the popup.
export type LastAttempt = { time: string; message: string };
export type LastSuccess = { time: string; attendance: Section<CourseAttendance[]> };

const FETCH_TIMEOUT_MS = 20_000; // under the 30 s Chrome allows a service worker fetch
const LOAD_TIMEOUT_MS = 30_000;
const ALARM = "auto-check";

// Set when an automatic check finds Qalam signed out; cleared by the next sync the server accepts.
type Paused = { autoPaused?: boolean };

// Keep the device token away from content scripts (docs/security.md). options.ts also awaits this before saving.
void chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

async function finish(message: string): Promise<string> {
  const lastAttempt: LastAttempt = { time: new Date().toISOString(), message };
  await chrome.storage.local.set({ lastAttempt });
  return message;
}

async function findQalamTab(): Promise<chrome.tabs.Tab | undefined> {
  const tabs = await chrome.tabs.query({ url: `${QALAM_ORIGIN}/*` });
  return tabs.find((tab) => tab.active) ?? tabs[0];
}

// scrape.js ends with `qalamBridge.run();`, so one injection returns the reader's result.
async function readQalam(tabId: number): Promise<ReadResult> {
  const [injection] = await chrome.scripting.executeScript({ target: { tabId }, files: ["scrape.js"] });
  return injection!.result as ReadResult;
}

// An automatic check with no Qalam tab open loads the attendance page in a background tab, closed afterwards.
async function openQalamTab(): Promise<number> {
  const tab = await chrome.tabs.create({ url: QALAM_ORIGIN + ATTENDANCE_PATH, active: false });
  const tabId = tab.id!;
  await new Promise<void>((resolve, reject) => {
    const done = () => {
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(listener);
    };
    const listener = (id: number, info: chrome.tabs.OnUpdatedInfo) => {
      if (id === tabId && info.status === "complete") (done(), resolve());
    };
    const timer = setTimeout(() => (done(), reject(new Error("Qalam did not load in 30 seconds"))), LOAD_TIMEOUT_MS);
    chrome.tabs.onUpdated.addListener(listener);
    // it may have finished loading before the listener was added
    void chrome.tabs.get(tabId).then((t) => t.status === "complete" && (done(), resolve()));
  });
  return tabId;
}

// Tells the server once per pause, so the phone gets one "signed out" alert.
async function reportSignedOut(serverUrl: string, deviceToken: string): Promise<void> {
  const { autoPaused } = (await chrome.storage.local.get("autoPaused")) as Paused;
  if (autoPaused) return;
  await chrome.storage.local.set({ autoPaused: true });
  await fetch(new URL("/signed-out", serverUrl), {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { Authorization: `Bearer ${deviceToken}` },
  }).catch(() => undefined); // offline: the 19:00 no-sync warning still reaches the phone
}

async function syncNow(auto: boolean): Promise<string> {
  const { serverUrl, deviceToken } = await chrome.storage.local.get(["serverUrl", "deviceToken"]);
  if (typeof serverUrl !== "string" || typeof deviceToken !== "string" || !serverUrl || !deviceToken) {
    return finish("Set the server address and device token in Settings first.");
  }
  const tab = await findQalamTab();
  let read: ReadResult;
  if (tab?.id !== undefined) read = await readQalam(tab.id);
  else if (!auto) return finish("Open any Qalam page and sign in, then press Sync now.");
  else {
    const tabId = await openQalamTab();
    try {
      read = await readQalam(tabId);
    } finally {
      await chrome.tabs.remove(tabId);
    }
  }
  if (read === "signed-out") {
    if (!auto) return finish("Please sign in to Qalam, then press Sync now.");
    await reportSignedOut(serverUrl, deviceToken);
    return finish("Qalam signed you out, so automatic checks are paused. Sign in, then press Sync now.");
  }
  const { attendance } = read;
  const snapshot: Snapshot = { last_synced: new Date().toISOString(), ...read };
  let response: Response;
  try {
    response = await fetch(new URL("/sync", serverUrl), {
      method: "POST",
      credentials: "omit", // never send any cookie to the server
      redirect: "error", // the token must only ever go to the saved address
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${deviceToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    });
  } catch {
    return finish("Could not reach the server. Check the internet connection and the server address.");
  }
  if (response.status === 200) {
    const lastSuccess: LastSuccess = { time: snapshot.last_synced, attendance };
    await chrome.storage.local.set({ lastSuccess, autoPaused: false });
  }
  return finish(describeReply(response.status, await response.text()));
}

let running: Promise<string> | null = null;

// A second press while a sync runs gets the same result instead of starting another one.
function syncOnce(auto = false): Promise<string> {
  running ??= syncNow(auto)
    .catch((error: unknown) => finish(`Sync failed: ${String(error)}`))
    .finally(() => {
      running = null;
    });
  return running;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message !== "sync-now") return false;
  syncOnce().then(sendResponse);
  return true; // answer comes later
});

// Alarms survive restarts but not every update, so make sure one exists whenever the worker starts.
void chrome.alarms.get(ALARM).then(async (alarm) => {
  if (!alarm) await chrome.alarms.create(ALARM, { periodInMinutes: CHECK_EVERY_MINUTES });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM || !isCheckTime(Date.now())) return;
  const { autoPaused } = (await chrome.storage.local.get("autoPaused")) as Paused;
  if (!autoPaused) await syncOnce(true);
});
