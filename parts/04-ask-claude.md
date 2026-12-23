# Part 4: Ask Claude

**Goal:** ask "What's my attendance in EE-326?" and get the right answer. About 9 hours.

## Learn first

- What an MCP tool is
- The basic OAuth steps: ask, approve, receive a token

## Tasks

- [x] Recheck the docs below, because both change often
- [x] Check that the installed `@cloudflare/workers-oauth-provider` supports a Client ID Metadata Document (CIMD) with registration turned off. If it does not, pre-register one client for Claude and enter its ID and secret when adding the connector.
- [x] Add `/mcp` to the Worker using the official MCP TypeScript SDK
- [x] Add `get_attendance` and `get_sync_status`
- [x] Protect `/mcp` with the Cloudflare Workers OAuth Provider. No registration endpoint: advertise CIMD (`client_id_metadata_document_supported: true` and `none` in `token_endpoint_auth_methods_supported`). Set `MCP_RESOURCE` to the exact `/mcp` URL.
- [x] Build the approval page with `describeConsent`, `beginConsent` and `approveConsent`. Show the client name, scopes and redirect host, and escape every string that comes from the client.
- [x] Unlock it with a generated passphrase of at least 8 random words. Compare its SHA-256 with the stored hash using `crypto.subtle.timingSafeEqual`.
- [x] Rotate refresh tokens, and answer an invalid one with `invalid_grant`
- [ ] Add the server address in Claude under Customize > Connectors

## Docs

- [Claude connector sign-in rules](https://claude.com/docs/connectors/building/authentication)
- [Cloudflare: securing MCP servers](https://github.com/cloudflare/agents/blob/main/docs/agents/securing-mcp-servers.md)

## Tests

| Case | Expect |
| --- | --- |
| Open `/mcp` without signing in | `401` |
| Wrong passphrase | No access |
| Device token sent to `/mcp` | `401` |
| OAuth token sent to `/sync` | `401` |
| Wrong redirect URI | Refused |
| Missing or wrong PKCE verifier | Refused |
| Consent form posted without a valid handle | Refused |
| `POST /register` | Not found |
| Ask for one course | Right numbers and the last sync time |
| Ask for a course you do not take | Claude says it is not in your data |
| Data older than a day | Claude says it is old |

## Done when

- [ ] Every test passes in the Claude phone app
