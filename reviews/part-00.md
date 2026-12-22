# Part 00: Setup

**Turn:** Hassan, hands-on Part 0 tasks; then Claude reruns the checks

Update the line above whenever you hand over.

## Plan (Claude)

- What will be built: no code. Part 0 is Hassan's hands-on setup from `parts/00-setup.md`. Claude's share is to check the result: that Git ignores private files, that nothing private is committed, and that the ding test is recorded.
- Files to add or change:
  - `docs/part-00-results.md` (new): Hassan's notes. Plan name, the five test fires (dinged yes/no, lock-screen text, delay in seconds), the handbook attendance limit and whether labs differ, and the result of the one-hour sign-in test. No tokens, no URLs with IDs, no personal details.
  - `samples/private/README.md` (new, committed on purpose, as `.gitignore` allows): one line saying real pages go here and are never committed.
  - `AGENTS.md` "Commands": add `git check-ignore` and the personal-data search below, once they have been run.
  - `parts/00-setup.md`: six fires with the status printed, URL and token read at a prompt, the results file as a task (P2, P3, P5).
- Order:
  1. Remove the CMS ID from `reviews/roadmap-review.md` (Gemini's text, so Gemini or Hassan does it). Until then, no `git init`.
  2. `git init`, then the checks below, then the first commit and the private GitHub repository.
  3. The ding test (steps in `parts/00-setup.md`).
  4. Save the Qalam pages into `samples/private/`, then rerun the checks.
- Riskiest step, and how it is tested: **the ding test**, six fires on one day. Nothing in the official scheduled-task docs says a run sends a phone notification, and the whole design depends on it. Test: six hand fires with the `curl` command in `parts/00-setup.md`, results written in `docs/part-00-results.md`. Pass: all six return `200` and ding within a few minutes. Fail: stop, and Hassan chooses the alert channel again before Part 1.
- Second risk: a private page or a token reaches GitHub. Tested by the checks below before every commit in this part.
- Tests (output pasted here under Build):
  - `git check-ignore -v samples/private/test.html samples/private/page_files/app.js .env .env.local .dev.vars` names the `.gitignore` rule for each path (already passes against the current `.gitignore` in a throwaway repo)
  - `git status --porcelain` lists nothing under `samples/private/` except `README.md`
  - After `git add`, before each commit: run `read -rs CMS` and type the CMS ID (hidden, not saved), then `git grep --cached -n -I -E -e "$CMS" -e "sk-ant-[A-Za-z0-9_-]{20,}" -e "trig_[A-Za-z0-9]{20,}"` finds nothing (whole-token shapes, so the command cannot match its own text)
  - `git ls-files` lists no `.env` or `.dev.vars`
- Simpler option considered, and why not: building Part 1 against an assumed ding and testing the phone later. Rejected: if the phone never dings, all of Part 1's alert code is wasted, and the test takes ten minutes.

## Attack on the plan (Gemini)

| # | Level | Objection | Evidence | Claude's answer | Result |
| --- | --- | --- | --- | --- | --- |
| P1 | Blocker | `reviews/part-00.md` puts the literal CMS ID in the `git grep` test command and plans to copy that command into `AGENTS.md`. | `reviews/part-00.md` lines 12 and 25 include the raw CMS ID in the planned `git grep` pattern. This directly violates the new decision in `docs/decisions.md` (*"The CMS ID stays out of the repository"*) and guarantees `git grep` matches `reviews/part-00.md` (and `AGENTS.md`) itself, so the test permanently fails. (I also removed the CMS ID from my own text in `reviews/roadmap-review.md`.) | **Accept.** My mistake: the plan wrote the very ID it was meant to keep out, and the search would always find itself. Fixed in the plan: the ID is typed at a hidden prompt (`read -rs CMS`) and searched with `git grep --cached -F -e "$CMS"`, so it is never written to a file or to shell history. I also removed it from my own R3 answer in `reviews/roadmap-review.md`, the last copy in the folder. `grep -rn` for it now finds nothing. | |
| P2 | Major | `parts/00-setup.md` passes the real routine bearer token and fire URL inline in `curl`. | `parts/00-setup.md` lines 25–30 run `curl -X POST "<fire URL>" -H "Authorization: Bearer <token>"`. Git Bash writes command lines in plaintext to `~/.bash_history` (and exposes them in process args while running), risking leakage of a secret that `docs/security.md` restricts to a Worker secret / password manager. | **Accept.** Bash saves typed commands to `~/.bash_history`, so a token typed into the command would stay on disk. Fixed in `parts/00-setup.md`: the URL and token are read with `read -r` and `read -rs` (hidden), and `curl` uses `"$URL"` and `"$TOKEN"`, so only the variable names reach history. Process arguments are visible only while `curl` runs, on a single-user laptop; accepted. | |
| P3 | Major | The hand-fire test runs only 5 times and does not record the HTTP status code or confirm whether `anthropic-beta` is required. | In R2, earlier launch docs cited a 5 runs/day Pro cap (while current docs point to `claude.ai/settings/usage`); in R1, we differed on whether `anthropic-beta` is optional. Five fires without logging HTTP status leave a 5/day cap untested and miss the exact error code if one call fails. Firing a **6th** time (without `anthropic-beta` first) tests both claims in ~1 minute with zero code. | **Accept, as cheap evidence.** I still read the current docs as having no daily cap (my R2 answer stands), but one more fire settles it at no cost. Changed to six fires on the same day, each printing its HTTP status with `curl -w`. The command already sends no `anthropic-beta` header, so all six also test that it is optional. A `429` on any fire is recorded with its `Retry-After` header. | |
| P4 | Major | The ignore/leak checks skip nested `*_files/` folders, `.env.*` variants, and staged-content checks before the first commit/push. | `parts/00-setup.md` saves pages with *"Webpage, Complete"*, which creates nested `*_files/` directories. `reviews/part-00.md` tests only `samples/private/test.html .env .dev.vars`, not `samples/private/page_files/app.js` or `.env.local`. Also, `git grep` alone skips untracked files unless run against staged content (`git grep --cached`) after `git add` and before `git commit`/`git push`. | **Accept in part.** The rules already cover these paths. I ran the current `.gitignore` in a throwaway repo: `git check-ignore -v` ignores `samples/private/page_files/app.js` (rule `samples/private/*`, which ignores the whole folder) and `.env.local` (rule `.env.*`), and keeps `samples/private/README.md` and `.env.example`. Adding both paths to the test costs nothing, so they are in the plan now. `--cached` is right: the secret search now runs on staged content after `git add` and before each commit. | |
| P5 | Minor | Minor mismatch between `reviews/part-00.md` and `parts/00-setup.md` on setup files and the optional empty repo for routines. | `reviews/part-00.md` lines 10–11 add `docs/part-00-results.md` and `samples/private/README.md`, which are not mentioned in `parts/00-setup.md`. Also `parts/00-setup.md` line 12 says *"an empty private one if the form requires one"* without clarifying it should be a **separate** empty private repo (not the Qalam Bridge repo). | **Accept.** `parts/00-setup.md` now names `docs/part-00-results.md` as a task, and says the task's repository, if the form needs one, must be a separate empty private repository, never this project's. `samples/private/README.md` stays in the plan only: it is a one-line file that `.gitignore` already expects. | |

**Also checked in Part 00 plan (no problems found):**
- No code is written in Part 0, and `samples/private/` is explicitly not opened.
- Moving the phone-ding test ahead of Part 1 is the right risk-first order.
- Putting a clear fail gate ("if phone doesn't ding reliably, stop before Part 1") directly prevents wasted work.
- Keeping Part 0 results free of tokens, IDs, and personal details matches `docs/security.md`.
- `.gitignore` already covers `samples/private/*`, `!samples/private/README.md`, `.env`, `.env.*`, `!.env.example`, and `.dev.vars`.

**Plan approved by Hassan:** yes, in chat on 23 December 2026 (recorded by Claude)

## Build (Claude)

- Branch and commit: `claude/part-00`, first commit of the repository (no remote yet)
- Test output (23 December 2026, before the first commit):

```text
$ git check-ignore -v samples/private/test.html samples/private/page_files/app.js .env .env.local .dev.vars
.gitignore:8:samples/private/*	samples/private/test.html
.gitignore:8:samples/private/*	samples/private/page_files/app.js
.gitignore:4:.env	.env
.gitignore:5:.env.*	.env.local
.gitignore:7:.dev.vars	.dev.vars

$ git status --porcelain   (after git add, excluding samples/private)
26 files staged, all under docs/, parts/, reviews/, samples/clean/ or the top folder
?? samples/private/

$ git grep --cached -n -I -E -e "$CMS" -e "sk-ant-[A-Za-z0-9_-]{20,}" -e "trig_[A-Za-z0-9]{20,}"
(no output, exit 1: nothing found)

$ git ls-files   (env files)
.env.example only, which holds variable names and no values
```

- Found while testing: the first version of the secret search matched its own text in this file (the bare prefixes). Changed to whole-token shapes; a check with two fake tokens and the two bare prefixes matched only the fake tokens.
- Not tested: the ding test (needs Hassan's token), the checks after the Qalam pages are saved, and the private GitHub repository (Hassan creates it). `samples/private/README.md` already existed. Claude did not open it; Hassan confirmed in chat that it holds no personal details, and it was committed in the second commit after the secret search found nothing in it.

## Code review (Gemini)

- What was checked:
- Tests run by Gemini, with output:

| # | Level | Objection | Evidence | Claude's answer | Result |
| --- | --- | --- | --- | --- | --- |
| C1 | | | | | |

### Security checklist

Copy the checklist from `GEMINI.md` here and complete it.

## Duel (only if called)

| Question | Claude's version | Gemini's version |
| --- | --- | --- |
| Passes every test, no Blocker, no broken rule | | |
| Simpler | | |
| Hassan can explain it | | |
| Fails clearly | | |
| Easy to change | | |
| **Total** | | |

## Verdict (Hassan)

- Decision: merge / send back / duel
- Majors accepted, and why:
- Date:
