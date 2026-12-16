/* Shapes · Toast. One short confirmation at a time ("Link copied"), in the top layer so it also shows over a
   modal. A newer toast replaces the one showing (it nudges rather than stacking). It is read out through its
   own polite live region, which is always present, so screen readers hear it even though the visible toast
   comes and goes. Exit uses the same data-closing hold as the menu, so it plays in every browser.
   A toast may carry one action (Undo). Then it stays longer, waits while the pointer or focus is on it, is a
   named group a screen reader can reach, and ⌘Z / Ctrl+Z runs the action from anywhere while it shows; the
   announcement says so. While a modal Dialog or Drawer is open the page outside it is inert, so the toast and
   its live region move inside the open modal for as long as it is open. */
import { reduced, instance, token, reveal } from "../motion.js";

const mac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);   // asked when used, not on import

export function createToaster({ duration = 2400, actionDuration = 6000 } = {}) {
  const el = document.createElement("div");
  el.className = "sh-toast";
  el.setAttribute("popover", "manual");
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 10.5l3 3 6-7"/></svg><span></span>`;
  const text = el.querySelector("span");
  const live = document.createElement("p");
  live.setAttribute("role", "status");
  live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
  document.body.append(el, live);
  const { on, signal, destroy } = instance(el, createToaster);
  let timer, button = null, onAction = null, hovered = false, focused = false, back = null, dead = false;

  function hide() {
    clearTimeout(timer);
    onAction = null;
    if (!el.matches(":popover-open")) return;
    if (el.contains(document.activeElement)) (back?.isConnected ? back : el.parentElement.closest("dialog") ?? document.body).focus?.({ preventScroll: true });
    el.setAttribute("data-closing", "");
    getComputedStyle(el).opacity;
    Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)).then(() => {
      if (!el.hasAttribute("data-closing")) return;
      el.removeAttribute("data-closing");
      el.hidePopover();
    });
  }
  /* an action toast waits while the pointer is on it or focus is in it */
  const arm = () => { clearTimeout(timer); if (!(onAction && (hovered || focused))) timer = setTimeout(hide, onAction ? actionDuration : duration); };
  on(el, "pointerenter", () => { hovered = true; arm(); });
  on(el, "pointerleave", () => { hovered = false; arm(); });
  on(el, "focusin", e => { if (!focused) back = e.relatedTarget; focused = true; arm(); });
  on(el, "focusout", e => { if (!el.contains(e.relatedTarget)) { focused = false; arm(); } });
  on(el, "keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); hide(); } });
  on(el, "click", e => { if (e.target.closest(".sh-toast-action")) run(); });
  on(document, "keydown", e => {
    if (!onAction || e.key?.toLowerCase() !== "z" || e.shiftKey || e.altKey || !(mac() ? e.metaKey : e.ctrlKey)) return;
    if (e.target.closest?.("input:not([type=checkbox], [type=radio]), textarea, select, [contenteditable]:not([contenteditable=false])")) return;   // their own undo
    e.preventDefault();
    run();
  });
  function run() { const f = onAction; hide(); f?.(); }

  /* the page outside an open modal is inert, so the toast lives inside the topmost open one */
  function rehost() {
    const host = [...document.querySelectorAll("dialog:modal:not([data-closing])")].at(-1) ?? document.body;
    if (el.parentElement === host) return;
    const showing = el.matches(":popover-open") && !el.hasAttribute("data-closing");
    if (el.matches(":popover-open")) el.hidePopover();
    el.removeAttribute("data-closing");
    host.append(el, live);
    if (host !== document.body) host.addEventListener("close", () => setTimeout(rehost), { once: true, signal });
    if (showing) { el.style.transition = "none"; el.showPopover(); getComputedStyle(el).opacity; el.style.transition = ""; }
  }

  /* a modal that opens while the toast shows would leave it outside, drawn but out of reach: follow it in.
     An observer rather than the dialog's toggle event, which not every engine sends yet. */
  const watch = new MutationObserver(() => { if (el.matches(":popover-open")) rehost(); });
  watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });

  toast.hide = hide;
  toast.destroy = () => { dead = true; destroy(); watch.disconnect(); clearTimeout(timer); el.remove(); live.remove(); };
  signal.addEventListener("abort", () => clearTimeout(timer));
  return toast;
  /** toast(text) confirms. toast(text, { action: "Undo", onAction, spoken }) offers one action. */
  function toast(message, { action, onAction: fn, spoken } = {}) {
    if (dead) return;
    rehost();
    const showing = el.matches(":popover-open") && !el.hasAttribute("data-closing");
    text.textContent = message;
    onAction = fn ?? null;
    if (onAction) {
      button ??= Object.assign(document.createElement("button"), { type: "button", className: "sh-toast-action" });
      button.textContent = action ?? "Undo";
      el.append(button);
      el.removeAttribute("aria-hidden");
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", message);
    } else {
      if (button?.contains(document.activeElement)) (back?.isConnected ? back : document.body).focus?.({ preventScroll: true });   // focus was on the action this toast replaces
      button?.remove();
      el.setAttribute("aria-hidden", "true");
      el.removeAttribute("role");
      el.removeAttribute("aria-label");
    }
    el.removeAttribute("data-closing");
    if (!el.matches(":popover-open")) el.showPopover();
    // a replacement is nudged (1.06 and back), or, in a language that never overshoots (--reveal: slide), its parts slide in again
    if (showing && !reduced()) token("--reveal") === "slide" ? reveal([...el.children], 0) : el.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 260, easing: "ease-out" });
    live.textContent = "";
    const said = spoken ?? (onAction ? `${message}. ${button.textContent} with ${mac() ? "Command" : "Control"} Z.` : message);
    const say = () => requestAnimationFrame(() => (live.textContent = said));
    const closing = document.querySelector("dialog:modal[data-closing]");   // the page is inert until it has closed
    closing ? closing.addEventListener("close", say, { once: true, signal }) : say();
    hovered = el.matches(":hover"); focused = el.matches(":focus-within");
    arm();
  }
}
