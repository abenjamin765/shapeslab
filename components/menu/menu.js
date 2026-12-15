/* Shapes · Menu. A popover menu that belongs to one button.
   Native popover does the top layer; this adds what a menu needs on top of it: arrow keys between items and
   typing to find one (rove.js), Esc back to the button, and an exit that plays in every browser (the menu is held open with data-closing
   until its transitions finish, then really hidden). Where CSS anchor positioning is missing it places the
   menu itself. Items get --i (their index) so a collection can stagger them. */
let uid = 0;

import { instance } from "../motion.js";
import { rove, unavailable } from "../rove.js";

export function createMenu(button, menu) {
  const { on, signal, destroy } = instance(menu, createMenu);
  const anchored = CSS.supports("position-area", "block-end");
  const roving = rove(menu, { items: () => [...menu.querySelectorAll('[role="menuitem"]')], axis: "block", typeahead: true, tabstop: false, signal });
  const isOpen = () => menu.matches(":popover-open") && !menu.hasAttribute("data-closing");
  const gap = 6, edge = 8;

  menu.setAttribute("popover", "manual");   // we own dismissal, so that the exit can play
  menu.setAttribute("role", "menu");
  menu.id ||= `sh-menu-${++uid}`;
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-controls", menu.id);
  button.setAttribute("aria-expanded", "false");
  [...menu.children].forEach((el, i) => el.style.setProperty("--i", i));   // for a staggered arrival
  if (anchored) {
    button.style.anchorName = `--${menu.id}`;
    menu.style.positionAnchor = `--${menu.id}`;
  } else menu.setAttribute("data-placed", "");

  /* Under the button (or above, or flush left, if it would leave the window); then point the grow origin at
     the button, so the menu comes out of the corner nearest it. */
  function place() {
    const b = button.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = innerHeight;
    if (!anchored) {
      Object.assign(menu.style, { left: "auto", right: `${vw - b.right}px`, top: `${b.bottom + gap}px` });
      const m = menu.getBoundingClientRect();
      if (m.bottom > vh - edge && b.top > vh - b.bottom) menu.style.top = `${Math.max(edge, b.top - gap - m.height)}px`;
      if (m.left < edge) Object.assign(menu.style, { right: "auto", left: `${b.left}px` });
    }
    const m = menu.getBoundingClientRect();
    const below = m.top >= b.bottom - 1, toRight = Math.abs(m.right - b.right) <= Math.abs(m.left - b.left);
    menu.style.setProperty("--_oy", below ? "0%" : "100%");
    menu.style.setProperty("--_ox", toRight ? "100%" : "0%");
    menu.style.setProperty("--_dir", below ? "-1" : "1");
  }

  function open(last = false) {
    menu.removeAttribute("data-closing");
    if (!menu.matches(":popover-open")) menu.showPopover();
    button.setAttribute("aria-expanded", "true");
    place();
    roving.focus(last ? "last" : "first", { preventScroll: true });
    on(document, "pointerdown", outside, true);
  }

  function close(returnFocus = true) {
    if (!isOpen()) return;
    document.removeEventListener("pointerdown", outside, true);
    menu.setAttribute("data-closing", "");
    button.setAttribute("aria-expanded", "false");
    if (returnFocus) button.focus({ preventScroll: true });
    getComputedStyle(menu).opacity;                         // start the exit transition now
    Promise.allSettled(menu.getAnimations({ subtree: true }).map(a => a.finished)).then(() => {
      if (!menu.hasAttribute("data-closing")) return;       // reopened meanwhile
      menu.removeAttribute("data-closing");
      menu.hidePopover();
    });
  }

  function outside(e) { if (!menu.contains(e.target) && !button.contains(e.target)) close(false); }

  on(button, "click", () => (isOpen() ? close() : open()));
  on(button, "keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(e.key === "ArrowUp"); }
  });
  on(menu, "keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") close(false);
  });
  // a press on an unavailable item, a separator or the padding keeps focus where it is: no light, no blur to the page
  on(menu, "mousedown", e => { const item = e.target.closest('[role="menuitem"]'); if (!item || unavailable(item)) e.preventDefault(); });
  on(menu, "pointermove", e => { const item = e.target.closest('[role="menuitem"]'); if (item && !unavailable(item) && item !== document.activeElement) item.focus({ preventScroll: true }); });
  on(menu, "click", e => {
    const item = e.target.closest('[role="menuitem"]');
    if (!item || unavailable(item)) return;
    close(false);
    menu.dispatchEvent(new CustomEvent("sh-menu-select", { bubbles: true, detail: { item, button } }));
  });

  return { open, close, isOpen, destroy };
}
