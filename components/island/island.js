/* Shapes · Island. A site's navigation bar that changes shape into its contact card and back.
   The island measures where it is and where it is going and springs between the two sizes. What leaves goes
   at once; what arrives is revealed in the collection's own way (--reveal). Esc, the close button and a click
   outside all close it, and focus goes into the card and back to the button that opened it. */
import { token, ms, reduced, reveal, instance } from "../motion.js";

export function createIsland(island, { onChange } = {}) {
  const { on, signal, destroy } = instance(island, createIsland);
  const bar = island.querySelector(".sh-island-bar");
  const panel = island.querySelector(".sh-island-panel");
  const cta = island.querySelector(".sh-island-action");
  // No card: the island is a plain navigation bar, and its action button is the page's to wire (a link, or a
  // button that opens a dialog). There is nothing to morph into.
  if (!panel) return { setOpen() {}, isOpen: () => false, copy() {}, destroy };
  let morph = null;

  function setOpen(open, { focus = true } = {}) {
    if (open === !panel.hidden) return;
    const from = island.getBoundingClientRect();
    for (const a of island.getAnimations({ subtree: true })) a.cancel();

    bar.hidden = open;
    panel.hidden = !open;
    cta.setAttribute("aria-expanded", String(open));
    const to = island.getBoundingClientRect();
    const arriving = open ? panel : bar;

    if (reduced()) {
      arriving.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    } else {
      morph = island.animate(
        [{ width: `${from.width}px`, height: `${from.height}px` }, { width: `${to.width}px`, height: `${to.height}px` }],
        { duration: ms("--morph-ms"), easing: token("--morph-ease") });
      reveal([...arriving.children]);
    }
    if (open) document.addEventListener("pointerdown", outside, { capture: true, signal });   // gone with destroy(), open or not
    else document.removeEventListener("pointerdown", outside, true);
    if (focus) (open ? panel.querySelector("[data-autofocus]") : cta).focus({ preventScroll: true });
    onChange?.(open);
  }

  function outside(e) {
    if (!island.contains(e.target) && !e.target.closest("[data-study]")) setOpen(false, { focus: false });
  }

  on(cta, "click", () => setOpen(true));
  on(panel.querySelector(".sh-island-close"), "click", () => setOpen(false));
  on(island, "keydown", e => { if (e.key === "Escape" && !panel.hidden) { e.stopPropagation(); setOpen(false); } });

  /* Copy the address: the button changes its word and its width, and the status line tells a screen reader. */
  const copy = panel.querySelector(".sh-island-copy"), label = copy?.querySelector(".sh-island-copy-label");
  const status = island.querySelector('[role="status"]');
  on(copy, "click", async () => {
    try { await navigator.clipboard.writeText(panel.querySelector(".sh-island-address").textContent.trim()); } catch {}
    const w = copy.getBoundingClientRect().width;
    copy.dataset.done = "";
    label.textContent = "Copied";
    if (status) status.textContent = status.dataset.copied || "Email address copied";
    if (!reduced()) copy.animate([{ width: `${w}px` }, { width: `${copy.getBoundingClientRect().width}px` }], { duration: ms("--pop-ms") * .6, easing: token("--pop-ease") });
    clearTimeout(copy.t);
    copy.t = setTimeout(() => { delete copy.dataset.done; label.textContent = "Copy"; }, 1800);
  });

  /* Light that follows the pointer across the material (drawn only where the collection wants it). */
  on(island, "pointermove", e => {
    const r = island.getBoundingClientRect();
    island.style.setProperty("--px", `${e.clientX - r.left}px`);
    island.style.setProperty("--py", `${e.clientY - r.top}px`);
  });

  signal.addEventListener("abort", () => clearTimeout(copy?.t));
  return { setOpen, isOpen: () => !panel.hidden, copy: () => copy?.click(), destroy };
}
