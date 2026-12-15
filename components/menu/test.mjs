// Menu: opens, moves with the arrow keys and by typing, skips what is unavailable, closes back to its button, and
// does not travel under reduced motion.
export default async function test({ page, assert, wait }) {
  await page.click(".sh-menu-button");
  await wait(700);
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Open case study", "focus moves to the first item");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Remove", "End jumps to the last item");
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Open case study", "arrows wrap");
  const at = () => page.evaluate(() => document.activeElement.textContent.trim());
  await page.keyboard.press("s");
  assert.equal(await at(), "Share…", "typing a letter moves to the item that starts with it");
  await wait(600);   // the typed letters are forgotten after 500 ms
  await page.keyboard.press("c");
  await page.keyboard.press("o");
  assert.equal(await at(), "Copy link", "letters typed together are a word");
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].map(i => i.getAttribute("tabindex")).join()), "-1,-1,-1,-1", "no item is a Tab stop");
  await page.evaluate(() => document.querySelectorAll('[role="menuitem"]')[2].setAttribute("aria-disabled", "true"));
  await page.keyboard.press("ArrowDown");
  assert.equal(await at(), "Remove", "an aria-disabled item is skipped");
  await wait(600);
  await page.keyboard.press("s");
  assert.equal(await at(), "Remove", "by typing too");
  await page.click('[role="menuitem"]:nth-of-type(3)', { force: true });   // Playwright itself won't click what is aria-disabled
  assert.equal(await page.getAttribute(".sh-menu-button", "aria-expanded"), "true", "and a click on it does nothing");
  assert.equal(await at(), "Remove", "and the press does not focus or light it");
  await page.evaluate(() => document.querySelectorAll('[role="menuitem"]')[2].removeAttribute("aria-disabled"));
  await page.keyboard.press("Escape");
  await wait(400);
  assert.equal(await page.evaluate(() => document.querySelectorAll(":popover-open").length), 0, "Esc closes");
  assert.equal(await page.evaluate(() => document.activeElement.className), "sh-menu-button", "focus returns to the button");
  assert.equal(await page.getAttribute(".sh-menu-button", "aria-expanded"), "false");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(".sh-menu-button");
  await wait(30);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".sh-menu")).scale), "1", "no scale under reduced motion");
}
