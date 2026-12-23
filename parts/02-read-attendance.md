# Part 2: Read attendance

**Goal:** press Sync now, and your real attendance reaches the server. About 6 hours.

## Learn first

- CSS selectors
- The parts of a Chrome extension: manifest, background script, popup

## Tasks

- [x] Make clean copies of the attendance pages in `samples/clean/`: remove scripts, hidden inputs, tokens, the `_files` folders, and any name, CMS ID or invoice number
- [x] ~~Compare the pages saved with Qalam 2.0 on and off~~ Not needed: the reader fetches Qalam's own HTML (`docs/decisions.md`)
- [x] Write the attendance selectors in `extension/src/selectors.ts`
- [x] Write the attendance scraper and test it on the clean samples
- [x] Detect the login page and stop with "Please sign in to Qalam"
- [x] Sync now injects one script into a Qalam tab, which fetches the course pages there (changed 23 December 2026, see `docs/decisions.md`)
- [ ] Manifest: permissions `storage` and `scripting` only; host permissions only the Qalam host and the Worker URL
- [ ] Build the popup: last sync time, attendance list, Sync now
- [ ] Add a settings page for the server address and device token. Store them in `chrome.storage.local`, never `sync`, and call `chrome.storage.local.setAccessLevel` with `TRUSTED_CONTEXTS`
- [x] Server: alert once when a section starts failing, and once when it recovers
- [x] Server: a daily Cron Trigger warns once when no sync arrived on a class day (Monday to Friday, Asia/Karachi)
- [ ] Load the extension in Chrome through `chrome://extensions` with Developer mode on
- [ ] Before the first real sync: replace `https://*.workers.dev/*` in `extension/static/manifest.json` and the `.workers.dev` check in `extension/src/server-url.ts` with the exact deployed Worker address

## Tests

| Case | Expect |
| --- | --- |
| Clean sample page | Every number matches |
| Sample with the table removed | Section is `failed` with a clear reason |
| Signed out of Qalam | "Please sign in", nothing sent |
| A cell with N/A, or a missing column | Section is `failed` with a clear reason |
| Settings saved | Token is in `storage.local`, not `storage.sync` |
| A section starts failing, then recovers | One alert naming the section, then one recovery alert |
| No sync on a class day | One "no recent sync" warning |
| Real page | Every course matches Qalam |

## Done when

- [ ] Every test passes
- [ ] After a real change on Qalam, pressing Sync now makes your phone ding
