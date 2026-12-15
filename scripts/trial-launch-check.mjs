// Drives a launch page an agent built in a trial (sign-up dialog, tabs, pricing choice, FAQ, mobile menu) and
// prints what worked. Selectors are the kit's own classes and roles, so it works on any agent's page.
//   node scripts/trial-launch-check.mjs <folder-of-run-folders> <out-folder> <run> [<run>…]
import { chromium } from "playwright";
import { createServer } from "node:http"; import { readFile, copyFile, mkdir } from "node:fs/promises"; import { join, extname, normalize } from "node:path";
const [T, OUT, ...runs] = process.argv.slice(2);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
for (const r of runs) {
  const dir = join(T, r);
  const server = createServer(async (q, s) => { let p = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)); if (p.endsWith("/")) p += "index.html"; try { const b = await readFile(join(dir, p)); s.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }); s.end(b); } catch { s.writeHead(404); s.end(); } });
  await new Promise(k => server.listen(0, "127.0.0.1", k));
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const problems = []; const out = { r, problems };
  page.on("pageerror", e => problems.push(String(e)));
  page.on("response", x => x.status() >= 400 && !x.url().endsWith("favicon.ico") && problems.push(`${x.status()} ${new URL(x.url()).pathname}`));
  const step = async (name, fn) => { try { out[name] = await fn(); } catch (e) { out[name] = "FAILED: " + String(e).split("\n")[0].slice(0, 140); } };
  const shot = name => page.screenshot({ path: `${OUT}/${r}${name}.png` });
  const dialogShown = () => page.evaluate(() => { const d = document.querySelector("dialog[open]:not(.sh-drawer)"); if (!d) return false; const b = d.getBoundingClientRect(); return b.width > 50 && getComputedStyle(d).opacity > .9 && !d.hasAttribute("data-closing"); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForTimeout(600);
  out.cards = await page.locator(".sh-card").count();
  out.ownStyleRules = await page.evaluate(() => [...document.querySelectorAll("style")].reduce((n, s) => n + (s.sheet?.cssRules.length ?? 0), 0));
  await page.setViewportSize({ width: 1280, height: Math.min(8000, await page.evaluate(() => document.documentElement.scrollHeight)) }); await page.waitForTimeout(300);
  await shot("");
  await page.setViewportSize({ width: 1280, height: 900 });
  await step("tabs", async () => { const tabs = page.locator('[role="tab"]'); const n = await tabs.count(); await tabs.nth(1).click(); await page.waitForTimeout(700); return { n, selected: await tabs.nth(1).getAttribute("aria-selected"), panelsVisible: await page.locator('[role="tabpanel"]:visible').count() }; });
  await step("pricing", async () => { const before = await page.locator("main").innerText(); const radio = page.locator('.sh-segmented [role="radio"][aria-checked="false"]').first(); const how = (await radio.count()) ? "segmented" : "switch"; await (how === "segmented" ? radio : page.locator(".sh-switch").first()).click(); await page.waitForTimeout(600); return { how, changed: before !== await page.locator("main").innerText() }; });
  await step("faq", async () => { const d = page.locator(".sh-accordion details").first(); await d.locator("summary").click(); await page.waitForTimeout(700); return await d.evaluate(e => e.open); });
  await step("dialogOpen", async () => { await page.evaluate(() => scrollTo(0, 0)); await page.locator(".sh-hero button, .sh-hero a.sh-button").first().click(); await page.waitForTimeout(900); await shot("-dialog"); return await dialogShown(); });
  const submit = () => page.locator('dialog[open] button[type="submit"], dialog[open] button[data-primary]').first();
  await step("emptySubmit", async () => { await submit().click({ timeout: 4000 }); await page.waitForTimeout(800); await shot("-dialog-empty"); return { stillShown: await dialogShown(), messages: (await page.locator("dialog[open] .sh-field-message, dialog[open] [role=alert]").allTextContents()).map(t => t.trim()).filter(Boolean).slice(0, 3) }; });
  await step("goodSubmit", async () => { const inputs = page.locator("dialog[open] input:not([type=checkbox]):not([type=hidden])"); const n = await inputs.count(); for (let i = 0; i < n; i++) await inputs.nth(i).fill((await inputs.nth(i).getAttribute("type")) === "email" ? "ada@example.com" : "Ada Field"); await submit().click({ timeout: 4000 }); const seen = new Set(); for (let t = 0; t < 40; t++) { const s = await page.evaluate(() => document.querySelector("dialog .sh-button[data-state]")?.dataset.state ?? null); if (s) seen.add(s); if (t === 3) await shot("-dialog-pending"); await page.waitForTimeout(120); } await shot("-dialog-after"); return { statesSeen: [...seen], dialogShownAfter: await dialogShown(), said: (await page.locator(".sh-toast, [role=status]").allTextContents()).map(t => t.trim()).filter(Boolean).join(" | ").slice(0, 90) }; });
  await page.keyboard.press("Escape"); await page.waitForTimeout(700);
  await page.setViewportSize({ width: 375, height: 720 }); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
  await step("phone", async () => { await shot("-375"); return { overflow: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) }; });
  await step("mobileMenu", async () => { const official = page.locator(".sh-island-menu"); const btn = (await official.count()) ? official.first() : page.locator(".sh-island button:visible").last(); await btn.click({ timeout: 4000 }); await page.waitForTimeout(900); await shot("-375-menu"); return { kitButton: (await official.count()) > 0, drawerOpen: await page.locator("dialog.sh-drawer[open]").count(), links: await page.locator("dialog.sh-drawer[open] a").count() }; });
  console.log(JSON.stringify(out));
  await copyFile(join(dir, "index.html"), `${OUT}/${r}.html`);
  await page.close(); server.close();
}
await browser.close();
