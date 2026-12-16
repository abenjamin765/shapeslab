// Slider: a native range input. Its own keys step it, `input` fires live and `change` on release, aria-valuetext comes
// from format(), the fill is --sh-slider-value; a jump (a key, a click on the track, set()) glides the thumb and a drag
// does not; a datalist draws ticks and marks the value that sits on one; disabled does not answer; RTL fills from the
// right; and under reduced motion nothing glides or swells.
export default async function test({ page, collection, assert, wait }) {
  const vol = "#volume";
  const value = sel => page.$eval(sel, e => +e.value);
  const text = sel => page.getAttribute(sel, "aria-valuetext");
  const prop = (sel, name) => page.$eval(sel, (e, n) => getComputedStyle(e).getPropertyValue(n).trim(), name);
  const glides = sel => page.$eval(sel, e => e.getAnimations().filter(a => !(a instanceof CSSTransition)).length);   // the thumb's glide is the only script animation on it
  const settle = () => page.evaluate(() => Promise.allSettled(document.getAnimations().map(a => a.finished)));
  const count = (sel) => page.evaluate(sel => { const e = document.querySelector(sel); e.__n = { input: 0, change: 0 }; for (const t of ["input", "change"]) e.addEventListener(t, () => e.__n[t]++); }, sel);
  const events = sel => page.$eval(sel, e => e.__n);
  // colours along the middle of an element, read from a screenshot of it
  const strip = async sel => {
    const png = (await page.locator(sel).screenshot()).toString("base64");
    return page.evaluate(async b64 => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0);
      return [0.12, 0.5, 0.9].map(f => [...x.getImageData(Math.floor(f * (img.width - 1)), img.height >> 1, 1, 1).data.slice(0, 3)].join(","));
    }, png);
  };
  const near = (a, b) => a.split(",").every((v, i) => Math.abs(v - b.split(",")[i]) < 24);

  // it is the platform's slider, named by its label, and enhanced
  assert.equal(await page.getByRole("slider", { name: "Volume" }).count(), 1, "a native slider named by its label");
  assert.equal(await page.$eval(vol, e => e.type), "range");
  assert.equal(await page.$eval(vol, e => e.hasAttribute("data-enhanced")), true);
  assert.equal(await text(vol), "60 percent", "format() gives aria-valuetext");
  assert.ok(Math.abs(+await prop(vol, "--sh-slider-value") - .6) < 1e-6, "the fill is the value's fraction");
  assert.equal(await text("#scrub"), "1:20 of 3:04", "the scrubber says the time and the length");

  // the keys are the platform's: arrows step, Home and End go to the ends, Page keys take a bigger step; input is live and change comes with each key
  await count(vol);
  await page.focus(vol);
  await page.keyboard.press("ArrowRight");
  assert.equal(await value(vol), 65, "ArrowRight steps once");
  assert.deepEqual(await events(vol), { input: 1, change: 1 }, "one input and one change per key");
  assert.equal(await text(vol), "65 percent");
  assert.equal(await prop(vol, "--sh-slider-value"), "0.65");
  await page.keyboard.press("ArrowLeft"); assert.equal(await value(vol), 60);
  await page.keyboard.press("End"); assert.equal(await value(vol), 100); assert.equal(await text(vol), "100 percent");
  await page.keyboard.press("Home"); assert.equal(await value(vol), 0);
  await page.keyboard.press("PageUp");
  const paged = await value(vol);
  assert.ok(paged >= 5 && paged <= 20, `Page Up takes a bigger step (${paged})`);
  await page.keyboard.press("PageDown"); assert.equal(await value(vol), 0, "and Page Down takes it back");

  // a jump glides the thumb on the spring; the glide is over when it settles, and the lag is gone
  await page.evaluate(() => window.demo.states.rest()); await settle();
  await page.focus(vol);
  await page.keyboard.press("ArrowRight");
  assert.equal(await glides(vol), 1, "a key glides the thumb");
  assert.notEqual(await prop(vol, "--sh-slider-lag"), "0", "the thumb is behind its value while it glides");
  await settle();
  assert.equal(await glides(vol), 0, "and the glide ends");
  await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft");
  assert.equal(await glides(vol), 1, "a new jump takes over from where the thumb is: still one glide");
  await settle();
  // and from where it is drawn, not from its last target: no snap when a jump lands mid-glide (review, round 2)
  const drawn = await page.evaluate(() => {
    const s = document.getElementById("volume"), at = () => { const cs = getComputedStyle(s); return +cs.getPropertyValue("--sh-slider-value") + +cs.getPropertyValue("--sh-slider-lag"); };
    s.value = 0; s.dispatchEvent(new Event("input")); document.getAnimations().forEach(a => a.finish());
    s.value = 100; s.dispatchEvent(new Event("input")); s.getAnimations().forEach(a => { a.pause(); a.currentTime = 60; });
    const before = at();
    s.value = 50; s.dispatchEvent(new Event("input")); s.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; });
    const after = at(); document.getAnimations().forEach(a => a.finish());
    return [before, after];
  });
  assert.ok(Math.abs(drawn[0] - drawn[1]) < .02, `a jump mid-glide starts where the thumb is drawn (${drawn.map(n => n.toFixed(3))})`);

  // data-continuous: a value that follows the clock does not glide
  await page.focus("#scrub");
  await page.keyboard.press("ArrowRight");
  assert.equal(await text("#scrub"), "1:21 of 3:04");
  assert.equal(await glides("#scrub"), 0, "a continuous slider follows at once");

  // set(): clamped by the platform, glides, and speaks
  await page.evaluate(async () => { const { createSlider } = await import("./slider.js"); window.s = createSlider(document.getElementById("volume"), { format: v => `${v} percent` }); window.s.set(250); });
  assert.equal(await value(vol), 100, "a value above max is clamped");
  assert.equal(await page.evaluate(() => window.s.value()), 100);
  assert.equal(await glides(vol), 1, "set() glides");
  await settle();

  // the pointer: a click on the track jumps and then glides; a drag follows the finger exactly; the thumb is held while pressed
  await page.evaluate(() => window.demo.states.rest()); await settle();
  await count(vol);
  const box = await page.locator(vol).boundingBox();
  const at = f => box.x + 10 + f * (box.width - 20);
  const y = box.y + box.height / 2;
  await page.mouse.click(at(.9), y);
  assert.ok(Math.abs(await value(vol) - 90) <= 5, `a click on the track jumps there (${await value(vol)})`);
  assert.equal(await glides(vol), 1, "the jump glides");
  assert.equal(await page.$eval(vol, e => e.hasAttribute("data-held")), false, "not held once released");
  await settle();
  await page.mouse.move(at(.9), y);
  await page.mouse.down();
  assert.equal(await page.$eval(vol, e => e.hasAttribute("data-held")), true, "held while pressed");
  await page.mouse.move(at(.5), y, { steps: 6 });
  assert.ok(Math.abs(await value(vol) - 50) <= 5, `a drag follows the pointer (${await value(vol)})`);
  assert.equal(await glides(vol), 0, "a drag does not glide");
  await page.mouse.up();
  const n = await events(vol);
  assert.ok(n.input > n.change && n.change >= 1, `input is live, change comes on release (${JSON.stringify(n)})`);

  // ticks: a datalist draws marks and the value that sits on one is marked
  assert.equal(await page.$eval("#bright", e => e.hasAttribute("data-ticks")), true);
  assert.equal((await prop("#bright", "--sh-slider-tick-images")).split("linear-gradient").length - 1, 5, "one mark per option");
  assert.equal(await page.$eval("#bright", e => e.hasAttribute("data-detent")), true, "50 is on a tick");
  await page.focus("#bright"); await page.keyboard.press("ArrowRight");
  assert.equal(await page.$eval("#bright", e => e.hasAttribute("data-detent")), false, "55 is not");
  // the key drops as the thumb lands on the mark, not when the value changes: data-detent goes at once and comes
  // back when the glide reaches the mark (from mark to mark too, so the drop plays every time)
  const landing = async key => {
    await page.evaluate(() => { const el = document.querySelector("#bright"), t = performance.now(); window.seen = []; window.watch?.disconnect(); (window.watch = new MutationObserver(() => window.seen.push(`${el.hasAttribute("data-detent")}@${Math.round(performance.now() - t)}`))).observe(el, { attributeFilter: ["data-detent"] }); });
    await page.keyboard.press(key);
    await wait(700);
    return page.evaluate(() => window.seen.map(s => s.split("@")).map(([on, t]) => [on === "true", +t]));
  };
  await wait(600);   // let 50 → 55 land, so the way back is a glide of its own
  const glide = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--morph-ms")));
  const late = collection === "graphic" ? 50 : 0;   // Graphic's glide has no overshoot, so the thumb reaches the mark as the glide ends
  for (const [key, from] of [["ArrowLeft", "55"], ["End", "50"], ["Home", "100"]]) {
    const seen = await landing(key);
    const went = seen[0]?.[0] === false ? seen[0][1] : 0;   // from a mark, time the landing from the moment it went (a loaded machine can take the key late)
    const on = seen.find(([d]) => d)?.[1] - went;
    assert.ok(on >= 60 && on < glide + late && seen.at(-1)[0], `${from} → a mark: data-detent comes as the thumb lands, after ${on} ms of a ${glide} ms glide (${JSON.stringify(seen)})`);
    if (from !== "55") assert.equal(seen[0][0], false, `${from} → a mark: from a mark it goes first, so the drop plays again`);
  }
  assert.equal(await page.$eval(vol, e => e.hasAttribute("data-ticks")), false, "no list, no marks");

  // disabled: dims to the one token and does not answer
  await page.click("#off", { force: true });
  assert.equal(await value("#off"), 40, "a disabled slider does not move");
  assert.equal(await page.$eval("#off", e => +getComputedStyle(e).opacity), await page.evaluate(() => +getComputedStyle(document.documentElement).getPropertyValue("--sh-disabled")), "disabled is --sh-disabled");

  // min = max draws empty and unavailable
  await page.evaluate(async () => {
    const { createSlider } = await import("./slider.js");
    const e = Object.assign(document.createElement("input"), { type: "range", min: 5, max: 5, value: 5, id: "flat", className: "sh-slider" });
    e.setAttribute("aria-label", "Flat"); document.body.append(e); createSlider(e);
  });
  assert.equal(await page.$eval("#flat", e => e.hasAttribute("data-empty")), true, "min = max is empty");
  assert.equal(await prop("#flat", "--sh-slider-value"), "0");

  // the fill starts at the start edge: left in LTR (60%: filled at 12%, empty at 90%), right in RTL (70%: filled at 90%, empty at 12%)
  await page.evaluate(() => window.demo.states.rest()); await settle();
  const ltr = await strip(vol), rtl = await strip("#rtl"), full = await strip("#full"), zero = await strip("#zero");
  assert.ok(near(ltr[0], full[1]) && !near(ltr[2], full[1]), `LTR: filled at the left, empty at the right (${ltr})`);
  assert.ok(near(rtl[2], full[1]) && !near(rtl[0], full[1]) && !near(zero[2], full[1]), `RTL: filled at the right, empty at the left (${rtl})`);

  // a form reset puts the fill back with the value
  await page.evaluate(async () => {
    const { createSlider } = await import("./slider.js");
    const f = document.createElement("form");
    f.innerHTML = '<input class="sh-slider" id="inform" type="range" value="30" aria-label="In a form">'; document.body.append(f);
    const e = f.firstChild; createSlider(e); e.value = 80; e.dispatchEvent(new Event("input")); f.reset();
  });
  await wait(50);
  assert.equal(await prop("#inform", "--sh-slider-value"), "0.3", "reset: the fill follows the value back");

  // destroy(): the native slider is left, nothing of ours stays
  await page.evaluate(() => { window.s.destroy(); window.s.set(10); });
  assert.equal(await page.$eval(vol, e => [e.hasAttribute("data-enhanced"), e.hasAttribute("aria-valuetext"), e.style.getPropertyValue("--sh-slider-value")].join()), "false,false,", "destroyed: back to the native slider");
  assert.notEqual(await value(vol), 10, "and set() does nothing");

  // reduced motion: a jump moves the thumb in place and a press does not swell it
  await page.evaluate(() => window.demo.states.rest());
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(50);
  await page.focus("#bright"); await page.keyboard.press("ArrowRight");
  assert.equal(await glides("#bright"), 0, "no glide under reduced motion");
  assert.equal(await prop("#bright", "--sh-slider-lag"), "0");
  // where the top edge of the thumb is (of the slider at its right end, with no words above it), in pixels above the track's middle, read from a screenshot of the column through it
  const top = async sel => {
    const png = (await page.screenshot({ clip: await page.$eval(sel, e => { const r = e.getBoundingClientRect(), t = parseFloat(getComputedStyle(e).getPropertyValue("--sh-slider-thumb")); return { x: Math.round(r.right - t / 2), y: Math.round(r.y + r.height / 2 - 30), width: 1, height: 30 }; }) })).toString("base64");
    return page.evaluate(async b64 => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement("canvas"); c.width = 1; c.height = img.height;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0);
      const px = i => [...x.getImageData(0, i, 1, 1).data.slice(0, 3)];
      for (let i = 1; i < img.height; i++) if (px(i).some((v, k) => Math.abs(v - px(i - 1)[k]) > 6)) return img.height - i;   // the first row that is not the one before it
      return 0;
    }, png);
  };
  const press = async (id, on) => { await page.evaluate(([id, on]) => document.getElementById(id).toggleAttribute("data-held", on), [id, on]); await wait(600); };
  const rest = await top("#full");
  await press("full", true);
  assert.ok(Math.abs(await top("#full") - rest) <= 1, `held under reduced motion: the thumb does not scale (top edge ${rest} px, held ${await top("#full")} px)`);
  await press("full", false);
  await page.evaluate(() => (document.documentElement.dataset.motion = "full")); await wait(50);
  await press("full", true);
  assert.ok(Math.abs(await top("#full") - rest) >= 2, `with motion on the same press scales it, so the check above can fail (${rest} px, held ${await top("#full")} px)`);
}
