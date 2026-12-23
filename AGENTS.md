# Qalam Bridge: shared rules

Every AI working here follows this file. Your own role is in `CLAUDE.md` or `GEMINI.md`. How you work together is in `TEAM.md`.

Personal project of Muhammad Hassan (BEE-61 A, MCS, NUST).

**Goal:** when attendance changes on Qalam, Claude sends a notification to his phone within about 15 minutes. He can also ask Claude about his attendance, results, fees, timetable and notices.

It reads one student's own account and never changes anything on Qalam.

## Read first

1. `ROADMAP.md`: which part is active and what is done.
2. `TEAM.md`: whose turn it is and what they must hand over.
3. The file in `parts/` for the active part. Work on that part only.
4. `docs/architecture.md` before touching data flow, and `docs/security.md` before touching secrets, login or storage.

## Current state

Part 0 (setup) started on 23 December 2026; Hassan moved the start forward from 2 January 2027. Part 1 (`/sync`), the Part 2 extension shell and the Part 2 server alerts are merged into `main` (23 December 2026; the server alerts were self-reviewed while Gemini is away). Deployed on 23 December 2026: the phone ding works, Sync now sends real attendance, and Claude answers attendance questions through the Qalam connector (Part 4, self-reviewed while Gemini is away). Part 5 (grade book, fees, timetable, notices) was merged on 24 December 2026 after Hassan checked it in the Claude phone app; the reader runs from the loaded extension on Sync now. On 24 December 2026 the grade book weights (weighted total so far in `get_results`) and Part 3 were merged: the Qalam administrator approved automatic checks (`docs/nust-permission.md`), so the extension now also checks every 15 minutes, Monday to Friday, 08:00 to 19:00 Karachi, and sends one alert when Qalam signs out. Part 3 is done after three class days of live checks.
Update this section and `ROADMAP.md` when a part is finished.

## Layout

```text
extension/        Chrome extension (Manifest V3, TypeScript)
server/           Cloudflare Worker: /sync, change detection, alerts, MCP
shared/           snapshot types used by both
samples/private/  real saved Qalam pages, never committed
samples/clean/    copies with personal details replaced, used by tests
parts/            one file per build part
reviews/          plans, objections and verdicts for each part
docs/             architecture, security, decisions, NUST email
```

`extension/`, `server/` and `shared/` are created in Parts 1 and 2.

## Hard rules

No argument, vote or verdict can override these.

- Never store, log or type the Qalam password.
- Never send the Qalam session cookie to the server.
- Never submit a form, pay a fee or change anything on Qalam.
- Never commit secrets or anything in `samples/private/`.
- Do not open `samples/private/` unless Hassan asks for it in that session. Work from `samples/clean/`.
- Automatic checks of Qalam only as `docs/nust-permission.md` records they were approved (laptop extension, approved 24 December 2026). No cloud reader without a new approval.
- Do not get around a CAPTCHA, login code or block.
- Do not copy code from Qalam 2.0, Qalam Helper or similar projects without a licence or the author's permission.
- Do not guess Qalam's HTML. Build selectors only from files in `samples/`.

Part 7 (cloud reader) would change the first two rules. It needs NUST's written approval and Hassan's explicit go-ahead first.

## How to write code here

- Simple beats complex. One way to do each thing.
- No fallbacks. If a precondition fails, throw a clear error.
- If a selector finds nothing, mark that section `failed`. Never send empty data as if it were real.
- One responsibility per function. Small files, clear names.
- Let TypeScript catch mistakes instead of adding many runtime checks. Validate data only where it enters the server.
- Make small, focused changes. Fix root causes, not symptoms.
- All Qalam selectors live in `extension/src/selectors.ts`.

## How to work with Hassan

- Check current official docs before using MCP, Cloudflare or Claude trigger APIs. They change often.
- Explain what each new file does and how to run and test it.
- Say plainly what was tested and what was not.
- Ask before adding a dependency, a new service or anything outside the active part.

## Commands

Privacy checks, run in Git Bash after `git add` and before every commit (first run 23 December 2026):

```bash
git check-ignore -v samples/private/test.html samples/private/page_files/app.js .env .env.local .dev.vars
git status --porcelain            # nothing under samples/private/ except README.md
read -rs CMS                      # type the CMS ID; hidden and not saved
git grep --cached -n -I -E -e "$CMS" -e "sk-ant-[A-Za-z0-9_-]{20,}" -e "trig_[A-Za-z0-9]{20,}"   # must print nothing
```

Server (run from the project folder; first run 23 December 2026):

```bash
npm --prefix server install         # once
npm --prefix server test            # all tests, Node built-in runner
npm --prefix server run check       # wrangler types, then tsc
npm --prefix server run dev         # local Worker on http://127.0.0.1:8787, secrets from server/.dev.vars
```

Deploying (`npm --prefix server run deploy`) needs the Cloudflare account and a real KV id first.

Extension:

```bash
npm --prefix extension install      # once
npm --prefix extension test
npm --prefix extension run check    # tsc
npm --prefix extension run build    # then load extension/dist in chrome://extensions (Developer mode, Load unpacked)
```
