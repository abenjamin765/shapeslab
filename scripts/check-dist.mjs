// dist/<c>.css must draw exactly what collections/<c>.css draws: the portfolio page is shot with each and the
// two pictures compared pixel by pixel (reduced motion, so nothing is mid-flight). A channel may differ by 2/255:
// the blur over Lucent's fixed ground rasterises that much differently from one stylesheet to the other. Run by npm test, after the build.
import { chromium } from "playwright"; import { serve } from "./serve.mjs";
const { server, url } = await serve(); const b = await chromium.launch({ channel: "chromium" });
let bad = 0;
for (const c of ["lucent", "tactile", "graphic"]) {
  const p = await b.newPage({ viewport: { width: 1280, height: 2400 }, reducedMotion: "reduce" });
  const shot = async href => {
    await p.goto(`${url}/studio/`); await p.evaluate(h => { document.documentElement.dataset.collection = h.c; document.querySelector("[data-collection-sheet]").href = h.href; }, { c, href });
    await p.waitForLoadState("networkidle"); await p.evaluate(() => document.fonts.ready);
    // settled, not a fixed wait: the swap starts ~30 transitions and the Filter re-places its thumb when layout moves (a
    // late font), and a picture taken mid-way differed by 12/255 once. Shoot until two pictures 300 ms apart agree.
    let last = "", shots = 0;
    for (;;) {
      await p.waitForTimeout(300);
      const now = (await p.screenshot()).toString("base64"); shots++;
      if (now === last) return now;
      if (shots === 10) throw new Error(`${href} never settled: 10 pictures, each different from the one before`);
      last = now;
    }
  };
  const [a, d] = [await shot(`../collections/${c}.css`), await shot(`../dist/${c}.css`)];
  const delta = a === d ? 0 : await p.evaluate(async ([a, d]) => {
    const px = async s => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const cv = new OffscreenCanvas(i.width, i.height), x = cv.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
    const [p, q] = [await px(a), await px(d)]; if (p.length !== q.length) return 255; let m = 0; for (let k = 0; k < p.length; k++) m = Math.max(m, Math.abs(p[k] - q[k])); return m;
  }, [a, d]);
  const same = delta <= 2;
  console.log(`  ${same ? "ok  " : "FAIL"} dist/${c}.css draws the same page as collections/${c}.css${delta ? ` (largest channel difference ${delta}/255)` : ""}`); if (!same) bad++;
  await p.close();
}
await b.close(); server.close();
// The size we print is the size we measured: "about N KB compressed" in each language's docs, and the number the
// home page shows for each language, must be that language's dist/<c>.css gzip size, rounded.
const { gzipSync } = await import("node:zlib"); const { readFileSync } = await import("node:fs");
const gz = Object.fromEntries(["lucent", "tactile", "graphic"].map(c => [c, gzipSync(readFileSync(new URL(`../dist/${c}.css`, import.meta.url)), { level: 9 }).length]));
// The budget for 1.0: 30 KB compressed per language. A piece that would go over ships outside the language's
// stylesheet (as Expanse does), or the budget is talked about; it is not raised here quietly.
const BUDGET = 30 * 1024;
for (const [c, n] of Object.entries(gz)) {
  const ok = n <= BUDGET; console.log(`  ${ok ? "ok  " : "FAIL"} dist/${c}.css is ${(n / 1024).toFixed(1)} KB compressed; the budget is 30 KB`); if (!ok) bad++;
}
const home = readFileSync(new URL("../index.html", import.meta.url), "utf8").match(/<span data-kb ([^>]*)>/)?.[1] ?? "";
for (const [c, n] of Object.entries(gz)) {
  const kb = Math.round(n / 1024);
  for (const [f, said] of [[`${c}/docs/getting-started.md`, readFileSync(new URL(`../${c}/docs/getting-started.md`, import.meta.url), "utf8").match(/about (\d+) KB compressed/)?.[1]],
                           [`index.html (${c})`, home.match(new RegExp(`data-${c}="(\\d+)"`))?.[1]]]) {
    const ok = +said === kb; console.log(`  ${ok ? "ok  " : "FAIL"} ${f} says about ${said} KB compressed; measured ${kb}`); if (!ok) bad++;
  }
}
// Lucent text reads the four ink tokens, never a written white (L1): the kit's skins, and Afterglow, the Lucent
// application. The one pair that may stay literal is white on the danger red, which is measured on its own fill.
const { readdirSync } = await import("node:fs");
const skins = [...readdirSync(new URL("../components/", import.meta.url)).map(n => `components/${n}/lucent.css`), "collections/lucent/tokens.css", "apps/afterglow/app.css", "apps/afterglow/gaps.css"];
for (const f of skins) {
  let css; try { css = readFileSync(new URL(`../${f}`, import.meta.url), "utf8"); } catch { continue; }
  for (const [i, line] of css.split("\n").entries()) {
    if (line.includes("#e3231f")) continue;
    for (const m of line.matchAll(/(?:^|[;{\s])(color|caret-color|--sh-check-color)\s*:\s*([^;}]+)/g)) {
      if (/#fff\b|#ffffff|\bwhite\b|rgba?\(\s*255[\s,]+255[\s,]+255/i.test(m[2])) { bad++; console.log(`  FAIL ${f}:${i + 1} writes ${m[1]}: ${m[2].trim()}; use --ink, --ink-quiet, --on-ground or --on-ground-quiet`); }
    }
  }
}
console.log(`  ${bad ? "    " : "ok  "} Lucent text colours read the ink tokens`);
process.exit(bad ? 1 : 0);
