// Bundled on its own as scrape.js and injected into the Qalam tab by background.ts.
// The bundle defines a global `qalamBridge`; a second injected call runs `qalamBridge.run()` and returns its result.
import { scrapeAttendance } from "./scrape.ts";

export function run() {
  return scrapeAttendance(document);
}
