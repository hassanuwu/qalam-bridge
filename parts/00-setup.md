# Part 0: Setup

**Goal:** everything needed to start coding is ready, and the phone ding is proven by hand. About 3 hours.

## Tasks

- [ ] Change the Qalam password
- [ ] Send the email in `docs/nust-permission.md`
- [ ] Install Node.js (LTS), Git and VS Code
- [ ] Create a **private** GitHub repository for this folder
- [ ] Create a free Cloudflare account
- [ ] Check that your Claude plan offers an API trigger: open claude.ai/code/routines and edit or create a scheduled task. Write down your plan name.
- [ ] Turn on notifications for the Claude phone app
- [ ] Create the alert scheduled task with the prompt in `parts/01-the-ding.md`. Remove every connector. Attach no repository. If the form requires one, create a separate empty private repository for it, never this project's.
- [ ] Add an API trigger. Keep its fire URL and token in your password manager.
- [ ] Fire it six times on the same day with the command below. Each time, write down the HTTP status it prints, whether the phone dinged, what the lock screen showed, and the delay.
- [ ] Write the results in `docs/part-00-results.md`: plan name, the six fires, the handbook limit and the sign-in test. No tokens, no URLs with IDs, no personal details.
- [ ] Check the attendance limit in the current NUST handbook, and whether labs and theory differ
- [ ] Save the Qalam pages below into `samples/private/`

## Firing the task by hand

In Git Bash. The first two lines ask for the URL and token, so they never appear in the command or in `~/.bash_history`. The token is hidden while you paste it.

```bash
read -r -p "Fire URL: " URL
read -rs -p "Token: " TOKEN; echo
curl -sS -o /dev/null -w "HTTP %{http_code}\n" -X POST "$URL" \
  -H "Authorization: Bearer $TOKEN" \
  -H "anthropic-version: 2023-06-01" \
  -H "Content-Type: application/json" \
  -d '{"text": "EE-326: absent. 41/50, 82%. Can miss 4 more."}'
```

Run only the `curl` line again for each later fire. If it prints `429`, write that down. This is fake data. Never put the token in a file in this folder, and close Git Bash when you finish.

## Pages to save

Press Ctrl+S on each page and choose "Webpage, Complete". Log out of Qalam when you finish.

- [ ] Attendance summary, with Qalam 2.0 turned off
- [ ] Attendance summary, with Qalam 2.0 turned on
- [ ] Attendance detail for one course
- [ ] Results, with Qalam 2.0 turned off
- [ ] Results, with Qalam 2.0 turned on
- [ ] Fee invoices, ideally one paid and one unpaid
- [ ] Timetable
- [ ] Notices
- [ ] Signed-out login page, with empty fields

## Quick test

Sign in to Qalam, leave it alone for an hour, then refresh. Write down whether you are still signed in. This tells us how often Part 3 will need you.

## Done when

- [ ] `git status` does not list anything in `samples/private/`
- [ ] You know whether your Claude plan has the API trigger. If it does not, stop and rethink Part 1.
- [ ] All six test fires returned `200` and the phone dinged within a few minutes each time. If not, stop: Hassan chooses the alert channel again before Part 1.
