// Expanse: the places stand side by side with the next one showing, a link, the arrow keys, a mouse drag and a
// notch of the wheel each travel one place, the current place is kept in step, the backdrop moves less than the
// places (where the browser can), nothing drifts under reduced motion, and destroy() stacks the places again.
export default async function test({ page, browser, assert, wait }) {
  const state = () => page.evaluate(() => {
    const view = document.querySelector(".sh-expanse-view"), places = [...document.querySelectorAll(".sh-expanse-place")];
    const x = view.getBoundingClientRect().left;
    return {
      at: places.filter(p => Math.abs(p.getBoundingClientRect().left - x) < 2).map(p => p.id).join(),
      current: [...document.querySelectorAll(".sh-expanse-place h2 a[aria-current]")].map(a => a.textContent).join(),
    };
  });
  const arrived = async (id, what) => { await page.waitForFunction(id => { const v = document.querySelector(".sh-expanse-view"); return Math.abs(document.getElementById(id).getBoundingClientRect().left - v.getBoundingClientRect().left) < 2; }, id, { timeout: 4000 }).catch(() => {}); await wait(150); assert.deepEqual(await state(), { at: id, current: id[0].toUpperCase() + id.slice(1) }, what); };

  assert.deepEqual(await state(), { at: "tonight", current: "Tonight" }, "starts on the first place, and its link is the current one");
  const peek = await page.evaluate(() => innerWidth - document.getElementById("tides").getBoundingClientRect().left);
  assert.ok(peek > 60 && peek < 200, `the next place shows at the edge (${peek}px)`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "the page itself does not scroll sideways");

  await page.evaluate(() => { window.changes = []; document.addEventListener("sh-expanse-change", e => window.changes.push(e.detail.place.id)); });
  await page.$eval('.sh-expanse-place h2 a[href="#crew"]', a => a.click());   // as a press would: no scrolling it into view first
  await arrived("crew", "a link travels to its place");
  assert.equal(await page.evaluate(() => document.activeElement.closest("h2")?.id), "h-crew", "and hands focus to the place's heading (its link)");
  assert.equal(await page.evaluate(() => scrollY), 0, "without pulling the page down");

  await page.focus(".sh-expanse-view");
  await page.keyboard.press("Home"); await arrived("tonight", "Home");
  await page.keyboard.press("ArrowRight"); await arrived("tides", "ArrowRight moves one place");
  await page.keyboard.press("End"); await arrived("crew", "End");
  await page.keyboard.press("ArrowLeft"); await arrived("tides", "ArrowLeft moves one place back");

  // a mouse drag of a few hundred pixels, slow enough not to be a throw
  const box = await page.locator(".sh-expanse-view").boundingBox(), y = box.y + box.height - 60;
  await page.mouse.move(box.x + 700, y); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(box.x + 700 - 30 * i, y); await wait(30); }
  await wait(150); await page.mouse.up();
  await arrived("crew", "a mouse drag carries the page to the next place");

  await page.mouse.move(box.x + 400, y);
  await page.mouse.wheel(-120, 0);
  await arrived("tides", "a notch of the wheel is one place");
  assert.equal(await page.evaluate(() => window.changes.at(-1)), "tides", "the change event names the place");

  // the backdrop is wider than the window by a part of the journey, so at the far end it has moved less than the places
  await page.keyboard.press("End"); await arrived("crew", "End again");
  const far = await page.evaluate(() => {
    const f = document.querySelector(".sh-expanse-field").getBoundingClientRect(), v = document.querySelector(".sh-expanse-view");
    return { field: Math.round(-f.left), places: Math.round(v.scrollLeft), ends: Math.abs(f.right - innerWidth) < 2 };
  });
  // decoration: an engine without scroll-driven animation leaves it still, and that is allowed. Chromium has it.
  const drifts = far.field > 0 && far.field < far.places && far.ends;
  assert.ok(drifts || (far.field === 0 && browser !== "chromium"), `the backdrop moved ${far.field}px while the places moved ${far.places}px, and ends at the window's edge`);

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(100);
  assert.equal(await page.evaluate(() => Math.round(document.querySelector(".sh-expanse-field").getBoundingClientRect().left)), 0, "under reduced motion the backdrop does not drift");
  await page.$eval('.sh-expanse-place h2 a[href="#tonight"]', a => a.click());
  assert.deepEqual(await state(), { at: "tonight", current: "Tonight" }, "and a link arrives at once");
  assert.equal(await page.evaluate(() => document.getAnimations().flatMap(a => a.effect.getKeyframes()).filter(k => k.transform || (k.translate && k.translate !== "0px" && k.translate !== "none" && !/^0px/.test(k.translate)) || k.scale).length), 0, "nothing travels under reduced motion");

  await page.evaluate(async () => { const { createExpanse } = await import("./expanse.js"); createExpanse(document.querySelector(".sh-expanse")).destroy(); });
  const stacked = await page.evaluate(() => { const [a, b] = document.querySelectorAll(".sh-expanse-place"); return b.getBoundingClientRect().top >= a.getBoundingClientRect().bottom - 1 && !document.querySelector("[aria-current]"); });
  assert.ok(stacked, "destroy() stacks the places down the page again and clears the current link");
}
