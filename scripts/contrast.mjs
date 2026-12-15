// Contrast of text over a rendered backdrop (glass, art, a blur), where the background is not one colour.
//   node scripts/contrast.mjs <component> <state> <selector> [lucent|tactile] [--width 375] [--bright]
// --bright lays the brightest art (a6, the lit orange and cream one) behind the whole page first, so a component
// is measured over the worst art as well as its own demo. A selector ending in ::placeholder measures the
// placeholder of the matched inputs (an example is set on any that have none).
// Opens the component's demo in that state, hides the text's own ink, samples what is drawn behind it on a
// 12 × 6 grid, and asks Shapes Color Lab for the ratio against the lightest and darkest samples (the worst
// case is one of the two). Prints the text colour, the samples and the lowest ratio. Opacity on the element or
// above it (a disabled control) is counted: the ink is measured as thin as it is drawn. ponytail: right only when
// the dimmed element has no fill of its own (a label, a title); a dimmed button's fill is dimmed too, so measure
// 0.45·ink + 0.55·page against the shot by hand.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { serve } from "./serve.mjs";

const argv = process.argv.slice(2), bright = argv.includes("--bright") && !!argv.splice(argv.indexOf("--bright"), 1), wi = argv.indexOf("--width"), width = wi < 0 ? 1100 : +argv.splice(wi, 2)[1];
const [name, state, selector, c = "lucent"] = argv;
if (!selector) { console.error("usage: node scripts/contrast.mjs <component> <state> <selector> [collection]"); process.exit(2); }
const lab = `${process.env.HOME}/Sites/shapes/packages/color-lab/dist/cli.js`;
const { server, url } = await serve();
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ viewport: { width, height: 760 }, deviceScaleFactor: 2 });
await page.goto(`${url}/components/${name}/demo.html?collection=${c}`);
await page.waitForFunction(() => window.demo);
await page.evaluate(s => window.demo.states[s](), state);
if (bright) await page.evaluate(() => { const a = document.createElement("div"); a.className = "sh-art sh-art-6"; a.style.cssText = "position:fixed;inset:0;z-index:-1;aspect-ratio:auto;height:100%;border-radius:0;outline:0"; document.body.prepend(a); });
await page.waitForTimeout(900);
const ph = selector.endsWith("::placeholder"), sel = ph ? selector.slice(0, -13) : selector;
if (ph) await page.addStyleTag({ content: "[data-ph-hide]::placeholder{color:transparent!important}" });
if (ph) await page.evaluate(s => document.querySelectorAll(s).forEach(e => { if (!e.placeholder) e.placeholder = "Example"; }), sel);
for (const el of await page.locator(sel).all()) {
  if (!(await el.isVisible())) continue;
  const ink = await el.evaluate((e, ph) => { const s = getComputedStyle(e, ph ? "::placeholder" : null), color = s.color; let o = ph ? +s.opacity : 1; for (let n = e; n; n = n.parentElement) o *= +getComputedStyle(n).opacity;   /* a dimmed ancestor dims the ink too */ e.style.setProperty("color", "transparent", "important"); e.style.setProperty("transition", "none", "important"); if (ph) e.setAttribute("data-ph-hide", ""); return { color, opacity: o, text: (ph ? e.placeholder : e.textContent).trim().slice(0, 28) }; }, ph);
  await page.waitForTimeout(120);
  const png = (await el.screenshot()).toString("base64");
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
  // a dimmed element's ink is thinner by its opacity: the shot behind it already holds its dimmed background
  const [r, g, b, alpha = 1] = ink.color.match(/[\d.]+/g).map(Number), fg = ink.opacity < 1 ? `rgba(${r}, ${g}, ${b}, ${alpha * ink.opacity})` : ink.color;
  const ratio = bg => +JSON.parse(execFileSync("node", [lab, "measure", "--fg", fg, "--bg", hex(bg), "--json"], { encoding: "utf8" })).result.samples[0].contrast;
  const dark = ratio(samples[0]), light = ratio(samples.at(-1));
  console.log(`${c} · ${name}/${state}${bright ? "+a6" : ""} · "${ink.text}" · ink ${ink.color}${ink.opacity < 1 ? ` (at opacity ${+ink.opacity.toFixed(3)})` : ""} · behind it ${hex(samples[0])} to ${hex(samples.at(-1))} · lowest ${Math.min(dark, light).toFixed(2)}:1`);
}
await browser.close(); server.close();
