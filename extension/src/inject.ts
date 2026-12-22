// Bundled on its own as scrape.js and injected into the Qalam tab by background.ts.
// The bundle ends with `qalamBridge.run();` (see build.mjs), so injecting it returns run()'s result.
import { scrapeAttendance } from "./scrape.ts";

export function run() {
  return scrapeAttendance(document);
}
