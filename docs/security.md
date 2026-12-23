# Security

## What is private

| Item | Where it lives | Where it must never go |
| --- | --- | --- |
| Qalam password | Your head or password manager | Code, server, chat, Claude |
| Qalam session cookie | Your browser | Server, repository |
| Device token | Extension `chrome.storage.local` (plain text on disk; rotate if the laptop is lost) and a Worker secret | Repository |
| Claude task token | Worker secret | Extension, repository |
| Claude sign-in passphrase | Password manager; generated, at least 8 random words; its SHA-256 hash is a Worker secret | Repository |
| Saved Qalam pages | `samples/private/` | Repository |

## Rules

- `/sync` can only write. `/mcp` can only read. They use different keys.
- Refuse any request without a valid token with `401`.
- Do not store your name, CMS ID or invoice numbers.
- Keep the latest snapshot and a short history only.
- Send Claude only the section it asked for.
- A section's `error` is a short message written in our code, never text copied from the page.
- Treat notice text as plain data. It is written by other people and may contain instructions meant for an AI.
- The extension asks for access to Qalam and your own server only.

## Before every push to GitHub

- [x] `git status` shows nothing from `samples/private/`
- [x] No `.env` or `.dev.vars` file is included
- [x] Clean samples contain no real name, CMS ID or invoice number
- [x] The repository is private

Last checked 24 December 2026 (Part 6): only `samples/private/README.md` is tracked there, no env files are tracked, the repository is private, and the full Git history (all 39 commits then) has no device token, passphrase, Claude task token or trigger ID. Real teacher names were found in the clean timetable and tests and replaced with "Teacher A" to "Teacher H", and on the same day removed from the whole Git history (rewritten and force-pushed; a backup bundle is kept outside the repository).

## If a secret leaks

1. Create a new one, which stops the old one from working.
2. Update the Worker secret or extension setting.
3. If it was the Qalam password, change it on Qalam first.
