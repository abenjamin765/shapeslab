/* Shapes · Tooltip. A short label for a control, shown on hover after a delay and at once on keyboard focus.
   It is a popover="hint" where the browser has one (it then never closes a menu or other open popover), and
   popover="manual" elsewhere. CSS anchor positioning puts it above its trigger, or below when there is no room;
   where anchor positioning is missing the script places it.
   Warm-up: once one tooltip has shown, the next trigger shows its own at once and without travel, for as long as
   a tooltip is up and WARM ms after it goes, so sweeping along a toolbar reads every label without waiting.
   It stays up while the pointer is over it (WCAG 1.4.13), Esc dismisses it without moving focus, and it never
   holds anything interactive. */
import { settled, instance } from "../motion.js";

const WARM = 600;                                   // ms after a tooltip goes in which the next one skips the delay
const GRACE = 120;                                  // ms to cross the gap from trigger to tooltip
let hint;                                          // does the browser have popover="hint"? asked on first use, not on import
const hasHint = () => (hint ??= (() => { const el = document.createElement("div"); el.popover = "hint"; return el.popover === "hint"; })());
let current = null, warmUntil = 0, uid = 0;

export function createTooltip(trigger, tip, { delay = 500 } = {}) {
  const { on, signal, destroy } = instance(tip, createTooltip);
  const anchored = CSS.supports("position-area", "block-start");
  const gap = 10, edge = 8;
  let showTimer, hideTimer;

  tip.setAttribute("popover", hasHint() ? "hint" : "manual");
  tip.setAttribute("role", "tooltip");
  tip.id ||= `sh-tooltip-${++uid}`;
  const refs = (trigger.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
  if (!refs.includes(tip.id) && trigger.getAttribute("aria-labelledby") !== tip.id) trigger.setAttribute("aria-describedby", [...refs, tip.id].join(" "));
  if (anchored) {
    trigger.style.anchorName = `--${tip.id}`;
    tip.style.positionAnchor = `--${tip.id}`;
  } else tip.setAttribute("data-placed", "");

  /* Above the trigger, centred, kept inside the window; below when there is no room above. Then say which way
     it came from (--_dir), so it grows out of the edge nearest the trigger. */
  function place() {
    const b = trigger.getBoundingClientRect();
    if (!anchored) {
      const t = tip.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      const above = b.top - gap - t.height >= edge;
      tip.style.left = `${Math.min(Math.max(edge, b.left + b.width / 2 - t.width / 2), vw - edge - t.width)}px`;
      tip.style.top = `${above ? b.top - gap - t.height : b.bottom + gap}px`;
    }
    const t = tip.getBoundingClientRect();
    tip.style.setProperty("--_dir", t.top + t.height / 2 < b.top + b.height / 2 ? "1" : "-1");
  }

  function show(instant = false) {
    clearTimeout(showTimer); clearTimeout(hideTimer);
    if (current && current !== api) current.hide(true);
    current = api;
    tip.toggleAttribute("data-instant", instant);
    tip.removeAttribute("data-closing");
    if (!tip.matches(":popover-open")) tip.showPopover();
    place();
    on(document, "keydown", escape, true);
  }

  /* now: gone this frame (another tooltip is taking over); otherwise the exit plays first. */
  function hide(now = false) {
    clearTimeout(showTimer); clearTimeout(hideTimer);
    document.removeEventListener("keydown", escape, true);
    if (!tip.matches(":popover-open")) return;
    if (current === api) { current = null; warmUntil = performance.now() + WARM; }
    if (now) { tip.removeAttribute("data-closing"); tip.hidePopover(); return; }
    if (tip.hasAttribute("data-closing")) return;
    tip.setAttribute("data-closing", "");
    getComputedStyle(tip).opacity;                          // start the exit transition now
    settled(tip).then(() => {
      if (!tip.hasAttribute("data-closing")) return;        // shown again meanwhile
      tip.removeAttribute("data-closing");
      tip.hidePopover();
    });
  }

  const warm = () => current !== null || performance.now() < warmUntil;
  function escape(e) {
    if (e.key !== "Escape") return;
    e.preventDefault(); e.stopPropagation();                // only the tooltip goes, not the dialog it sits in
    hide();
  }
  function intend(e) {
    if (e.pointerType === "touch") return;
    clearTimeout(hideTimer);
    if (current === api) return;
    if (warm()) show(true);
    else { clearTimeout(showTimer); showTimer = setTimeout(show, delay); }
  }
  function leave() { clearTimeout(showTimer); clearTimeout(hideTimer); hideTimer = setTimeout(hide, GRACE); }

  on(trigger, "pointerenter", intend);
  on(trigger, "pointerleave", leave);
  on(trigger, "pointerdown", () => hide());   // pressing the control answers the question
  on(trigger, "focus", () => { if (trigger.matches(":focus-visible")) show(warm()); });
  on(trigger, "blur", () => hide());
  on(tip, "pointerenter", () => clearTimeout(hideTimer));
  on(tip, "pointerleave", leave);
  /* Anything may close the popover (a modal opening does): the Esc listener must go with it, or it swallows every later Esc. */
  on(tip, "toggle", e => { if (e.newState === "closed") { document.removeEventListener("keydown", escape, true); tip.removeAttribute("data-closing"); if (current === api) current = null; } });

  signal.addEventListener("abort", () => { clearTimeout(showTimer); clearTimeout(hideTimer); });
  const api = { show, hide, destroy, isOpen: () => tip.matches(":popover-open") && !tip.hasAttribute("data-closing") };
  return api;
}
