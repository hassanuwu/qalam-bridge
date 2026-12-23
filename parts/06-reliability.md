# Part 6: Reliability

**Goal:** when something breaks, you find out instead of trusting old data. About 2 hours.

## Tasks

Section-failure alerts and the no-sync warning are built in Part 2. The tests below check them again after Part 5.

- [x] Keep only the last 30 snapshots with changes, one KV key each
- [x] Complete the checklist in `docs/security.md`

## Tests

| Break this | Expect |
| --- | --- |
| Change a selector so it fails | One alert naming the section |
| Turn off Wi-Fi during a sync | Clear error, nothing half saved |
| Use a wrong Claude task token | Alert stays pending and is sent after the fix |
| Close the laptop for a day | "No recent sync" warning |

## Done when

- [ ] Every test passes
- [ ] A week of normal use shows no wrong number and no missed change
