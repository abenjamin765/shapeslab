// Select: a native select in a Field. Its label names it; it is not judged when left untouched; a submit judges it,
// shows the message, wires aria-invalid and aria-describedby, and puts focus on it; choosing an option clears it at
// once; Esc-free and listbox-free (the platform's own picker); reduced motion: the well does not shake.
export default async function test({ page, assert, wait, dim }) {
  const state = () => page.evaluate(() => {
    const s = document.querySelector("#shift"), f = s.closest(".sh-field");
    return { name: s.labels[0].textContent, invalid: f.hasAttribute("data-invalid"), aria: s.getAttribute("aria-invalid"), described: s.getAttribute("aria-describedby"), msg: f.querySelector(".sh-field-message").id, focused: document.activeElement === s };
  });
  let s = await state();
  assert.equal(s.name, "Shift", "the label names the select");
  assert.equal(s.described, "shift-hint", "the hint describes it");

  await page.focus("#shift");
  await page.focus("#ward");
  assert.equal((await state()).invalid, false, "leaving it untouched does not judge it");

  await page.focus(".sh-button");
  await page.keyboard.press("Enter");
  await wait(200);
  s = await state();
  assert.equal(s.invalid, true, "a submit judges it");
  assert.equal(s.aria, "true");
  assert.equal(s.described, `shift-hint ${s.msg}`, "the message joins the description");
  assert.equal(s.focused, true, "focus goes to it");
  assert.equal(await page.getAttribute(".sh-button", "data-state"), null, "the form is not sent");

  // created again while its message shows (a framework re-running an effect): a fix must still clear it
  await page.evaluate(async () => { const { createSelect } = await import("./select.js"); createSelect(document.querySelector("#shift").closest(".sh-field")); });
  await page.selectOption("#shift", { index: 2 });
  s = await state();
  assert.equal(s.invalid, false, "choosing an option clears the message at once");
  assert.equal(s.aria, null);
  assert.equal(s.described, "shift-hint");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("#shift")).appearance), "none", "drawn as the Field's well");

  await page.evaluate(() => { document.querySelector("form").reset(); document.documentElement.dataset.motion = "reduce"; });
  await wait(300);
  await page.evaluate(() => document.querySelector("form").requestSubmit());
  await wait(60);
  const x = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#shift")).translate) || 0);
  assert.equal((await state()).invalid, true);
  assert.equal(x, 0, "the well does not shake under reduced motion");

  // a disabled field dims as one, label and control together, to --sh-disabled (and the select is not dimmed twice)
  assert.equal(await page.evaluate(() => { const s = document.querySelector("#grade"); return [getComputedStyle(s.closest(".sh-field")).opacity, getComputedStyle(s).opacity].join(); }), `${dim},1`);
}
