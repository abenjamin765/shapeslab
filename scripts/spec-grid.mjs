// The whole catalog at once, to judge the specimens as a set: node scripts/spec-grid.mjs <out.png> [width]
// Lucent on the left, Tactile on the right, each holding its still picture (reduced motion).
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "./serve.mjs";
const [out, width = "1280"] = process.argv.slice(2), tall = +width < 600 ? 14000 : 2600;
const dir = mkdtempSync(join(tmpdir(), "grid-")), { server, url } = await serve();
const b = await chromium.launch({ channel: "chromium" }), files = [], errs = [];
for (const c of ["lucent", "tactile"]) {
  const p = await b.newPage({ viewport: { width: +width, height: 5000 }, deviceScaleFactor: +width < 600 ? 2 : 1, reducedMotion: "reduce" });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
  await p.goto(`${url}/${c}/`); await p.waitForTimeout(1500);
  const f = join(dir, `${c}.png`); await p.locator(".catalog").screenshot({ path: f }); files.push(f);
  await p.close();
}
await b.close(); server.close();
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", files[0], "-i", files[1], "-filter_complex", `[0]pad=iw+24:${tall}:0:0:gray[a];[1]pad=iw:${tall}:0:0:gray[b];[a][b]hstack`, out]);
console.log(errs.length ? errs.slice(0, 6) : "no errors", out);
