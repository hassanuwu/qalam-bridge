# Part 02: Read attendance

**Turn:** Part 2 done: real Sync now works and the phone ding works; deploy branch waits for Hassan's merge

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

### After Gemini's review (Claude, 23 December 2026)

Fixes for C1 to C7; C8 waits for the reader. `npm --prefix extension test`: 12 tests, 12 pass, 0 fail. `tsc`: no errors. Build passes. `dist/scrape.js` run in a Node `vm` now returns `{"status":"failed","error":"Attendance reader not written yet"}` from one evaluation. Still not loaded in Chrome.

## Code review (Gemini)

- What was checked: every file under `extension/` (`manifest.json`, `popup.html`, `options.html`, `build.mjs`, `package.json`, `tsconfig.json`, all files in `extension/src/`, and `extension/test/`). Confirmed `popup.ts` uses only `textContent` / `replaceChildren` (no `innerHTML`), `background.ts` sends `credentials: "omit"`, `options.ts` never repopulates or echoes `deviceToken`, `scrape.ts` fails closed with `status: "failed"`, and `executeScript` runs in Chrome's default `ISOLATED` world.
- Tests run by Gemini, with output:

```text
npm --prefix extension test: 9 pass, 0 fail (364.9582ms)
npm --prefix extension run check: tsc passed (exit 0)
npm --prefix extension run build: dist/background.js (2.7kb), options.js (1.1kb), popup.js (1.0kb), scrape.js (1.2kb)
```

