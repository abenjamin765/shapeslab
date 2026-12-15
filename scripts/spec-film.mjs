// Watch catalog specimens perform: node scripts/spec-film.mjs <out.png> <lucent|tactile> <name>… — one row per
// specimen, five frames from the moment its tile is pointed at.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "./serve.mjs";
const [out, c, ...names] = process.argv.slice(2), times = [250, 700, 1300, 2000, 2900];
const dir = mkdtempSync(join(tmpdir(), "film-")), { server, url } = await serve();
const b = await chromium.launch({ channel: "chromium" }), files = [];
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto(`${url}/${c}/`); await p.waitForTimeout(600);
for (const n of names) {
  const art = p.locator(`.catalog .sh-tile[data-name="${n}"] .sh-art`);
  await art.scrollIntoViewIfNeeded(); await p.waitForTimeout(5200); await p.mouse.move(5, 5); await p.waitForTimeout(100);   // let the first performance finish
  const t0 = Date.now(); await art.hover({ force: true });
  for (const t of times) { await p.waitForTimeout(Math.max(0, t - (Date.now() - t0))); const f = join(dir, `${n}-${t}.png`); await art.screenshot({ path: f }); files.push(f); }
}
await b.close(); server.close();
const k = times.length;
execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...files.flatMap(f => ["-i", f]), "-filter_complex", `${files.map((_, i) => `[${i}]scale=356:267[s${i}]`).join(";")};${files.map((_, i) => `[s${i}]`).join("")}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % k) * 360}_${Math.floor(i / k) * 271}`).join("|")}:fill=gray`, out]);
console.log(out);
