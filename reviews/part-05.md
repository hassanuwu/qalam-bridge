# Part 05: More data

**Turn:** built, deployed and self-reviewed (Gemini away); Hassan reloads the extension, syncs, updates the ding task prompt, and checks the answers

## Build (Claude, 23 December 2026, branch `claude/part-05`)

Hassan asked for the build directly ("start part 5"). Pages saved by Claude in Chrome (fetched from the signed-in tab, so no script changes): results, one grade book, invoices, class schedule, notifications.

| Section | Page | Ding | Claude tool |
| --- | --- | --- | --- |
| Results | `/student/course/gradebook/{id}` for each course | New or changed mark (a class average moving alone is not news) | `get_results` |
| Fees | `/student/invoices` | Cron: 3 days and 1 day before an unpaid fee is due | `get_fees` |
| Timetable | `/student/class/schedule` | none | `get_timetable` |
| Notices | `/student/notifications` | New notice, by title only | `get_notices` |

- Each section is its own `Section` in the snapshot: a broken page fails only that section, keeps its last good data on the server, and raises one "could not be read" alert and one "being read again" alert (generalised from Part 2; the attendance key `attendance_failing` is unchanged).
- Ungraded marks (0 with a class average of 0) are left out. Challan IDs are never read. Notice text is read with `textContent` only, cut to 1000 characters, never put in an alert, and shown to Claude fenced and labelled as other people's words.
- The Cron Trigger now runs every day at 19:00 Karachi: fee reminders daily, the no-sync warning Monday to Friday only (checked in code). A reminder that cannot be sent is tried the next day; a stage is never sent twice.
- Older snapshots and an older extension still work: every new section is optional.
- Sync now makes 13 requests (overview, 5 attendance, 5 grade books, invoices, schedule, notifications), one at a time, only when pressed.

Tests: extension 40 pass, server 79 pass, 0 fail; both type checks clean. Clean samples in `samples/clean/` (challan IDs replaced, images removed); readers also checked on the full saved pages.

Not tested: a real Cron run sending a fee reminder (the code path is tested with a fake clock; the first real one is due 1 January 2027), a new notice or mark arriving on Qalam, and the answers in the Claude app.

### Self-review (Claude, Gemini away, 23 December 2026)

| # | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| S1 | Major, action for Hassan | The "ding" task prompt only describes attendance changes, so marks, fees and notices alerts would be summarised badly. | New general prompt given to Hassan to paste into the task. |
| S2 | Minor | A reminder can go out after Hassan paid but before he synced. | The text says "It was unpaid at the last sync." |
| S3 | Minor | Only one notice was on the saved page, so a page with several is untested on real HTML. | The reader takes every card with a dated heading; an empty page is a valid empty list. |
| S4 | Checked | Could a notice instruct Claude? | Alerts carry only the title; the tool fences and labels the text; Anthropic also wraps the fire payload as untrusted. |
| S5 | Checked | Could a broken grade book or fee page stop attendance alerts? | No: tested in both the extension and the server. |

Security checklist: no secrets or challan IDs in code or samples; Qalam read only on Sync now; no new permissions or packages; text from Qalam is never run or rendered as HTML.

### Verdict (24 December 2026)

Hassan checked fees and the timetable in the Claude phone app after reconnecting the connector, then said yes to merge. Merged into `main` as 14a3764.

## Follow-up: weightage (24 December 2026, branch `claude/weights`)

Hassan asked for weights so Claude can work out the aggregate. The grade book page already shows each assessment type's weight in a badge ("Quiz 10.0 %"), so the reader takes `type` and `weight` from there: no new pages, no extra requests. The saved Grade Points page (`samples/private/part6/`) shows the same weights and the rule "Consider Average of All" for every type.

`get_results` now adds, per section: each type's weight, how many marks are graded, the points earned (average of graded marks times weight), the total out of the weight graded so far, the class average on the same basis, and the weight not graded yet. Qalam does not show how Lecture and Lab combine; the tool says so.

Tests: extension 42 pass, server 80 pass; both type checks clean. Reader also checked on the full saved grade book (9 marks, 3 types with weights 10, 10, 30).

### Self-review (Claude, Gemini away)

| # | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| W1 | Minor | Ungraded marks are skipped, so a type with nothing graded (Final Term) is not named; only its weight shows as "not graded yet". | Accepted; Qalam's own "Obtained Percentage" counts ungraded as 0, which understates the score so far. |
| W2 | Minor | A "best of" rule would be computed as an average. | `shortcut:` comment in `report.ts`; every type on the saved page is "Average of All". |
| W3 | Checked | An extension not reloaded after the update sends marks without weights. | `type` and `weight` are optional in the validator; the weighted line is left out. |

### Weightage verdict (24 December 2026)

Merged with Part 3 after Hassan synced with the new build; all 37 synced marks carry a type and weight.

## Code review (Gemini, 24 December 2026, branch `gemini/review-02-06`)

- **Tests:** `npm --prefix server test` (82/82 pass), `npm --prefix extension test` (44/44 pass), both typechecks clean.
- **Checked:** `server/src/changes.ts`, `server/src/mcp.ts`, `extension/src/inject.ts`, and Part 5 + weightage tests.
- **Findings:** No problems found. Notice text and mark names are treated as plain text/data (notice alerts send titles only; `get_notices` fences notice text), and no challan IDs are stored.
