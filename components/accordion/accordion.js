/* Shapes · Accordion. Native <details>, so it works without script and find-in-page opens it; this adds the
   motion. Opening grows the item to its new height on the collection's spring and reveals its words;
   closing folds it quickly, and only then removes [open]. One item open at a time (opening one folds the
   others). data-open mirrors the intended state at once, so icons can turn as the gesture starts. */
import { reduced, reveal, token, ms, instance } from "../motion.js";
import { unavailable } from "../rove.js";

export function createAccordion(root) {
  const { on, destroy } = instance(root, createAccordion);
  const items = [...root.querySelectorAll("details")];
  for (const d of items) d.toggleAttribute("data-open", d.open);

  function grow(d, from) {
    const to = d.getBoundingClientRect().height;
    return d.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: ms("--morph-ms"), easing: token("--morph-ease") });
  }

  function open(d) {
    for (const other of items) if (other !== d && other.hasAttribute("data-open")) close(other);
    const from = d.getBoundingClientRect().height;
    d.getAnimations().forEach(a => a.cancel());
    d.setAttribute("data-open", "");
    d.open = true;
    if (reduced()) return;
    grow(d, from);
    reveal([...d.querySelector(".sh-accordion-body").children], 40);
  }

  function close(d) {
    d.removeAttribute("data-open");
    if (reduced()) { d.open = false; return; }
    const from = d.getBoundingClientRect().height;
    const to = d.querySelector("summary").getBoundingClientRect().height;
    d.getAnimations().forEach(a => a.cancel());
    const a = d.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 200, easing: "cubic-bezier(.4, 0, .2, 1)" });
    a.finished.then(() => { if (!d.hasAttribute("data-open")) d.open = false; }, () => {});
  }

  for (const d of items) {
    on(d.querySelector("summary"), "click", e => {
      e.preventDefault();
      if (unavailable(e.currentTarget)) return;   // a click, Enter or Space; script may still open it
      d.hasAttribute("data-open") ? close(d) : open(d);
    });
    on(d, "toggle", () => d.toggleAttribute("data-open", d.open));   // find-in-page and the like
  }
  return { open: i => open(items[i]), close: i => close(items[i]), destroy };
}
