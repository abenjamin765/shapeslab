// Button: keyboard to pending to success without changing width or losing focus; clicks are swallowed while
// pending; the outcome is announced; under reduced motion nothing scales or travels.
export default async function test({ page, assert, wait, dim }) {
  // Icon button: every one has a name; one without a name is reported; it presses, shows pending and keeps focus
  // and its round size like any Button; under reduced motion its parts neither scale nor blur.
  const names = await page.$$eval(".sh-icon-button", els => els.map(b => {
    const by = b.getAttribute("aria-labelledby");
    return (b.getAttribute("aria-label") || (by && by.split(" ").map(id => document.getElementById(id)?.textContent).join(" ")) || b.title || "").trim();
  }));
  assert.ok(names.length >= 5 && names.every(Boolean), `every icon button has an accessible name (${names.map(n => n || "∅").join(", ")})`);
  const warned = await page.evaluate(async () => {
    const { createButton } = await import("./button.js");
    const b = document.createElement("button"); b.className = "sh-button sh-icon-button"; b.innerHTML = '<svg viewBox="0 0 16 16"><path d="M4 4l8 8"/></svg>';
    document.body.append(b); let said = ""; const warn = console.warn; console.warn = m => (said = String(m));
    createButton(b).destroy(); console.warn = warn; b.remove(); return said;
  });
  assert.ok(/needs a name/.test(warned), "an icon button without a name is reported");
  const size = () => page.$eval("#save", b => `${b.offsetWidth}x${b.offsetHeight}`);   // the layout box: a key that is still going down is scaled, not resized
  const s0 = await size();
  assert.equal(s0, "40x40", "a medium icon button is 2.5rem round");
  await page.focus("#save");
  await page.keyboard.press("Enter");
  await wait(60);
  assert.equal(await page.getAttribute("#save", "data-state"), "pending");
  assert.equal(await page.getAttribute("#save", "aria-disabled"), "true");
  assert.equal(await size(), s0, "pending keeps the size");
  await wait(1400);
  assert.equal(await page.getAttribute("#save", "data-state"), "success");
  assert.equal(await page.evaluate(() => document.activeElement.id), "save", "focus stays on the icon button");
  assert.equal(await page.evaluate(() => document.querySelector('[role="status"]').textContent), "Downloaded", "the outcome is read out");
  assert.equal(await page.$eval("#save", b => b.querySelector('[data-outcome="success"] > span').getBoundingClientRect().width), 0, "the outcome words are not drawn in the round button");
  const sizes = await page.$$eval('.sh-icon-button:is([data-size="s"], [data-size="l"])', els => els.map(b => b.getBoundingClientRect().width));
  assert.ok(sizes.includes(32) && sizes.includes(56), `small is 2rem and large is 3.5rem (${sizes})`);
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.evaluate(() => document.querySelector("#save").blur());
  await wait(3000);   // let the success outcome go back to rest, and its parts settle at the reduced values
  await page.click("#save");
  await wait(80);
  const still = await page.$eval("#save", b => [...b.children].map(c => getComputedStyle(c)).map(s => [s.scale, s.filter]));
  assert.ok(still.every(([sc, f]) => (sc === "1" || sc === "none") && (f === "none" || f === "blur(0px)")), `under reduced motion the icon's parts neither scale nor blur (${JSON.stringify(still)})`);
  await wait(1400);
  await page.evaluate(() => delete document.documentElement.dataset.motion);

  const publish = ".actions .sh-button:not([data-variant])", draft = '.actions .sh-button[data-variant="secondary"]';
  const width = s => page.evaluate(s => document.querySelector(s).getBoundingClientRect().width, s);
  const attr = (s, a) => page.getAttribute(s, a);
  const w0 = await width(publish);

  await page.focus(publish);   // (WebKit does not Tab to buttons by default, so focus it directly)
  await page.keyboard.press("Enter");
  await wait(60);
  assert.equal(await attr(publish, "data-state"), "pending");
  assert.equal(await attr(publish, "aria-disabled"), "true", "pending is aria-disabled, not disabled");
  assert.equal(await width(publish), w0, "pending keeps the width");

  await page.evaluate(s => { window.__clicks = 0; document.querySelector(s).addEventListener("click", () => window.__clicks++); }, publish);
  await page.keyboard.press("Enter");
  await page.evaluate(s => document.querySelector(s).click(), publish);
  assert.equal(await page.evaluate(() => window.__clicks), 0, "clicks are swallowed while pending");

  await wait(1500);
  assert.equal(await attr(publish, "data-state"), "success");
  assert.equal(await attr(publish, "aria-disabled"), null);
  assert.equal(await width(publish), w0, "success keeps the width");
  assert.equal(await page.evaluate(() => document.activeElement.classList.contains("sh-button")), true, "focus stays on the button");
  assert.equal(await page.evaluate(() => document.querySelector('[role="status"]').textContent), "Published", "the outcome is announced");
  assert.equal(await page.evaluate(s => document.querySelector(s).textContent.trim().startsWith("Publish"), publish), true, "name keeps its label first");

  // reduced motion: an error neither scales its parts nor shakes
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(draft);
  await wait(1250);
  assert.equal(await attr(draft, "data-state"), "error");
  await wait(60);
  const moved = await page.evaluate(s => {
    const b = document.querySelector(s);
    const scales = [...b.children].map(c => getComputedStyle(c).scale);
    return { scales, x: parseFloat(getComputedStyle(b).translate.split(" ")[0]) || 0 };
  }, draft);
  assert.ok(moved.scales.every(v => v === "1" || v === "none"), `nothing scales under reduced motion (${moved.scales})`);
  assert.equal(moved.x, 0, "no shake under reduced motion");
  assert.equal(await page.evaluate(() => document.querySelector('[role="status"]').textContent), "Couldn’t save");

  // created twice (an effect re-running) it still has one set of parts; destroyed, it changes nothing
  const twice = await page.evaluate(async () => {
    const { createButton } = await import("./button.js");
    const b = document.createElement("button"); b.className = "sh-button"; b.textContent = "Go"; document.body.append(b);
    createButton(b); const h = createButton(b);
    const n = [b.querySelectorAll(".sh-button-spinner").length, b.querySelectorAll(".sh-button-outcome").length];
    h.destroy(); h.pending();
    const out = [...n, b.dataset.state ?? "rest"]; b.remove(); return out;
  });
  assert.deepEqual(twice, [1, 2, "rest"], `one spinner and two outcomes after two creates; inert after destroy (${twice})`);

  // disabled: dimmed to --sh-disabled, and nothing under the pointer (so it neither lights nor goes down)
  await page.evaluate(() => window.demo.states.disabled());
  assert.equal(await page.evaluate(() => { const s = getComputedStyle(document.querySelector(".actions .sh-button")); return [s.opacity, s.pointerEvents].join(); }), `${dim},none`);
}
