# Part 02: Read attendance

**Turn:** Hassan, save the Qalam pages; then Claude writes the reader

Update the line above whenever you hand over.

**Process note:** on 23 December 2026 Hassan asked Claude to build without the plan and attack steps, as for Part 1. This is the first half of Part 2: the extension around the reader. The reader itself cannot be written yet, because the rules allow selectors only from saved pages in `samples/`, and none are saved. Gemini's code review still applies.

## Plan (Claude)

- What will be built now: the Chrome extension shell. Sync now reads the open Qalam tab with `chrome.scripting.executeScript`, builds a snapshot, sends it to `/sync` with the device token (no cookies), and shows the result in the popup. A settings page stores the server address and device token in `chrome.storage.local`, set to trusted contexts only.
- What waits for the saved pages: the attendance selectors, the reader, the sign-in page check, the clean samples and their tests. Until then the reader reports `failed` with "Attendance reader not written yet", so no empty data is ever sent as real.
- Files:
  - `extension/static/manifest.json`, `popup.html`, `options.html`: copied as they are into `dist/`
  - `extension/src/background.ts`: Sync now
  - `extension/src/inject.ts`, `scrape.ts`, `selectors.ts`: the reader (empty for now)
  - `extension/src/popup.ts`, `options.ts`, `server-url.ts`, `reply.ts`, `config.ts`
  - `extension/build.mjs`: builds `dist/`, the folder to load in Chrome
  - `extension/test/*.test.ts`
- Riskiest step: course names come from Qalam pages, written by others. The popup uses only `textContent`, never `innerHTML`.
- Simpler option considered: plain JavaScript with no build step. The project rules ask for TypeScript, and the reader has to be injected as one self-contained file, so a small bundler (esbuild) is the least setup.

### Where the code differs from the agreed plan

- `host_permissions` include `https://*.workers.dev/*` as well as Qalam, because the Worker's address is not known until it is deployed. Narrow it to the exact address after deploying. The settings page refuses any address outside `workers.dev`.
- Qalam's address in `extension/src/config.ts` is `https://qalam.nust.edu.pk`. Hassan to confirm it is the address he signs in at.

## Attack on the plan (Gemini)

Skipped for this part by Hassan's decision (see the process note).

**Plan approved by Hassan:** skipped; Hassan asked for the build directly on 23 December 2026

## Build (Claude)

- Branch: `claude/part-02`, based on `claude/part-01`
- New packages (dev only, exact versions): `esbuild` 0.28.2, `typescript` 7.1.2, `@types/chrome` 0.3.10
- Test output (`npm --prefix extension test`, 23 December 2026):

```text
✔ server sent the alert
✔ alert pending
✔ nothing changed
✔ wrong device token
✔ validation error shows the server's reason
✔ non-JSON answer still gives the status
✔ server address: a workers.dev https address is accepted
✔ server address: http, other hosts and junk are refused
✔ without selectors the attendance section is failed with a clear reason
ℹ tests 9
ℹ pass 9
ℹ fail 0
```

- Type check (`npm --prefix extension run check`): no errors.
- Build (`npm --prefix extension run build`): `dist/` holds `manifest.json`, `background.js`, `popup.*`, `options.*`, `scrape.js`.
- `dist/scrape.js` run as a classic script in a Node `vm` sandbox: defines `qalamBridge`, and `qalamBridge.run()` returns `{"status":"failed","error":"Attendance reader not written yet"}`.
- Not tested:
  - Loading the extension in Chrome and pressing Sync now (needs Hassan's Chrome)
  - Anything on a real Qalam page
  - Sending to a deployed Worker (not deployed yet)

## Code review (Gemini)

- What was checked:
- Tests run by Gemini, with output:

| # | Level | Objection | Evidence | Claude's answer | Result |
| --- | --- | --- | --- | --- | --- |
| C1 | | | | | |

### Security checklist

Copy the checklist from `GEMINI.md` here and complete it.

## Verdict (Hassan)

- Decision: merge / send back / duel
- Majors accepted, and why:
- Date:
