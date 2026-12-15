// Confetti: firing throws the collection's number of pieces from the middle of the element, hidden from
// assistive technology and out of the way of the pointer; the burst cleans up after itself; and under
// reduced motion nothing is thrown at all.
export default async function test({ page, assert, wait }) {
  const layers = () => page.evaluate(() => document.querySelectorAll(".sh-confetti").length);
  await page.evaluate(() => { window.fired = 0; addEventListener("sh-confetti-fire", () => window.fired++); });
  assert.equal(await layers(), 0, "nothing on the page before it fires");

  await page.getByRole("button", { name: "Publish" }).focus();
  await page.keyboard.press("Enter");
  await wait(1200 + 200);                                    // the demo's pretend server, then the burst
  const burst = await page.evaluate(() => {
    const l = document.querySelector(".sh-confetti"), b = document.querySelector(".sh-button").getBoundingClientRect();
    const s = getComputedStyle(l), bits = [...l.children];
    return { n: bits.length, want: parseFloat(s.getPropertyValue("--count")), hidden: l.getAttribute("aria-hidden"), pointer: s.pointerEvents,
      top: l.matches(":popover-open"), dx: Math.abs(l.getBoundingClientRect().left - (b.left + b.width / 2)),
      moved: bits.filter(i => getComputedStyle(i).translate !== "none").length };
  });
  assert.equal(burst.n, burst.want, "throws the collection's number of pieces");
  assert.equal(burst.hidden, "true", "hidden from assistive technology");
  assert.equal(burst.pointer, "none", "does not catch the pointer");
  assert.ok(burst.top, "shown in the top layer");
  assert.ok(burst.dx < 1, "starts from the middle of the element");
  assert.equal(burst.moved, burst.n, "every piece is in flight");
  assert.equal(await page.evaluate(() => window.fired), 1, "sh-confetti-fire is sent once");
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelector(".sh-button")), true, "focus stays on the button");
  await wait(1200);
  assert.equal(await layers(), 0, "the burst removes itself");

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.evaluate(() => window.demo.states.burst());
  assert.equal(await layers(), 0, "nothing is thrown under reduced motion");
  assert.equal(await page.evaluate(() => document.querySelector(".sh-button").dataset.state), "success", "the button still says what happened");
}
