// Island: opens into the card, takes focus in and gives it back, closes on Esc, outside click and the close button, and does not travel under reduced motion.
export default async function test({ page, assert, wait }) {
  const state = () => page.evaluate(() => ({
    open: !document.querySelector(".sh-island-panel").hidden,
    expanded: document.querySelector(".sh-island-action").getAttribute("aria-expanded"),
    active: document.activeElement.classList[0],
  }));
  assert.equal((await state()).open, false, "starts closed");
  assert.equal((await state()).expanded, "false");

  await page.focus(".sh-island-action");
  await page.keyboard.press("Enter");
  await wait(600);
  assert.deepEqual(await state(), { open: true, expanded: "true", active: "sh-island-copy" }, "opens, focus moves to Copy");
  assert.equal(await page.evaluate(() => document.querySelector(".sh-island-bar").hidden), true, "the bar is replaced by the card");

  await page.keyboard.press("Escape");
  await wait(600);
  assert.deepEqual(await state(), { open: false, expanded: "false", active: "sh-island-action" }, "Esc closes and focus returns to Contact");

  await page.click(".sh-island-action");
  await wait(600);
  await page.click(".sh-island-close");
  await wait(600);
  assert.equal((await state()).open, false, "the close button closes");
  assert.equal((await state()).active, "sh-island-action", "focus returns to Contact after the close button");

  await page.click(".sh-island-action");
  await wait(600);
  await page.mouse.click(40, 600);
  await wait(300);
  assert.equal((await state()).open, false, "a click outside closes");

  await page.click(".sh-island-action");
  await wait(600);
  await page.click(".sh-island-copy");
  await wait(100);
  assert.equal(await page.textContent(".sh-island-copy-label"), "Copied", "Copy says Copied");
  assert.equal(await page.textContent(".sh-sr-only"), "Email address copied", "the status line announces it");
  await page.focus(".sh-island-copy");   // WebKit does not focus a button on click
  await page.keyboard.press("Escape");
  await wait(600);

  // the menu button: hidden on a wide screen; on a phone it opens the Drawer with the links, and gets focus back
  const menuShown = () => page.evaluate(() => getComputedStyle(document.querySelector(".sh-island-menu")).display !== "none");
  assert.equal(await menuShown(), false, "wide: no menu button, the links are in the bar");
  await page.setViewportSize({ width: 375, height: 740 });
  await wait(100);
  assert.equal(await menuShown(), true, "narrow: the menu button shows");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".sh-island-bar > a:not(.sh-island-brand)")).display), "none", "narrow: the bar's links are hidden");
  const bar = await page.evaluate(() => { const r = document.querySelector(".sh-island").getBoundingClientRect(), m = document.querySelector(".sh-island-menu").getBoundingClientRect(); return { left: r.left, right: r.right, menuRight: m.right, menuTop: m.top - r.top, menuBottom: r.bottom - m.bottom }; });
  assert.ok(bar.left >= 0 && bar.right <= 375, "the bar fits the phone");
  assert.ok(bar.menuRight <= bar.right && Math.abs(bar.menuTop - bar.menuBottom) < 1, "the menu button sits inside the bar, centred");
  await page.click(".sh-island-menu");
  await wait(650);
  assert.equal(await page.evaluate(() => document.getElementById("site-menu").open), true, "it opens the drawer");
  assert.ok(await page.evaluate(() => document.getElementById("site-menu").contains(document.activeElement)), "focus moves into the drawer");
  await page.click('#site-menu a[href="#about"]');
  await page.waitForFunction(() => !document.getElementById("site-menu").open, null, { timeout: 2000 });
  assert.equal(await page.evaluate(() => document.activeElement.className), "sh-island-menu", "a link closes it and focus returns to the menu button");
  await page.setViewportSize({ width: 1100, height: 760 });

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(".sh-island-action");
  await wait(30);
  assert.equal(await page.evaluate(() => document.querySelector(".sh-island").getAnimations().filter(a => a.effect.getKeyframes().some(k => "width" in k)).length), 0, "no size morph under reduced motion");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".sh-island-panel")).scale), "none", "no scale under reduced motion");

  // without the contact card the island is a plain bar: creating it does nothing and does not throw
  const plain = await page.evaluate(async () => {
    const { createIsland } = await import("./island.js");
    const nav = document.querySelector(".sh-island").cloneNode(true);
    nav.querySelector(".sh-island-panel").remove();
    const handle = createIsland(nav);
    handle.setOpen(true);
    return handle.isOpen();
  });
  assert.equal(plain, false, "an island with no card is a plain bar");
}
