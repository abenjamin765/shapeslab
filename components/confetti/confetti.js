/* Shapes · Confetti. A short burst out of the middle of an element, for the one moment in a flow that deserves
   it: published, paid, liked, all done. The collection's CSS owns the look and the numbers (how many, how far,
   how long); this file only throws the dice, because CSS random() is not in every browser yet.
   The burst lives in the top layer (a manual popover), so it is never clipped and shows above a dialog.
   Under reduced motion nothing is thrown: the control's own change of state is the message. */
import { reduced } from "../motion.js";

const rand = (a, b) => a + Math.random() * (b - a);

export function createConfetti(el, { count } = {}) {
  const live = new Set();   // bursts in the air, so destroy() can take them down
  let dead = false;
  function fire() {
    if (dead || reduced()) return;
    const r = el.getBoundingClientRect();
    const layer = document.createElement("span");
    layer.className = "sh-confetti";
    layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px` });
    if (layer.showPopover) layer.popover = "manual";
    document.body.append(layer);
    live.add(layer);
    layer.showPopover?.();

    const style = getComputedStyle(layer), num = name => parseFloat(style.getPropertyValue(name)) || 0;
    const n = count ?? num("--count"), reach = num("--reach"), arc = num("--arc") * Math.PI / 180;
    const fall = num("--fall"), spin = num("--spin"), duration = num("--ms");
    const flights = [];
    for (let i = 0; i < n; i++) {
      const bit = layer.appendChild(document.createElement("i"));
      // one piece per slice of the arc, jittered inside it, so the burst is full rather than clumped
      const a = -Math.PI / 2 - arc / 2 + arc * (i + rand(.1, .9)) / n, d = reach * rand(.45, 1);
      // thrown hard and slowing (1 - (1-p)³), while the fall grows with p²
      // pieces leave from across the element's width; a fan aimed upward leaves from its top edge
      const x0 = rand(-.3, .3) * r.width, y0 = arc < 6 ? -r.height / 2 : 0;
      const frames = Array.from({ length: 11 }, (_, k) => {
        const p = k / 10, out = 1 - (1 - p) ** 3;
        return { translate: `${(x0 + Math.cos(a) * d * out).toFixed(1)}px ${(y0 + Math.sin(a) * d * out + fall * p * p).toFixed(1)}px` };
      });
      bit.style.rotate = `${rand(0, 360)}deg`;
      flights.push(bit.animate(frames, { duration, fill: "forwards" }).finished);
      if (spin) bit.animate({ rotate: `${rand(-spin, spin)}deg` }, { duration, easing: "ease-out", composite: "add" });
    }
    Promise.allSettled(flights).then(() => { layer.remove(); live.delete(layer); });
    el.dispatchEvent(new CustomEvent("sh-confetti-fire", { bubbles: true }));
  }
  return { fire, destroy() { dead = true; live.forEach(layer => layer.remove()); live.clear(); } };
}
