// A framework may run a component's setup twice on the same element (React's StrictMode does), and removes it
// with a cleanup. So: creating twice must behave as once, and destroy() must leave the element inert.
// Menu and Accordion are the two that visibly break when bound twice (a click would open and close at once).
// Island listens on the document while its card is open, and Confetti puts bursts in the top layer: destroy()
// has to take both away.
// Each demo has already created its component, so one more create makes two: an even count, which is what fails.
// Run by npm test.
import { chromium } from "playwright"; import { serve } from "./serve.mjs";
const { server, url } = await serve(); const b = await chromium.launch({ channel: "chromium" });
let bad = 0; const say = (ok, what) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) bad++; };
const p = await b.newPage({ reducedMotion: "reduce" });

await p.goto(`${url}/components/menu/demo.html`); await p.waitForFunction(() => window.demo);
await p.evaluate(async () => { const { createMenu } = await import("/components/menu/menu.js"); const btn = document.querySelector(".sh-menu-button"), menu = document.getElementById(btn.getAttribute("aria-controls")); window.again = createMenu(btn, menu); });
await p.locator(".sh-menu-button").first().click(); await p.waitForTimeout(400);
say(await p.locator(".sh-menu-button").first().getAttribute("aria-expanded") === "true", "menu created twice on one element (the demo, then again) opens on one click");
await p.keyboard.press("Escape"); await p.waitForTimeout(400);
await p.evaluate(() => window.again.destroy());
await p.locator(".sh-menu-button").first().click(); await p.waitForTimeout(400);
say(await p.locator(".sh-menu-button").first().getAttribute("aria-expanded") !== "true", "menu does nothing after destroy()");

await p.goto(`${url}/components/accordion/demo.html`); await p.waitForFunction(() => window.demo);
await p.evaluate(async () => { const { createAccordion } = await import("/components/accordion/accordion.js"); const root = document.querySelector(".sh-accordion"); window.again = createAccordion(root); });
const first = p.locator(".sh-accordion details").first(), was = await first.evaluate(d => d.open);
await first.locator("summary").click(); await p.waitForTimeout(500);
say(await first.evaluate(d => d.open) !== was, "accordion created twice on one element toggles once per click");

await p.goto(`${url}/components/island/demo.html`); await p.waitForFunction(() => window.demo);
say(await p.evaluate(async () => {
  const { createIsland } = await import("/components/island/island.js");
  const island = createIsland(document.querySelector(".sh-island")); island.setOpen(true); island.destroy();
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  return island.isOpen() && typeof createIsland(document.createElement("nav")).destroy === "function";
}), "island destroyed while open ignores a click outside, and one without a card still returns destroy()");

await p.goto(`${url}/components/progress/demo.html`); await p.waitForFunction(() => window.demo);
say(await p.evaluate(async () => {
  const { createProgress } = await import("/components/progress/progress.js");
  const el = document.getElementById("upload"), bar = createProgress(el, { format: v => `${v} photos` }); bar.set(3);
  const old = el.getAttribute("aria-valuetext") === "3 photos";   // created twice: the second is the live one, so only its format speaks
  bar.destroy(); bar.set(9);
  return old && el.value === 3 && !el.hasAttribute("data-enhanced") && !el.style.getPropertyValue("--sh-progress");
}), "progress created twice speaks with the last format only, and after destroy() set() does nothing and the bar is the native one");

await p.goto(`${url}/components/slider/demo.html`); await p.waitForFunction(() => window.demo);
say(await p.evaluate(async () => {
  const { createSlider } = await import("/components/slider/slider.js");
  const el = document.getElementById("volume"), s = createSlider(el, { format: v => `${v} percent` });   // the demo made one already; this is the second
  s.set(30);
  const live = el.getAttribute("aria-valuetext") === "30 percent" && el.style.getPropertyValue("--sh-slider-value") === "0.3";
  s.destroy(); s.set(80);
  el.dispatchEvent(new Event("input"));   // a destroyed slider paints nothing and glides nothing
  return live && +el.value === 30 && !el.hasAttribute("data-enhanced") && !el.hasAttribute("aria-valuetext") && !el.style.getPropertyValue("--sh-slider-value") && el.getAnimations().length === 0;
}), "slider created twice speaks with the last format only, and after destroy() set() does nothing and the slider is the native one");

const q = await b.newPage();   // motion on: under reduced motion nothing is thrown
await q.goto(`${url}/components/confetti/demo.html`); await q.waitForFunction(() => window.demo);
say(await q.evaluate(async () => {
  const { createConfetti } = await import("/components/confetti/confetti.js");
  const c = createConfetti(document.querySelector("button")); c.fire();
  const thrown = document.querySelectorAll(".sh-confetti").length; c.destroy(); c.fire();
  return thrown === 1 && document.querySelectorAll(".sh-confetti").length === 0;
}), "confetti destroyed takes its burst down and throws no more");

await b.close(); server.close(); process.exit(bad ? 1 : 0);
