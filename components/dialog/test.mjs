// Dialog: opens from its button, keeps the page inert, closes by Esc, by its buttons and (when allowed) by the
// backdrop, always through the exit, and returns focus to the button. The alert dialog ignores the backdrop.
export default async function test({ page, assert, wait }) {
  const active = () => page.evaluate(() => document.activeElement.id || document.activeElement.name || document.activeElement.textContent.trim());
  const state = id => page.evaluate(id => { const d = document.getElementById(id); return d.open ? (d.hasAttribute("data-closing") ? "closing" : "open") : "closed"; }, id);
  const closed = id => page.waitForFunction(id => !document.getElementById(id).open, id, { timeout: 2000 });

  await page.click("#rename-open");
  await wait(500);
  assert.equal(await state("rename"), "open", "opens");
  assert.equal(await active(), "name", "focus moves into the dialog");
  assert.ok(await page.evaluate(() => { const c = Object.assign(document.createElement("input"), { type: "checkbox" }); document.getElementById("rename").append(c); const h = c.offsetHeight; c.remove(); return h < 30; }), "a checkbox in a dialog is not drawn as a text well");
  assert.equal(await page.evaluate(() => { document.getElementById("rename-open").focus(); return document.activeElement.name; }), "name", "the page behind is inert");
  await page.keyboard.press("Escape");
  assert.equal(await state("rename"), "closing", "Esc plays the exit");
  await page.keyboard.press("z"); await page.keyboard.press("Enter");   // (review: keys reached a leaving dialog)
  assert.equal(await page.inputValue("#rename input"), "Harbourlight", "a key while it leaves does not edit or submit it");
  await closed("rename");
  assert.equal(await active(), "rename-open", "focus returns to the invoker");

  await page.click("#rename-open");
  await wait(500);
  await page.fill("#rename input", "Tidewater", "the page reacts to the close event");
  await page.click("#rename [value=save]");
  await closed("rename");
  assert.equal(await page.evaluate(() => document.getElementById("rename").returnValue), "save", "Enter in the field submits Save, and its value is the returnValue");
  assert.equal(await page.textContent(".name"), "Tidewater", "the page reacts to the close event");

  await page.click("#rename-open");
  await wait(500);
  await page.click("#rename [value=cancel]");
  await closed("rename");
  assert.equal(await page.evaluate(() => document.getElementById("rename").returnValue), "cancel", "a command=close button closes with its value");

  await page.click("#rename-open");
  await wait(500);
  await page.mouse.click(30, 30);
  assert.equal(await state("rename"), "closing", "a backdrop click plays the exit");
  await closed("rename");
  assert.equal(await active(), "rename-open", "focus returns after a backdrop click");

  await page.click("#delete-open");
  await wait(500);
  assert.equal(await page.getAttribute("#delete", "role"), "alertdialog", "alert role");
  assert.equal(await active(), "Cancel", "the alert dialog focuses the safe action");
  await page.mouse.click(30, 30);
  await wait(400);
  assert.equal(await state("delete"), "open", "the alert dialog ignores the backdrop");
  await page.keyboard.press("Escape");
  await closed("delete");
  assert.equal(await active(), "delete-open", "focus returns to the alert invoker");

  // a form in a dialog that the page handles: novalidate, Fields, a Shapes Button that shows its work
  await page.click("#signup-open");
  await wait(500);
  await page.keyboard.press("Enter");                                   // Enter in the empty name field submits
  await wait(300);
  assert.equal(await state("signup"), "open", "an invalid submit keeps the dialog open, even with novalidate");
  assert.equal(await page.locator("#signup .sh-field[data-invalid]").count(), 2, "both messages show");
  assert.equal(await active(), "signup-name", "focus goes to the first wrong field");
  assert.equal(await page.getAttribute("#signup .sh-button", "data-state"), null, "the page's submit listener did not run");
  await page.evaluate(() => (window.sendMs = 600));
  await page.fill("#signup-name", "Ana Lima");
  await page.fill("#signup-email", "ana@fieldwork.org");
  await page.click("#signup .sh-button");
  await wait(150);
  assert.equal(await state("signup"), "open", "a submit the page prevented leaves the dialog open");
  assert.equal(await page.getAttribute("#signup .sh-button", "data-state"), "pending", "the button shows its work");
  await page.evaluate(() => document.querySelector("#signup .sh-button").click());   // a second press while pending is swallowed
  await page.waitForFunction(() => document.querySelector("#signup .sh-button").dataset.state !== "pending", null, { timeout: 2000 });
  assert.equal(await page.getAttribute("#signup .sh-button", "data-state"), "success", "then success");
  assert.equal(await state("signup"), "open", "the success is seen before the dialog goes");
  await closed("signup");
  assert.equal(await page.evaluate(() => document.getElementById("signup").returnValue), "signup", "the page closes it with its value");
  assert.equal(await active(), "signup-open", "focus returns to the opener");
  assert.equal(await page.inputValue("#signup-name"), "", "closing resets the form");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click("#delete-open");
  await wait(30);
  const still = await page.evaluate(() => { const s = getComputedStyle(document.getElementById("delete")); return [s.scale, s.translate]; });
  assert.ok(["1", "none"].includes(still[0]) && /^(none|0px( 0px)?)$/.test(still[1]), `neither scales nor travels under reduced motion (${still})`);
}
