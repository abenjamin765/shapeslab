// Record the home page's collection switch as a video, for launch posts: node scripts/clip.mjs [out-dir=shots/clip]
// Also saves three stills from the middle of the first switch, to check the spread.
import { chromium } from "playwright";
import { serve } from "./serve.mjs";
const out = process.argv[2] ?? "shots/clip";
const { server, url } = await serve();
const b = await chromium.launch({ channel: "chromium" });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, recordVideo: { dir: out, size: { width: 1280, height: 720 } } });
const p = await ctx.newPage();
await p.goto(url + "/"); await p.evaluate(() => localStorage.removeItem("shapes-collection")); await p.reload();
await p.waitForTimeout(3200);
const flip = async (to, stills) => {
  await p.click(`.collection-switch [data-value="${to}"]`);
  if (stills) for (const t of [120, 300, 520]) { await p.waitForTimeout(t === 120 ? 120 : t === 300 ? 180 : 220); await p.screenshot({ path: `${out}/spread-${t}.png` }); }
  await p.waitForTimeout(1500);
};
await flip("tactile", true);
await p.mouse.wheel(0, 900); await p.waitForTimeout(1200);
await flip("lucent"); await p.waitForTimeout(600);
await p.mouse.wheel(0, 1100); await p.waitForTimeout(1200);
await p.mouse.wheel(0, -2000); await p.waitForTimeout(900);
await ctx.close(); await b.close(); server.close();
console.log(`video and stills in ${out}/`);
