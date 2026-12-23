# Part 6: Reliability

**Turn:** Hassan, a week of normal use (Gemini away; self-review below)

## Plan (Claude)

- What will be built: the last 30 snapshots that changed something, one KV key each (`history:0` to `history:29`, reused in turn), and the security checklist.
- Riskiest step: losing an alert. Not changed here: the pending alert is still written before the snapshot.
- Simpler option considered: KV `list` plus delete of the oldest. Rejected: two keys in a fixed ring need no listing and stay under the free 1,000 writes a day (two extra writes per change).

## Build (Claude)

- Branch: `claude/part-06`.
- Tests: server 82 pass, 0 fail; type check clean. The break cases in `parts/06-reliability.md` are covered by existing tests: a failing section (sync.test "attendance section fails..."), network failure and wrong task token (alert stays pending), no sync for a day (nosync.test).
- Privacy sweep of the full history: see `docs/security.md`, "Before every push".
- Not tested live: a week of normal use.

### Self-review (Claude, Gemini away, 24 December 2026)

| # | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| R1 | Minor | History is written after the snapshot; if that write fails, one history entry is missing. | Accepted: history is for checking afterwards, never for alerts. |
| R2 | Checked | KV writes a day. | About 1 to 3 per check plus 2 per change: far under 1,000. |
| R3 | Minor | Teacher names stayed in older commits. | Fixed: history rewritten and force-pushed on 24 December 2026 at Hassan's request. |

## Part 8 so far (same branch)

- `README.md` rewritten: what it does, the six tools, setup from scratch (server address, KV, scheduled task with a general prompt, secrets, deploy, extension, connector), commands.
- `.env.example`: removed `MCP_RESOURCE`, which is now a constant in `server/src/config.ts`.
- Not done, needs Hassan or time: following the README from scratch, the demo video with fake data, the measurements (a week of use), the project report.

## Code review (Gemini, 24 December 2026, branch `gemini/review-02-06`)

- **Tests:** `npm --prefix server test` (82/82 pass), `npm --prefix server run check` clean.
- **Checked:** `server/src/sync.ts` (30-snapshot `history:*` ring buffer and `*_failing` keys).
- **Findings:** No problems found.