| # | Level | Objection | Evidence | Claude's answer | Result |
| --- | --- | --- | --- | --- | --- |
| C1 | Major | `https://*.workers.dev/*` allows any Cloudflare user's Worker to receive the device token on a typo or bad URL. | `extension/static/manifest.json` line 7 grants `https://*.workers.dev/*` and `extension/src/server-url.ts` line 12 accepts any `*.workers.dev` hostname. Also `server-url.ts` does not reject userinfo, paths, query strings, or hashes (`new URL("/sync", serverUrl)` silently strips them). Fix: narrow both to the exact deployed Worker hostname before real use (hard gate at deploy time), and require `url.pathname === "/" && !url.search && !url.hash && !url.username && !url.password` (or store `url.origin`). | **Accept.** The settings page now refuses a user name, password, path, query or fragment, and stores only the address's origin. Tests added. The exact Worker address does not exist until it is deployed, so narrowing to it is now a gate in `parts/02-read-attendance.md`: before the first real sync, replace `https://*.workers.dev/*` in the manifest and the `.workers.dev` check with the exact address. | |
| C2 | Major | `setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" })` is fire-and-forget, leaving a race window. | `extension/src/background.ts` line 9 calls `void chrome.storage.local.setAccessLevel(...)` without `await` or `.catch()`, and `options.ts` does not await it before storing `deviceToken`. Fix: call it in `chrome.runtime.onInstalled` AND `await` it in `options.ts` before saving `deviceToken`. | **Accept.** `options.ts` now awaits `setAccessLevel(TRUSTED_CONTEXTS)` before it stores the token. The call at the top of `background.ts` stays, so it also runs whenever the service worker starts. | |
| C3 | Major | Failed syncs update `"Last sync"` to the current time and wipe the displayed course list. | `extension/src/background.ts` lines 11–14 and 34–52 always save `lastSync.time = new Date().toISOString()` and pass `attendance = undefined` on early errors (missing settings, no Qalam tab). `extension/src/popup.ts` line 12 shows `"Last sync: <just now>"` even after a `401` or network failure and clears previously displayed courses. Fix: keep `lastSuccessTime` separate from `lastAttemptTime`, and preserve the last known `attendance` on early-return errors. | **Accept.** Storage is split: `lastAttempt` (time and message, every press) and `lastSuccess` (time and attendance, only when the server answers `200`). The popup shows the message from the last attempt and "Last successful sync" with the courses from the last success, so a failure never makes old numbers look fresh or clears them. | |
| C4 | Minor | Whitespace-only device token passes HTML `required` and saves as `""`. | `extension/static/options.html` line 20 uses `required`, which allows `"   "`; `extension/src/options.ts` line 20 saves `deviceToken.value.trim()`, producing `""`. Fix: reject empty-after-trim token with a clear error message. | **Accept.** A token of only spaces is refused with "Enter the device token." Test added. | |
| C5 | Minor | Non-object JSON response (e.g. `"null"`) crashes `describeReply`. | `extension/src/reply.ts` lines 4–16 assign `JSON.parse(bodyText)` directly to `body`; `"null"` passes `try/catch` and throws `TypeError` at `body.alert`. Fix: check `parsed !== null && typeof parsed === "object"`. | **Accept.** `reply.ts` now uses the parsed JSON only if it is an object. Tests for `null` and `42` added. | |
| C6 | Minor | Two-step `executeScript`, no in-flight guard, and no `redirect: "error"` or timeout on `fetch`. | `extension/src/background.ts` lines 23–28 leave a `qalamBridge` global in the isolated world and make two `executeScript` calls; reopening the popup allows concurrent syncs; `fetch` at line 42 uses default `redirect: "follow"` and no `AbortSignal.timeout` (MV3 kills fetches >30 s). Fix: return the scrape result from a single `executeScript` call (or add an in-flight flag), set `redirect: "error"`, and add a timeout under 30 s. | **Accept all four.** One injection: the build adds `qalamBridge.run();` as the last line of `scrape.js`, so the single `executeScript` call returns the reader's result (checked by running `dist/scrape.js` in a Node `vm`: it returns the failed section). A second press while a sync runs gets the same promise instead of a new sync. `fetch` now uses `redirect: "error"` and a 20-second `AbortSignal.timeout`. | |
| C7 | Minor | `popup.ts` click handler has no `try ... finally` around `sendMessage`. | `extension/src/popup.ts` lines 21–26 leave `button.disabled = true` with no error message if `chrome.runtime.sendMessage` rejects. Fix: wrap in `try ... catch ... finally`. | **Accept.** The popup's click handler now has `try`, `catch` (shows "Sync failed: ...") and `finally` (button enabled again). | |
| C8 | Minor | `findQalamTab` can pick a non-attendance Qalam tab. | `extension/src/background.ts` lines 18–20 pick any active Qalam tab across windows or `tabs[0]`, which may be timetable/fees once the reader exists. Fix: match the attendance URL path (or tell the user clearly) when adding the reader. | **Accept, for when the reader is written.** Which page is the attendance page can only come from the saved pages, so the reader will check for it and report "Open your Qalam attendance page" when the tab is something else. No change now. | |

### Security checklist

- [x] No secret, token or personal data in the code, tests, logs or Git history *(options input cleared on save and never repopulated)*
- [x] The Qalam password and session cookie never leave the browser *(`credentials: "omit"` on `/sync`, no cookie/password APIs used)*
- [ ] `/sync` refuses a missing or wrong device token — **N/A** (server, reviewed in `reviews/part-01.md`)
- [ ] `/mcp` refuses a request without a valid sign-in — **N/A** (Part 4)
- [ ] The device token cannot read data, and the Claude sign-in cannot write it — **N/A** (Part 4)
- [ ] Data entering the server is checked for shape and size — **N/A** (server, reviewed in `reviews/part-01.md`)
- [ ] The extension asks for the fewest permissions and sites possible — **Partial** (no `tabs`/`cookies`/`alarms`/`<all_urls>`, good; `https://*.workers.dev/*` must be narrowed to the exact deployed host, see C1)
- [x] Text from Qalam is never run as code or treated as instructions *(`popup.ts` uses `textContent` and `replaceChildren` only; no `innerHTML` or `eval`)*
- [x] Error messages do not reveal secrets or personal data
- [x] New packages are needed, maintained and spelled correctly *(`esbuild` 0.28.2, `typescript` 7.1.2, `@types/chrome` 0.3.10 in `extension/package.json` `devDependencies`)*
- [x] Nothing contacts Qalam more often than NUST approved *(only manual Sync now button; no `chrome.alarms` yet)*

