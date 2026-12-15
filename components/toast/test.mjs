// Toast: appears in the top layer, is announced through its own live region, is replaced rather than stacked, goes away by itself, and does not travel under reduced motion.
// With an action: a named group with a button, announced with its shortcut, stays longer, waits while focus is in it, runs from ⌘Z / Ctrl+Z,
// gives focus back when it goes, closes on Esc, and lives inside an open modal so its button can be pressed.
export default async function test({ page, assert, wait }) {
  const shown = () => page.evaluate(() => document.querySelectorAll(".sh-toast:popover-open").length);
  assert.equal(await shown(), 0, "nothing showing at first");

  await page.focus(".copy-link");   // WebKit does not focus a button on click
  await page.keyboard.press("Enter");
  await wait(500);
  assert.equal(await shown(), 1, "the toast shows");
  assert.equal(await page.textContent(".sh-toast span"), "Link copied");
  assert.equal(await page.getAttribute(".sh-toast", "aria-hidden"), "true", "the visible toast is hidden from screen readers");
  assert.equal(await page.textContent('[role="status"]'), "Link copied", "the live region announces it");
  assert.equal(await page.evaluate(() => document.activeElement.className), "copy-link", "focus stays where it was");

  await page.click(".copy-link");
  await wait(100);
  assert.equal(await page.evaluate(() => document.querySelectorAll(".sh-toast").length), 1, "there is only ever one toast element");

  await wait(2900);
  assert.equal(await shown(), 0, "it goes away by itself after its duration");

  // with an action
  const mod = await page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "Meta" : "Control");
  await page.focus(".archive");
  await page.keyboard.press("Enter");
  await wait(400);
  assert.equal(await page.getAttribute(".sh-toast", "aria-hidden"), null, "an action toast is not hidden from screen readers");
  assert.equal(await page.getAttribute(".sh-toast", "role"), "group");
  assert.equal(await page.getAttribute(".sh-toast", "aria-label"), "Ward Six archived");
  assert.equal(await page.textContent(".sh-toast-action"), "Undo");
  assert.match(await page.textContent('[role="status"]'), /^Ward Six archived\. Undo with (Command|Control) Z\.$/, "the announcement names the shortcut");
  await wait(2600);
  assert.equal(await shown(), 1, "an action toast stays longer than a plain one");
  await page.keyboard.press(`${mod}+z`);
  await wait(300);
  assert.equal(await page.textContent(".sh-toast span"), "Ward Six is back", "the shortcut runs the action");
  assert.equal(await page.getAttribute(".sh-toast", "aria-hidden"), "true", "the plain toast that follows is hidden again");
  assert.equal(await page.locator(".sh-toast-action").count(), 0, "and has no button");

  await page.focus(".archive");
  await page.keyboard.press("Enter");
  await wait(300);
  await page.focus(".sh-toast-action");
  await wait(6400);
  assert.equal(await shown(), 1, "it waits while focus is in it");
  await page.keyboard.press("Enter");
  await wait(300);
  assert.equal(await page.textContent(".sh-toast span"), "Ward Six is back", "Enter on the action runs it");
  assert.equal(await page.evaluate(() => document.activeElement.className), "copy-link archive", "focus goes back to where it came from");
  await page.evaluate(() => document.querySelector(".sh-toast").hidePopover());

  await page.focus(".archive");
  await page.keyboard.press("Enter");
  await wait(300);
  await page.focus(".sh-toast-action");
  await page.keyboard.press("Escape");
  await wait(400);
  assert.equal(await shown(), 0, "Esc dismisses it");
  assert.equal(await page.evaluate(() => document.activeElement.className), "copy-link archive");

  // a modal that opens while an action toast is showing takes the toast in with it, so Undo can still be pressed
  await page.focus(".archive");
  await page.keyboard.press("Enter");
  await wait(300);
  await page.click("#notes-open");
  await wait(500);
  assert.equal(await page.evaluate(() => document.querySelector(".sh-toast").parentElement.id), "notes", "a toast that is showing follows a modal in when it opens");
  await page.click(".sh-toast-action");
  await wait(300);
  assert.equal(await page.textContent(".sh-toast span"), "Ward Six is back", "and its action runs");
  assert.equal(await page.evaluate(() => document.querySelector("#notes").open), true, "without closing the dialog");
  await page.keyboard.press("Escape");
  await wait(600);

  // inside an open modal the page is inert, so the toast lives in the dialog, and comes back out when it closes
  await page.click("#notes-open");
  await wait(500);
  await page.click(".clear-notes");
  await wait(400);
  assert.equal(await page.evaluate(() => document.querySelector(".sh-toast").parentElement.id), "notes", "the toast moves into the open modal");
  assert.equal(await page.evaluate(() => document.querySelector('[role="status"]').parentElement.id), "notes", "and so does its live region");
  await page.click(".sh-toast-action");
  await wait(300);
  assert.equal(await page.textContent(".sh-toast span"), "Notes restored", "its action can be pressed while the modal is open");
  await page.keyboard.press("Escape");
  await wait(600);
  assert.equal(await page.evaluate(() => document.querySelector(".sh-toast").parentElement.tagName), "BODY", "it comes back out when the modal closes");
  await wait(2600);

  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await page.click(".copy-link");
  await wait(30);
  const css = await page.evaluate(() => { const s = getComputedStyle(document.querySelector(".sh-toast")); return [s.scale, s.translate, s.filter]; });
  assert.ok(["none", "1"].includes(css[0]), "no scale under reduced motion");
  assert.ok(css[1] === "none" || css[1].split(" ").every(v => parseFloat(v) === 0), `no travel under reduced motion (translate: ${css[1]})`);
  assert.ok(["none", "blur(0px)"].includes(css[2]), "no blur under reduced motion");

  // a destroyed toaster is inert: it shows nothing, and a key event with no key (autofill sends them) is ignored
  const dead = await page.evaluate(async () => {
    const { createToaster } = await import("./toast.js");
    const t = createToaster(); t("Kept", { action: "Undo", onAction() {} });
    document.dispatchEvent(new Event("keydown"));
    t.destroy(); t("Gone", { action: "Undo", onAction() {} });
    return document.querySelectorAll(".sh-toast").length;
  });
  assert.equal(dead, 1, "a destroyed toaster adds nothing to the page");
}
