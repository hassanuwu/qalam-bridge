# Roadmap

Active part: **Part 0, setup**

| Part | What you get | Hours | Needs | Status |
| --- | --- | --- | --- | --- |
| 0. Setup | Accounts, tools, page samples, and the ding tested by hand | 3 | Nothing | In progress |
| 1. The ding | Fake attendance change makes your phone ding | 5 | Part 0 | Done: deployed, phone dings (23 December 2026) |
| 2. Read attendance | Sync now sends real attendance | 6 | Parts 0 and 1 | Done: real Sync now works (23 December 2026) |
| 3. Automatic checks | Checks every 15 minutes in class hours | 2 | Part 2 and NUST approval | Merged and deployed (24 December 2026); three class days of live checks still to run |
| 4. Ask Claude | Claude answers attendance questions | 9 | Part 2 | Done: works in the Claude phone app (23 December 2026) |
| 5. More data | Results, fees, timetable, notices | 7 | Part 4 | Done: works in the Claude phone app (24 December 2026) |
| 6. Reliability | Failures are caught and reported | 2 | Part 5 | Merged and deployed (24 December 2026); a week of normal use still to run |
| 7. Cloud reader | Works with the laptop off | 8 | Part 6 and NUST approval | Optional |
| 8. Finish | Demo, README and final report | 2 | Part 6 | In progress: README done (24 December 2026); demo, measurements and report left |

The hours are estimates. Parts 0 to 6 plus Part 8 come to 36 hours. Each part is re-estimated when its plan is written.

## Dates

At 2 hours a day from 2 January 2027:

- **7 January:** press Sync now, and a real attendance change dings your phone (Parts 0 to 2).
- **No fixed finish date** for the rest. It depends on the estimates above and on when NUST answers.

If approval is late, skip Part 3 and carry on with Part 4.

## Why this order

- **The ding comes first** because it is the main goal and the least proven step. It uses fake data, so it needs nothing from Qalam.
- **Attendance comes before the other data** because it is what you care about most. The other sections repeat the same pattern.
- **The cloud reader comes last** because it carries the most risk and may not be allowed.

## Before 2 January

These take little time and do not get in the way of finals:

- [ ] Change the Qalam password, because the old one was typed in a chat
- [ ] Send the email in `docs/nust-permission.md`

## Later ideas

Only after Part 8:

- GPA planning from results
- Timetable export to a phone calendar
- NUST LMS deadlines
- Attendance trends across semesters
