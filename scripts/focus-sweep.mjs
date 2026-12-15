// Focus rings on every surface. For every state of every component demo, in both languages, focus each control
// the keyboard can reach and compare the same pixels before and after: the pixels that changed are the ring, and
// what they replaced is what the ring has to stand out from (WCAG 1.4.11 and 2.4.13: 3:1). Prints every ring that
// is typically under the limit, or under it along more than a quarter of its length, and every control where no
// ring could be found. --shots saves the focused crop of each one printed, to judge by eye. --apps sweeps the
// applications instead, through the scenes in apps/<app>/scenes.mjs.
//   node scripts/focus-sweep.mjs [component ...] [--apps tally,afterglow] [--states a,b] [--width 1100] [--limit 3]
//                                [--collections lucent,tactile] [--json out.json] [--shots dir]
// ponytail: the ring is taken to be the new colour with the most pixels × contrast within 8px of the control. A
// ring that replaces a light rim of the same width reads as weak here though it stands out from the surface.
import { chromium } from "playwright";
import { readdir, access, writeFile, mkdir } from "node:fs/promises";
import { serve } from "./serve.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : args.splice(i, 2)[1]; };
const limit = +flag("limit", "3"), collections = flag("collections", "lucent,tactile").split(","), json = flag("json", ""), shots = flag("shots", "");
const apps = flag("apps", "").split(",").filter(Boolean), only = flag("states", "").split(",").filter(Boolean), width = +flag("width", "1100");
const dir = new URL("../components/", import.meta.url);
const all = (await readdir(dir, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name);
const wanted = [];
for (const n of args.length ? args : apps.length ? [] : all) if (await access(new URL(`${n}/demo.html`, dir)).then(() => true, () => false)) wanted.push(n);

const { server, url } = await serve();
const browser = await chromium.launch({ channel: "chromium" });
const lab = await browser.newPage();   // decodes the two shots and compares them
const compare = (a, b) => lab.evaluate(async ([a, b, limit]) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = "data:image/png;base64," + s; });
  const [x, y] = await Promise.all([load(a), load(b)]);
  const px = img => { const c = new OffscreenCanvas(x.width, x.height).getContext("2d"); c.drawImage(img, 0, 0); return c.getImageData(0, 0, x.width, x.height).data; };
  const p = px(x), q = px(y), buckets = new Map();
  const lum = (r, g, b) => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  let changed = 0;
  for (let i = 0; i < p.length; i += 4) {
    if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) < 40) continue;
    changed++;
    const k = (q[i] >> 4) << 8 | (q[i + 1] >> 4) << 4 | q[i + 2] >> 4;
    (buckets.get(k) ?? buckets.set(k, []).get(k)).push(i);
  }
  if (changed < 60) return { changed };
  const ratio = i => { const a = lum(q[i], q[i + 1], q[i + 2]), b = lum(p[i], p[i + 1], p[i + 2]); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  // a ring is few pixels of high contrast; a face that lights up is many pixels of low contrast
  const scored = [...buckets.values()].filter(b => b.length >= 40).map(b => { const r = b.map(ratio).sort((m, n) => m - n); return { b, r, score: b.length * (r[r.length >> 1] - 1) }; }).sort((m, n) => n.score - m.score)[0];
  if (!scored) return { changed };
  const ring = scored.b, ratios = scored.r;
  const mean = (d, o) => Math.round(ring.reduce((s, i) => s + d[i + o], 0) / ring.length);
  return { changed, share: ring.length / changed, weak: ratios.filter(v => v < limit).length / ratios.length, mid: ratios[ratios.length >> 1],
    ring: [0, 1, 2].map(o => mean(q, o)), under: [0, 1, 2].map(o => mean(p, o)) };
}, [a, b, limit]);

// what gets swept: every component demo through its states, or an application through its scenes
const targets = [];
for (const name of wanted) for (const c of collections) targets.push({ name, c, path: `components/${name}/demo.html?collection=${c}`, ready: () => window.demo,
  states: page => page.evaluate(() => Object.keys(window.demo.states)), enter: (page, s) => page.evaluate(s => window.demo.states[s](), s) });
for (const name of apps) {
  const scenes = (await import(new URL(`../apps/${name}/scenes.mjs`, import.meta.url))).default;
  targets.push({ name, c: "app", path: `apps/${name}/`, ready: () => document.documentElement.dataset.ready !== undefined || window.afterglow,
    states: () => Object.keys(scenes), enter: (page, s) => scenes[s]({ page, width, wait: ms => page.waitForTimeout(ms) }) });
}

