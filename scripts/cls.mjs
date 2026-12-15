// Layout shift and load weight of a page: node scripts/cls.mjs <path> [--width N]
import { chromium } from "playwright";
import { serve } from "./serve.mjs";
const a = process.argv.slice(2), path = a[0] || "index.html", width = +(a[a.indexOf("--width") + 1] || 1280) || 1280;
const { server, url } = await serve();
const b = await chromium.launch({ channel: "chromium" });
const p = await b.newPage({ viewport: { width, height: 800 } });
await p.addInitScript(() => { window.__cls = 0; window.__shifts = []; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push([e.value.toFixed(4), ...e.sources.map(s => s.node?.className || s.node?.nodeName)]); } }).observe({ type: "layout-shift", buffered: true }); });
import { gzipSync } from "node:zlib";
// "sent" is what a server that compresses text would send: text gzipped, pictures and fonts as they are
let bytes = 0, reqs = 0, sent = 0; const kinds = {};
p.on("response", async r => { reqs++; try {
  const body = await r.body(), type = r.headers()["content-type"] || "", text = /text|javascript|json|svg|xml/.test(type);
  const n = text ? gzipSync(body, { level: 9 }).length : body.length, kind = /html/.test(type) ? "html" : /css/.test(type) ? "css" : /javascript/.test(type) ? "js" : /font|woff/.test(type) || /\.woff2?$/.test(r.url()) ? "font" : /image/.test(type) ? "image" : "other";
  bytes += body.length; sent += n; kinds[kind] = (kinds[kind] || 0) + n;
} catch {} });
await p.goto(`${url}/${path}`); await p.waitForTimeout(4000);
const r = await p.evaluate(() => ({ cls: window.__cls, shifts: window.__shifts, lcp: performance.getEntriesByType("largest-contentful-paint").at(-1)?.startTime }));
console.log(`${path} @${width}: CLS ${r.cls.toFixed(4)} · ${reqs} requests · ${(bytes / 1024).toFixed(0)} KB uncompressed · ${(sent / 1024).toFixed(0)} KB sent (${Object.entries(kinds).map(([k, v]) => `${k} ${(v / 1024).toFixed(0)}`).join(", ")})`); for (const s of r.shifts) console.log("  shift", s.join(" · "));
await b.close(); server.close();
