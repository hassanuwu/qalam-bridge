# Part 3: Automatic checks

**Turn:** Hassan, live test (Gemini away; self-review below)

## Plan (Claude)

- What will be built: a `chrome.alarms` timer every 15 minutes; checks only Monday to Friday, 08:00 to 19:00 Karachi. A check reads the open Qalam tab, or loads the attendance page in a background tab and closes it. Signed out: pause, one phone alert through a new `POST /signed-out`, resume after the next accepted sync.
- Files: `extension/src/schedule.ts` (times, one file), `extension/src/background.ts`, `extension/static/manifest.json` (`alarms`), `server/src/signedout.ts`, `server/src/index.ts`, `docs/nust-permission.md`.
- Riskiest step, and how it is tested: the background tab and the signed-out pause only run in real Chrome. Tested live by Hassan: leave Qalam closed during class hours, watch the popup's last attempt update; sign out and check one alert arrives, not one every 15 minutes.
- Tests: `isCheckTime` edges (08:00 in, 19:00 out, weekend out); `/signed-out` token check, one alert, 502 when the alert fails.
- Simpler option considered: alerting from the 19:00 no-sync warning only. Rejected: a sign-out at 09:00 would go unnoticed all day.

Approval: Hassan reports the Qalam administrator signed the project report and said go ahead (24 December 2026, `docs/nust-permission.md`).

## Build (Claude)

- Branch: `claude/part-03`, on top of `claude/weights`.
- Tests: extension 44 pass, server 81 pass, 0 fail; both type checks clean.
- Not tested: anything in real Chrome yet (alarm firing, background tab, pause and resume, laptop waking from sleep).

### Self-review (Claude, Gemini away, 24 December 2026)

| # | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| A1 | Minor | Each check reads 13 Qalam pages, about 570 page loads a class day. | Within what was approved; the rate is one constant in `schedule.ts`. |
| A2 | Minor | If `/signed-out` cannot be reached, the pause is set but no alert goes out. | The 19:00 no-sync warning still reaches the phone. |
| A3 | Checked | Could a check run outside class hours? | The alarm fires all day but `isCheckTime` returns before any Qalam request. |
| A4 | Checked | Could a background tab be left open? | `finally` closes it, also when the read throws. |
| A5 | Checked | Does the token go anywhere new? | Only to the saved server address, `credentials: "omit"`, `redirect: "error"`, as `/sync`. |

### Verdict (24 December 2026)

Hassan reloaded the extension, pressed Sync now and said to merge. The server got the sync with weights on all 37 marks. Merged into `main`. Still to see live: an automatic check firing in class hours, the background tab, and one signed-out alert. Part 3 is marked done after three class days.

## Code review (Gemini, 24 December 2026, branch `gemini/review-02-06`)

- **Tests:** `npm --prefix server test` (82/82 pass), `npm --prefix extension test` (44/44 pass), both typechecks clean.
- **Checked:** `extension/src/background.ts`, `extension/src/schedule.ts`, `server/src/signedout.ts`.

| # | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| G1 | Major | If `openQalamTab()` times out after 30 s, the created background tab is not closed. `chrome.tabs.create` runs before `new Promise(...)`, so on timeout `openQalamTab()` rejects without returning `tabId` and `syncNow`'s `finally { await chrome.tabs.remove(tabId); }` is never reached. | `extension/src/background.ts` lines 43–60 (`openQalamTab`) and lines 84–90 (`syncNow`) |

- **Security:** No form submits; `GET` only; `/signed-out` requires `DEVICE_TOKEN` and uses `credentials: "omit"`, `redirect: "error"`.
