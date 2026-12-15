// Look at a component: every state in its demo, both collections, at 2× in full Chromium (the headless shell
// misdraws backdrop-filter). Optional filmstrip of one state: frames at fixed times, tiled into one image.
//   node scripts/shoot.mjs <component> [--collections lucent,tactile] [--motion reduce] [--forced] [--width 375] [--states a,b] [--film <state>] [--out shots]
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { serve } from "./serve.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : args.splice(i, 2)[1]; };
const collections = flag("collections", "lucent,tactile").split(",");
const motion = flag("motion", "");
const forced = args.includes("--forced") && args.splice(args.indexOf("--forced"), 1).length > 0;   // Windows high contrast
const film = flag("film", "");
const out = flag("out", "shots");
const width = +flag("width", "1100");
const only = flag("states", "");
const name = args[0];
if (!name) { console.error("usage: node scripts/shoot.mjs <component> [--film <state>]"); process.exit(2); }

const { server, url } = await serve();
const browser = await chromium.launch({ channel: "chromium" });
await mkdir(`${out}/${name}`, { recursive: true });
const files = [];
for (const c of collections) {
  const page = await browser.newPage({ viewport: { width, height: 760 }, deviceScaleFactor: 2, forcedColors: forced ? "active" : "none" });
  const open = async () => { await page.goto(`${url}/components/${name}/demo.html?collection=${c}${motion ? `&motion=${motion}` : ""}`); await page.waitForFunction(() => window.demo); await page.waitForTimeout(300); };
  await open();
  const states = await page.evaluate(() => Object.keys(window.demo.states));
  for (const s of film ? [] : only ? only.split(",") : states) {
    await open();
    await page.evaluate(s => window.demo.states[s](), s);
    const f = `${out}/${name}/${c}${motion ? `-${motion}` : ""}${width !== 1100 ? `-${width}` : ""}-${s}.png`;
    await page.screenshot({ path: f }); files.push(f);
  }
  if (film) {
    const frames = [];
    for (const t of [0, 40, 80, 140, 220, 320, 480]) {
      await open();
      await page.evaluate(async ([s, t]) => {
        const done = window.demo.states[s]();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; }
        window.__film = done;
      }, [film, t]);
      frames.push({ t, png: (await page.screenshot({ scale: "css" })).toString("base64") });
    }
    const sheet = await browser.newPage({ viewport: { width: 1600, height: 400 } });
    await sheet.setContent(`<body style="margin:0;background:#222;color:#ddd;font:12px system-ui;display:flex;flex-wrap:wrap;gap:6px;padding:6px">${frames.map(f => `<figure style="margin:0;width:380px"><img style="width:380px;display:block" src="data:image/png;base64,${f.png}"><figcaption>${c} · ${film} · ${f.t}ms</figcaption></figure>`).join("")}</body>`);
    const f = `${out}/${name}/${c}-film-${film}.png`;
    await sheet.screenshot({ path: f, fullPage: true }); files.push(f);
  }
  await page.close();
}
await browser.close(); server.close();
console.log(files.join("\n"));
