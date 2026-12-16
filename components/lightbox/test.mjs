// Lightbox: opens from a tile, pages with the arrow keys, closes on Esc back to the tile's button, and does not travel under reduced motion.
export default async function test({ page, browser, assert, wait }) {
  const title = () => page.textContent(".sh-lightbox-title");
  const isOpen = () => page.evaluate(() => document.querySelector(".sh-lightbox").open);
  assert.equal(await isOpen(), false, "starts closed");

  await page.focus(".sh-tile-open");
  await page.keyboard.press("Enter");
  await wait(1000);
  assert.equal(await isOpen(), true, "Enter on the tile title opens it");
  assert.equal(await title(), "Harbourlight", "shows the tile's case study");
  assert.equal(await page.textContent(".sh-lightbox-next .sh-lightbox-pager-name"), "Ward Six", "Next names the next project");
  assert.equal(await page.textContent(".sh-lightbox-prev .sh-lightbox-pager-name"), "Tower", "Previous wraps to the last project");

  await page.keyboard.press("ArrowRight");
  await wait(900);
  assert.equal(await title(), "Ward Six", "ArrowRight pages forward");
  await page.keyboard.press("ArrowLeft");
  await wait(900);
  await page.keyboard.press("ArrowLeft");
  await wait(900);
  assert.equal(await title(), "Tower", "ArrowLeft pages back and wraps");
  await page.click(".sh-lightbox-next");
  await wait(900);
  assert.equal(await title(), "Harbourlight", "the Next button pages and wraps");

  assert.equal(await page.evaluate(() => document.querySelector(".sh-lightbox-scroll").scrollHeight > document.querySelector(".sh-lightbox-scroll").clientHeight), true, "the content scrolls inside the pane");

  await page.keyboard.press("Escape");
  await wait(900);
  assert.equal(await isOpen(), false, "Esc closes");
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Harbourlight", "focus returns to the tile's button");

  await page.click(".sh-tile:nth-child(2) .sh-tile-open");
  await wait(900);
  await page.click(".sh-lightbox-close");
  await wait(900);
  assert.equal(await isOpen(), false, "the close button closes");
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Ward Six", "focus returns to the tile that opened it");
  assert.equal(await page.evaluate(() => "shLightbox" in document.documentElement.dataset), false, "once it is done, the page's own View Transitions are left alone");

  const toMs = value => { const n = parseFloat(value); return /ms\s*$/.test(String(value).trim()) ? n : n * 1000; };
  /* Read the root group's duration while the Lightbox's own transition is ready. mode "no-types" hides the
     selector; "reject-object" makes the options form throw. Both must still open, on the browser's timing. */
  const duringOpen = mode => page.evaluate(async mode => {
    const root = document.documentElement;
    const realSupports = CSS.supports.bind(CSS);
    const realStart = document.startViewTransition.bind(document);
    if (mode === "no-types") CSS.supports = arg => String(arg).includes("active-view-transition-type") ? false : realSupports(arg);
    let group = "", active = false, sawFunction = false;
    document.startViewTransition = arg => {
      if (typeof arg === "function") sawFunction = true;
      if (mode === "reject-object" && arg && typeof arg !== "function") throw new TypeError("options");
      const vt = realStart(arg);
      vt.ready.then(() => {
        group = getComputedStyle(root, "::view-transition-group(root)").animationDuration;
        try { active = root.matches(":active-view-transition-type(sh-lightbox)"); } catch { active = false; }
      }).catch(() => {});
      return vt;
    };
    try {
      document.querySelector(".sh-tile-open").click();
      const until = performance.now() + 2500;
      while (!group && performance.now() < until) await new Promise(r => setTimeout(r, 20));
      return { group, active, sawFunction, open: document.querySelector(".sh-lightbox").open, morph: parseFloat(getComputedStyle(root).getPropertyValue("--morph-ms")), types: realSupports("selector(:active-view-transition-type(sh-lightbox))") };
    } finally {
      CSS.supports = realSupports;
      document.startViewTransition = realStart;
    }
  }, mode);
  const settle = async () => { await wait(900); if (await isOpen()) { await page.keyboard.press("Escape"); await wait(900); } };

  const own = await duringOpen("real");
  assert.equal(own.open, true, "opens while its timing is measured");
  if (own.types) {
    assert.equal(own.active, true, "the Lightbox's transition carries the sh-lightbox type");
    assert.ok(Math.abs(toMs(own.group) - own.morph) < 2, `the Lightbox keeps its spring (${own.group}, --morph-ms ${own.morph})`);
  } else {
    console.log(`    ${browser}: no view-transition types; the Lightbox uses the browser's timing`);
    assert.ok(Math.abs(toMs(own.group) - own.morph) > 20, `without types the Lightbox uses the browser's timing (${own.group}), not ${own.morph}ms`);
  }
  await settle();

  const noTypes = await duringOpen("no-types");
  assert.equal(noTypes.open, true, "still opens when transition types are unavailable");
  assert.equal(noTypes.active, false, "no type is set on that fallback");
  assert.ok(Math.abs(toMs(noTypes.group) - noTypes.morph) > 20, `fallback timing is the browser's (${noTypes.group}), not the spring`);
  await settle();

  const rejected = await duringOpen("reject-object");
  assert.equal(rejected.open, true, "still opens when startViewTransition rejects an options object");
  assert.equal(rejected.sawFunction, true, "it retries with a callback and does not throw");
  assert.ok(Math.abs(toMs(rejected.group) - rejected.morph) > 20, `a rejected options object falls back to the browser's timing (${rejected.group})`);
  await settle();

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(".sh-tile-open");
  await wait(400);
  assert.equal(await isOpen(), true, "opens under reduced motion");
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.transitionProperty === undefined && a.effect?.pseudoElement?.startsWith("::view-transition")).length), 0, "no view transition under reduced motion");
  // count the fades as they start: the fade is 120 ms long, too short to catch by looking afterwards
  await page.evaluate(() => { const animate = Element.prototype.animate; window.fades = 0; Element.prototype.animate = function (frames, o) { if (this.matches(".sh-lightbox-body") && frames[0]?.opacity === 0) window.fades++; return animate.call(this, frames, o); }; });
  await page.keyboard.press("ArrowRight");
  await wait(50);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".sh-lightbox-body")).translate), "none", "the pager does not slide under reduced motion");
  assert.equal(await page.evaluate(() => window.fades), 1, "the next project fades in under reduced motion");

  await page.evaluate(() => document.querySelector(".sh-lightbox").addEventListener("sh-lightbox-fill", e => (window.filled = e.detail.tile.querySelector(".sh-tile-title").textContent.trim() === document.querySelector(".sh-lightbox-title").textContent)));
  await page.keyboard.press("ArrowRight");
  await wait(50);
  assert.equal(await page.evaluate(() => window.filled), true, "sh-lightbox-fill fires with the tile whose content the sheet now holds");

  // dist/lucent.css is on the page, and the transition is the page's own: the Lightbox's spring must not apply.
  await page.goto(new URL("foreign-vt.html", page.url()).href);
  const leak = await page.evaluate(() => window.measure());
  assert.ok(leak.morph > 0, "the page loaded dist/lucent.css (--morph-ms is set)");
  assert.ok(Math.abs(leak.kitMs - leak.browserMs) < 2, `a page's own View Transition keeps the browser's timing (${leak.kit}), same as a page without the kit (${leak.browser})`);
  assert.ok(Math.abs(leak.kitMs - leak.morph) > 20, `that timing is not the Lightbox spring (${leak.morph}ms)`);
}
