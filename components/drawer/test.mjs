// Drawer: a side panel when wide and a bottom sheet when narrow, both modal; Esc, a link, the backdrop and a
// drag all close it, and focus goes back to the menu button. A slow short drag springs back; a flick or a long
// pull closes. Under reduced motion it does not travel.
export default async function test({ page, assert, wait }) {
  const state = () => page.evaluate(() => { const d = document.getElementById("nav"); return d.open ? (d.hasAttribute("data-closing") ? "closing" : "open") : "closed"; });
  const closed = () => page.waitForFunction(() => !document.getElementById("nav").open, null, { timeout: 2000 });
  const focus = () => page.evaluate(() => document.activeElement.className || document.activeElement.tagName);
  const open = async () => { await page.click(".menu-button"); await wait(650); };

  await open();
  assert.equal(await state(), "open", "the menu button opens it");
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("nav")).getPropertyValue("--_side").trim()), "1", "wide: a side panel");
  assert.ok(await page.evaluate(() => document.getElementById("nav").contains(document.activeElement)), "focus moves into it");
  await page.keyboard.press("Escape");
  await closed();
  assert.equal(await focus(), "menu-button", "Esc closes it and focus returns to the menu button");

  await open();
  await page.click('#nav a[href="#about"]');
  await closed();
  assert.equal(await focus(), "menu-button", "a link closes it");

  await page.setViewportSize({ width: 375, height: 740 });
  await open();
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("nav")).getPropertyValue("--_side").trim()), "0", "narrow: a bottom sheet");
  const h = await page.locator(".sh-drawer-handle").boundingBox(), x = h.x + h.width / 2, y = h.y + h.height / 2;
  const sheetTop = async () => (await page.locator("#nav").boundingBox()).y;
  const rest = await sheetTop();

  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(x, y + i * 6); await wait(16); }
  assert.ok(Math.abs(await sheetTop() - rest - 60) < 3, "it follows the pointer");
  await wait(150);
  await page.mouse.up();
  await wait(700);
  assert.equal(await state(), "open", "a slow short drag springs back");
  assert.ok(Math.abs(await sheetTop() - rest) < 1, "back where it was");

  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 4; i++) await page.mouse.move(x, y + i * 40);
  await page.mouse.up();
  assert.equal(await state(), "closing", "a flick sends it away");
  await closed();
  assert.equal(await focus(), "menu-button", "focus returns after a drag");
  assert.equal(await page.evaluate(() => document.getElementById("nav").style.translate), "", "and the drag leaves nothing behind");

  await open();
  const sheet = await page.locator("#nav").boundingBox();
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 20; i++) { await page.mouse.move(x, y + i * sheet.height * .025); await wait(20); }
  await wait(150);
  await page.mouse.up();
  await closed();
  assert.ok(true, "a long slow pull closes it");

  await open();
  await page.mouse.click(187, 40);
  await closed();
  assert.equal(await focus(), "menu-button", "the backdrop closes it");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(".menu-button");
  await wait(30);
  const t = await page.evaluate(() => getComputedStyle(document.getElementById("nav")).translate);
  assert.ok(t === "none" || t.split(" ").every(v => parseFloat(v) === 0), `no travel under reduced motion (${t})`);
}
