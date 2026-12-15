// dist/<c>.css must draw exactly what collections/<c>.css draws: the portfolio page is shot with each and the
// two pictures compared byte for byte (reduced motion, so nothing is mid-flight). Run by npm test, after the build.
import { chromium } from "playwright"; import { serve } from "./serve.mjs";
const { server, url } = await serve(); const b = await chromium.launch({ channel: "chromium" });
let bad = 0;
for (const c of ["lucent", "tactile"]) {
  const p = await b.newPage({ viewport: { width: 1280, height: 2400 }, reducedMotion: "reduce" });
  const shot = async href => {
    await p.goto(`${url}/studio/`); await p.evaluate(h => { document.documentElement.dataset.collection = h.c; document.querySelector("[data-collection-sheet]").href = h.href; }, { c, href });
    await p.waitForLoadState("networkidle"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    return (await p.screenshot()).toString("base64");
  };
  const same = (await shot(`../collections/${c}.css`)) === (await shot(`../dist/${c}.css`));
  console.log(`  ${same ? "ok  " : "FAIL"} dist/${c}.css draws the same page as collections/${c}.css`); if (!same) bad++;
  await p.close();
}
await b.close(); server.close();
// The size we print is the size we measured: "about N KB compressed" in the docs and on the home page must be
// the larger stylesheet's gzip size, rounded.
const { gzipSync } = await import("node:zlib"); const { readFileSync } = await import("node:fs");
const gz = Object.fromEntries(["lucent", "tactile"].map(c => [c, gzipSync(readFileSync(new URL(`../dist/${c}.css`, import.meta.url)), { level: 9 }).length]));
const kb = Math.round(Math.max(...Object.values(gz)) / 1024);
// The budget for 1.0: 30 KB compressed per language. A piece that would go over ships outside the language's
// stylesheet (as Swivel and Expanse do), or the budget is talked about; it is not raised here quietly.
const BUDGET = 30 * 1024;
for (const [c, n] of Object.entries(gz)) {
  const ok = n <= BUDGET; console.log(`  ${ok ? "ok  " : "FAIL"} dist/${c}.css is ${(n / 1024).toFixed(1)} KB compressed; the budget is 30 KB`); if (!ok) bad++;
}
for (const f of ["docs/getting-started.md", "index.html"]) {
  const said = readFileSync(new URL(`../${f}`, import.meta.url), "utf8").match(/about (\d+) KB compressed/)?.[1];
  const ok = +said === kb; console.log(`  ${ok ? "ok  " : "FAIL"} ${f} says about ${said} KB compressed; measured ${kb}`); if (!ok) bad++;
}
// Lucent text reads the four ink tokens, never a written white (L1). The one pair that may stay literal is white on
// the danger red, which is measured on its own fill.
const { readdirSync } = await import("node:fs");
const skins = [...readdirSync(new URL("../components/", import.meta.url)).map(n => `components/${n}/lucent.css`), "collections/lucent/tokens.css"];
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
