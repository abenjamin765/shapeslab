/* Shapes · Filter. A segmented control that filters a set of items. The selection slides to its option on
   the collection's spring; the items that go leave first (the collection's exit), then the ones that stay
   glide to their new places and the ones that come arrive (the collection's entrance): motion.js's flip().
   Markup: [role=radiogroup] > .sh-segmented-thumb + button[role=radio][data-value] (one aria-checked=true).
   Items carry data-tags="a b"; the value "all" shows everything. Arrow keys move between options (rove.js). */
import { reduced, conceal, glide, flip, instance } from "../motion.js";
import { rove, unavailable } from "../rove.js";

export function createFilter(group, items, { onChange } = {}) {
  const { on, signal, destroy } = instance(group, createFilter);
  const options = [...group.querySelectorAll('[role="radio"]')];
  const thumb = group.querySelector(".sh-segmented-thumb");
  const checked = () => options.find(o => o.getAttribute("aria-checked") === "true") ?? options[0];
  const place = opt => Object.assign(thumb.style, { left: `${opt.offsetLeft}px`, width: `${opt.offsetWidth}px` });
  const shows = (it, v) => v === "all" || it.dataset.tags.split(" ").includes(v);
  const roving = rove(group, { items: () => options, axis: "both", onMove: select, signal });
  roving.tabstop(checked());
  place(checked());
  const resized = new ResizeObserver(() => place(checked())); resized.observe(group);
  signal.addEventListener("abort", () => resized.disconnect());
  let run = 0, warned = false;

  async function select(opt) {
    if (!opt || opt === checked()) return;
    const id = ++run, v = opt.dataset.value;
    for (const o of options) o.setAttribute("aria-checked", String(o === opt));
    roving.tabstop(opt);
    glide(thumb, opt);
    onChange?.(v);

    for (const it of items) it.getAnimations().forEach(a => a.cancel());
    const leaving = items.filter(it => !it.hidden && !shows(it, v));
    if (leaving.length && !reduced()) await conceal(leaving);   // under reduced motion the items change at once
    if (id !== run) return;                                   // a newer choice took over
    leaving.forEach(it => it.getAnimations().forEach(a => a.cancel()));
    flip(() => items.filter(it => !it.hidden), () => {
      for (const it of items) it.hidden = !shows(it, v);
      const stuck = items.find(it => it.hidden && getComputedStyle(it).display !== "none");
      if (stuck && !warned) { warned = true; console.warn("Shapes filter: a hidden item is still displayed, because a display rule of yours beats [hidden]. Give items an sh- class (such as .sh-tile) or add [hidden] { display: none !important; }.", stuck); }
    });
  }

  on(group, "click", e => { const o = e.target.closest('[role="radio"]'); if (o && !unavailable(o)) select(o); });   // script may still select it
  return { select: value => select(options.find(o => o.dataset.value === value)), value: () => checked().dataset.value, destroy };
}
