// Progress: set() fills (--sh-progress), writes aria-valuetext from format, sets data-done at the end and takes it
// off when the value goes down, and clamps; the fill glides on a transition, except in a data-continuous bar and
// under reduced motion; removing the value is indeterminate (and draws a band or stripe, in every engine);
// the bar fills from the start edge (the right, in RTL); without script the native bar still draws its fill.
export default async function test({ page, collection, assert, wait }) {
  const prop = (sel, name) => page.$eval(sel, (e, n) => getComputedStyle(e).getPropertyValue(n).trim(), name);
  const glides = sel => page.$eval(sel, e => e.getAnimations().some(a => a.transitionProperty === "--sh-progress"));
  // the colours drawn along the middle of an element, left to right, read from a screenshot of it
  const strip = async sel => {
    const png = (await page.locator(sel).screenshot()).toString("base64");
    return page.evaluate(async b64 => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0);
      return [0.04, 0.25, 0.5, 0.75, 0.96].map(f => [...x.getImageData(Math.floor(f * (img.width - 1)), img.height >> 1, 1, 1).data.slice(0, 3)].join(","));
    }, png);
  };
  // glass changes a little along its length, so "the same" is within a few levels
  const near = (a, b) => a.split(",").every((v, i) => Math.abs(v - b.split(",")[i]) < 24);
  const jump = () => page.evaluate(() => document.getAnimations().filter(a => a instanceof CSSTransition).forEach(a => a.finish()));   // (the sweep never ends)

  // it is the platform's progress bar, named by its label
  assert.equal(await page.$eval("#upload", e => [e.tagName, e.labels[0].textContent].join("|")), "PROGRESS|Uploading photos");
  assert.equal(await page.$eval("#upload", e => e.hasAttribute("data-enhanced")), true);

  // set(): value, fill, words, done
  await page.evaluate(() => window.demo.states.rest());
  await page.evaluate(async () => { const { createProgress } = await import("./progress.js"); window.up = createProgress(document.getElementById("upload"), { format: v => `${v} of 12 photos` }); });
  await page.evaluate(() => { window.up.set(9); });
  assert.equal(await page.$eval("#upload", e => e.value), 9);
  assert.equal(await page.getAttribute("#upload", "aria-valuetext"), "9 of 12 photos");
  assert.equal(await page.evaluate(() => window.up.value()), 9);
  assert.equal(await page.$eval("#upload", e => e.hasAttribute("data-done")), false);
  assert.equal(await glides("#upload"), true, "a new value glides");
  await jump();
  assert.ok(Math.abs(+await prop("#upload", "--sh-progress") - 9 / 12) < 1e-3, "the fill is 9 of 12");
  await page.evaluate(() => { window.up.set(99); });
  assert.equal(await page.$eval("#upload", e => e.value), 12, "a value above max is clamped");
  assert.equal(await page.$eval("#upload", e => e.hasAttribute("data-done")), true, "data-done at the end");
  await jump();
  await page.evaluate(() => { window.up.set(11); });
  assert.equal(await page.$eval("#upload", e => e.hasAttribute("data-done")), false, "data-done comes off when the value goes down");

  // the fill is drawn from the start edge: left in LTR, right in RTL
  await page.evaluate(() => { window.up.set(6); }); await jump();
  const half = await strip("#upload"), rtl = await strip("#rtl");
  assert.ok(near(half[0], half[1]) && near(half[3], half[4]) && !near(half[0], half[4]), `half full: filled at the left, empty at the right (${half})`);
  assert.ok(near(rtl[3], rtl[4]) && near(rtl[0], rtl[1]) && !near(rtl[0], rtl[4]), `RTL, 40%: filled at the right, empty at the left (${rtl})`);

  // done changes the fill's colour
  await page.evaluate(() => { window.up.set(12); }); await jump();
  const filled = await prop("#upload", "--sh-progress-fill");
  await page.evaluate(() => { window.up.set(11); }); await jump();
  assert.notEqual(await prop("#upload", "--sh-progress-fill"), filled, "done is its own colour");

  // continuous: no transition on the value; the fill is where it was told at once
  await page.evaluate(() => window.demo.states.continuous());
  await page.evaluate(async () => { const { createProgress } = await import("./progress.js"); window.clk = createProgress(document.getElementById("clock")); window.clk.set(107); });
  assert.equal(await glides("#clock"), false, "a continuous bar does not glide");
  assert.ok(Math.abs(+await prop("#clock", "--sh-progress") - 107 / 214) < 1e-3, "and follows at once");
  assert.equal(await page.$eval("#clock", e => e.getAttribute("aria-hidden")), "true");
  await page.evaluate(() => window.demo.states.rest());

  // indeterminate: no value, no words, and something is drawn across the bar (a band, or stripes)
  assert.equal(await page.$eval("#import", e => e.matches(":indeterminate")), true);
  let lit = 1;   // (the band is off the track for part of each pass, so look across one)
  for (let i = 0; i < 9 && lit < 2; i++) { lit = new Set(await strip("#import")).size; if (lit < 2) await wait(250); }
  assert.ok(lit > 1, "the sweep draws something across the track");
  await page.evaluate(() => { window.up.set(null); });
  assert.equal(await page.$eval("#upload", e => e.matches(":indeterminate") && !e.hasAttribute("aria-valuetext")), true, "set(null) is indeterminate and has no words");
  await page.evaluate(() => { window.up.set(3); });
  assert.equal(await page.$eval("#upload", e => !e.matches(":indeterminate") && e.getAttribute("aria-valuetext") === "3 of 12 photos"), true, "and set(n) measures again");

  // the platform's own API stays true on an enhanced bar (the README documents removeAttribute("value") and el.value = n)
  await page.evaluate(() => { window.up.set(12); });
  assert.equal(await page.$eval("#upload", e => e.hasAttribute("data-done")), true);
  await page.evaluate(() => document.getElementById("upload").removeAttribute("value")); await wait(0);
  assert.equal(await page.$eval("#upload", e => e.matches(":indeterminate") && !e.hasAttribute("data-done") && !e.hasAttribute("aria-valuetext")), true, "removeAttribute('value') clears data-done and the words");
  await page.evaluate(() => { document.getElementById("upload").value = 4; }); await wait(0);
  assert.equal(await page.$eval("#upload", e => e.getAttribute("aria-valuetext")), "4 of 12 photos", "el.value = n rewrites the words");
  await jump();
  assert.ok(Math.abs(+await prop("#upload", "--sh-progress") - 4 / 12) < 1e-3, "and moves the fill");
  await page.evaluate(() => { document.getElementById("upload").value = 12; }); await wait(0);
  assert.equal(await page.$eval("#upload", e => e.hasAttribute("data-done")), true, "el.value = max is done");
  await page.evaluate(() => { window.up.set(3); });   // (set() writes the attribute too: it must not loop)
  await wait(50);
  assert.equal(await page.evaluate(() => window.up.value()), 3, "set() settles");

  // without script the native bar draws its fill in the skin's colour
  await page.evaluate(() => {
    const p = document.createElement("progress"); p.className = "sh-progress"; p.id = "plain"; p.max = 100; p.value = 50;
    p.style.cssText = "position:fixed;top:8px;left:8px;width:200px"; document.body.append(p);
  });
  const plain = await strip("#plain");
  assert.ok(!near(plain[0], plain[4]) && near(plain[1], plain[0]) && near(plain[3], plain[4]), `a bar with no script is half filled from the left (${plain})`);
  await page.evaluate(() => document.getElementById("plain").remove());

  // the lifecycle: destroy leaves the native bar
  await page.evaluate(() => { window.clk.destroy(); });
  assert.equal(await page.$eval("#clock", e => e.hasAttribute("data-enhanced")), false);
  await page.evaluate(async () => { const { createProgress } = await import("./progress.js"); createProgress(document.getElementById("clock")); });
  // a position is never done; destroy takes back what set() wrote (review: L5 round 1)
  const ends = await page.evaluate(async () => {
    const { createProgress } = await import("./progress.js");
    const c = document.getElementById("clock"), clock = createProgress(c); clock.set(+c.getAttribute("max") || 1);
    const u = document.getElementById("upload"), up = createProgress(u, { format: v => `${v} of 12 photos` }); up.set(12);
    const before = [c.hasAttribute("data-done"), u.hasAttribute("data-done"), u.getAttribute("aria-valuetext")];
    up.destroy();
    const after = [u.hasAttribute("data-done"), u.getAttribute("aria-valuetext")];
    window.up = createProgress(u, { format: v => `${v} of 12 photos` });
    return { before, after };
  });
  assert.deepEqual(ends.before, [false, true, "12 of 12 photos"], "a data-continuous bar at its end is not done; a task is");
  assert.deepEqual(ends.after, [false, null], "destroy removes data-done and its own aria-valuetext");

  // reduced motion: the value jumps, and the sweep is gone, with a breath where it was
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(50);
  await page.evaluate(() => { window.up.set(10); });
  assert.equal(await glides("#upload"), false, "under reduced motion the fill jumps");
  assert.ok(/sh-progress-breathe/.test(await page.$eval("#import", e => getComputedStyle(e).animationName)), "an unknown wait breathes in place");
  if (collection === "lucent" || collection === "graphic") assert.equal(await page.$eval("#import", e => getComputedStyle(e).backgroundSize.split(",")[0].trim().split(" ")[0]), "0%", "the band has no width left to sweep");
  else {
    const at = () => page.$eval("#import", e => getComputedStyle(e).backgroundPosition);
    const was = await at(); await wait(200);
    assert.equal(await at(), was, "the stripe does not march");
  }
}