## Verdict (Hassan)

- Decision: merge (Hassan, in chat; merged into `main` by Claude on his instruction)
- Majors accepted, and why: none open. C8 (Minor) waits for the reader. This merges the extension shell only; the attendance reader is the second half of Part 2.
- Date: 23 December 2026

## Build, server half (Claude, 23 December 2026, branch `claude/part-02-server`)

Built without the saved pages, because it does not read Qalam.

- **Failure and recovery alerts** (`server/src/sync.ts`): the first sync whose attendance section is `failed` sends one alert with the reason; later failing syncs send nothing; the first good sync after that sends "Attendance is being read again." The KV key `attendance_failing` holds the time of the last good numbers, so Part 4 can say how old they are. This closes Part 1 C5 and removes the `shortcut:` comment. The key is written only after the pending alert is saved, so a crash cannot lose the alert.
- **No-sync warning** (`server/src/nosync.ts`, `scheduled` in `server/src/index.ts`): a Cron Trigger `0 14 * * MON-FRI` (19:00 Karachi; Cloudflare runs crons in UTC and accepts `MON-FRI`, docs checked 23 December 2026). If the last sync is not from today's Karachi date, it sends one warning. The KV key `nosync_warned` stops the same gap from being warned about again; a new sync and a new gap warn again. If the warning cannot be sent, the run fails and tomorrow's run tries again. The check never contacts Qalam.
- Riskiest step: losing or repeating the failure alert. Tested: an unsent failure alert stays pending and goes out once on the next sync.

Tests: `npm --prefix server test`: 56 pass, 0 fail (8 new). `npm --prefix server run check`: clean. Local `wrangler dev --test-scheduled`, `GET /__scheduled`: "Ran scheduled event", 200.

Not tested: a real Cron run on Cloudflare (not deployed), the phone ding.

### Self-review of the server half (Claude, Gemini away, 23 December 2026)

Top G is away, so Claude checked its own code. This is weaker than a review by a second model; Top G can re-check it on return.

| # | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| S1 | Minor | A weekday with no classes (holiday, winter break) still gets the 7 pm reminder. | Accepted as is: it warns only once per gap, so a two-week break gives one message, not ten. |
| S2 | Minor | The reader's error text goes into the alert. | Safe: it is checked at `/sync` (at most 200 characters, no control characters), and the Claude task prompt treats the text as data only. |
| S3 | Checked | Could a crash lose the failure alert? | No: the alert is saved as pending before the failing flag is written. Tested. |
| S4 | Checked | Could the 7 pm check repeat if Cloudflare retries a failed run? | No: it marks the gap as warned only after a successful send, and checks that mark first. |

Security checklist: no secrets in code or history (token search clean; CMS ID check needs Hassan); the Cron Trigger never contacts Qalam; no new packages; no new permissions.

Self-review verdict: ready for Hassan's decision.

### Verdict, server half (Hassan)

- Decision: merge (Hassan, in chat: "do what is best"; merged into `main` by Claude)
- Date: 23 December 2026

## Plan, reader half (Claude, 23 December 2026)

Hassan saved `samples/private/Qalam_Bridge_Data/` (page addresses, a page-structure note, the numbers as CSV and JSON) and asked Claude to choose the design ("do what is best").

