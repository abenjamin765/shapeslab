// Run each component's test.mjs against its demo, in every collection and three engines.
//   node scripts/test.mjs [component or engine ...] [--browsers chromium,webkit,firefox] [--collections lucent,tactile,graphic]
// A test is `export default async function ({ page, collection, browser, assert, wait }) {}`; it throws to fail.
import * as pw from "playwright";
import assert from "node:assert/strict";
import { readdir, access } from "node:fs/promises";
import { serve } from "./serve.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : args.splice(i, 2)[1].split(","); };
const browsers = flag("browsers", ["chromium", "webkit", "firefox"]);
const collections = flag("collections", ["lucent", "tactile", "graphic"]);
const dir = new URL("../components/", import.meta.url);
const all = (await readdir(dir, { withFileTypes: true })).filter(d => d.isDirectory() || d.name.endsWith(".test.mjs")).map(d => d.name.replace(".test.mjs", ""));
// a component is a folder (menu/test.mjs against menu/demo.html); an engine is a file with its test beside it (rove.test.mjs against rove.test.html)
const wanted = [];
for (const name of args.length ? args : all)
  for (const [test, at] of [[`${name}/test.mjs`, `${name}/demo.html`], [`${name}.test.mjs`, `${name}.test.html`]])
    if (await access(new URL(test, dir)).then(() => true, () => false)) wanted.push({ name, test, at });

const { server, url } = await serve();
const wait = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const loads = [], stalls = [];
for (const b of browsers) {
  const browser = await pw[b].launch(b === "chromium" ? { channel: "chromium" } : {});
  for (const { name, test: file, at } of wanted) {
    const test = (await import(new URL(file, dir))).default;
    for (const collection of collections) {
      const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      try {
        // one 30 s timeout here was never reproduced (a load takes 0.1-0.6 s); so a load that stalls is tried once more,
        // said aloud, and every load's time goes into the spread printed at the end
        const label = `${name} · ${collection} · ${b}`, t = Date.now();
        try { await page.goto(`${url}/components/${at}?collection=${collection}`, { timeout: 15000 }); }
        catch (e) {
          if (!/Timeout/.test(e.message)) throw e;
          console.log(`  note ${label}: the page did not load in 15 s; loading it once more`); stalls.push(label);
          await page.goto(`${url}/components/${at}?collection=${collection}`, { timeout: 15000 });
        }
        loads.push([Date.now() - t, label]);
        await page.waitForFunction(() => window.demo);
        // how far a disabled control dims in this language (0.45 Lucent, 0.6 Tactile): tests compare against it, never a number
        const dim = await page.evaluate(() => String(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sh-disabled"))));
        await test({ page, collection, browser: b, assert, wait, dim });
        assert.deepEqual(errors, [], "no page errors");
        console.log(`  ok   ${name} · ${collection} · ${b}`);
      } catch (e) {
        failed++;
        console.log(`  FAIL ${name} · ${collection} · ${b}: ${e.message.split("\n")[0]}`);
      }
      await page.close();
    }
  }
  await browser.close();
}
server.close();
loads.sort((a, b) => a[0] - b[0]);
if (loads.length) console.log(`page loads: ${loads.length}, median ${loads[loads.length >> 1][0]} ms, slowest ${loads.at(-1)[0]} ms (${loads.at(-1)[1]})${stalls.length ? `; loaded again after a stall: ${stalls.join(", ")}` : ""}`);
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
