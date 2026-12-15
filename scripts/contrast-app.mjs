// Contrast of text over a rendered backdrop on an application page (scripts/contrast.mjs does the same for a
// component's demo). Drive the page into a state with --do steps, then for every visible match of each selector:
// hide its ink, sample what is drawn behind it on a 12 × 6 grid, and ask Shapes Color Lab for the lowest ratio.
//   node scripts/contrast-app.mjs <path> "<selector>[, …]" [--width 1280] [--do "<js>"]... [--wait 1800] [--max 6]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { serve } from "./serve.mjs";

const argv = process.argv.slice(2), [path, selector] = argv.filter((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--"));
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const steps = argv.flatMap((a, i) => a === "--do" ? [argv[i + 1]] : []);
const lab = `${process.env.HOME}/Sites/shapes/packages/color-lab/dist/cli.js`, wait = +opt("wait", 1800), max = +opt("max", 6);
const { server, url } = await serve();
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ viewport: { width: +opt("width", 1280), height: 860 }, deviceScaleFactor: 2 });
await page.goto(`${url}/${path}`);
await page.waitForTimeout(wait);
for (const s of steps) { await page.evaluate(`(async () => { ${s} })()`); await page.waitForTimeout(wait); }
let worst = Infinity;
for (const sel of selector.split(/,\s*(?![^()]*\))/)) {
  let n = 0;
  for (const el of await page.locator(sel).all()) {
    if (n >= max || !(await el.isVisible())) continue;
    const box = await el.boundingBox();
    if (!box || box.y + box.height > 860 || box.y < 0) continue;      // only what is on screen
    n++;
    const ink = await el.evaluate(e => { const s = getComputedStyle(e); const color = s.color; e.style.setProperty("color", "transparent", "important"); e.style.setProperty("transition", "none", "important"); return { color, text: e.textContent.trim().slice(0, 26) }; });
    await page.waitForTimeout(80);
    const png = (await page.screenshot({ clip: box })).toString("base64");
    await el.evaluate(e => e.style.removeProperty("color"));
    const samples = await page.evaluate(async b64 => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const cv = new OffscreenCanvas(img.width, img.height), g = cv.getContext("2d"); g.drawImage(img, 0, 0);
      const out = [];
      for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) { const d = g.getImageData(Math.floor((x + .5) / 12 * img.width), Math.floor((y + .5) / 6 * img.height), 1, 1).data; out.push([d[0], d[1], d[2]]); }
      return out;
    }, png);
    const lum = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
    samples.sort((a, b) => lum(a) - lum(b));
    const hex = p => "#" + p.map(v => v.toString(16).padStart(2, "0")).join("");
    const ratio = bg => +JSON.parse(execFileSync("node", [lab, "measure", "--fg", ink.color, "--bg", hex(bg), "--json"], { encoding: "utf8" })).result.samples[0].contrast;
    const low = Math.min(ratio(samples[0]), ratio(samples.at(-1)));
    worst = Math.min(worst, low);
    console.log(`${low < 4.5 ? "LOW " : "    "}${low.toFixed(2)}:1  ${sel} "${ink.text}" · ink ${ink.color} · behind ${hex(samples[0])}–${hex(samples.at(-1))}`);
  }
}
console.log(`lowest ${worst.toFixed(2)}:1`);
await browser.close(); server.close();
