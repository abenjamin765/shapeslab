/* Shapes · Expanse (experiment). A page wider than its window: a few places side by side that you travel between
   sideways, with a backdrop that moves more slowly behind them. The scrolling is the browser's own (touch,
   trackpad, scroll snap); the script adds dragging with a mouse, whole steps for a notched wheel and the arrow
   keys, links that travel, and keeps track of the current place.
   Markup: .sh-expanse > .sh-expanse-field (the backdrop, optional) + .sh-expanse-title (optional)
           + .sh-expanse-view[tabindex=0][role=region][aria-label] > .sh-expanse-world > .sh-expanse-place#id,
           each place with a heading. A link inside .sh-expanse to "#<place id>" travels there and carries
           aria-current="location" while its place is the current one. Without the script the places stack down the page.
   The wheel and drag handling began in NeoMetro's Panorama. */
import { reduced, instance } from "../motion.js";

const nearest = (regions, x) => regions.reduce((a, b) => (Math.abs(a.x - x) <= Math.abs(b.x - x) ? a : b));

export function createExpanse(root, { depth = 0.38 } = {}) {
  const { on, signal, destroy } = instance(root, createExpanse);
  const viewport = root.querySelector(".sh-expanse-view"), world = viewport.querySelector(".sh-expanse-world");
  const places = [...world.children].filter(el => el.classList.contains("sh-expanse-place"));
  const links = [...root.querySelectorAll('a[href^="#"]')].filter(a => places.some(p => `#${p.id}` === a.getAttribute("href")));
  const focusable = places.map(p => p.querySelector("h1, h2, h3, h4, h5, h6")).filter(h => h && !h.hasAttribute("tabindex"));
  for (const h of focusable) h.tabIndex = -1;   // so a link to the place can hand focus to its heading
  let regions = [], current, aperture = 0, extent = 0, frame;
  root.toggleAttribute("data-sh-expanse", true);

  // The scrollable length from layout alone. scrollWidth also counts transforms, so it is wrong for as long as
  // anything inside is animating into place.
  function span() {
    const s = getComputedStyle(viewport);
    return Math.max(viewport.clientWidth, world.offsetWidth + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight));
  }
  function sync() {
    if (!regions.length || viewport.clientWidth !== aperture) return;   // layout can scroll before the resize is measured
    const id = nearest(regions, viewport.scrollLeft).id;
    if (id === current) return;
    current = id;
    for (const a of links) a.getAttribute("href") === `#${id}` ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current");
    root.dispatchEvent(new CustomEvent("sh-expanse-change", { bubbles: true, detail: { place: document.getElementById(id) } }));
  }
  function measure() {
    const width = viewport.clientWidth;
    if (width <= 0) return;
    const keep = current;
    aperture = width;
    root.style.setProperty("--expanse-aperture", `${width}px`);
    root.style.setProperty("--expanse-tail", `${Math.max(0, width - places.at(-1).getBoundingClientRect().width)}px`);
    const origin = places[0].getBoundingClientRect().left;
    extent = span();
    regions = places.map(el => ({ id: el.id, x: Math.min(extent - width, el.getBoundingClientRect().left - origin), slack: Math.max(0, el.getBoundingClientRect().width - width) }));
    // the backdrop is as much wider than the window as `depth` of the journey, so it arrives when the places do
    root.style.setProperty("--expanse-field-width", `${width + (extent - width) * depth}px`);
    root.style.setProperty("--expanse-range", `${extent - width}px`);   // the length of the journey, for layers that travel at their own rate
    if (!go(keep, { animate: false })) sync();
  }
  function go(place, { animate = true } = {}) {
    const id = typeof place === "number" ? places[place]?.id : place?.id ?? place;
    const target = regions.find(r => r.id === id);
    if (!target) return false;
    const still = reduced();
    viewport.scrollTo({ left: target.x, behavior: animate && !still ? "smooth" : "instant" });
    if (animate && still && id !== current) world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });   // a fade, never a jump-cut
    sync();
    return true;
  }

  measure();
  if (places.some(p => `#${p.id}` === location.hash)) go(location.hash.slice(1), { animate: false });   // the page opened on a place, before the places stood side by side
  // The world can change length without the window changing width (fonts, content, a place resizing).
  const resized = new ResizeObserver(() => {
    if (aperture !== viewport.clientWidth || extent !== span()) { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); }
  });
  resized.observe(viewport);
  resized.observe(world);
  on(viewport, "scroll", sync);
  // A link to a place travels sideways only. Left to the browser, it would also pull the place to the top of
  // the window and take the title away.
  on(root, "click", e => {
    const a = e.target.closest("a");
    if (!links.includes(a) || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const place = document.getElementById(a.getAttribute("href").slice(1));
    if (!go(place)) return;
    e.preventDefault();
    const h = place.querySelector("h1, h2, h3, h4, h5, h6");
    (h?.querySelector(`a[href="#${place.id}"]`) ?? h)?.focus({ preventScroll: true });   // a heading that is its place's link takes focus on the link
  });

  /* ── a mouse can drag the page; keyboard, touch and trackpad stay the browser's ─────────────────── */
  let drag, suppressClick = false, held = null, timer;
  const hold = () => {   // while the hand has it, the page does not snap
    clearTimeout(timer);
    viewport.removeEventListener("scrollend", release);
    held ??= { snap: viewport.style.scrollSnapType };
    viewport.style.scrollSnapType = "none";
  };
  function release() {
    clearTimeout(timer);
    viewport.removeEventListener("scrollend", release);
    if (held) viewport.style.scrollSnapType = held.snap;
    held = null;
  }
  // Come to rest where the throw was heading: anywhere inside a place wider than the window, otherwise on the
  // nearest entrance. A deliberate drag always moves on; what counts is how far the hand went, not how far the
  // throw would carry.
  function landing(start, end, released) {
    if (regions.some(r => end > r.x && end < r.x + r.slack)) return end;
    const from = nearest(regions, start), to = nearest(regions, end);
    if (to !== from || Math.abs(released - start) < 30) return to.x;
    return regions[regions.indexOf(from) + Math.sign(end - start)]?.x ?? from.x;
  }
  on(viewport, "pointerdown", e => {
    // Something inside that has its own sideways gesture keeps it: another Expanse, a field, or anything marked.
    if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest(".sh-expanse-view") !== viewport) return;
    if (e.target.closest('input, textarea, select, [contenteditable], [data-sh-expanse-ignore]')) return;
    drag = { id: e.pointerId, x: e.clientX, left: viewport.scrollLeft, time: e.timeStamp, lastX: e.clientX, velocity: 0, moved: false };
  });
  on(viewport, "pointermove", e => {
    if (drag?.id !== e.pointerId || !e.buttons) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 6) return;
    if (!drag.moved) { viewport.setPointerCapture(e.pointerId); hold(); }
    drag.moved = true;
    drag.velocity = (drag.lastX - e.clientX) / Math.max(1, e.timeStamp - drag.time);
    drag.lastX = e.clientX;
    drag.time = e.timeStamp;
    viewport.scrollLeft = drag.left + drag.x - e.clientX;
  });
  const finish = e => {
    if (drag?.id !== e.pointerId) return;
    if (drag.moved) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
      const still = reduced(), coast = e.type === "pointerup" && !still && e.timeStamp - drag.time < 100;
      const end = viewport.scrollLeft + (coast ? Math.max(-2, Math.min(2, drag.velocity)) * 180 : 0);
      const target = e.type === "pointercancel" ? drag.left : landing(drag.left, end, viewport.scrollLeft);
      const smooth = !still && target !== viewport.scrollLeft;
      viewport.scrollTo({ left: target, behavior: smooth ? "smooth" : "instant" });
      // Snapping comes back once the page has arrived. Any sooner and the browser snaps from where the hand let
      // go before the glide starts, and the page jumps.
      if (smooth) {
        viewport.addEventListener("scrollend", release, { once: true, signal });
        timer = setTimeout(release, 1500);   // ponytail: for browsers without scrollend; drop when Safari 26.2 is the floor
      } else release();
    }
    drag = null;
  };
  on(window, "pointerup", finish);
  on(window, "pointercancel", finish);
  on(viewport, "dragstart", e => e.preventDefault());
  on(viewport, "click", e => { if (suppressClick) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // the click that ends a drag is not a press

  /* ── a notched wheel and the arrow keys move a place at a time ──────────────────────────────────── */
  // A notched wheel arrives as whole steps, not as a stream that starts small. Chromium scrolls each step and
  // snaps straight back, so no step ever reaches the next place. Here a step is a place, as it already is in
  // Firefox and Safari. Streams (trackpads) stay entirely native.
  // ponytail: wheels that report small accelerated deltas (some mice on macOS) are not recognised and keep the
  // snap-back; telling them from a trackpad needs a device signal.
  const step = { time: -Infinity };
  viewport.addEventListener("wheel", e => {
    const fresh = e.timeStamp - step.time > 150;
    step.time = e.timeStamp;
    if (fresh) { step.on = e.deltaMode !== 0 || Math.abs(e.deltaX) >= 50; step.x = viewport.scrollLeft; }
    if (!step.on || e.defaultPrevented || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const dir = Math.sign(e.deltaX);
    // Something scrollable under the pointer, between here and the target, takes the step first.
    for (let el = e.target; el && el !== viewport; el = el.parentElement) {
      const room = el.scrollWidth - el.clientWidth;
      if (room > 1 && (dir > 0 ? el.scrollLeft < room - 1 : el.scrollLeft > 1) && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
    }
    const to = step.x + (e.deltaMode ? dir * 100 : e.deltaX);
    // Inside a place wider than the window there is room to step without leaving it.
    if (regions.some(r => Math.min(step.x, to) >= r.x && Math.max(step.x, to) <= r.x + r.slack)) { step.x = to; return; }
    const target = dir > 0 ? regions.find(r => r.x > step.x + 1) : regions.findLast(r => r.x < step.x - 1);
    if (!target) return;
    step.x = target.x;
    cancelAnimationFrame(step.frame);   // after the browser has applied its own step, so the two do not add up
    step.frame = requestAnimationFrame(() => go(target.id));
  }, { passive: true, signal });
  on(viewport, "keydown", e => {
    if (e.target !== viewport || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = regions.findIndex(r => r.id === current);
    const target = { Home: regions[0], End: regions.at(-1), ArrowLeft: regions[i - 1], ArrowRight: regions[i + 1] }[e.key];
    if (e.key in { Home: 1, End: 1, ArrowLeft: 1, ArrowRight: 1 }) e.preventDefault();   // at an end too: the browser's own step would only snap back
    if (target) go(target.id);
  });

  signal.addEventListener("abort", () => {   // destroy(): the places stack down the page again
    cancelAnimationFrame(frame);
    cancelAnimationFrame(step.frame);
    resized.disconnect();
    release();
    root.removeAttribute("data-sh-expanse");
    for (const p of ["--expanse-aperture", "--expanse-tail", "--expanse-field-width", "--expanse-range"]) root.style.removeProperty(p);
    for (const a of links) a.removeAttribute("aria-current");
    for (const h of focusable) h.removeAttribute("tabindex");
  });

  return { go, current: () => document.getElementById(current), destroy };
}