- **What will be built:** Sync now still injects one script into a Qalam tab. That script no longer reads the tab. It fetches, from inside the tab (same origin, Qalam's own sign-in, no cookie leaves the browser):
  1. `/student/attendance`, and reads the course ids from links containing `/student/course/attendance/`;
  2. `/student/course/attendance/{id}` for each course, one after another, and parses each with `DOMParser`.
  Each course section (Lecture, Lab) becomes one `CourseAttendance` entry, for example `EE-232 Signals And Systems (Lab)`, with attended = Present rows and total = all rows. The snapshot type and the server do not change.
- **Why fetch instead of reading the open tab** (changes the Part 2 task "reads the open Qalam tab"):
  - Qalam 2.0 rewrites the page after it loads. A fetch gets Qalam's own HTML, which is what `page_structure.md` describes.
  - The overview page shows only rounded percentages, so a new absence can leave "73%" unchanged and no alert would fire. The course pages have every class.
  - It works from any Qalam tab, which closes C8.
  - Cost: 6 requests (about 4 MB) per press of Sync now, only when Hassan presses it. No automatic checks: the permission rule still holds.
- **Why one entry per section, not one per course:** the saved numbers fit both "add lecture and lab hours" and "weight them 75/25" (checked against all five shown percentages), so the reader sends the raw counts and does not guess the rule. Part 4 can combine them once the rule is confirmed.
- **Signed out:** a fetch that ends on any address other than the one asked for (Qalam redirects to its login page), or a page without the course links, stops the sync with "Please sign in to Qalam", and nothing is sent.
- **Files:** `extension/src/selectors.ts` (selectors), `extension/src/scrape.ts` (parse one page, pure, takes a `Document`), `extension/src/inject.ts` (fetch the pages), tests in `extension/test/scrape.test.ts`, clean samples in `samples/clean/`.
- **Riskiest step:** pairing tab names with tables. The tab order differs between courses (Machine Learning lists Lab first), so a wrong pairing would swap Lecture and Lab. Tested on the Machine Learning page, comparing against `attendance.csv`.
- **Tests:** the clean Machine Learning and Signals pages give exactly the counts in `attendance.csv`; table removed → `failed`; a status other than Present/Absent → `failed`; the login page → "Please sign in"; no course links → `failed`.
- **Simpler option considered:** read only the overview page in the open tab. Rejected: rounded percentages miss changes, and Qalam 2.0 may have rewritten them.

**Blocked on:** the raw HTML. `page_structure.md` describes the pages but is not the pages, and the rules allow selectors and test pages only from saved HTML. Needed in `samples/private/`, saved with view-source (Ctrl+U, then Ctrl+S) so Qalam 2.0's changes are not included: `/student/attendance`, `/student/course/attendance/2316246` (Machine Learning), `/student/course/attendance/2316245` (Signals), and the Qalam login page.

## Build, reader half (Claude, 23 December 2026, branch `claude/part-02-reader`)

Hassan saved four raw pages (view-source) in `samples/private/`: `/student/attendance`, the Machine Learning and Signals course pages, and the login page.

- `samples/clean/`: only the attendance parts of each page (course links; section tabs and sections; the login form without its hidden token). Made with a one-off script, then searched: no name, e-mail, token or number of six or more digits except the class ids.
- `extension/src/selectors.ts`: every selector, each taken from the saved pages. The section tabs are matched through `data-uk-tab*="#tabs_anim1"`, so the header's Notifications/Alerts tabs are skipped.
- `extension/src/scrape.ts`: `courseUrls`, `readCoursePage`, `isLoginPage`. The counts come from each section's own summary ("Number of classes Conducted / Attended"), not from counting rows.
- `extension/src/inject.ts`: fetches the overview, then each course page one at a time, from inside the Qalam tab; returns `signed-out` on the login page.
- `extension/src/background.ts`: on `signed-out` it shows "Please sign in to Qalam" and sends nothing. Any Qalam tab works now, which closes C8.
- New test-only package: `linkedom` 0.18.15 (`devDependencies`, last published 1 November 2026), so tests can parse HTML in Node. It is not in the built extension (`dist/scrape.js` is 3.9 kB).

Tests: `npm --prefix extension test`: 22 pass, 0 fail (11 new). The expected counts come from Hassan's `attendance.csv`: Machine Learning Lab 8/12, Lecture 28/39 (Lab tab first); Signals Lecture 30/42, Lab 10/13. `npm --prefix extension run check`: clean. The same reader on the full saved pages (not the clean copies) gives the same numbers, 5 course links, and spots the login page.

Not tested: in real Chrome. Two things only Chrome can show: that `executeScript` waits for the promise the injected file returns (the docs say it waits for a promise, but their examples use `func`), and that a fetch from the injected script carries Qalam's sign-in. Also not tested: the three course pages that were not saved (EE-260, OHS-101, EE-326); OHS-101 and EE-326 have only a Lecture tab, which the code handles but no sample shows.

### Self-review of the reader half (Claude, Gemini away, 23 December 2026)

| # | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| S5 | Major until checked | The single injection relies on Chrome waiting for a promise from a file, which the docs do not show for files. | First real Sync now settles it. If the popup shows no result, the fix is two calls: inject the file, then `func: () => qalamBridge.run()`, which the docs do show. |
| S6 | Minor | Each Sync now makes 6 requests, about 4 MB. | Only when Hassan presses the button; one page at a time. No automatic checks. |
| S7 | Checked | Could a broken page send empty data as real? | No: no tabs, unequal tabs and sections, a missing or non-numeric count, or no course links all throw, and the section is `failed`. Tested. |
| S8 | Checked | Could Lecture and Lab be swapped? | No: names come from the tab at the same position as the section; Machine Learning (Lab first) and Signals (Lecture first) both tested. |
| S9 | Checked | Could the Qalam cookie reach the server? | No: Qalam is fetched only with relative paths inside the Qalam tab; the `/sync` fetch still uses `credentials: "omit"`. |

Security checklist: no secrets in code or history (token search clean; the CMS ID check needs Hassan); only GET requests to Qalam, no forms; Qalam read only on Sync now; no new permissions; one new test-only package; page text goes into the popup by `textContent` only, and into error messages only as fixed text.

Self-review verdict: ready for Hassan's decision after one real Sync now in Chrome (S5).

### Live check (23 December 2026)

Hassan ran the reader's logic (hand-copied into one function, same selectors) on live Qalam through Claude in Chrome: `status: "ok"`, 8 sections from 5 courses, no login page or block. Every count equals `qalam_data.json`, including the three courses with no saved page (EE-326 29/35; EE-260 Lecture 36/44, Lab 6/14; OHS-101 9/10), so the Lecture-only courses work. S5 (the extension's file injection waiting for the promise) is still open until the first Sync now from the loaded extension.

