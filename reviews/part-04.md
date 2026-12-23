# Part 04: Ask Claude

**Turn:** works in the Claude phone app; waits for Hassan's merge decision

## Plan and build (Claude, 23 December 2026, branch `claude/part-04`)

Hassan asked for the build directly ("do the part 4"), as for Parts 1 and 2. Docs rechecked on 23 December 2026: Claude's connector sign-in rules (claude.com/docs/connectors/building/authentication) and the `@cloudflare/workers-oauth-provider` 1.5.0 docs shipped in the package.

- **Sign-in:** the Cloudflare OAuth provider guards `/mcp`. Claude identifies itself with CIMD; there is no registration endpoint. Metadata advertises `client_id_metadata_document_supported: true`, `none`, S256 PKCE. Refresh tokens rotate on use (library default) and a dead one gets `invalid_grant`.
- **Who may connect:** `/authorize` refuses any `client_id` not on `https://claude.ai/` or `https://claude.com/` before anything is fetched or stored, and `clientIdMetadataDocumentFallback: false` keeps CIMD lookups out of KV. Strangers cannot spend the Free plan's KV writes there.
- **Approval page** (`src/consent.ts`, `src/consent-page.ts`): `describeConsent`, `beginConsent`, `approveConsent`/`denyConsent`; shows the client name, its verified domain, the redirect host and the scope, all escaped; no framing (CSP `frame-ancestors 'none'`). Unlocked by an 8-word passphrase (EFF large wordlist, about 103 bits); only its SHA-256 is a Worker secret, compared with `crypto.subtle.timingSafeEqual`.
- **Tools** (`src/mcp.ts`, `src/report.ts`): `get_attendance` (optional part of a course name) and `get_sync_status`, read-only, stateless Streamable HTTP with JSON answers. They say when the data is more than a day old, when reading is failing, and when a course is not in the data. Lecture and Lab stay separate, with a note that the combining rule is not confirmed.
- **Keys stay apart:** `/sync` takes only the device token, `/mcp` only OAuth tokens. Sign-in data lives in its own KV namespace `OAUTH_KV`.
- New packages: `@cloudflare/workers-oauth-provider` 1.5.0 and `@modelcontextprotocol/sdk` 1.32.3 (both named in `parts/04-ask-claude.md`), `zod` 4.6.6 (the SDK's schema library, already pulled in by it). Bundle: 303 KB gzip.

Tests: `npm --prefix server test`: 65 pass, 0 fail (9 new: report text, passphrase, client allowlist, escaping, the two tools through the real MCP transport). `npm --prefix server run check`: clean.

Live checks after deploy (23 December 2026): `/mcp` without a token → `401` with `resource_metadata` pointing at `/.well-known/oauth-protected-resource/mcp`; that document names the exact `/mcp` resource; issuer and CIMD support correct; `POST /register` → `404`; device token at `/mcp` → `401`; wrong token at `/sync` → `401`; `/sync` still validates with the device token. Locally: `/authorize` with a stranger's `client_id` → `400` "This app is not allowed to connect."

Not tested: the full sign-in from Claude (needs Hassan's account), wrong redirect URI and PKCE (the library's own checks, not ours), and the questions in the Claude phone app.

### Self-review (Claude, Gemini away, 23 December 2026)

| # | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| S1 | Major, fixed | The first build exported plain values from the Worker's main module, so it would not start. | Found by `wrangler dev` before deploying; fixed. |
| S2 | Minor | Each opening of the approval page by Claude's real client writes one KV entry (the consent handle). | Only Claude's own client gets that far; accepted. |
| S3 | Minor | Claude's hosted CIMD address is not documented; the allowlist trusts the whole `claude.ai` and `claude.com` hosts. | Those hosts are Anthropic's; the passphrase still guards approval. |
| S4 | Checked | Could a wrong passphrase be retried quickly? | Yes, but 8 random words cannot be guessed. |
| S5 | Checked | Can the device token read, or an OAuth token write? | No: tested live, both `401`. |

Security checklist: no secrets in code or history (passphrase, device token and task token are outside the repository); Qalam not contacted; tools only read; client text escaped; no new permissions.

### First connection from Claude (23 December 2026, 9:51 pm)

- First try: "This authorization was not started in this browser". The consent cookie (`SameSite=Lax`, 10 minutes) was missing on the POST; most likely the page sat open past 10 minutes. The passphrase itself was accepted.
- Found while checking: the CSP had `form-action 'self'`, which Chrome also applies to the redirect after the form, so the final redirect to Claude would have been blocked. Removed; `frame-ancestors 'none'` stays.
- Second try, watched with `wrangler tail`: `/mcp` 401 → resource metadata → server metadata → `GET /authorize` → `POST /authorize` → `POST /token` → `/mcp` calls, all OK. Connected.

### Claude phone app (23 December 2026)

Hassan asked the test questions in the Claude phone app and confirmed it works ("its working"). Not each case checked one by one in this file: the stale-data answer can only show after a day without a sync.

Self-review verdict: ready for Hassan's decision.

### Verdict (Hassan)

- Decision: merge (Hassan, in chat: "yes merge"; merged into `main` by Claude)
- Date: 23 December 2026

## Code review (Gemini, 24 December 2026, branch `gemini/review-02-06`)

- **Tests:** `npm --prefix server test` (82/82 pass), `npm --prefix server run check` clean.
- **Checked:** `server/src/consent.ts`, `server/src/consent-page.ts`, `server/src/passphrase.ts`, `server/src/index.ts`.
- **Findings:** No problems found.
  - Only `https://claude.ai` and `https://claude.com` are accepted by `clientAllowed`; dynamic client registration is disabled and `clientIdMetadataDocumentFallback: false` prevents KV writes on CIMD lookups.
  - `passphraseMatches` uses `crypto.subtle.timingSafeEqual` on SHA-256 against `OWNER_PASSPHRASE_HASH` (8+ random words, stored as a Wrangler secret, not in the public repo).
  - `consentPage` escapes all client-controlled fields with `escapeHtml` and sets `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'` and `Cache-Control: no-store`.
