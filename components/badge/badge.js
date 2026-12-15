/* Shapes · Badge. A badge needs no script to show a count or a status. createBadge() is for one whose value
   changes while it is on screen: set() swaps the value with the collection's motion (the new one arrives from the
   side it counts towards), and keeps any other children, such as a visually hidden " open" after the number. */
import { instance } from "../motion.js";

export function createBadge(el) {
  const { signal, destroy } = instance(el, createBadge);
  let value = el.querySelector(":scope > .sh-badge-value");
  if (!value) {
    value = document.createElement("span");
    value.className = "sh-badge-value";
    const own = [...el.childNodes].filter(n => n.nodeType === 3 ? n.data.trim() : !n.classList?.contains("sh-sr-only"));
    el.insertBefore(value, own[0] ?? el.firstChild);   // where the value stood, so hidden words before it stay before it
    own.forEach(n => { if (n.nodeType === 3) n.data = n.data.trim(); });
    value.append(...own);
  }
  signal.addEventListener("abort", () => el.querySelectorAll(":scope > [data-leaving]").forEach(n => n.remove()));

  function set(next, { done } = {}) {
    const text = String(next), was = parseFloat(value.textContent);
    if (typeof next === "number") el.dataset.count = text; else delete el.dataset.count;
    if (done !== undefined) el.toggleAttribute("data-done", done);
    if (value.textContent === text) return;
    const old = value;
    value = old.cloneNode();
    value.removeAttribute("data-leaving");
    value.textContent = text;
    // counting up, the new number rises into place from below; counting down, it comes from above
    const dir = typeof next === "number" && !Number.isNaN(was) && next < was ? -1 : 1;
    el.style.setProperty("--dir", dir);
    old.setAttribute("aria-hidden", "true");
    old.setAttribute("data-leaving", "");
    old.removeAttribute("data-arriving");
    old.after(value);
    const fresh = value;
    fresh.setAttribute("data-arriving", "");
    Promise.allSettled(old.getAnimations().map(a => a.finished)).then(() => old.remove());
    Promise.allSettled(fresh.getAnimations().map(a => a.finished)).then(() => fresh.removeAttribute("data-arriving"));
  }

  return { set, value: () => value.textContent, destroy };
}
