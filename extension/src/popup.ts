// The popup: shows the last sync and runs Sync now. Course names come from Qalam, so only textContent is used.
import type { LastAttempt, LastSuccess } from "./background.ts";

const button = document.getElementById("sync") as HTMLButtonElement;
const message = document.getElementById("message")!;
const time = document.getElementById("time")!;
const courses = document.getElementById("courses") as HTMLTableElement;

function showAttempt(lastAttempt: LastAttempt | undefined): void {
  if (lastAttempt) message.textContent = lastAttempt.message;
}

function showSuccess(lastSuccess: LastSuccess | undefined): void {
  if (!lastSuccess) return;
  time.textContent = `Last successful sync: ${new Date(lastSuccess.time).toLocaleString()}`;
  courses.replaceChildren();
  if (lastSuccess.attendance.status !== "ok") return;
  for (const c of lastSuccess.attendance.data) {
    const row = courses.insertRow();
    row.insertCell().textContent = c.course;
    row.insertCell().textContent = c.total === 0 ? "no classes yet" : `${c.attended}/${c.total}`;
  }
}

button.addEventListener("click", async () => {
  button.disabled = true;
  message.textContent = "Syncing…";
  try {
    await chrome.runtime.sendMessage("sync-now");
  } catch (error) {
    message.textContent = `Sync failed: ${String(error)}`;
  } finally {
    button.disabled = false;
  }
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.lastAttempt) showAttempt(changes.lastAttempt.newValue as LastAttempt);
  if (changes.lastSuccess) showSuccess(changes.lastSuccess.newValue as LastSuccess);
});

chrome.storage.local.get(["lastAttempt", "lastSuccess"]).then((saved) => {
  showAttempt(saved.lastAttempt as LastAttempt | undefined);
  showSuccess(saved.lastSuccess as LastSuccess | undefined);
});
