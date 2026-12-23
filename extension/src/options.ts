// Settings page: saves the server address and device token in chrome.storage.local (never sync, docs/security.md).
import { checkDeviceToken, checkServerUrl } from "./server-url.ts";

const form = document.getElementById("form") as HTMLFormElement;
const serverUrl = document.getElementById("serverUrl") as HTMLInputElement;
const deviceToken = document.getElementById("deviceToken") as HTMLInputElement;
const status = document.getElementById("status")!;

chrome.storage.local.get("serverUrl").then((saved) => {
  if (typeof saved.serverUrl === "string") serverUrl.value = saved.serverUrl;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const problem = checkServerUrl(serverUrl.value) ?? checkDeviceToken(deviceToken.value);
  if (problem) {
    status.textContent = problem;
    return;
  }
  // Content scripts must not be able to read the token, so this is settled before it is stored.
  await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  await chrome.storage.local.set({
    serverUrl: new URL(serverUrl.value.trim()).origin,
    deviceToken: deviceToken.value.trim(),
  });
  deviceToken.value = "";
  status.textContent = "Saved. The token box empties on purpose; the token is stored and you do not need to enter it again.";
});
