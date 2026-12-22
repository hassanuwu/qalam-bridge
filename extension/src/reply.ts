// Turns the server's answer to POST /sync into one short line for the popup.

function parseObject(bodyText: string): { alert?: unknown; error?: unknown } {
  try {
    const parsed: unknown = JSON.parse(bodyText);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {}; // not JSON: the status line below still says what happened
  }
}

export function describeReply(status: number, bodyText: string): string {
  const body = parseObject(bodyText);
  if (status === 200) {
    if (body.alert === "sent") return "Synced. A change was found and the alert was sent.";
    if (body.alert === "pending") return "Synced. A change was found, but the alert could not be sent yet; it will be retried.";
    return "Synced. Nothing changed.";
  }
  if (status === 401) return "The server refused the device token. Check Settings.";
  return `The server answered ${status}${typeof body.error === "string" ? `: ${body.error}` : ""}.`;
}
