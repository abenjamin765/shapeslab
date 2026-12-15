// Screenshot a site page: node scripts/page.mjs <path> <out.png> [width=1280] [full=1] [waitMs=2600] [scale=1]
import { chromium } from "playwright";
import { serve } from "./serve.mjs";
const [page_, out, w = "1280", full = "1", wait = "2600", scale = "1"] = process.argv.slice(2);
const { server, url } = await serve();
const b = await chromium.launch({ channel: "chromium" });
const p = await b.newPage({ viewport: { width: +w, height: 860 }, deviceScaleFactor: +scale });
const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
await p.goto(`${url}/${page_}`); await p.waitForTimeout(+wait);
await p.screenshot({ path: out, fullPage: full === "1" });
console.log(errs.length ? errs : "no errors");
await b.close(); server.close();
