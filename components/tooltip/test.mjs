// Tooltip: waits before showing on hover, shows at once on keyboard focus, skips the wait while warm, stays up
// while hovered, goes on Esc without moving focus, labels its trigger, and does not travel under reduced motion.
export default async function test({ page, browser, assert, wait }) {
  const open = () => page.evaluate(() => [...document.querySelectorAll(".sh-tooltip")].filter(t => t.matches(":popover-open") && !t.hasAttribute("data-closing")).map(t => t.id).join());
  const center = async sel => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const [b1, b2, b3] = await Promise.all([1, 2, 3].map(i => center(`.toolbar button:nth-child(${i})`)));

  assert.equal(await page.evaluate(() => document.querySelector(".toolbar button").getAttribute("aria-labelledby")), "tip-like");
  assert.equal(await page.getAttribute("#tip-like", "role"), "tooltip", "role=tooltip");

  await page.mouse.move(...b2);
  await wait(200);
  assert.equal(await open(), "", "hover waits before showing");
  await wait(500);
  assert.equal(await open(), "tip-copy", "then shows");
  await page.mouse.move(...b3, { steps: 4 });
  await wait(60);
  assert.equal(await open(), "tip-pdf", "warm: the neighbour shows at once and the first goes");
  const tip = await page.locator("#tip-pdf").boundingBox();
  await page.mouse.move(tip.x + tip.width / 2, tip.y + tip.height / 2, { steps: 4 });
  await wait(300);
  assert.equal(await open(), "tip-pdf", "it stays up while the pointer is on it");
  await page.mouse.move(...b3);
  await page.keyboard.press("Escape");
  await wait(300);
  assert.equal(await open(), "", "Esc dismisses it");

  await page.mouse.move(20, 20);
  await wait(900);
  await page.mouse.move(...b1);
  await wait(200);
  assert.equal(await open(), "", "after the warm window the wait comes back");
  await page.mouse.move(20, 20);
  await wait(300);

  await page.evaluate(() => document.body.focus());
  await page.keyboard.press(browser === "webkit" ? "Alt+Tab" : "Tab");
  await wait(60);
  assert.equal(await open(), "tip-like", "keyboard focus shows it at once");
  await page.keyboard.press("Escape");
  await wait(300);
  assert.equal(await open(), "", "Esc dismisses it");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-labelledby")), "tip-like", "focus stays on the trigger");
  await page.keyboard.press(browser === "webkit" ? "Alt+Tab" : "Tab");
  await wait(300);
  await page.keyboard.press(browser === "webkit" ? "Alt+Tab" : "Tab");
  await wait(60);
  assert.equal(await open(), "tip-pdf", "tabbing along the toolbar moves the tooltip");
  await page.evaluate(() => document.activeElement.blur());
  await wait(900);

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.mouse.move(...b1);
  await page.waitForFunction(() => document.getElementById("tip-like").matches(":popover-open"));
  const [scale, translate] = await page.evaluate(() => { const s = getComputedStyle(document.getElementById("tip-like")); return [s.scale, s.translate]; });
  assert.ok(["1", "none"].includes(scale) && ["none", "0px"].includes(translate), `no scale or travel under reduced motion (${scale}, ${translate})`);   // Graphic never scales: none

  // A modal that opens while the tooltip is up closes it; the next Esc must reach the modal, not a listener left behind.
  await page.mouse.move(0, 0);
  for (let i = 0; i < 12 && (await open()) !== "tip-like"; i++) { await page.keyboard.press(browser === "webkit" ? "Alt+Tab" : "Tab"); await wait(80); }
  assert.equal(await open(), "tip-like", "shown again from the keyboard");
  await page.evaluate(() => { const d = document.body.appendChild(Object.assign(document.createElement("dialog"), { id: "probe", innerHTML: "<button>ok</button>" })); d.showModal(); });
  await wait(400);
  await page.keyboard.press("Escape");
  await wait(100);
  assert.equal(await page.evaluate(() => document.getElementById("probe").open), false, "Esc closes a modal opened over the tooltip");
}
