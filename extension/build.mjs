// Builds the extension into dist/, the folder to load in chrome://extensions.
import { build } from "esbuild";
import { cpSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
const common = { bundle: true, target: "chrome120", outdir: "dist", logLevel: "info" };

await build({ ...common, format: "esm", entryPoints: ["src/background.ts", "src/popup.ts", "src/options.ts"] });
// scrape.js runs inside the Qalam tab as a classic script. Its last statement is run(), so the value it
// returns becomes the result of the single executeScript call in background.ts.
await build({
  ...common,
  format: "iife",
  globalName: "qalamBridge",
  entryPoints: { scrape: "src/inject.ts" },
  footer: { js: "qalamBridge.run();" },
});
cpSync("static", "dist", { recursive: true });
