// Setting row: the label is the control's label and the whole row is its target; the hint describes the control
// without joining its name; keys reach every control; a disabled row ignores its label; under reduced motion a
// pressed row's chevron does not travel.
export default async function test({ page, assert, wait, dim }) {
  const checked = id => page.$eval(`#${id}`, i => i.checked);

  // names and descriptions, as a screen reader gets them
  assert.equal(await page.getByRole("switch", { name: "Tint the room with the artwork", exact: true }).count(), 1, "the label alone names the switch");
  assert.equal(await page.$eval("#tint", i => document.getElementById(i.getAttribute("aria-describedby")).textContent.trim()), "The cover of what’s playing lights everything behind it.", "the hint describes it");
  assert.equal(await page.getByRole("combobox", { name: "Streaming quality" }).count(), 1, "a select at the end takes the row's label");
  assert.equal(await page.getByRole("button", { name: "Clear", exact: true }).count(), 1, "a button at the end keeps its own words");

  // the label, and anywhere on the row, operates the control
  const before = await checked("remaining");
  await page.click('label[for="remaining"]');
  assert.equal(await checked("remaining"), !before, "clicking the label toggles the switch");
  const hint = await page.locator("#tint-hint").boundingBox();
  const t0 = await checked("tint");
  await page.mouse.click(hint.x + 20, hint.y + hint.height / 2);
  assert.equal(await checked("tint"), !t0, "clicking the hint (anywhere on the row) toggles the switch");

  // keys (WebKit does not Tab to checkboxes by default, so focus directly)
  await page.focus("#remaining");
  const k0 = await checked("remaining");
  await page.keyboard.press("Space");
  assert.equal(await checked("remaining"), !k0, "Space toggles the focused switch");
  assert.equal(await page.$eval("#remaining", i => i.getAttribute("role")), "switch");

  // disabled: the label does nothing
  const d0 = await checked("crossfade");
  await page.click('label[for="crossfade"]', { force: true });
  assert.equal(await checked("crossfade"), d0, "a disabled row ignores its label");

  // a row that opens something is one link the width of the row, and Enter follows it
  await page.evaluate(() => { window.__opened = 0; document.querySelector("a.sh-setting").addEventListener("click", () => window.__opened++); });
  await page.focus("a.sh-setting");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => window.__opened), 1, "Enter opens a link row");
  const [row, group] = await page.$eval("a.sh-setting", a => [a, a.parentElement].map(e => e.getBoundingClientRect().width));
  assert.ok(row >= group, `the link row spans the group (${row} ≥ ${group})`);

  // reduced motion: pressing a link row does not nudge its chevron
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  const box = await page.locator("a.sh-setting").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await wait(300);
  const moved = await page.$eval("a.sh-setting svg", s => getComputedStyle(s).translate);
  await page.mouse.up();
  assert.ok(moved === "none" || /^0(px)?( 0(px)?)?$/.test(moved), `no travel under reduced motion (${moved})`);

  // in a Dialog, which greys the labels of its form, a row's label keeps the ink
  const [label, ink, plain] = await page.evaluate(() => {
    const d = Object.assign(document.createElement("dialog"), { className: "sh-dialog" });
    d.innerHTML = '<div class="sh-settings"><div class="sh-setting"><label class="sh-setting-label" for="in-dialog">Remind me</label><input class="sh-switch" id="in-dialog" type="checkbox" role="switch"></div></div><span style="color: var(--ink)"></span><label></label>';
    document.body.append(d);
    d.show();
    const c = sel => getComputedStyle(d.querySelector(sel)).color, out = [c(".sh-setting-label"), c("span"), c(":scope > label")];
    d.remove();
    return out;
  });
  assert.equal(label, ink, `a row's label in a Dialog is the ink (${label}; the Dialog's own labels are ${plain})`);

  // one disabled option does not dim the row; a disabled control does
  const dims = await page.evaluate(() => {
    const s = document.querySelector("#quality"), l = s.closest(".sh-setting").querySelector(".sh-setting-label");
    s.options[2].disabled = true; const option = getComputedStyle(l).opacity;
    s.options[2].disabled = false; s.disabled = true; const control = getComputedStyle(l).opacity; s.disabled = false;
    return [option, control];
  });
  assert.deepEqual(dims, ["1", dim], `a disabled option leaves the row alone, a disabled select dims it (${dims})`);

  // in a narrow row a long value gives way with an ellipsis and the label keeps its share
  const narrow = await page.evaluate(() => {
    const v = document.querySelector(".sh-setting-value"), row = v.closest(".sh-setting"), was = v.firstChild.data;
    v.firstChild.data = "Mira Okafor and the Night Choir, and a great many more"; row.style.width = "300px";
    const out = [Math.round(row.querySelector(".sh-setting-label").getBoundingClientRect().width), v.getBoundingClientRect().right <= row.getBoundingClientRect().right + .5, v.scrollWidth > v.clientWidth];
    v.firstChild.data = was; row.style.width = "";
    return out;
  });
  assert.ok(narrow[0] >= 100 && narrow[1] && narrow[2], `the label keeps its width beside a long value (label ${narrow[0]}px, inside ${narrow[1]}, cut ${narrow[2]})`);
}