const rows = [];
for (const { name, c, path, ready, states: list, enter } of targets) {
  const page = await browser.newPage({ viewport: { width, height: 760 }, deviceScaleFactor: 2 });
  const open = async () => { await page.goto(`${url}/${path}`); await page.waitForFunction(ready); await page.waitForTimeout(300); };
  await open();
  const states = (await list(page)).filter(s => !only.length || only.includes(s));
  const seen = new Set();
  for (const s of states) {
    await open();
    await enter(page, s).catch(e => console.error(`  ${name} · ${s}: ${e.message.split("\n")[0]}`));
    await page.evaluate(() => document.activeElement?.blur?.());
    const count = await page.evaluate(() => {
      const mark = e => [e.tagName, e.className, ...["aria-current", "aria-checked", "aria-selected", "aria-expanded", "aria-pressed", "data-done", "data-variant", "data-state", "disabled"].map(a => e.getAttribute(a) ?? "")].join("|");
      window.__focusables = [...document.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1'])")]
        .filter(e => !e.disabled && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest("[inert], .demo-controls, .demo-bar"))
        .map(e => { let sig = "", n = e; while (n && n !== document.body) { sig += mark(n) + ">"; n = n.parentElement; } return { e, sig }; });
      return window.__focusables.length;
    });
    for (let i = 0; i < count; i++) {
      const info = await page.evaluate(i => {
        const { e, sig } = window.__focusables[i];
        let r = e.getBoundingClientRect();
        if (r.bottom > innerHeight || r.top < 0) { e.scrollIntoView({ block: "center", behavior: "instant" }); r = e.getBoundingClientRect(); }
        if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
        const label = (e.getAttribute("aria-label") || e.textContent || e.id || "").trim().replace(/\s+/g, " ").slice(0, 28);
        return { sig, what: `${e.tagName.toLowerCase()}${e.className ? "." + String(e.className).split(" ")[0] : ""} “${label}”` };
      }, i);
      if (!info || seen.has(info.sig)) continue;
      seen.add(info.sig);
      const clipOf = () => page.evaluate(i => {
        const { e } = window.__focusables[i];
        // the ring may be drawn by the control's ::after over its row, or by an ancestor (a tile outlines itself)
        let host = getComputedStyle(e, "::after").outlineStyle !== "none" ? e.closest(".sh-list-row, .sh-tile, .sh-setting") ?? e.offsetParent ?? e : e;
        if (getComputedStyle(e).outlineStyle === "none") for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).outlineStyle !== "none") { host = n; break; }
        const r = host.getBoundingClientRect(), m = 8;
        const x = Math.max(0, r.left - m), y = Math.max(0, r.top - m);
        return { x, y, width: Math.min(innerWidth, r.right + m) - x, height: Math.min(innerHeight, r.bottom + m) - y };
      }, i);
      const took = await page.evaluate(i => { const { e } = window.__focusables[i]; e.focus({ focusVisible: true, preventScroll: true }); return document.activeElement === e; }, i);
      if (!took) continue;
      await page.waitForTimeout(260);
      const clip = await clipOf();
      if (clip.width < 4 || clip.height < 4) continue;
      const after = (await page.screenshot({ clip })).toString("base64");
      await page.evaluate(() => document.activeElement?.blur?.());
      await page.waitForTimeout(260);
      const before = (await page.screenshot({ clip })).toString("base64");
      rows.push({ name, c, s, ...info, ...(await compare(before, after)), png: shots ? after : undefined });
    }
  }
  await page.close();
  console.error(`  ${name} · ${c}: ${rows.filter(r => r.name === name && r.c === c).length} controls`);
}
await browser.close(); server.close();

const hex = v => "#" + v.map(n => n.toString(16).padStart(2, "0")).join("");
const line = r => `${r.name} · ${r.c} · ${r.s} · ${r.what}: ` + (r.mid ? `${r.mid.toFixed(2)}:1 typically, ${Math.round(r.weak * 100)}% of the ring under ${limit}:1 (ring ${hex(r.ring)} over ${hex(r.under)}, ${r.changed} px changed)` : `no ring found (${r.changed} px changed)`);
const weak = rows.filter(r => r.mid && (r.mid < limit || r.weak > .25)), none = rows.filter(r => !r.mid);
if (shots) { await mkdir(shots, { recursive: true }); for (const [i, r] of [...weak, ...none].entries()) await writeFile(`${shots}/${String(i).padStart(2, "0")}-${r.name}-${r.c}-${r.s}.png`, Buffer.from(r.png, "base64")); }
rows.forEach(r => delete r.png);
console.log(`${rows.length} controls measured in ${targets.length} ${apps.length && !wanted.length ? "applications" : "demos"} at ${width}px`);
console.log(`\nunder ${limit}:1 (${weak.length})`); weak.forEach(r => console.log("  " + line(r)));
console.log(`\nno ring found (${none.length})`); none.forEach(r => console.log("  " + line(r)));
if (json) await writeFile(json, JSON.stringify(rows, null, 1));
process.exit(weak.length || none.length ? 1 : 0);