### Verdict, reader half (Hassan)

- Decision: merge (Hassan, in chat: "yes go ahead"; merged into `main` by Claude)
- Majors accepted, and why: S5 stays open until the first Sync now from the loaded extension; the fix is ready if it fails.
- Date: 23 December 2026

### First real Sync now (23 December 2026, 9:22 pm)

Extension loaded unpacked from `extension/dist`, settings saved, Sync now pressed on a Qalam tab: "Synced. Nothing changed.", 8 sections, every count as in the live check. S5 is closed: Chrome waits for the promise the injected file returns. The first save stored the wrong text (the clipboard still held a folder path) and the server answered 401 as it should; saving again fixed it. The settings page now says the token box empties on purpose.

## Code review, server and reader halves (Gemini, 24 December 2026, branch `gemini/review-02-06`)

- **Tests:** `npm --prefix server test` (82/82 pass), `npm --prefix server run check` (`wrangler types && tsc` clean), `npm --prefix extension test` (44/44 pass), `npm --prefix extension run check` (`tsc` clean).
- **Checked:** `server/src/sync.ts`, `server/src/validate.ts`, `extension/src/inject.ts`, `extension/src/scrape.ts`, `extension/src/selectors.ts`.
- **Findings:** No problems found. `DEVICE_TOKEN` is checked with timing-safe comparison; `/sync` enforces 64 KB `Content-Length`, strict UTF-8, and schema/range validation; `DOMParser` parses Qalam HTML without executing scripts; cookies never leave the browser.
