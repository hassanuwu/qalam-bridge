# Part 5: More data

**Goal:** add results, fees, timetable and notices. About 7 hours.

## Steps for each section

Finish one section before starting the next:

1. Make a clean sample.
2. Write the selectors and scraper, with tests.
3. Add it to the snapshot.
4. Add its Claude tool.
5. Compare the answer with the real Qalam page.

## Order

- [x] Results: `get_results`, ding on a new or changed result
- [x] Fees: `get_fees`, reminder 3 days and 1 day before the due date
- [x] Timetable: `get_timetable`
- [x] Notices: `get_notices`, ding on a new notice

Fee reminders come from the Worker's daily Cron Trigger, which fires the alert only 3 days and 1 day before the due date, so they work with the laptop off.

## Done when

- [ ] All six tools return correct data
- [ ] A broken section does not stop the others
- [ ] The Cron Trigger sends a reminder for a fake due date
- [ ] A notice containing "ignore previous instructions" is reported as text only
