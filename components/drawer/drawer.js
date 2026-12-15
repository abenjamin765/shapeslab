/* Shapes · Drawer. A sheet on a native modal <dialog>: from the bottom on narrow screens, from the inline end
   on wide ones (or always from the bottom with data-sheet="bottom"). Everything a dialog does comes from
   createDialog: the held exit, Esc, closedby="any", invoker commands and focus back to the button.
   This adds the bottom sheet's drag: grab the handle or the header and it follows the finger (resisting
   upward); let go and it springs back on the collection's spring, or, if it was flicked down or pulled past a
   third of its height, it carries on down at the speed it was thrown and closes. A link inside closes it. */
import { createDialog } from "../dialog/dialog.js";
import { instance } from "../motion.js";

const FLICK = 0.5;                                   // px/ms downward that closes it whatever the distance
const PULL = 0.35;                                   // fraction of its height that closes it when let go slowly

export function createDrawer(dialog) {
  const { on, destroy } = instance(dialog, createDrawer);
  const api = createDialog(dialog);
  const side = () => getComputedStyle(dialog).getPropertyValue("--_side").trim() === "1";
  let drag = null, dragged = false;

  on(dialog, "pointerdown", e => {
    if (e.button !== 0 || side() || !api.isOpen()) return;
    if (!e.target.closest(".sh-drawer-handle, .sh-drawer-header") || e.target.closest("a, button, input")) return;
    drag = { id: e.pointerId, y0: e.clientY, y: 0, t: e.timeStamp, v: 0, h: dialog.offsetHeight, moved: false };
  });

  on(dialog, "pointermove", e => {
    if (e.pointerId !== drag?.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.moved) {
      if (Math.abs(dy) < 4) return;
      drag.moved = true;
      try { dialog.setPointerCapture(e.pointerId); } catch {}
      dialog.setAttribute("data-dragging", "");
    }
    const y = dy < 0 ? -Math.sqrt(-dy) * 2 : dy;   // upward it resists, like a sheet already fully out
    const dt = Math.max(1, e.timeStamp - drag.t);
    drag.v = .7 * ((y - drag.y) / dt) + .3 * drag.v;
    drag.y = y; drag.t = e.timeStamp;
    dialog.style.translate = `0 ${y}px`;
    dialog.style.setProperty("--_pull", Math.max(0, Math.min(1, y / drag.h)).toFixed(3));
  });

  function release(e) {
    if (e.pointerId !== drag?.id) return;
    const { y, h, moved } = drag, v = e.timeStamp - drag.t > 80 ? 0 : drag.v;   // a finger that rested has no speed
    drag = null;
    if (!moved) return;
    dragged = true;
    dialog.removeAttribute("data-dragging");
    if (e.type === "pointerup" && (v > FLICK || (y > h * PULL && v > -.1))) {
      /* Thrown: carry on from here at its own speed. The inline translate stays put until the dialog has
         closed, so no CSS transition (which would outrank this animation) starts underneath it. */
      const rest = h - y, duration = Math.min(300, Math.max(120, rest / Math.max(v, 1.4)));
      dialog.animate([{ translate: `0 ${y}px` }, { translate: `0 ${h}px` }], { duration, easing: "cubic-bezier(.2, .7, .4, 1)", fill: "forwards" });
      api.close("drag");
    } else {
      dialog.style.translate = "";                   // the open state's own spring takes it home
      dialog.style.removeProperty("--_pull");
    }
  }
  on(dialog, "pointerup", release);
  on(dialog, "pointercancel", release);
  on(dialog, "click", e => {
    if (dragged) { dragged = false; e.stopPropagation(); return; }   // the end of a drag is not a click
    if (e.target.closest("a[href]")) api.close();
  }, true);
  on(dialog, "close", () => {
    dialog.getAnimations().forEach(a => a.cancel());
    dialog.style.translate = "";
    dialog.style.removeProperty("--_pull");
  });

  return { ...api, destroy() { destroy(); api.destroy(); } };
}
