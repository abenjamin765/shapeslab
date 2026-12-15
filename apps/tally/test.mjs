// Tally: the three flows that matter, from the keyboard where a person would use it.
//   node scripts/test-app.mjs tally
// 1. Finishing: Space on a slip's checkbox presses it, it settles into the done pile, the tally counts it, and
//    focus moves to the next open slip. The last open slip of a day throws confetti, once.
// 2. The slip's menu: Move to tomorrow and Delete (asked first) both offer Undo, by the toast's button and ⌘Z/Ctrl+Z.
// 3. New task: an empty submit is refused at the field; a filled one shows its work, closes, and the slip arrives.
// And under reduced motion a finished slip does not travel. The week follows today, so the test pins the date.
import { pin } from "./scenes.mjs";
const badge = (page, project) => page.locator(`[data-project="${project}"] .sh-badge-value:not([data-leaving])`).textContent();
const slip = title => `.slip:has(.slip-title:text-is("${title}"))`;
const inPile = (page, title) => page.locator(`#day-3 .pile ${slip(title)}`).count().then(Boolean);
const active = page => page.evaluate(() => {
  const a = document.activeElement;
  const row = a.matches(".slip-check, .slip-more") && a.closest(".slip");
  return { cls: a.className, title: row ? row.querySelector(".slip-title").textContent : a.textContent.trim() };
});

