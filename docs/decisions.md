# Decisions

Add a row when something important is decided. "Proposed" means Hassan has not confirmed it yet.

| Decision | Why | Status |
| --- | --- | --- |
| Alerts come from Claude, with no separate app | This is how Hassan wants to be told | Decided |
| Read-only, one account | Keeps it safe and simple | Decided |
| Part 0 starts on 23 December 2026, moved forward from 1 January 2027 | Hassan chose to start setup before finals end | Decided |
| Claude plans and builds, Gemini checks security and challenges | Two different models catch more than one | Decided |
| From 23 December 2026 Gemini is away: Claude also does the attack and code review, marked as a self-review, and Hassan still decides every merge | Hassan said Top G is out and Claude works alone | Decided |
| Best version wins a duel, and only one is merged | Keeps one clear design | Decided |
| Laptop reads Qalam first | The login stays on his own machine | Proposed |
| Cloud reader only with NUST's written approval | An automatic login from a server could break the rules or get the account blocked | Proposed |
| Keep Qalam 2.0 for its dashboard and predictions | It already does these well | Proposed |
| Read the basic numbers from Qalam itself | The project keeps working if Qalam 2.0 changes | Proposed |
| One Cloudflare Worker with KV storage | One small server and no database to manage | Proposed |
| Build the ding before anything else | It is the main goal and the least proven step | Proposed |
| Part 0 fires the Claude task by hand five times before any code | Phone notifications from a scheduled task are not documented. If the ding is unreliable, Hassan chooses the alert channel again | Decided |
| The approval page uses a generated passphrase of at least 8 random words, not Cloudflare Access | Too long to guess, so no slow hash or attempt counter is needed, and no new service | Decided |
| No open client registration. Claude identifies with CIMD, or with one pre-registered client if the library lacks CIMD | Stops strangers using up the Free plan's 1,000 KV writes a day | Decided |
| Fee reminders and the no-sync warning come from a Worker Cron Trigger | Plain code, free, and works with the laptop off | Decided |
| No fixed finish date. 7 January stays the target for Parts 0 to 2 | The old plan had no slack | Decided |
| The CMS ID stays out of the repository; the name stays until Part 8 | The repository may go public later | Decided |
| The Part 2 reader fetches the course pages from inside the Qalam tab instead of reading the open tab | Qalam 2.0 rewrites the open page, and the overview's rounded percentages can hide a new absence | Decided (Hassan left the choice to Claude) |
| Attendance is sent per course section (Lecture, Lab), not combined | The saved numbers fit both pooled hours and a 75/25 weighting, so the reader does not guess the rule | Decided (Hassan left the choice to Claude) |

## Open questions

- Will NUST allow automatic checks, and how often?
- Can the laptop stay on during classes?
- Does Hassan's Claude plan include tasks started by a web request?
- How long does Qalam keep you signed in?
- Does Qalam 2.0 write its results onto the page, where we could read them?
