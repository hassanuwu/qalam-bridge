# Part 3: Automatic checks

**Goal:** the laptop checks Qalam by itself during class hours. About 2 hours.

**Blocked until `docs/nust-permission.md` records written approval.** Use the frequency NUST allows, even if it is slower than 15 minutes.

## Tasks

- [ ] Add a `chrome.alarms` timer, every 15 minutes or as approved (adds the `alarms` permission)
- [ ] Run only Monday to Friday, 08:00 to 19:00 Asia/Karachi, set as constants in one file
- [ ] Load the attendance page once per check, in a background tab, then close it
- [ ] When signed out, stop checking and send one "Please sign in to Qalam" alert
- [ ] Start checking again after the next successful Sync now

## Laptop settings

- Plugged in, online, Chrome open
- Sleep turned off while plugged in
- Lid set to "Do nothing" if you close it, kept somewhere with airflow

## Tests

| Case | Expect |
| --- | --- |
| Teacher updates attendance | Ding after the next check |
| Outside the set hours | No requests to Qalam |
| Signed out | One alert, not one every 15 minutes |
| Laptop wakes from sleep | One check, then the normal timing |

## Done when

- [ ] It runs for three class days. Each evening, compare one course on Qalam with the last alert: no missed change and no false ding.
