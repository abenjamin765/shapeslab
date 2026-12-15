// Lightbox: opens from a tile, pages with the arrow keys, closes on Esc back to the tile's button, and does not travel under reduced motion.
export default async function test({ page, assert, wait }) {
  const title = () => page.textContent(".sh-lightbox-title");
  const isOpen = () => page.evaluate(() => document.querySelector(".sh-lightbox").open);
  assert.equal(await isOpen(), false, "starts closed");

  await page.focus(".sh-tile-open");
  await page.keyboard.press("Enter");
  await wait(1000);
  assert.equal(await isOpen(), true, "Enter on the tile title opens it");
  assert.equal(await title(), "Harbourlight", "shows the tile's case study");
  assert.equal(await page.textContent(".sh-lightbox-next .sh-lightbox-pager-name"), "Ward Six", "Next names the next project");
  assert.equal(await page.textContent(".sh-lightbox-prev .sh-lightbox-pager-name"), "Tower", "Previous wraps to the last project");

  await page.keyboard.press("ArrowRight");
  await wait(900);
  assert.equal(await title(), "Ward Six", "ArrowRight pages forward");
  await page.keyboard.press("ArrowLeft");
  await wait(900);
  await page.keyboard.press("ArrowLeft");
  await wait(900);
  assert.equal(await title(), "Tower", "ArrowLeft pages back and wraps");
  await page.click(".sh-lightbox-next");
  await wait(900);
  assert.equal(await title(), "Harbourlight", "the Next button pages and wraps");

  assert.equal(await page.evaluate(() => document.querySelector(".sh-lightbox-scroll").scrollHeight > document.querySelector(".sh-lightbox-scroll").clientHeight), true, "the content scrolls inside the pane");

  await page.keyboard.press("Escape");
  await wait(900);
  assert.equal(await isOpen(), false, "Esc closes");
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Harbourlight", "focus returns to the tile's button");

  await page.click(".sh-tile:nth-child(2) .sh-tile-open");
  await wait(900);
  await page.click(".sh-lightbox-close");
  await wait(900);
  assert.equal(await isOpen(), false, "the close button closes");
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Ward Six", "focus returns to the tile that opened it");
  assert.equal(await page.evaluate(() => "shLightbox" in document.documentElement.dataset), false, "once it is done, the page's own View Transitions are left alone");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(".sh-tile-open");
  await wait(400);
  assert.equal(await isOpen(), true, "opens under reduced motion");
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.transitionProperty === undefined && a.effect?.pseudoElement?.startsWith("::view-transition")).length), 0, "no view transition under reduced motion");
  // count the fades as they start: the fade is 120 ms long, too short to catch by looking afterwards
  await page.evaluate(() => { const animate = Element.prototype.animate; window.fades = 0; Element.prototype.animate = function (frames, o) { if (this.matches(".sh-lightbox-body") && frames[0]?.opacity === 0) window.fades++; return animate.call(this, frames, o); }; });
  await page.keyboard.press("ArrowRight");
  await wait(50);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".sh-lightbox-body")).translate), "none", "the pager does not slide under reduced motion");
  assert.equal(await page.evaluate(() => window.fades), 1, "the next project fades in under reduced motion");

  await page.evaluate(() => document.querySelector(".sh-lightbox").addEventListener("sh-lightbox-fill", e => (window.filled = e.detail.tile.querySelector(".sh-tile-title").textContent.trim() === document.querySelector(".sh-lightbox-title").textContent)));
  await page.keyboard.press("ArrowRight");
  await wait(50);
  assert.equal(await page.evaluate(() => window.filled), true, "sh-lightbox-fill fires with the tile whose content the sheet now holds");
}
