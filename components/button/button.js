/* Shapes · Button. A button that can show the work it started: pending, then success or error, then back.
   The label, the progress ring and both outcomes sit stacked in one grid cell, so the button is sized for its
   longest state from the start and never changes width. Outcomes are read out through one shared polite live
   region; the visible outcome is aria-hidden so the button keeps its name. While pending, the button stays
   focusable (aria-disabled, not disabled) and swallows clicks, so a form cannot be sent twice. */
let live;
function announce(text) {
  if (!live) {
    live = document.createElement("p");
    live.setAttribute("role", "status");
    live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0";
    document.body.append(live);
  }
  live.textContent = "";
  requestAnimationFrame(() => (live.textContent = text));
}

const PARTS = `<span class="sh-button-spinner" aria-hidden="true"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="7" pathLength="1"/></svg></span>`
  + `<span class="sh-button-outcome" data-outcome="success" aria-hidden="true"><svg viewBox="0 0 20 20"><path pathLength="1" d="M5 10.5l3.2 3.2L15 6.5"/></svg><span></span></span>`
  + `<span class="sh-button-outcome" data-outcome="error" aria-hidden="true"><svg viewBox="0 0 20 20"><path pathLength="1" d="M6.5 6.5l7 7m0-7l-7 7"/></svg><span></span></span>`;

import { instance } from "../motion.js";

export function createButton(el, { hold = 2400 } = {}) {
  const { on, signal, destroy } = instance(el, createButton);
  // an icon button has no words of its own, so it must be given a name
  if (el.classList.contains("sh-icon-button") && !el.matches("[aria-label], [aria-labelledby], [title]") && !el.textContent.trim())
    console.warn("Shapes: an icon button needs a name. Give it aria-label, or aria-labelledby pointing at its tooltip.", el);
  if (!el.querySelector(".sh-button-label")) {
    const label = document.createElement("span");
    label.className = "sh-button-label";
    label.append(...el.childNodes);
    el.append(label);
  }
  if (!el.querySelector(".sh-button-spinner")) el.insertAdjacentHTML("beforeend", PARTS);   // static markup only; caller text goes in through textContent
  const words = {
    success: el.querySelector('[data-outcome="success"] span'),
    error: el.querySelector('[data-outcome="error"] span'),
  };
  words.success.textContent = el.dataset.success || "Done";
  words.error.textContent = el.dataset.error || "Try again";
  let timer;

  function set(state) {
    if (signal.aborted) return;
    clearTimeout(timer);
    if (state) el.dataset.state = state; else delete el.dataset.state;
    if (state === "pending") el.setAttribute("aria-disabled", "true"); else el.removeAttribute("aria-disabled");
    el.dispatchEvent(new CustomEvent("sh-button-state", { bubbles: true, detail: { state: state || "rest" } }));
  }
  function outcome(kind, text) {
    if (text) words[kind].textContent = text;
    set(kind);
    announce(words[kind].textContent);
    if (hold) timer = setTimeout(reset, hold);
  }
  const reset = () => set(null);
  signal.addEventListener("abort", () => clearTimeout(timer));

  on(el, "click", e => {
    if (el.dataset.state === "pending") { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  return {
    pending: () => set("pending"),
    success: text => outcome("success", text),
    error: text => outcome("error", text),
    reset,
    state: () => el.dataset.state || "rest",
    destroy,
  };
}
