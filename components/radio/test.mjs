// Radio group: native radios. The arrow keys move and choose and pass over a disabled option, one Tab stop for the group,
// the form's value is the chosen one, `required` is judged by the Field, the whole row is the target, the radio keeps its size in a
// Dialog, and under reduced motion the dot neither scales nor blurs.
export default async function test({ page, assert, wait }) {
  const state = () => page.evaluate(() => ({
    value: new FormData(document.querySelector("#form")).get("who"),
    focus: document.activeElement?.value ?? null,
  }));
  const dot = sel => page.evaluate(s => { const c = getComputedStyle(document.querySelector(s), "::before"); return { scale: c.scale, filter: c.filter, opacity: c.opacity }; }, sel);

  // arrows: Mira is chosen; ↓ passes over Teo (disabled) to Priya, and chooses it
  await page.focus('input[value="mo"]');
  await page.keyboard.press("ArrowDown");
  assert.deepEqual(await state(), { value: "ps", focus: "ps" }, "ArrowDown skips the disabled option, moves and chooses");
  await page.keyboard.press("ArrowUp");
  assert.deepEqual(await state(), { value: "mo", focus: "mo" }, "ArrowUp skips it back");
  await page.keyboard.press("ArrowUp");
  assert.equal((await state()).value, "ab", "ArrowUp reaches the first");
  await page.keyboard.press("ArrowDown");
  assert.equal((await state()).value, "mo", "ArrowDown comes back");

  // the whole row is the target, and a disabled row answers nothing
  await page.click('.sh-radio-option:has(input[value="ps"]) .sh-radio-text');
  assert.equal((await state()).value, "ps", "pressing the words chooses the option");
  await page.click('.sh-radio-option:has(input[value="ta"])', { force: true });
  assert.equal((await state()).value, "ps", "a disabled option does not take the choice");
  const row = await page.$eval('.sh-radio-option:has(input[value="ps"])', e => e.getBoundingClientRect().height);
  assert.ok(row >= 44, `the row is a 44px target at least (${row})`);

  // one Tab stop for the group: Tab from the group's chosen radio leaves it
  await page.focus('input[value="ps"]');
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.name === "who"), false, "Tab leaves the group");

  // the Field: required is judged when the group is left or a submit is tried, and the message says what to do
  const speed = '#speed input[value="std"]';
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#speed .sh-field-message")).visibility === "hidden", null, { timeout: 2500 }).catch(() => {});   // a message from the demo's earlier state may still be leaving
  const pre = await page.$eval("#speed", e => ({ vis: getComputedStyle(e.querySelector(".sh-field-message")).visibility, invalid: e.hasAttribute("data-invalid"), touched: [...e.attributes].map(a => a.name).join(), active: document.activeElement?.name + ":" + document.activeElement?.value }));
  assert.equal(pre.vis, "hidden", "no message before it is judged " + JSON.stringify(pre));
  await page.evaluate(() => document.querySelector("#form").requestSubmit());
  await wait(500);
  assert.equal(await page.$eval("#speed", e => e.hasAttribute("data-invalid")), true, "a submit judges the required group");
  assert.equal(await page.$eval("#speed .sh-field-message", e => getComputedStyle(e).visibility), "visible", "the message shows");
  await page.click(`${speed}`);
  await wait(300);
  assert.equal(await page.$eval("#speed", e => e.hasAttribute("data-invalid")), false, "choosing an option clears it");

  // the dot is the checked radio's ::before, and the old one goes at once
  assert.equal((await dot('input[value="mo"]')).opacity, "0", "an unchosen radio draws no dot");
  assert.equal((await dot('input[value="ps"]')).opacity, "1", "the chosen one draws its dot");
  await page.click('input[value="ab"]');
  await wait(700);
  assert.equal((await dot('input[value="ab"]')).opacity, "1");
  assert.equal((await dot('input[value="ps"]')).opacity, "0", "the old dot is gone");

  // a disabled option dims to --sh-disabled; a disabled chosen one dims its fill, not its words
  const dim = await page.evaluate(() => ({
    token: String(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sh-disabled"))),
    row: getComputedStyle(document.querySelector('.sh-radio-option:has(input[value="ta"])')).opacity,
  }));
  assert.equal(dim.row, dim.token, "a disabled option dims to --sh-disabled");
  await page.evaluate(() => { const r = document.querySelector('input[value="ta"]'); r.disabled = false; r.checked = true; r.disabled = true; });
  await wait(400);
  const chosen = await page.evaluate(() => { const o = document.querySelector('.sh-radio-option:has(input[value="ta"])'); return { row: getComputedStyle(o).opacity, fill: getComputedStyle(o, "::before").opacity }; });
  assert.equal(chosen.row, "1", "a disabled chosen row keeps its words at full strength");
  assert.equal(chosen.fill, dim.token, "and dims its fill");
  // disabling the chosen one dims at once: nothing runs, so the fill is not still travelling
  await page.evaluate(() => { const r = document.querySelector('input[value="ta"]'); r.disabled = false; r.checked = true; });
  await wait(400);
  const animated = await page.evaluate(() => { const r = document.querySelector('input[value="ta"]'); r.disabled = true; return document.querySelector('.sh-radio-option:has(input[value="ta"])').getAnimations({ subtree: true }).filter(a => a instanceof CSSTransition).map(a => a.transitionProperty); });
  assert.deepEqual(animated, [], "disabling the chosen row starts no transition");
  await wait(400);
  await page.evaluate(() => { document.querySelector('input[value="ta"]').disabled = false; document.querySelector('input[value="mo"]').checked = true; document.querySelector('input[value="ta"]').disabled = true; });

  // inside a Dialog the radio keeps its own size (the Dialog's text-well rule must not reach it)
  await page.click("#ask");
  await wait(300);
  assert.equal(await page.evaluate(() => document.activeElement?.value), "mo", "the Dialog opens with focus on the chosen radio, not the first");
  // the layout box, not the painted one: 300 ms in, the Dialog is still arriving on its spring (scale .997-1.018 measured),
  // so the painted size was the radio's times the Dialog's arrival (it failed once in Firefox, where animations can start late)
  const size = await page.$eval("#assign .sh-radio", e => [e.offsetWidth, e.offsetHeight]);
  assert.equal(size[0], size[1], `a radio in a Dialog is round (${size})`);
  assert.ok(size[0] >= 22 && size[0] <= 24, `and keeps its size (${size})`);
  const dlgRow = await page.$eval("#assign .sh-radio-option", e => e.getBoundingClientRect().height);
  assert.ok(dlgRow >= 44, `its row is a 44px target in a Dialog (${dlgRow})`);
  await page.keyboard.press("Escape");
  await wait(300);

  // reduced motion: the dot fades in place, no scale and no blur
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(50);
  await page.click('input[value="ps"]');
  await wait(20);
  const m = await dot('input[value="ps"]');
  assert.ok(m.scale === "1" || m.scale === "none", `under reduced motion the dot does not scale (${m.scale})`);
  assert.ok(m.filter === "none" || m.filter === "blur(0px)", `or blur (${m.filter})`);
}
