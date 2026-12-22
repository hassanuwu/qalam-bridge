# Qalam Bridge

Get a message from Claude when your attendance changes on Qalam, and ask Claude about your own academic data.

**Status:** planning. No code yet.

## How it works

1. A Chrome extension reads your Qalam pages while you are signed in.
2. It sends the numbers to a small private server.
3. The server compares them with the last copy.
4. If something changed, it wakes Claude, and Claude notifies your phone.

Your Qalam password stays out of the whole system.

## Where to look

| File | What it is for |
| --- | --- |
| `ROADMAP.md` | The parts, dates and progress |
| `parts/` | Step-by-step tasks for each part |
| `docs/architecture.md` | How the pieces connect |
| `docs/security.md` | What must stay private |
| `docs/decisions.md` | What we chose and why |
| `docs/nust-permission.md` | The email to NUST and their answer |
| `TEAM.md` | How Claude, Gemini and Hassan work together |
| `AGENTS.md` | Rules every AI follows |
| `CLAUDE.md` | Claude's role: architect and builder |
| `GEMINI.md` | Gemini's role: security checker and challenger |
| `reviews/` | Plans, objections and verdicts |

## Start here

Open `parts/00-setup.md`.

This is an unofficial student project. It is not connected to or approved by NUST.
