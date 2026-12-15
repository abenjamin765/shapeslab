/* Shapes · Tabs. WAI-ARIA tabs with automatic activation: arrow keys move focus and select at once, so the
   panel always shows what is focused. Roving tabindex keeps the tab list one Tab stop. The selection indicator
   (.sh-tabs-thumb) glides to the chosen tab on the collection's spring (the same glide as the Filter's thumb); the
   new panel's content arrives with the collection's reveal while the card eases to the panel's height.
   Markup: .sh-tabs > [role=tablist] > .sh-tabs-thumb + button[role=tab][aria-controls]; then [role=tabpanel]s. */
import { reduced, reveal, token, ms, glide, instance } from "../motion.js";
import { rove, unavailable } from "../rove.js";

export function createTabs(root) {
  const { on, signal, destroy } = instance(root, createTabs);
  const list = root.querySelector('[role="tablist"]');
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const thumb = list.querySelector(".sh-tabs-thumb");
  const panel = tab => document.getElementById(tab.getAttribute("aria-controls"));
  const selected = () => tabs.find(t => t.getAttribute("aria-selected") === "true") ?? tabs[0];
  const roving = rove(list, { items: () => tabs, onMove: select, signal });

  for (const t of tabs) {
    const p = panel(t);
    t.id ||= `${p.id}-tab`;
    p.setAttribute("aria-labelledby", t.id);
    if (!p.querySelector("a, button, input, select, textarea, [tabindex]")) p.tabIndex = 0;   // reachable by Tab
  }
  function mark(tab) {
    for (const t of tabs) {
      t.setAttribute("aria-selected", String(t === tab));
      panel(t).hidden = t !== tab;
    }
    roving.tabstop(tab);
  }
  mark(selected());
  thumb && Object.assign(thumb.style, { left: `${selected().offsetLeft}px`, width: `${selected().offsetWidth}px` });
  const resized = new ResizeObserver(() => thumb && Object.assign(thumb.style, { left: `${selected().offsetLeft}px`, width: `${selected().offsetWidth}px` })); resized.observe(list);
  signal.addEventListener("abort", () => resized.disconnect());

  function select(tab) {
    if (!tab || tab === selected()) return;
    const from = root.getBoundingClientRect().height;
    mark(tab);
    if (thumb) glide(thumb, tab);
    const p = panel(tab);
    root.dispatchEvent(new CustomEvent("sh-tabs-change", { bubbles: true, detail: { tab, panel: p } }));
    if (reduced()) { p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" }); return; }
    root.getAnimations().forEach(a => a.cancel());
    const to = root.getBoundingClientRect().height;
    if (from !== to) root.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: ms("--morph-ms"), easing: token("--morph-ease") });
    p.getAnimations({ subtree: true }).forEach(a => a.cancel());
    reveal([...p.children], 40);
  }

  on(list, "click", e => { const t = e.target.closest('[role="tab"]'); if (t && !unavailable(t)) select(t); });   // script may still select it
  return { select: i => select(typeof i === "number" ? tabs[i] : i), selected, destroy };
}
