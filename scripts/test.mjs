// Run each component's test.mjs against its demo, in both collections and three engines.
//   node scripts/test.mjs [component or engine ...] [--browsers chromium,webkit,firefox] [--collections lucent,tactile]
// A test is `export default async function ({ page, collection, browser, assert, wait }) {}`; it throws to fail.
import * as pw from "playwright";
import assert from "node:assert/strict";
import { readdir, access } from "node:fs/promises";
import { serve } from "./serve.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(`--${name}`); return i < 0 ? def : args.splice(i, 2)[1].split(","); };
const browsers = flag("browsers", ["chromium", "webkit", "firefox"]);
const collections = flag("collections", ["lucent", "tactile"]);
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
for (const b of browsers) {
  const browser = await pw[b].launch(b === "chromium" ? { channel: "chromium" } : {});
  for (const { name, test: file, at } of wanted) {
    const test = (await import(new URL(file, dir))).default;
    for (const collection of collections) {
      const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      try {
        await page.goto(`${url}/components/${at}?collection=${collection}`);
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
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
