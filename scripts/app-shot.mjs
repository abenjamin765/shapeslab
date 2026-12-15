// Screenshot an application page after driving it into a state.
//   node scripts/app-shot.mjs <path> <out.png> [--width 1280] [--height 860] [--scale 2] [--wait 1800] [--motion reduce]
//                             [--do "<js>"]...  [--key "<key>"]...  [--engine chromium|webkit|firefox]
// Each --do is evaluated in the page (awaited) and each --key pressed, in the order given, with --wait ms after each
// step. Prints console errors and failed requests, or "no errors". scripts/page.mjs takes a picture as the page loads;
// an application's interesting moments come after a click, so this one can act first.
import * as pw from "playwright";
import { serve } from "./serve.mjs";

const argv = process.argv.slice(2), [path, out] = argv.filter((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--"));
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const steps = argv.flatMap((a, i) => a === "--do" ? [["do", argv[i + 1]]] : a === "--key" ? [["key", argv[i + 1]]] : []);
const engine = opt("engine", "chromium"), wait = +opt("wait", 1800);
const { server, url } = await serve();
const browser = await pw[engine].launch(engine === "chromium" ? { channel: "chromium" } : {});
const page = await browser.newPage({ viewport: { width: +opt("width", 1280), height: +opt("height", 860) }, deviceScaleFactor: +opt("scale", 2), reducedMotion: opt("motion", "no-preference"), forcedColors: argv.includes("--forced") ? "active" : "none" });   // --forced (last): Windows high contrast
const errs = [];
page.on("pageerror", e => errs.push(e.message));
page.on("console", m => m.type() === "error" && errs.push(m.text()));
page.on("requestfailed", r => errs.push(`failed: ${r.url()}`));
page.on("response", r => r.status() >= 400 && errs.push(`${r.status()}: ${r.url()}`));
await page.goto(`${url}/${path}`);
await page.waitForTimeout(wait);
for (const [kind, v] of steps) {
  if (kind === "do") await page.evaluate(`(async () => { ${v} })()`);
  else await page.keyboard.press(v);
  await page.waitForTimeout(wait);
}
await page.screenshot({ path: out });
console.log(errs.length ? errs : "no errors");
await browser.close(); server.close();
