// Accordion: Enter and Space open an item, one at a time, and close it again; a disabled item ignores them; the
// native details stay in sync; nothing grows under reduced motion.
export default async function test({ page, assert, wait, dim }) {
  const open = () => page.evaluate(() => [...document.querySelectorAll("details")].map(d => +d.open + ":" + +d.hasAttribute("data-open")).join(" "));
  assert.equal(await open(), "0:0 0:0 0:0 0:0", "all closed");

  await page.focus("summary");
  await page.keyboard.press("Enter");
  await wait(700);
  assert.equal(await open(), "1:1 0:0 0:0 0:0", "Enter opens the first");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await wait(700);
  assert.equal(await open(), "0:0 1:1 0:0 0:0", "Space opens the second and folds the first");
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim().slice(0, 5)), "Small", "focus stays on the summary");
  await page.keyboard.press("Enter");
  await wait(700);
  assert.equal(await open(), "0:0 0:0 0:0 0:0", "Enter on an open item closes it");

  // an aria-disabled item ignores a click, Enter and Space; script can still open it
  await page.evaluate(() => document.querySelector("summary").setAttribute("aria-disabled", "true"));
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("summary")).opacity), dim, "dimmed to --sh-disabled");
  await page.click("summary", { force: true });   // Playwright itself won't click what is aria-disabled
  await page.focus("summary");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  assert.equal(await open(), "0:0 0:0 0:0 0:0", "a click, Enter and Space on a disabled item do nothing");
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "SUMMARY", "it keeps focus, so its reason can be read");
  await page.evaluate(() => window.demo.states.open());
  assert.equal(await open(), "1:1 0:0 0:0 0:0", "script can still open it");
  await page.evaluate(() => document.querySelector("summary").removeAttribute("aria-disabled"));

  await page.evaluate(() => window.demo.states.rest());
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click("summary");
  await wait(30);
  assert.equal(await open(), "1:1 0:0 0:0 0:0", "opens at once under reduced motion");
  assert.equal(await page.evaluate(() => document.querySelector("details").getAnimations().length), 0, "the height does not animate under reduced motion");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".sh-accordion-icon")).rotate), "45deg", "the mark has changed at once: it does not turn under reduced motion");
}
