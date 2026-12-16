// Forced colours (Windows high contrast) removes fills and shadows. This fails if a checkbox, a surface or a
// selection is left with nothing to draw it: the checkbox and the menu must have an edge, and the Filter's
// selection must have a fill, and the chosen tab's label must stand out from what is behind it (in every
// language). Run in Chromium, which can emulate the setting.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { serve } from "./serve.mjs";

const { server, url } = await serve();
const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
for (const c of ["lucent", "tactile", "graphic"]) {
  const page = await browser.newPage({ forcedColors: "active" });
  const edge = sel => page.evaluate(sel => parseFloat(getComputedStyle(document.querySelector(sel)).borderTopWidth), sel);
  try {
    await page.goto(`${url}/components/checkbox/demo.html?collection=${c}`);
    assert.ok(await edge(".sh-checkbox") >= 1, "a checkbox has an edge");
    await page.goto(`${url}/components/menu/demo.html?collection=${c}`);
    assert.ok(await edge(".sh-menu") >= 1, "a surface has an edge");
    await page.goto(`${url}/components/filter/demo.html?collection=${c}`);
    await page.waitForFunction(() => window.demo);
    const fill = await page.evaluate(() => getComputedStyle(document.querySelector(".sh-segmented-thumb")).backgroundColor);
    assert.ok(!/rgba\(.*, 0\)|transparent/.test(fill), `the selection has a fill (${fill})`);
    await page.goto(`${url}/components/tabs/demo.html?collection=${c}`);
    await page.waitForFunction(() => window.demo);
    await page.waitForTimeout(400);   // let the thumb arrive
    // the middle of the label (clear of the thumb under it in Graphic, and of the tabs' edge): its lightest and
    // darkest pixels must be 3:1 apart
    const label = await page.evaluate(async b64 => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
      const x = cv.getContext("2d"); x.drawImage(img, 0, 0);
      const d = x.getImageData(Math.floor(img.width * .15), Math.floor(img.height * .2), Math.floor(img.width * .7), Math.floor(img.height * .5)).data;
      const lum = i => [d[i], d[i + 1], d[i + 2]].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, k) => s + v * [.2126, .7152, .0722][k], 0);
      let lo = 1, hi = 0;
      for (let i = 0; i < d.length; i += 4) { const l = lum(i); lo = Math.min(lo, l); hi = Math.max(hi, l); }
      return (hi + .05) / (lo + .05);
    }, (await page.locator('.sh-tabs [role="tab"][aria-selected="true"]').screenshot()).toString("base64"));
    assert.ok(label >= 3, `the chosen tab's label can be read (${label.toFixed(2)}:1)`);
    await page.goto(`${url}/components/progress/demo.html?collection=${c}`);
    await page.waitForFunction(() => window.demo);
    const bar = await page.evaluate(() => { const s = getComputedStyle(document.getElementById("upload")); const probe = Object.assign(document.createElement("i"), { style: "color:Highlight" }); document.body.append(probe); const hi = getComputedStyle(probe).color; probe.remove(); return [s.outlineStyle, parseFloat(s.outlineWidth), s.getPropertyValue("--sh-progress-fill").trim() === hi]; });
    assert.ok(bar[0] !== "none" && bar[1] >= 1 && bar[2], `a progress bar has an edge and a Highlight fill (${bar})`);
    await page.goto(`${url}/components/slider/demo.html?collection=${c}`);
    await page.waitForFunction(() => window.demo);
    // the fill is the system highlight, drawn (not the empty track's colour), and an edge sits round the track
    const fillVar = await page.evaluate(() => { const probe = Object.assign(document.createElement("i"), { style: "color:Highlight" }); document.body.append(probe); const hi = getComputedStyle(probe).color; probe.remove(); return [getComputedStyle(document.getElementById("volume")).getPropertyValue("--sh-slider-fill").trim(), hi]; });
    assert.ok(fillVar[0] === "Highlight" || fillVar[0] === fillVar[1], `the slider's fill is the system highlight (${fillVar})`);
    const png = (await page.locator("#volume").screenshot()).toString("base64");
    const px = await page.evaluate(async b64 => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
      const x = cv.getContext("2d"); x.drawImage(img, 0, 0);
      const at = (f, dy = 0) => [...x.getImageData(Math.floor(f * (img.width - 1)), (img.height >> 1) + dy, 1, 1).data.slice(0, 3)].join(",");
      const half = parseFloat(getComputedStyle(document.getElementById("volume")).getPropertyValue("--sh-slider-track-h")) / 2;
      return { fill: at(.2), empty: at(.9), above: at(.9, -half - 4), edge: at(.9, -half - 1) };   // the outline sits just outside the track
    }, png);
    assert.notEqual(px.empty, px.fill, `the fill and the empty track differ (${px.fill} | ${px.empty})`);
    assert.notEqual(px.edge, px.above, `the track has an edge (${px.edge} against ${px.above})`);
    console.log(`  ok   forced colours · ${c}`);
  } catch (e) { failed++; console.log(`  FAIL forced colours · ${c}: ${e.message.split("\n")[0]}`); }
  await page.close();
}
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
