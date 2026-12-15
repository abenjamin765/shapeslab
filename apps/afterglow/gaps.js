/* Afterglow · gaps: behaviour for the pieces in gaps.css that need script. Plain ES module, the kit's motion
   helpers, no timing of its own. Each is logged in GAPS.md. */
import { token, ms, reduced } from "../../components/motion.js";

/* ── Rail: aria-current follows the address, and a lit pill glides to it. motion.js's glide() only moves
   sideways (left and width), so the vertical glide is here. ──────────────────────────────────────── */
export function createRail(nav) {
  const thumb = Object.assign(document.createElement("span"), { className: "gap-rail-thumb" });
  thumb.setAttribute("aria-hidden", "true");
  nav.prepend(thumb);
  const links = [...nav.querySelectorAll("a:not(.gap-rail-brand)")];
  function select(hash) {
    const link = links.find(a => a.hash === hash) ?? links[0];
    links.forEach(a => a === link ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    const from = thumb.getBoundingClientRect();
    Object.assign(thumb.style, { top: `${link.offsetTop}px`, height: `${link.offsetHeight}px` });
    if (!from.height) return;
    if (reduced()) return void thumb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    const to = thumb.getBoundingClientRect();
    thumb.animate([{ translate: `0 ${from.top - to.top}px` }, { translate: "0 0" }], { duration: ms("--morph-ms"), easing: token("--morph-ease") });
  }
  return { select };
}
