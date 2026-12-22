// Turns the server's answer to POST /sync into one short line for the popup.

export function describeReply(status: number, bodyText: string): string {
  let body: { alert?: string; error?: string } = {};
  try {
    body = JSON.parse(bodyText);
  } catch {
    // not JSON: the status line below still says what happened
  }
  if (status === 200) {
    if (body.alert === "sent") return "Synced. A change was found and the alert was sent.";
    if (body.alert === "pending") return "Synced. A change was found, but the alert could not be sent yet; it will be retried.";
    return "Synced. Nothing changed.";
  }
  if (status === 401) return "The server refused the device token. Check Settings.";
  return `The server answered ${status}${body.error ? `: ${body.error}` : ""}.`;
}
