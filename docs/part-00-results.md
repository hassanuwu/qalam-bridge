# Part 0 results

Filled in by Hassan. No tokens, no URLs with IDs, no personal details.

## Tools

- Node.js v24.19.0, Git 2.55.0, VS Code 1.151.0: already installed (checked 23 December 2026)

## Claude plan

- Plan name:
- API trigger available: yes / no

## Test fires

All six on the same day, with the command in `parts/00-setup.md`.

| # | Time sent | HTTP status | Phone dinged? | Lock-screen text | Delay (seconds) |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |
| 6 | | | | | |

Result: pass / fail. Pass means all six returned `200` and dinged within a few minutes.

## NUST handbook

Checked by Claude on 23 December 2026.

- Attendance limit: 75% in each course. Below that, no end-semester exam and an XF grade. The handbook says "No deviation from this rule is allowed under any circumstances."
- Do labs and theory differ? The handbook counts "overall attendance of a student in a course" (75% of total class hours) and gives no separate lab rule. A Reddit post says lectures and labs are weighted 75/25 in 3+1 courses; that is not official. **Hassan to confirm with his department, or from what Qalam shows for a lab course.**
- Handbook edition or link: [UG Student Handbook](https://nust.edu.pk/wp-content/uploads/2020/03/UG-Student-Handbook.pdf), uploaded March 2020. Section "Attendance". This is the newest copy found on nust.edu.pk; a newer edition may exist.

## Sign-in test

- Still signed in after one hour untouched: yes / no

## The ding, end to end (23 December 2026)

- The Claude scheduled task "ding" (named "routines" in older docs) has an API trigger only, an empty private repository and no connectors. The fire URL and token are outside the repository and in the Worker's secrets.
- The Worker is deployed. A fake baseline sync, then a fake absence ("TEST Course", 9/10 then 9/11), sent to `/sync` returned `{"saved":true,"alert":"sent"}`, and Hassan's phone dinged. The fake data was then deleted from KV.
- Not yet measured: the delay, and six fires on one day.
