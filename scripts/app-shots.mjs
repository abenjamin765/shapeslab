// Look at an application in use: drive it into each scene and screenshot it at 2×.
//   node scripts/app-shots.mjs <app> [scene ...] [--width 1280] [--motion reduce] [--sheet tactile|lucent] [--out shots]
// Scenes live in apps/<app>/scenes.mjs: export default { name: async ({ page, wait }) => clip | undefined }.
// A scene may return a clip rectangle ({x, y, width, height}) to save only that part of the window.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { serve } from "./serve.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : args.splice(i, 2)[1]; };
const width = +flag("width", "1280"), height = +flag("height", width < 600 ? "812" : "860");
const motion = flag("motion", ""), sheet = flag("sheet", ""), out = flag("out", "shots"), scale = +flag("scale", "2");
const [app, ...wanted] = args;
const scenes = (await import(new URL(`../apps/${app}/scenes.mjs`, import.meta.url))).default;
await mkdir(out, { recursive: true });
const { server, url } = await serve();
const browser = await chromium.launch({ channel: "chromium" });
const wait = ms => new Promise(r => setTimeout(r, ms));
for (const name of wanted.length ? wanted : Object.keys(scenes)) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  page.on("requestfailed", r => errors.push(`failed: ${r.url()}`));
  await page.goto(`${url}/apps/${app}/`);
  if (motion) await page.evaluate(m => (document.documentElement.dataset.motion = m), motion);
  if (sheet) await page.evaluate(s => { const l = document.querySelector('link[href$="lucent.css"], link[href$="tactile.css"]'); l.href = l.href.replace(/(lucent|tactile)\.css/, `${s}.css`); }, sheet);
  await page.waitForFunction(() => document.documentElement.dataset.ready !== undefined || window.afterglow);
  await wait(900);
  const clip = await scenes[name]({ page, wait, width });
  const file = `${out}/${app}-${name}-${width}${motion ? `-${motion}` : ""}${sheet ? `-${sheet}` : ""}.png`;
  await page.screenshot({ path: file, ...(clip === "full" ? { fullPage: true } : clip ? { clip } : {}) });
  console.log(`${file}${errors.length ? `  ERRORS: ${errors.join(" | ")}` : ""}`);
  await page.close();
}
await browser.close();
server.close();
