/* Shapes · Slider. A native <input type="range"> already is a slider: the keys, the form value, `step`, `list` and
   the screen-reader output. createSlider() adds what the platform can't: the lit fill (--sh-slider-value, a fraction
   from 0 to 1), a glide on the collection's spring when the value jumps (the keys, a click on the track, set()),
   the held state, the ticks of a <datalist>, aria-valuetext from a format function, and data-detent once the thumb has landed on a tick.
   Dragging never glides: the thumb is under the finger. data-continuous turns the glide off for a value that follows
   the clock. The glide is a registered number (--sh-slider-lag: how far behind its value the thumb still is) played
   with the Web Animations API, so the native thumb stays the real one. */
import { instance, ms, token, reduced } from "../motion.js";

export function createSlider(el, { format } = {}) {
  const { on, signal, destroy } = instance(el, createSlider);
  const num = (v, d) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d);
  const lo = () => num(el.min, 0), hi = () => num(el.max, 100);
  const fraction = () => (hi() > lo() ? (Math.min(Math.max(+el.value, lo()), hi()) - lo()) / (hi() - lo()) : 0);   // min = max draws empty
  const thumb = () => parseFloat(getComputedStyle(el).getPropertyValue("--sh-slider-thumb")) || 0;
  const ticks = () => [...(el.list?.options ?? [])].map(o => num(o.value, NaN)).filter(v => v >= lo() && v <= hi());
  let shown = fraction(), glide = null, down = null, moved = false, last, land;

  function paint({ glides = false } = {}) {
    // where the thumb is drawn now, mid-glide too (its target plus the lag still to run), against where it must be
    const lag = glide ? parseFloat(getComputedStyle(el).getPropertyValue("--sh-slider-lag")) || 0 : 0;
    const f = fraction(), behind = shown + lag - f;
    glide?.cancel(); glide = null;
    el.style.setProperty("--sh-slider-value", f);
    el.toggleAttribute("data-empty", hi() <= lo());
    if (format) el.setAttribute("aria-valuetext", String(format(+el.value, hi())));
    if (glides && behind && !reduced() && !el.hasAttribute("data-continuous")) {
      el.style.setProperty("--sh-slider-span", `${el.clientWidth - thumb()}px`);   // the lag in pixels is the lag times the thumb's travel
      glide = el.animate([{ "--sh-slider-lag": behind }, { "--sh-slider-lag": 0 }], { duration: ms("--morph-ms"), easing: token("--morph-ease") });
    }
    if (+el.value !== last) detent(behind);
    last = +el.value; shown = f;
  }
  /* data-detent (the skin's drop) comes when the thumb lands on the mark, not when the value changes: mid-glide,
     when the lag first reaches 0; otherwise the next frame. It goes at once, so from mark to mark it drops again. */
  function detent(behind) {
    cancelAnimationFrame(land);
    el.removeAttribute("data-detent");
    if (!ticks().includes(+el.value)) return;
    const lag = () => (glide ? parseFloat(getComputedStyle(el).getPropertyValue("--sh-slider-lag")) || 0 : 0);
    const check = () => { if (lag() * behind > 0) land = requestAnimationFrame(check); else el.setAttribute("data-detent", ""); };
    land = requestAnimationFrame(check);
  }
  // the ticks are drawn as marks under the track, positioned as the thumb's centre would be
  function drawTicks() {
    const at = ticks().map(v => (hi() > lo() ? (v - lo()) / (hi() - lo()) : 0));
    el.toggleAttribute("data-ticks", at.length > 0);
    if (!at.length) { for (const n of ["images", "pos"]) el.style.removeProperty(`--sh-slider-tick-${n}`); return; }
    el.style.setProperty("--sh-slider-tick-images", at.map(() => "linear-gradient(var(--sh-slider-tick) 0 0)").join(","));
    el.style.setProperty("--sh-slider-tick-pos", at.map(f => `calc(var(--sh-slider-thumb) / 2 - 1px + ${f} * (100% - var(--sh-slider-thumb) + 2px)) 100%`).join(","));
  }

  // a press that then moves is a drag and follows the finger exactly; a click on the track (no move) glides
  on(el, "pointerdown", e => { down = [e.clientX, e.clientY]; moved = false; el.dataset.held = ""; });
  on(el, "pointermove", e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 3) moved = true; });
  for (const type of ["pointerup", "pointercancel"]) on(window, type, () => { down = null; el.removeAttribute("data-held"); });
  on(el, "input", () => paint({ glides: !(down && moved) }));
  if (el.form) on(el.form, "reset", () => setTimeout(() => { if (!signal.aborted) paint(); }));   // the form puts the value back after the event

  el.dataset.enhanced = "";
  paint(); drawTicks();
  signal.addEventListener("abort", () => {
    glide?.cancel(); cancelAnimationFrame(land);
    el.removeAttribute("data-enhanced"); el.removeAttribute("data-held"); el.removeAttribute("data-detent"); el.removeAttribute("data-empty"); el.removeAttribute("data-ticks");
    for (const p of ["value", "span", "tick-images", "tick-pos"]) el.style.removeProperty(`--sh-slider-${p}`);
    if (format) el.removeAttribute("aria-valuetext");   // ours: a stale "60 percent" must not outlive us
  });

  return {
    set(v) { if (signal.aborted) return; el.value = v; paint({ glides: true }); },
    value: () => +el.value,
    destroy,
  };
}
