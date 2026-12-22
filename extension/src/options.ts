// Settings page: saves the server address and device token in chrome.storage.local (never sync, docs/security.md).
import { checkServerUrl } from "./server-url.ts";

const form = document.getElementById("form") as HTMLFormElement;
const serverUrl = document.getElementById("serverUrl") as HTMLInputElement;
const deviceToken = document.getElementById("deviceToken") as HTMLInputElement;
const status = document.getElementById("status")!;

chrome.storage.local.get("serverUrl").then((saved) => {
  if (typeof saved.serverUrl === "string") serverUrl.value = saved.serverUrl;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const problem = checkServerUrl(serverUrl.value);
  if (problem) {
    status.textContent = problem;
    return;
  }
  await chrome.storage.local.set({ serverUrl: serverUrl.value.trim(), deviceToken: deviceToken.value.trim() });
  deviceToken.value = "";
  status.textContent = "Saved.";
});