export default async function test({ page, assert, wait }) {
  await pin(page);   // Thursday 11 December 2025
  assert.match(await page.textContent("#day-3 .day-date"), /^Today · 11 December$/, "today is Thursday 11 December");
  assert.equal(await page.textContent(".island-week"), "8–12 December");
  const halden = Number(await badge(page, "halden"));
  const mod = await page.evaluate(() => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "Meta" : "Control"));

  /* ── 1. finishing ── */
  await page.focus(`${slip("Proofread pages 1–32")} .slip-check`);
  await page.keyboard.press("Space");
  await wait(150);
  assert.ok(await page.locator(`${slip("Proofread pages 1–32")}[data-pressed]`).count(), "the slip is pressed down while its mark draws");
  assert.equal(await inPile(page, "Proofread pages 1–32"), false, "it waits before it moves");
  await wait(800);
  assert.ok(await inPile(page, "Proofread pages 1–32"), "it settles into the done pile");
  assert.equal(await page.textContent("#day-3 .marks-count"), "3 of 6 done", "the tally counts it");
  const f = await active(page);
  assert.ok(f.cls.includes("slip-check") && f.title === "Accessibility pass on the booking screens", `focus moves to the next open slip (was ${f.title})`);
  assert.equal(Number(await badge(page, "halden")), halden - 1, "the project's badge counts down");
  assert.match(await page.textContent("#status"), /Finished Proofread pages 1–32\. 3 left on Thursday/, "it is announced");
  // the last open slip of Wednesday: confetti, once
  await page.click('[role="tab"][aria-controls="day-2"]');
  await wait(600);
  await page.click(`${slip("Offline timetable screen")} .sh-list-main`);   // pressing the slip, not just its box
  await wait(60);
  assert.equal(await page.locator(".sh-confetti").count(), 1, "confetti for the day's last slip");
  await wait(1400);
  assert.match(await page.textContent("#day-2 .day-empty"), /Wednesday is done/);
  await page.click(`#day-2 ${slip("Offline timetable screen")} .slip-check`);   // open it again…
  await wait(300);
  await page.click(`#day-2 ${slip("Offline timetable screen")} .slip-check`);   // …and finish it again
  await wait(60);
  assert.equal(await page.locator(".sh-confetti").count(), 0, "only once");
  await page.click('[role="tab"][aria-controls="day-3"]');
  await wait(600);

  /* ── 2. the menu: move to tomorrow, delete, undo ── */
  await page.focus(`${slip("Gift box insert illustration")} .slip-more`);
  await page.keyboard.press("Enter");
  await wait(400);
  assert.equal((await active(page)).title, "Details", "the menu opens on its first item");
  await page.keyboard.press("ArrowDown");
  assert.equal((await active(page)).title, "Move to tomorrow");
  await page.keyboard.press("Enter");
  await wait(700);
  assert.equal(await page.locator(`#day-3 ${slip("Gift box insert illustration")}`).count(), 0, "it leaves Thursday");
  assert.equal(await page.locator(`#day-4 ${slip("Gift box insert illustration")}`).count(), 1, "it is on Friday");
  assert.match(await page.textContent(".sh-toast"), /Moved to Friday\s*Undo/);
  assert.ok((await active(page)).cls.includes("slip-check"), "focus lands on a neighbouring slip");
  await page.keyboard.press(`${mod}+z`);
  await wait(700);
  assert.equal(await page.locator(`#day-3 ${slip("Gift box insert illustration")}`).count(), 1, "⌘Z puts it back");
  assert.ok((await active(page)).title === "Gift box insert illustration", "focus goes back to it");

  await page.keyboard.press("ArrowDown");   // opens the menu at its first item
  await wait(400);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await wait(600);
  assert.equal(await page.getAttribute("#delete", "open"), "", "delete asks first");
  assert.equal((await active(page)).title, "Keep it", "the safe button has focus");
  await page.focus("#delete [data-danger]");   // WebKit's Tab skips buttons unless the system says otherwise
  await page.keyboard.press("Enter");
  await wait(800);
  assert.equal(await page.locator(slip("Gift box insert illustration")).count(), 0, "deleted");
  await page.click(".sh-toast-action");
  await wait(700);
  assert.equal(await page.locator(`#day-3 ${slip("Gift box insert illustration")}`).count(), 1, "Undo brings it back");

  /* ── 3. new task ── */
  await page.click("#new-task-button");
  await wait(600);
  assert.equal((await active(page)).cls, "", "focus moves into the dialog");
  await page.keyboard.press("Enter");   // submit empty
  await wait(300);
  assert.equal(await page.getAttribute("#nt-what", "aria-invalid"), "true", "an empty task is refused");
  assert.equal(await page.evaluate(() => document.activeElement.id), "nt-what", "focus goes to the field");
  await page.keyboard.type("Proofread the cover");
  await page.fill("#nt-est", "ninety");
  await page.selectOption("#nt-who", "priya");
  await page.keyboard.press("Enter");
  await wait(300);
  assert.equal(await page.evaluate(() => document.activeElement.id), "nt-est", "a wrong estimate is refused");
  await page.fill("#nt-est", "1h 30m");
  await page.check("#nt-remind");
  await page.click("#new-task .sh-button");
  await wait(200);
  assert.equal(await page.getAttribute("#new-task .sh-button", "data-state"), "pending", "the button shows it is working");
  await wait(800);
  assert.equal(await page.getAttribute("#new-task .sh-button", "data-state"), "success", "then that it worked");
  await wait(1400);
  assert.equal(await page.getAttribute("#new-task", "open"), null, "the dialog closes");
  assert.equal(await page.evaluate(() => document.activeElement.id), "new-task-button", "focus returns to New task");
  assert.match(await page.textContent(`#day-3 ${slip("Proofread the cover")}`), /Kettle|Northlight/, "the slip is on Thursday");
  assert.match(await page.textContent(`#day-3 ${slip("Proofread the cover")} .slip-est`), /1h 30m/);

  /* ── reduced motion: nothing travels ── */
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(`${slip("Write the beta invite email")} .slip-check`);
  await wait(60);
  assert.equal(await page.locator(slip("Write the beta invite email")).evaluate(li => getComputedStyle(li).translate.replace(/^0px$/, "none")), "none", "pressed, it does not go down");
  await wait(700);
  const moving = await page.evaluate(() => document.getAnimations().filter(a => a.effect?.getKeyframes().some(k => k.translate && k.translate !== "0 0" && k.translate !== "0px 0px")).length);
  assert.equal(moving, 0, "no slip glides under reduced motion");

  /* ── the week follows today: on a Saturday it is the coming week, and Monday is today ── */
  await pin(page, new Date(2025, 11, 13, 10));
  assert.equal(await page.getAttribute('[role="tab"][aria-current="date"]', "aria-label"), "Monday 15", "on a Saturday, Monday is today");
  assert.equal(await page.textContent(".island-week"), "15–19 December");
  assert.equal(await page.locator("#day-4 .pile .slip").count(), 0, "later days are all open");
}
