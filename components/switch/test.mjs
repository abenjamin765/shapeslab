// Switch: a native checkbox with role="switch". Space and its label toggle it, the thumb travels to the end,
// disabled does nothing, and under reduced motion the thumb neither travels nor squashes.
export default async function test({ page, assert, wait }) {
  const quiet = page.getByRole("switch", { name: /Quiet alarms at night/ });
  const thumbX = () => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#quiet"), "::before").translate) || 0);

  assert.equal(await quiet.isChecked(), false);
  await quiet.focus();
  await page.keyboard.press("Space");
  assert.equal(await quiet.isChecked(), true, "Space turns it on");
  assert.equal(await page.evaluate(() => document.activeElement.id), "quiet", "focus stays on the switch");
  await wait(700);
  assert.ok(await thumbX() > 15, "the thumb travels to the far end");
  await page.click('label[for="quiet"]');
  assert.equal(await quiet.isChecked(), false, "the label turns it off");

  await page.click("#share", { force: true });
  assert.equal(await page.getByRole("switch", { name: /Share with Ward Seven/ }).isChecked(), false, "disabled does not toggle");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(50);
  await quiet.focus();
  await page.keyboard.press("Space");
  await wait(20);
  assert.ok(await thumbX() > 15, "under reduced motion the thumb is already at the end: no travel");
  const box = await quiet.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await wait(250);
  const scale = await page.evaluate(() => getComputedStyle(document.querySelector("#quiet"), "::before").scale);
  await page.mouse.up();
  assert.ok(scale === "1" || scale === "none", `no squash under reduced motion (${scale})`);
}
