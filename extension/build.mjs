// Builds the extension into dist/, the folder to load in chrome://extensions.
import { build } from "esbuild";
import { cpSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
const common = { bundle: true, target: "chrome120", outdir: "dist", logLevel: "info" };

await build({ ...common, format: "esm", entryPoints: ["src/background.ts", "src/popup.ts", "src/options.ts"] });
// scrape.js runs inside the Qalam tab as a classic script; globalName exposes run() to background.ts.
await build({ ...common, format: "iife", globalName: "qalamBridge", entryPoints: { scrape: "src/inject.ts" } });
cpSync("static", "dist", { recursive: true });
