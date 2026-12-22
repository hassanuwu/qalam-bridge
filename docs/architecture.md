# Architecture

## Data flow

```text
Qalam page (you are signed in)
   |  page HTML
   v
Chrome extension
   |  snapshot JSON + device token
   v
Cloudflare Worker  /sync
   |-- compare with the last snapshot
   |-- save the new snapshot in KV
   |
   |-- changed?  --> Claude scheduled task --> notification on your phone
   |
   '-- /mcp      <-- Claude asks a question (OAuth sign-in)
```

## The pieces

| Piece | Job | Built in |
| --- | --- | --- |
| Chrome extension | Read Qalam and send a snapshot | Part 2 |
| `/sync` | Check the device token, validate, compare, save | Part 1 |
| Alert sender | Wake the Claude scheduled task with the change | Part 1 |
| Claude scheduled task | Turn the change into a phone notification | Part 1 |
| `/mcp` | Six read-only tools for questions | Parts 4 and 5 |
| OAuth sign-in | Only you can connect | Part 4 |
| Daily check (Cron Trigger) | No-sync warning and fee reminders | Parts 2 and 5 |

## Snapshot

```json
{
  "last_synced": "2027-01-07T10:15:00+05:00",
  "attendance": {
    "status": "ok",
    "data": [{ "course": "EE-326", "attended": 41, "total": 50 }]
  },
  "fees": { "status": "failed", "error": "Invoice table not found" }
}
```

These are example values. Each section has its own status, so one broken page does not hide the others.

## Attendance sums

With A attended and T held so far, and a 75% limit:

Use whole numbers only:

- **No classes yet:** if T is 0, show "no classes yet"
- **Percentage:** A / T x 100
- **At or above 75%:** when 4 x A >= 3 x T
- **Classes you can still miss:** floor(4 x A / 3) - T
- **Classes to attend in a row to recover** (below 75%): 3 x T - 4 x A

Example: 41 out of 50 is 82%, and you can miss 4 more.

The limit is checked against the NUST handbook in Part 0.

## Sending an alert

The server calls the task's own address:

```text
POST https://api.anthropic.com/v1/claude_code/routines/<task id>/fire
Authorization: Bearer <task token>
anthropic-version: 2023-06-01
Content-Type: application/json

{ "text": "EE-326: absent. 41/50, 82%. Can miss 4 more." }
```

Facts from the [official page](https://platform.claude.com/docs/en/api/claude-code/routines-fire), checked in December 2026:

- It is experimental and may change. Recheck before Part 1.
- It needs a paid Claude plan with Claude Code on the web enabled.
- Each task can be started up to 30 times an hour.
- Each run uses Claude subscription usage, like a chat. Check claude.ai/settings/usage after the first week.
- The `anthropic-beta` header is optional.
- The text arrives wrapped in a `<routine-fire-payload>` block. The task prompt must name that block, or Claude treats the text as inert.
- Each successful call starts a new run, so a repeated call means a repeated alert.

So the server puts all changes from one sync into one call. It saves the alert as pending, sends it, then marks it sent. If sending fails, the alert stays pending and the next sync sends it. The server writes to KV only when something changed. If the "sent" write fails after a successful call, that alert can repeat once; this is accepted.

## What limits the speed

1. When the teacher uploads attendance.
2. The wait until the next check, up to 15 minutes in Part 3.
3. The time Claude takes to start and notify. Measure this in Part 1.
