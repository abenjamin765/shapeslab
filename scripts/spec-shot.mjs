// Look at catalog specimens up close: node scripts/spec-shot.mjs <out.png> <name>… — each named tile's picture at 2×,
// Lucent on the top row and Tactile below, after its performance has settled. Add --mid to catch them mid-performance, or --still for the picture they hold under reduced motion.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "./serve.mjs";
const args = process.argv.slice(2), mid = args.includes("--mid"), still = args.includes("--still"), [out, ...names] = args.filter(a => !a.startsWith("--"));
const dir = mkdtempSync(join(tmpdir(), "spec-")), { server, url } = await serve();
const b = await chromium.launch({ channel: "chromium" });
const errs = [], files = [];
for (const c of ["lucent", "tactile"]) {
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, reducedMotion: still ? "reduce" : "no-preference" });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
  await p.goto(`${url}/${c}/`); await p.waitForTimeout(600);
  for (const n of names) {
    const art = p.locator(`.catalog .sh-tile[data-name="${n}"] .sh-art`);
    await art.scrollIntoViewIfNeeded(); await p.waitForTimeout(mid ? 1150 : 3600);
    const f = join(dir, `${c}-${n}.png`); await art.screenshot({ path: f }); files.push(f);
  }
  await p.close();
}
await b.close(); server.close();
const n = names.length;
execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...files.flatMap(f => ["-i", f]), "-filter_complex", `${files.map((_, i) => `[${i}]scale=712:534[s${i}]`).join(";")};${files.map((_, i) => `[s${i}]`).join("")}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % n) * 720}_${Math.floor(i / n) * 542}`).join("|")}:fill=gray`, out]);
console.log(errs.length ? errs.slice(0, 6) : "no errors", out);
