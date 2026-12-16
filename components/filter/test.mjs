// Filter: arrow keys, Home and End move the selection and filter the grid, a disabled option is skipped, ARIA state
// follows, and nothing travels under reduced motion.
export default async function test({ page, assert, wait, dim }) {
  const visible = () => page.evaluate(() => [...document.querySelectorAll(".demo-grid > *")].filter(i => !i.hidden).map(i => i.querySelector("h2").textContent));
  const checked = () => page.evaluate(() => [...document.querySelectorAll('[role="radio"]')].map(o => o.getAttribute("aria-checked") + ":" + o.tabIndex).join(" "));
  assert.equal((await visible()).length, 6, "All shows six");
  assert.equal(await checked(), "true:0 false:-1 false:-1", "one radio is checked and in the tab order");

  await page.focus('[data-value="all"]');
  await page.keyboard.press("ArrowRight");
  await wait(900);
  assert.deepEqual(await visible(), ["Harbourlight", "Tower", "Fieldnote"], "Product keeps three");
  assert.equal(await checked(), "false:-1 true:0 false:-1", "aria-checked follows the arrow");
  assert.equal(await page.evaluate(() => document.activeElement.dataset.value), "product", "focus moves with the selection");

  await page.keyboard.press("ArrowRight");
  await wait(900);
  assert.deepEqual(await visible(), ["Ward Six", "Night Desk", "Quiet Alarms"], "Research keeps the other three");
  await page.keyboard.press("ArrowRight");
  await wait(900);
  assert.equal((await visible()).length, 6, "the arrows wrap back to All");
  await page.keyboard.press("End");
  assert.equal(await checked(), "false:-1 false:-1 true:0", "End selects the last option");
  assert.equal(await page.evaluate(() => document.activeElement.dataset.value), "research", "and focus goes with it");
  await page.keyboard.press("Home");
  assert.equal(await checked(), "true:0 false:-1 false:-1", "Home selects the first");
  await page.evaluate(() => document.querySelector(".sh-segmented").setAttribute("dir", "rtl"));
  await page.keyboard.press("ArrowLeft");
  assert.equal(await checked(), "false:-1 true:0 false:-1", "right-to-left: ← is the next option");
  await page.keyboard.press("ArrowDown");
  assert.equal(await checked(), "false:-1 false:-1 true:0", "and ↓ still is");
  await page.evaluate(() => document.querySelector(".sh-segmented").removeAttribute("dir"));

  // a disabled option is skipped by every key, whichever attribute says so, both ways and right-to-left
  const value = () => page.evaluate(() => document.querySelector('[aria-checked="true"]').dataset.value);
  const keys = async (...ks) => { const seen = []; for (const k of ks) { await page.keyboard.press(k); seen.push(await value()); } return seen.join(" "); };
  const set = (v, name, to) => page.evaluate(([v, name, to]) => { const o = document.querySelector(`[data-value="${v}"]`); to === null ? o.removeAttribute(name) : o.setAttribute(name, to); }, [v, name, to]);
  for (const [name, to] of [["disabled", ""], ["aria-disabled", "true"]]) {
    await page.keyboard.press("Home");
    await set("product", name, to);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('[data-value="product"]')).opacity), dim, `${name}: dimmed to --sh-disabled`);
    assert.equal(await keys("ArrowRight", "ArrowLeft", "ArrowLeft", "ArrowDown", "End", "Home"), "research all research all research all", `${name}: arrows, Home and End skip it`);
    await page.evaluate(() => document.querySelector(".sh-segmented").setAttribute("dir", "rtl"));
    assert.equal(await keys("ArrowLeft", "ArrowRight"), "research all", `${name}: and right-to-left`);
    await page.evaluate(() => document.querySelector(".sh-segmented").removeAttribute("dir"));
    await page.evaluate(() => document.querySelector('[data-value="product"]').click());
    assert.equal(await value(), "all", `${name}: a click on it does nothing`);
    await page.focus('[data-value="all"]');
    const box = await page.locator('[data-value="product"]').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);   // a real press: it falls through to the group
    assert.deepEqual([await value(), await page.evaluate(() => document.activeElement.dataset.value)], ["all", "all"], `${name}: a press on it keeps focus where it was`);
    await set("product", name, null);
    await set("all", name, to);
    await page.focus('[data-value="product"]');
    assert.equal(await keys("End", "Home", "ArrowLeft"), "research product research", `${name}: Home goes to the first option that is not disabled`);
    await set("all", name, null);
  }
  await set("product", "aria-disabled", "true");
  await page.evaluate(() => window.demo.states.product());
  assert.equal(await checked(), "false:-1 true:0 false:-1", "script can still select a disabled option, and it stays the Tab stop");
  assert.equal(await page.evaluate(() => [".sh-segmented-thumb", '[data-value="product"]'].map(s => getComputedStyle(document.querySelector(s)).opacity).join()), `${dim},1`, "disabled and chosen: the thumb dims, its words stay readable on it");
  await page.focus('[data-value="product"]');
  assert.equal(await keys("ArrowRight"), "research", "from there the arrows go to its neighbours");
  await set("product", "aria-disabled", null);
  await page.keyboard.press("Home");

  await page.click('[data-value="research"]');
  await wait(900);
  assert.equal(await page.evaluate(() => document.querySelector('[aria-checked="true"]').dataset.value), "research", "a click selects");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click('[data-value="product"]');
  await wait(30);
  assert.deepEqual(await visible(), ["Harbourlight", "Tower", "Fieldnote"], "filters at once under reduced motion");
  // the thumb may fade in at its new place (120 ms); nothing may travel
  const moving = await page.evaluate(() => [...document.querySelectorAll(".demo-grid > *"), document.querySelector(".sh-segmented-thumb")]
    .flatMap(el => el.getAnimations()).flatMap(a => a.effect.getKeyframes()).flatMap(k => Object.keys(k)).filter(p => !["opacity", "offset", "easing", "composite", "computedOffset"].includes(p)));
  assert.deepEqual(moving, [], "nothing travels under reduced motion");
}
