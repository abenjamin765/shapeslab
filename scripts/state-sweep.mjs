// Every state of every component demo, in both languages, at one width: checked for what a look can miss and
// tiled into contact sheets for the look itself. The checks: script errors, sideways scroll, anything off the right
// edge, text cut without an ellipsis, and (under 500px) a control too small to tap.
//   node scripts/state-sweep.mjs [component ...] [--width 375] [--font bundled] [--motion reduce] [--sheets dir] [--collections lucent,tactile]
// --font bundled puts Inter and Nunito in place of the system fonts, which is what Windows, Android and Linux show
// (on Apple devices the stacks resolve to the system's fonts and the bundled files are never fetched).
import { chromium } from "playwright";
import { readdir, access, mkdir, writeFile } from "node:fs/promises";
import { serve } from "./serve.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : args.splice(i, 2)[1]; };
const width = +flag("width", "375"), font = flag("font", ""), motion = flag("motion", ""), sheets = flag("sheets", ""), collections = flag("collections", "lucent,tactile").split(",");
const dir = new URL("../components/", import.meta.url);
const all = (await readdir(dir, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name);
const wanted = [];
for (const n of args.length ? args : all) if (await access(new URL(`${n}/demo.html`, dir)).then(() => true, () => false)) wanted.push(n);

const { server, url } = await serve();
const browser = await chromium.launch({ channel: "chromium" });
const shots = [];
let bad = 0, count = 0;
for (const name of wanted) for (const c of collections) {
  const page = await browser.newPage({ viewport: { width, height: 760 }, hasTouch: width < 500 });
  const errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("console", m => m.type() === "error" && !/404/.test(m.text()) && errs.push(m.text()));
  const open = async () => {
    await page.goto(`${url}/components/${name}/demo.html?collection=${c}${motion ? `&motion=${motion}` : ""}`);
    await page.waitForFunction(() => window.demo);
    if (font === "bundled") await page.evaluate(async () => {
      const s = document.documentElement.style;
      s.setProperty("--lucent-font", "Inter, sans-serif"); s.setProperty("--tactile-font", "Nunito, sans-serif");
      await Promise.all(["500 16px Inter", "700 16px Inter", "700 16px Nunito", "800 16px Nunito"].map(f => document.fonts.load(f)));
    });
    await page.waitForTimeout(300);
  };
  await open();
  for (const s of await page.evaluate(() => Object.keys(window.demo.states))) {
    errs.length = 0;
    await open();
    await page.evaluate(s => window.demo.states[s](), s).catch(e => errs.push(`state threw: ${e.message.split("\n")[0]}`));
    const found = await page.evaluate(w => {
      const out = [], name = e => `${e.tagName.toLowerCase()}${e.classList[0] ? "." + e.classList[0] : ""}`, words = e => (e.textContent || e.ariaLabel || "").trim().replace(/\s+/g, " ").slice(0, 26);
      if (document.documentElement.scrollWidth > w + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
      const scrolls = e => { for (let a = e; a && a !== document.body; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) return true; };
      for (const e of document.body.querySelectorAll("*")) {
        if (e.closest(".demo-controls, .demo-bar, .sh-sr-only, [role=status], .sh-confetti, svg") || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || !r.height) continue;
        if (r.right > w + 1 && r.left < w && !scrolls(e) && cs.position !== "fixed") out.push(`${name(e)} “${words(e)}” runs off the right edge (${Math.round(r.right)}px)`);
        const own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
        if (!own || r.width < 4) continue;
        if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(cs.overflowX) && cs.textOverflow !== "ellipsis") out.push(`${name(e)} “${words(e)}” is cut at its side with no ellipsis`);
        if (e.scrollHeight > e.clientHeight + 3 && /hidden|clip/.test(cs.overflowY) && !/^\d/.test(cs.webkitLineClamp) && cs.whiteSpace !== "nowrap") out.push(`${name(e)} “${words(e)}” is cut at its foot (${e.scrollHeight} in ${e.clientHeight}px)`);
      }
      if (w < 500) for (const e of document.querySelectorAll("a[href], button, input, select, [role=tab], [role=radio], summary")) {
        const r = e.getBoundingClientRect(); if (!r.width || !e.checkVisibility() || e.closest(".demo-controls, .demo-bar, [inert]")) continue;
        if (getComputedStyle(e).display === "inline" && e.closest("p, li, td, dd, figcaption")) continue;   // links in running text
        const after = getComputedStyle(e, "::after"), before = getComputedStyle(e, "::before");
        if ([after, before].some(p => p.position === "absolute" && p.content !== "none")) continue;   // a hit area stretched past the control's own box
        if (r.height < 24 || r.width < 24) out.push(`${name(e)} “${words(e)}” is ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
      return [...new Set(out)];
    }, width);
    count++;
    const all = [...errs, ...found];
    if (all.length) { bad++; console.log(`${name} · ${c} · ${s}\n  ${all.slice(0, 8).join("\n  ")}${all.length > 8 ? `\n  …and ${all.length - 8} more` : ""}`); }
    if (sheets) shots.push({ label: `${name} · ${c} · ${s}${all.length ? " ⚠" : ""}`, png: (await page.screenshot()).toString("base64") });
  }
  await page.close();
}
if (sheets) {
  await mkdir(sheets, { recursive: true });
  const per = width < 500 ? 6 : 2, sheet = await browser.newPage({ viewport: { width: per * (width + 8) + 8, height: 800 } });
  for (let i = 0; i < shots.length; i += per) {
    await sheet.setContent(`<body style="margin:0;background:#222;color:#ddd;font:12px system-ui;display:flex;gap:8px;padding:8px">${shots.slice(i, i + per).map(f => `<figure style="margin:0;width:${width}px"><img style="width:${width}px;display:block" src="data:image/png;base64,${f.png}"><figcaption style="padding-top:4px">${f.label}</figcaption></figure>`).join("")}`);
    await writeFile(`${sheets}/${String(i / per).padStart(2, "0")}.png`, await sheet.screenshot({ fullPage: true }));
  }
}
await browser.close(); server.close();
console.log(`${count} states at ${width}px${font ? `, ${font} fonts` : ""}${motion ? `, motion ${motion}` : ""}: ${bad ? `${bad} with something to look at` : "clean"}`);
process.exit(bad ? 1 : 0);
