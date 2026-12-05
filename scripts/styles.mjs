// styles.css ist die Kopie der Kit-Konstante NEUROVIM_CSS (das Kit injiziert kein CSS). Nach jedem Neu-Vendoring: `npm run styles`; test/wiring.test.ts wird rot, wenn die Kopie driftet.
// Bauart wie lingotuner/scripts/styles.mjs.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";

const kit = JSON.parse(readFileSync("src/vendor/kit-app/VENDOR.json", "utf8"));
const out = await build({
  stdin: { contents: 'export { NEUROVIM_CSS } from "./src/vendor/kit-app/neurovim/styles";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
});
const { NEUROVIM_CSS } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
const head = `/* NeuroVim — styles. Kopie der Kit-Konstante NEUROVIM_CSS (obsidian-kit ${kit.version}, src/apps/neurovim/styles.ts); nicht hier ändern, sondern im Kit, dann \`npm run styles\`. */\n`;
writeFileSync("styles.css", head + NEUROVIM_CSS);
console.log(`styles.css: ${NEUROVIM_CSS.length} Zeichen aus obsidian-kit ${kit.version}`);
