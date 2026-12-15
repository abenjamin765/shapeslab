// Checkbox: native input. Space and its label toggle it, the mark ends fully drawn, a mixed parent reads as
// mixed, disabled does nothing, and under reduced motion the mark is not wiped and the fill does not scale.
export default async function test({ page, assert, wait }) {
  const fluids = page.getByRole("checkbox", { name: "Fluids checked for bed 4" });
  const all = page.getByRole("checkbox", { name: "Handover checklist" });
  const style = (sel, pseudo, prop) => page.evaluate(([s, p, q]) => getComputedStyle(document.querySelector(s), p)[q], [sel, pseudo, prop]);
  const box = ".checklist li:nth-child(2) .sh-checkbox";

  assert.equal(await page.evaluate(() => document.querySelector("#all").indeterminate), true, "parent starts mixed");
  assert.equal(await page.evaluate(() => document.querySelector("#all").matches(":indeterminate")), true);
  await fluids.focus();
  await page.keyboard.press("Space");
  assert.equal(await fluids.isChecked(), true, "Space checks it");
  assert.equal(await page.evaluate(() => document.activeElement.closest("label").textContent.trim()), "Fluids checked for bed 4", "focus stays");
  await wait(700);
  assert.equal(await style(box, "::after", "opacity"), "1");
  assert.match(await style(box, "::after", "clipPath"), /^inset\((0(px|%)? ?)+\)$/, "the tick ends fully drawn");
  await page.click("label:has-text('Family call logged')");
  assert.equal(await all.isChecked(), true, "all three checked: the parent is checked");
  await page.click(".checklist .all");
  assert.equal(await fluids.isChecked(), false, "the parent clears its items");
  await page.click("label:has-text('Discharge letter')", { force: true });
  assert.equal(await page.getByRole("checkbox", { name: /Discharge letter/ }).isChecked(), false, "disabled does not toggle");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(300);
  await fluids.focus();
  await page.keyboard.press("Space");
  await wait(20);
  assert.match(await style(box, "::after", "clipPath"), /^inset\((0(px|%)? ?)+\)$/, "under reduced motion the tick is not wiped in");
  const scale = await style(box, "::before", "scale");
  assert.ok(scale === "1" || scale === "none", `the fill does not scale under reduced motion (${scale})`);
}
