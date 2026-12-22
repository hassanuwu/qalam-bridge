// The manifest only lets the extension reach https://*.workers.dev, so any other address would fail later.
// Returns a problem to show, or null when the address is fine. Only the origin is ever stored.

export function checkServerUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return "That is not a web address.";
  }
  if (url.protocol !== "https:") return "The address must start with https://";
  if (!url.hostname.endsWith(".workers.dev")) return "The address must end in .workers.dev (your Cloudflare Worker).";
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    return "Use only the Worker's address, with nothing after .workers.dev";
  }
  return null;
}

export function checkDeviceToken(value: string): string | null {
  return value.trim() ? null : "Enter the device token.";
}
