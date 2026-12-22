# Part 7: Cloud reader (optional)

**Goal:** alerts keep working with your laptop off. About 8 hours.

## Do not start until

- [ ] NUST has approved a cloud login in writing, recorded in `docs/nust-permission.md`
- [ ] You accept that your Qalam login will be stored on a server
- [ ] Qalam's login has no CAPTCHA or one-time code
- [ ] The login and attendance pages work with plain HTTP requests, with no JavaScript needed. Check this on the saved login page in `samples/clean/`. If not, Part 7 needs a new design and a new estimate.

If any of these is missing, stay with the laptop. Ask NUST about an official API or email alerts instead.

## What changes

Only the part that reads Qalam moves. `/sync`, the ding and the Claude tools stay the same.

## Tasks

- [ ] Update the rules in `CLAUDE.md` and `docs/security.md`
- [ ] Enter the Qalam login yourself, directly as a server secret. Never put it in chat or code.
- [ ] Run the check on a timer at the approved frequency
- [ ] Reuse one session instead of signing in every time
- [ ] Stop after one failed login and send an alert, so the account is not locked
- [ ] Turn off the laptop timer, so only one reader runs

## Done when

- [ ] A real attendance change dings your phone with the laptop shut down
- [ ] Deleting the secret stops all access to Qalam
