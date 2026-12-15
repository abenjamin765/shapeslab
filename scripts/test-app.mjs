// Run an application's test.mjs in Chromium, WebKit and Firefox, the way scripts/test.mjs runs a component's.
//   node scripts/test-app.mjs <app> [--browsers chromium,webkit,firefox] [--width 1280] [--motion reduce]
// A test is `export default async function ({ page, browser, assert, wait }) {}`; it throws to fail.
// It fails too on any page error, console error or failed request.
// The page says it is ready by setting data-ready on <html> or by defining window.app.
import * as pw from "playwright";
import assert from "node:assert/strict";
import { serve } from "./serve.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : args.splice(i, 2)[1]; };
const browsers = flag("browsers", "chromium,webkit,firefox").split(",");
const width = +flag("width", "1280"), motion = flag("motion", "no-preference");
const [app] = args;
const test = (await import(new URL(`../apps/${app}/test.mjs`, import.meta.url))).default;
const { server, url } = await serve();
const wait = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
for (const b of browsers) {
  const browser = await pw[b].launch(b === "chromium" ? { channel: "chromium" } : {});
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: motion });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  page.on("requestfailed", r => errors.push(`request failed: ${r.url()}`));
  const label = `${app} · ${b}${motion === "reduce" ? " · reduced motion" : ""}`;
  try {
    await page.goto(`${url}/apps/${app}/`);
    await page.waitForFunction(() => document.documentElement.dataset.ready !== undefined || window.app || window.afterglow);
    await wait(400);
    await test({ page, browser: b, assert, wait });
    assert.deepEqual(errors, [], "no page errors");
    console.log(`  ok   ${label}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL ${label}: ${e.message.split("\n").filter(Boolean).slice(0, 5).join(" ")}`);
  }
  await browser.close();
}
server.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
