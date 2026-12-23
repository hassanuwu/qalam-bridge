// Secrets are set with `npx wrangler secret put NAME` (or in .dev.vars for local runs),
// so `wrangler types` cannot see them. Their names are added to the generated Env here.
declare namespace Cloudflare {
  interface Env {
    DEVICE_TOKEN: string;
    CLAUDE_TASK_URL: string;
    CLAUDE_TASK_TOKEN: string;
    OWNER_PASSPHRASE_HASH: string; // SHA-256 hex of the approval-page passphrase (src/passphrase.ts)
  }
}
