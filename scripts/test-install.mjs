// The free site, from nothing: install each collection with --portfolio into an empty folder, serve only that
// folder, and use the page. Fails on any console error or failed request.  node scripts/test-install.mjs
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

// Pack the package exactly as npm would publish it and install from that, so a file missing from "files" fails here.
const packed = await mkdtemp(join(tmpdir(), "shapes-pack-"));
const tarball = execFileSync("npm", ["pack", "--silent", "--pack-destination", packed], { cwd: fileURLToPath(new URL("..", import.meta.url)), encoding: "utf8" }).trim().split("\n").pop();
execFileSync("tar", ["-xzf", join(packed, tarball), "-C", packed]);
const bin = join(packed, "package", "bin", "shapes.mjs");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
const browser = await chromium.launch({ channel: "chromium" });
for (const c of ["lucent", "tactile", "graphic"]) {
  const dir = await mkdtemp(join(tmpdir(), `shapes-${c}-`));
  execFileSync("node", [bin, c, "--portfolio"], { cwd: dir });
  const again = execFileSync("node", [bin, c, "--portfolio"], { cwd: dir, encoding: "utf8" });
  assert.match(again, /was not written/, "a second run does not overwrite the page");
  for (const s of [".agents/skills", ".claude/skills"]) await readFile(join(dir, s, c, "SKILL.md"));   // in an empty folder, the skill is where each agent reads it
  const server = createServer(async (req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)); if (p.endsWith("/")) p += "index.html";
    try { const body = await readFile(join(dir, p)); res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const problems = [];
  page.on("pageerror", e => problems.push(String(e)));
  page.on("console", m => m.type() === "error" && !m.text().startsWith("Failed to load resource") && problems.push(m.text()));   // missing files are caught by status below
  page.on("response", r => r.status() >= 400 && !r.url().endsWith("favicon.ico") && problems.push(`${r.status()} ${r.url()}`));
  await page.goto(url);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.collection), c);
  assert.equal(await page.locator("link[rel=stylesheet]").count(), 1, "one stylesheet: the collection");
  assert.equal(await page.locator(".studio").count(), 0, "no studio controls");
  await page.getByRole("radio", { name: "Research" }).click();
  await page.waitForTimeout(900);
  assert.ok(await page.locator(".sh-tile:not([hidden])").count() < await page.locator(".sh-tile").count(), "the filter filters");
  await page.getByRole("radio", { name: "All" }).click();
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: "More for Harbourlight" }).click();
  await page.getByRole("menuitem", { name: "Open case study" }).click();
  await page.waitForTimeout(900);
  assert.ok(await page.locator("dialog.sh-lightbox[open]").count(), "the menu opens the case study");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Contact" }).click();
  await page.waitForTimeout(700);
  assert.ok(await page.getByRole("button", { name: "Copy" }).isVisible(), "the island opens the contact card");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  // a copied link opens its project
  await page.goto(`${url}#harbourlight`);
  await page.waitForTimeout(1200);
  assert.equal(await page.locator(".sh-lightbox-title").textContent(), "Harbourlight", "a project's link opens it");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(700);

  // the starter page in the page README runs as written, and links the collection that was installed
  const readme = await readFile(join(dir, "shapes/components/page/README.md"), "utf8");
  const starter = readme.match(/```html\n(<!doctype html>[\s\S]*?)\n```/)[1];
  assert.ok(starter.includes(`./shapes/collections/${c}.css`), "the starter links the installed collection");
  await writeFile(join(dir, "starter.html"), starter);
  await page.goto(`${url}starter.html`);
  await page.waitForTimeout(500);
  await page.locator(".sh-tile-more").first().click();
  await page.getByRole("menuitem", { name: "Open" }).click();
  await page.waitForTimeout(900);
  assert.ok(await page.locator("dialog.sh-lightbox[open]").count(), "the starter's menu opens its project");
  assert.ok(!(await readdir(join(dir, "shapes/docs"))).some(n => /^agents\.md$/i.test(n)), "no guide named like AGENTS.md");
  assert.match(readme, /`collections\/lucent\.css` or `collections\/tactile\.css`/, "prose naming the collections is left alone");

  // the starter's mobile menu: at 375px the island's menu button opens the Drawer with the links
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${url}starter.html`);
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Menu" }).click();
  await page.waitForTimeout(700);
  assert.ok(await page.locator("dialog#site-menu[open]").count(), "the starter's menu button opens the Drawer");
  await page.locator("#site-menu").getByRole("link", { name: "Work" }).click();
  await page.waitForTimeout(600);
  assert.equal(await page.locator("dialog#site-menu[open]").count(), 0, "a link in the Drawer closes it");
  await page.setViewportSize({ width: 1280, height: 900 });

  // the home page's "Make a page" step runs as written: a designed page, and the button raises a toast
  const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const hello = home.match(/id="starter">[\s\S]*?<pre><code>([\s\S]*?)<\/code><\/pre>/)[1].replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(`collections/lucent.css`, `collections/${c}.css`);
  await writeFile(join(dir, "hello.html"), hello);
  await page.goto(`${url}hello.html`);
  await page.waitForTimeout(400);
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.body).backgroundImage + getComputedStyle(document.body).backgroundColor), "nonergba(0, 0, 0, 0)", "the home page's starter has the language's ground");
  await page.getByRole("button", { name: "Press me" }).click();
  await page.waitForTimeout(500);
  assert.ok(await page.locator(".sh-toast:popover-open").count(), "and its button raises a toast");

  // the recipes in the installed READMEs run as written, pasted into a page that links the collection
  const recipe = (md, heading) => md.split(`\n## ${heading}\n`)[1].match(/```html\n([\s\S]*?)\n```/)[1];
  const paste = async (name, body) => {
    await writeFile(join(dir, `${name}.html`), `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${name}</title>\n<link rel="stylesheet" href="./shapes/collections/${c}.css">\n</head>\n<body class="sh-page">\n<main class="sh-main">\n${body}\n</main>\n</body>\n</html>\n`);
    await page.goto(`${url}${name}.html`);
    await page.waitForTimeout(400);
  };

  // a form in a dialog: an empty submit shows the messages and keeps it open; a filled one goes pending, then
  // success, then the dialog closes
  const dialogMd = await readFile(join(dir, "shapes/components/dialog/README.md"), "utf8");
  await paste("signup", recipe(dialogMd, "A form that shows its work"));
  await page.getByRole("button", { name: "Get early access" }).click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.waitForTimeout(400);
  assert.ok(await page.locator("dialog#signup[open]").count(), "an empty sign-up keeps the dialog open");
  assert.equal(await page.locator("#signup .sh-field[data-invalid]").count(), 2, "and shows both messages");
  await page.getByLabel("Name").fill("Ana Lima");
  await page.getByLabel("Email").fill("ana@fieldwork.org");
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator("#signup .sh-button").getAttribute("data-state"), "pending", "a filled sign-up goes pending");
  assert.ok(await page.locator("dialog#signup[open]").count(), "with the dialog still open");
  await page.waitForFunction(() => document.querySelector("#signup .sh-button").dataset.state === "success", null, { timeout: 3000 });
  await page.waitForFunction(() => !document.getElementById("signup").open, null, { timeout: 3000 });
  assert.equal(await page.evaluate(() => document.getElementById("signup").returnValue), "signup", "then success, and the dialog closes");

  // two plans on cards with a monthly/yearly choice
  await paste("plans", recipe(readme, "Plans with a monthly or yearly price"));
  const price = () => page.locator(".sh-card .sh-price").first().textContent();
  const monthly = await price();
  await page.getByRole("radio", { name: "Yearly" }).click();
  await page.waitForTimeout(300);
  assert.notEqual(await price(), monthly, "Yearly changes the prices");
  assert.equal(await page.getByRole("status").filter({ hasText: "prices" }).textContent(), "Showing yearly prices", "and says so to a screen reader");
  assert.equal(await page.locator(".sh-card").count(), 2, "two plans on cards");
  await page.goto(url);
  await mkdir("shots/install", { recursive: true });
  await page.screenshot({ path: `shots/install/${c}.png` });
  assert.deepEqual(problems, [], "no errors, no missing files");
  console.log(`  ok   portfolio · ${c}`);
  await page.close(); server.close();
}
await browser.close();
