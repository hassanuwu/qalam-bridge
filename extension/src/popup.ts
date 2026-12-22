// The popup: shows the last sync and runs Sync now. Course names come from Qalam, so only textContent is used.
import type { LastSync } from "./background.ts";

const button = document.getElementById("sync") as HTMLButtonElement;
const message = document.getElementById("message")!;
const time = document.getElementById("time")!;
const courses = document.getElementById("courses") as HTMLTableElement;

function show(lastSync: LastSync | undefined): void {
  if (!lastSync) return;
  message.textContent = lastSync.message;
  time.textContent = `Last sync: ${new Date(lastSync.time).toLocaleString()}`;
  courses.replaceChildren();
  if (lastSync.attendance?.status !== "ok") return;
  for (const c of lastSync.attendance.data) {
    const row = courses.insertRow();
    row.insertCell().textContent = c.course;
    row.insertCell().textContent = c.total === 0 ? "no classes yet" : `${c.attended}/${c.total}`;
  }
}

button.addEventListener("click", async () => {
  button.disabled = true;
  message.textContent = "Syncing…";
  await chrome.runtime.sendMessage("sync-now");
  button.disabled = false;
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.lastSync) show(changes.lastSync.newValue as LastSync);
});

chrome.storage.local.get("lastSync").then(({ lastSync }) => show(lastSync as LastSync | undefined));
