// Tally's scenes for scripts/app-shots.mjs. Each leaves the app in one state worth looking at.
const slip = title => `.slip:has(.slip-title:text-is("${title}"))`;
// The week is derived from today (data.js); shots and tests pin today to Thursday 11 December 2025, 10:00.
// It reloads, so it keeps a data-motion the runner set, and lets the page settle as the runner does (900ms).
export async function pin(page, when = new Date(2025, 11, 11, 10)) {
  const motion = await page.evaluate(() => document.documentElement.dataset.motion);
  await page.clock.setFixedTime(when);
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready !== undefined);
  if (motion) await page.evaluate(m => (document.documentElement.dataset.motion = m), motion);
  await page.waitForTimeout(900);
}
const scenes = {
  main: async () => {},
  full: async () => "full",
  head: async ({ page }) => { const b = await page.locator(".sheet").boundingBox(); return { x: b.x - 20, y: b.y - 20, width: b.width + 40, height: 420 }; },
  side: async ({ page }) => { const b = await page.locator(".who").boundingBox(); return { x: b.x - 20, y: b.y - 20, width: b.width + 40, height: 520 }; },
  // the moment a slip is pressed: down on its ledge, the tick drawing
  pressing: async ({ page, wait }) => {
    await page.locator(`${slip("Write the beta invite email")} .sh-list-main`).click();
    await wait(260);
  },
  // mid-flight to the pile
  settling: async ({ page, wait }) => {
    await page.locator(`${slip("Write the beta invite email")} .sh-list-main`).click();
    await wait(560 + 150);
  },
  finished: async ({ page, wait }) => {
    await page.locator(`${slip("Write the beta invite email")} .sh-list-main`).click();
    await wait(1400);
  },
  // Wednesday's last open slip: the confetti
  confetti: async ({ page, wait }) => {
    await page.locator('[role="tab"]:has-text("Wed")').click();
    await wait(800);
    await page.locator(`${slip("Offline timetable screen")} .sh-checkbox`).click();
    await wait(170);
  },
  wednesday: async ({ page, wait }) => {
    await page.locator('[role="tab"]:has-text("Wed")').click();
    await wait(800);
    await page.locator(`${slip("Offline timetable screen")} .sh-checkbox`).click();
    await wait(1600);
  },
  menu: async ({ page, wait }) => {
    await page.locator(`${slip("Gift box insert illustration")}`).hover();
    await page.locator(`${slip("Gift box insert illustration")} .slip-more`).click();
    await wait(600);
  },
  toast: async ({ page, wait }) => {
    await page.locator(`${slip("Gift box insert illustration")} .slip-more`).click();
    await wait(400);
    await page.getByRole("menuitem", { name: "Move to tomorrow" }).click();
    await wait(1200);
  },
  delete: async ({ page, wait }) => {
    await page.locator(`${slip("Gift box insert illustration")} .slip-more`).click();
    await wait(400);
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await wait(700);
  },
  assign: async ({ page, wait }) => {
    await page.locator(`${slip("Gift box insert illustration")} .slip-more`).click();
    await wait(400);
    await page.getByRole("menuitem", { name: "Assign to…" }).click();
    await wait(700);
  },
  newtask: async ({ page, wait }) => {
    await page.click("#new-task-button");
    await wait(600);
    await page.fill("#nt-what", "Proofread the cover");
    await page.fill("#nt-est", "2 hours");
    await page.focus("#nt-remind");
    await wait(500);
  },
  adding: async ({ page, wait }) => {
    await page.click("#new-task-button");
    await wait(600);
    await page.fill("#nt-what", "Proofread the cover");
    await page.fill("#nt-est", "1h 30m");
    await page.check("#nt-remind");
    await page.click('#new-task .sh-button');
    await wait(1100);
  },
  detail: async ({ page, wait }) => {
    await page.locator(`${slip("Accessibility pass on the booking screens")} .slip-more`).click();
    await wait(400);
    await page.getByRole("menuitem", { name: "Details" }).click();
    await wait(800);
  },
  who: async ({ page, wait }) => {
    await page.locator('#who [data-value="priya"]').hover();
    await wait(700);
    await page.locator('#who [data-value="priya"]').click();
    await page.mouse.move(10, 400);
    await wait(1200);
  },
  friday: async ({ page, wait }) => {
    await page.locator('[role="tab"]:has-text("Fri")').click();
    await wait(1200);
  },
  monday: async ({ page, wait }) => {
    await page.locator('[role="tab"]:has-text("Mon")').click();
    await wait(1200);
  },
  // keyboard: Tab from the island into the week, to the first slip
  focus: async ({ page, wait }) => {
    await page.focus("#new-task-button");
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    await wait(600);
  },
  projects: async ({ page, wait }) => {
    await page.click(".sh-island-menu");
    await wait(900);
  },
};
export default Object.fromEntries(Object.entries(scenes).map(([name, scene]) => [name, async ctx => { await pin(ctx.page); return scene(ctx); }]));
