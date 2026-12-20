// Every site page at phone and desktop width: no errors, no sideways scroll, nothing clipped off the right edge,
// no control too small to tap. node scripts/check-pages.mjs [--shots]
import { chromium } from "playwright";
import { readdirSync, mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
const docs = c => readdirSync(`${c}/docs`).filter(f => f.endsWith(".html")).map(f => `${c}/docs/${f}`);
const pages = ["index.html", "lucent/index.html", "tactile/index.html", "studio/index.html", "lab/index.html", "apps/afterglow/index.html", "apps/tally/index.html", "graphic/index.html", ...docs("lucent"), ...docs("tactile"), ...docs("graphic"), "jellybean/index.html", ...docs("jellybean")];
const shots = process.argv.includes("--shots");
if (shots) mkdirSync("shots/pages", { recursive: true });
const { server, url } = await serve();
const b = await chromium.launch({ channel: "chromium" });
let bad = 0;
for (const width of [375, 1280]) {
  const p = await b.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: shots ? 2 : 1, hasTouch: width < 500 });
  const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
  for (const path of pages) {
    errs.length = 0;
    await p.goto(`${url}/${path}`); await p.waitForTimeout(shots ? 1500 : 300);
    const found = await p.evaluate(w => {
      const out = [], name = e => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.classList[0] ? "." + e.classList[0] : ""}`;
      if (document.documentElement.scrollWidth > w + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
      const scrolls = e => { for (let a = e; a && a !== document.body; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) return true; };
      for (const e of document.querySelectorAll("main *, header *, footer *")) {
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (r.right > w + 1 && r.left < w && !scrolls(e) && getComputedStyle(e).position !== "fixed") out.push(`${name(e)} runs off the right edge (${Math.round(r.right)}px)`);
      }
      if (w < 500) for (const e of document.querySelectorAll("a[href], button, input, select, [role=tab], summary")) {
        const r = e.getBoundingClientRect(); if (!r.width || !e.checkVisibility()) continue;
        if (e.closest("[inert]")) continue; // not a target: an inert specimen can't be pressed or focused
        if (getComputedStyle(e).display === "inline" && e.closest("p, li, td, dd, figcaption")) continue; // links in running text
        if (getComputedStyle(e, "::after").position === "absolute" && getComputedStyle(e).position === "static") continue; // hit area stretched over its card (.sh-tile-open)
        if (r.height < 24 || r.width < 24) out.push(`${name(e)} "${(e.textContent || e.ariaLabel || "").trim().slice(0, 24)}" is ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
      return [...new Set(out)];
    }, width);
    const all = [...errs, ...found];
    if (all.length) { bad++; console.log(`\n${path} @${width}\n  ${all.slice(0, 12).join("\n  ")}${all.length > 12 ? `\n  …and ${all.length - 12} more` : ""}`); }
    if (shots) await p.screenshot({ path: `shots/pages/${path.replace(/\//g, "-").replace(".html", "")}-${width}.png`, fullPage: true });
  }
  await p.close();
}
// The catalogue shows the components themselves: every tile's picture is an inert specimen built from the kit's own
// classes, and pointing at a tile (which performs it) neither moves focus nor writes to a live region.
{
  const p = await b.newPage({ viewport: { width: 1280, height: 5000 } });
  for (const path of ["index.html", "lucent/index.html", "tactile/index.html"]) {
    await p.goto(`${url}/${path}`); await p.waitForTimeout(2500);
    const specimens = await p.evaluate(() => [...document.querySelectorAll(".catalog .sh-tile")].filter(t => { const s = t.querySelector(".spec"); return s?.inert && s.querySelector('[class^="sh-"]'); }).length);
    const tiles = await p.locator(".catalog .sh-tile").count();
    await p.locator(".catalog .sh-tile").nth(8).hover(); await p.waitForTimeout(1500);
    const after = await p.evaluate(() => ({ focus: document.activeElement === document.body, said: [...document.querySelectorAll('[role="status"]')].map(e => e.textContent).join("") }));
    // Filtering hides tiles; the specimens' scale must not come from a hidden one (it read 0 and drew them blank)
    await p.getByRole("radio", { name: "Navigation" }).click(); await p.waitForTimeout(800);
    const blank = await p.$$eval(".catalog .sh-tile:not([hidden]) .spec", s => s.filter(e => e.getBoundingClientRect().width < 10).length);
    await p.getByRole("radio", { name: "All" }).click();
    const found = [...(specimens < tiles ? [`${tiles} tiles but ${specimens} show a component`] : []), ...(blank ? [`${blank} specimens drawn blank after filtering`] : []), ...(after.focus ? [] : ["hovering a tile moved focus"]), ...(after.said ? [`hovering a tile announced "${after.said}"`] : [])];
    if (found.length) { bad++; console.log(`\n${path} catalogue\n  ${found.join("\n  ")}`); }
  }
  await p.close();
}
await b.close(); server.close();
console.log(bad ? `\n${bad} page views with problems` : `${pages.length} pages at 375 and 1280: clean`);
process.exit(bad ? 1 : 0);
