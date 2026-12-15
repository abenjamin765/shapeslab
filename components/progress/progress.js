/* Shapes · Progress. A native <progress> already is a progress bar with the right role; createProgress() adds what
   the platform can't: the fill gliding to its new value on the collection's spring (--sh-progress, a registered
   number the fill is drawn from), aria-valuetext from a format function, and data-done at the end.
   Remove the value (or set(null)) for an indeterminate bar; set(n) takes it back to a measured one. */
import { instance } from "../motion.js";

export function createProgress(el, { format } = {}) {
  const { signal, destroy } = instance(el, createProgress);
  const max = () => { const m = parseFloat(el.getAttribute("max")); return m >= 0 ? m : 1; };   // max="0" is empty; a missing or bad max is the platform's 1

  let last;   // what set() last drew; the observer below skips its own writes by comparing against it
  function set(value) {
    if (signal.aborted) return;
    if (value == null) {                         // unknown: the sweep takes over
      last = null;
      el.removeAttribute("value"); el.removeAttribute("aria-valuetext"); el.removeAttribute("data-done");
      return;
    }
    const m = max(), v = m ? Math.min(Math.max(+value || 0, 0), m) : 0;
    el.value = last = v;
    el.style.setProperty("--sh-progress", m ? v / m : 0);
    el.toggleAttribute("data-done", m > 0 && v >= m && !el.hasAttribute("data-continuous"));   // a position (data-continuous) is never done: a song is not a task
    if (format) el.setAttribute("aria-valuetext", String(format(v, m)));
  }
  const current = () => (el.hasAttribute("value") ? el.value : null);

  // draw what is already there without gliding up to it from empty
  el.style.transition = "none";
  el.dataset.enhanced = "";
  set(current());
  el.getBoundingClientRect();
  el.style.transition = "";
  // the page may use the platform's own API (removeAttribute("value"), el.value = n): draw what it left, unless it is what set() wrote
  const watch = new MutationObserver(() => { if (current() !== last) set(current()); });
  watch.observe(el, { attributes: true, attributeFilter: ["value"] });
  signal.addEventListener("abort", () => {
    watch.disconnect();
    el.removeAttribute("data-enhanced"); el.removeAttribute("data-done"); el.style.removeProperty("--sh-progress");
    if (format) el.removeAttribute("aria-valuetext");   // ours: a stale "3 of 12 photos" must not outlive us
  });

  return { set, value: current, destroy };
}
