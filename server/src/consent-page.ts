// The approval page's parts that do not need the OAuth library, so they are tested in Node.
import type { ConsentDescription } from "@cloudflare/workers-oauth-provider";

// Claude's sign-in identifies itself with a metadata URL on its own site (CIMD). Other clients are refused
// before anything is fetched or stored, so strangers cannot spend the Free plan's KV writes.
const ALLOWED_CLIENT_HOSTS = ["claude.ai", "claude.com"];
export const OWNER_ID = "owner"; // one account only

export function clientAllowed(clientId: string | null): boolean {
  if (!clientId) return false;
  try {
    const url = new URL(clientId);
    return url.protocol === "https:" && ALLOWED_CLIENT_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export const PAGE_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  // No form-action rule: Chrome applies it to the redirect after the form, which goes to Claude.
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
  "Cache-Control": "no-store",
};
const STYLE = "<style>body{font:16px system-ui,sans-serif;max-width:420px;margin:32px auto;padding:0 16px}input,button{font:inherit;padding:8px;margin-top:8px;width:100%;box-sizing:border-box}</style>";

export function message(status: number, text: string): Response {
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">${STYLE}<p>${escapeHtml(text)}</p>`, {
    status,
    headers: PAGE_HEADERS,
  });
}

export function consentPage(details: ConsentDescription, handle: string): string {
  const from = details.clientDomain ? escapeHtml(details.clientDomain) : "an unverified app";
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">${STYLE}
<title>Qalam Bridge: allow access?</title>
<h1>Let ${escapeHtml(details.clientName)} read your attendance?</h1>
<p>Asked by <strong>${from}</strong>. Access goes to <strong>${escapeHtml(details.redirectHost)}</strong>.</p>
<p>It can only read: ${details.scope.map(escapeHtml).join(", ")}.</p>
<form method="post">
<input type="hidden" name="handle" value="${escapeHtml(handle)}">
<label>Passphrase<input name="passphrase" type="password" autocomplete="current-password" required></label>
<button name="decision" value="approve">Allow</button>
<button name="decision" value="deny" formnovalidate>Deny</button>
</form>`;
}
