// Tabs: click and arrow keys select (automatic activation), roving tabindex keeps one Tab stop, a disabled tab is
// skipped, Tab moves on into the panel, ARIA stays in step, and under reduced motion nothing scales or travels.
export default async function test({ page, collection, browser, assert, wait, dim }) {
  const state = () => page.evaluate(() => {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    return {
      selected: tabs.filter(t => t.getAttribute("aria-selected") === "true").map(t => t.textContent).join(),
      tabbable: tabs.filter(t => t.tabIndex === 0).map(t => t.textContent).join(),
      shown: [...document.querySelectorAll('[role="tabpanel"]')].filter(p => !p.hidden).map(p => p.id).join(),
      focus: document.activeElement.role === "tab" ? document.activeElement.textContent : document.activeElement.id,
    };
  });

  assert.deepEqual(await state(), { selected: "Overview", tabbable: "Overview", shown: "p-overview", focus: "" }, "starts on the first tab");
  assert.equal(await page.getAttribute("#p-overview", "aria-labelledby"), await page.evaluate(() => document.querySelector('[role="tab"]').id), "panel is labelled by its tab");

  await page.click('[role="tab"]:nth-of-type(3)');
  let s = await state();
  assert.deepEqual([s.selected, s.tabbable, s.shown], ["Outcome", "Outcome", "p-outcome"], "a click selects");

  await page.keyboard.press("ArrowRight");
  s = await state();
  assert.deepEqual([s.selected, s.shown, s.focus], ["Overview", "p-overview", "Overview"], "ArrowRight wraps and selects at once");
  await page.keyboard.press("ArrowLeft");
  assert.equal((await state()).selected, "Outcome", "ArrowLeft wraps back");
  await page.keyboard.press("Home");
  assert.equal((await state()).selected, "Overview", "Home");
  await page.keyboard.press("End");
  s = await state();
  assert.deepEqual([s.selected, s.tabbable, s.focus], ["Outcome", "Outcome", "Outcome"], "End; only the selected tab is tabbable");
  await page.keyboard.press(browser === "webkit" ? "Alt+Tab" : "Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "p-outcome", "Tab goes from the tab list into the panel");

  await wait(600);
  const thumb = await page.evaluate(() => { const a = document.querySelector(".sh-tabs-thumb").getBoundingClientRect(), b = document.querySelector('[aria-selected="true"]').getBoundingClientRect(); return Math.abs(a.left - b.left) + Math.abs(a.width - b.width); });
  assert.ok(thumb < 1, "the indicator ends under the selected tab");
  // Graphic's titles may stand on two rows, so nothing glides: each column draws its own rule, the chosen one's in full
  if (collection === "graphic") assert.equal(await page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map(t => { const a = getComputedStyle(t, "::after"); return `${a.scale}/${a.opacity}`; }).join()), "0 1/0,0 1/0,1/1", "Graphic: only the chosen column's rule is drawn, and in full");

  // a disabled tab is skipped by every key, whichever attribute says so, both ways and right-to-left
  const keys = async (...ks) => { const seen = []; for (const k of ks) { await page.keyboard.press(k); seen.push((await state()).selected); } return seen.join(" "); };
  const set = (i, name, to) => page.evaluate(([i, name, to]) => { const t = document.querySelectorAll('[role="tab"]')[i]; to === null ? t.removeAttribute(name) : t.setAttribute(name, to); }, [i, name, to]);
  for (const [name, to] of [["disabled", ""], ["aria-disabled", "true"]]) {
    await page.focus('[role="tab"][aria-selected="true"]');
    await page.keyboard.press("Home");
    await set(1, name, to);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelectorAll('[role="tab"]')[1]).opacity), dim, `${name}: dimmed to --sh-disabled`);
    assert.equal(await keys("ArrowRight", "ArrowLeft", "ArrowLeft", "End", "Home"), "Outcome Overview Outcome Outcome Overview", `${name}: arrows, Home and End skip it`);
    await page.evaluate(() => document.querySelector('[role="tablist"]').setAttribute("dir", "rtl"));
    assert.equal(await keys("ArrowLeft", "ArrowRight"), "Outcome Overview", `${name}: and right-to-left`);
    await page.evaluate(() => document.querySelector('[role="tablist"]').removeAttribute("dir"));
    await page.evaluate(() => document.querySelectorAll('[role="tab"]')[1].click());
    assert.equal((await state()).selected, "Overview", `${name}: a click on it does nothing`);
    await page.focus('[role="tab"][aria-selected="true"]');
    const box = await page.locator('[role="tab"]:nth-of-type(2)').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);   // a real press: it falls through to the tab list
    s = await state();
    assert.deepEqual([s.selected, s.focus], ["Overview", "Overview"], `${name}: a press on it keeps focus where it was`);
    await set(1, name, null);
    await set(0, name, to);
    await page.focus('[role="tab"]:nth-of-type(2)');
    assert.equal(await keys("End", "Home"), "Outcome Process", `${name}: Home goes to the first tab that is not disabled`);
    await set(0, name, null);
  }
  // a disabled tab that is selected (the author's choice, or script's) stays selected and shows its panel
  await set(1, "aria-disabled", "true");
  await page.evaluate(() => window.demo.states.process());
  s = await state();
  assert.deepEqual([s.selected, s.tabbable, s.shown], ["Process", "Process", "p-process"], "selected though aria-disabled: its panel shows and it is the Tab stop");
  assert.equal(await page.evaluate(() => [".sh-tabs-thumb", '[role="tab"][aria-selected="true"]'].map(s => getComputedStyle(document.querySelector(s)).opacity).join()), `${dim},1`, "disabled and selected: the indicator dims, its words stay readable on it");
  await page.focus('[role="tab"][aria-selected="true"]');
  assert.equal(await keys("ArrowRight"), "Outcome", "from there the arrows go to its neighbours");
  await set(1, "aria-disabled", null);
  await set(1, "disabled", "");
  await page.evaluate(() => window.demo.states.process());
  s = await state();
  assert.deepEqual([s.selected, s.tabbable, s.shown], ["Process", "Overview", "p-process"], "selected though disabled: it cannot take focus, so the first tab that can is the Tab stop");
  await set(1, "disabled", null);
  await page.focus('[role="tab"]');
  await page.keyboard.press("End");
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map(a => a.finished)));   // let that glide land before motion is reduced

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click('[role="tab"]:nth-of-type(2)');
  const moving = await page.evaluate(() => document.getAnimations().flatMap(a => a.effect.getKeyframes()).filter(k => k.transform || k.translate || k.scale || k.height || (k.filter && k.filter !== "none")).length);
  assert.equal(moving, 0, "nothing scales or travels under reduced motion");
}
