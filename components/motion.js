/* Motion helpers shared by every Shapes component. The collection's CSS owns the numbers; this file only reads
   them, so a component behaves the same in Lucent and Tactile and differs only in personality.
   Importing it touches nothing: the page is read only when a function runs, so a server can import any component. */

/** A motion token from the collection, read from <html> (or from `el` if the token is overridden there). */
export function token(name, el = document.documentElement) {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

/** The duration token as milliseconds ("402" and "402ms" both work). */
export function ms(name, el = document.documentElement) {
  const v = parseFloat(token(name, el));
  return Number.isFinite(v) ? v : 300;
}

/** Movement is off when the page says so (data-motion) or, failing that, when the system does. */
export function reduced() {
  const { motion } = document.documentElement.dataset;
  if (motion === "reduce") return true;
  if (motion === "full") return false;
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const REVEALS = {
  condense: { frames: [{ opacity: 0, filter: "blur(10px)", transform: "scale(.94)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], ms: 340, stagger: 22, easing: "cubic-bezier(.2,.7,.2,1)" },
  pop:      { frames: [{ opacity: 0, transform: "scale(.86) translateY(8px)" }, { opacity: 1, transform: "none" }], ms: 0, stagger: 40, easing: "spring" },
  slide:    { frames: [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], ms: 200, stagger: 18, easing: "cubic-bezier(.2,.8,.2,1)" },
};

/** How things leave, per collection: condense away into a blur, or drop away. */
export const EXITS = {
  condense: [{ opacity: 1, filter: "blur(0)", transform: "none" }, { opacity: 0, filter: "blur(8px)", transform: "scale(.94)" }],
  pop: [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.82)" }],
  slide: [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "none" }],
};

/** Send `parts` away the collection's way; resolves when they are gone. */
export function conceal(parts) {
  const frames = EXITS[token("--reveal")] ?? EXITS.condense;
  return Promise.allSettled(parts.map(el => el.animate(frames, { duration: ms("--exit"), easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" }).finished));
}

/** Reveal `parts` the collection's way, starting after `delay` ms. */
export function reveal(parts, delay = 70) {
  const kind = REVEALS[token("--reveal")] ?? REVEALS.condense;
  const easing = kind.easing === "spring" ? token("--pop-ease") : kind.easing;
  const duration = kind.ms || ms("--pop-ms");
  parts.forEach((el, i) => el.animate(kind.frames, { duration, delay: delay + i * kind.stagger, easing, fill: "backwards" }));
}

/** Resolve when every animation on el (and inside it) has finished or been cancelled. */
export function settled(el) {
  return Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)).then(() => {});
}

/**
 * A damped spring as a CSS linear() easing, plus the duration it needs: the time after which it never again
 * leaves a 0.2% band around its target. Stiffness in N/m, damping in N·s/m, mass in kg (the Shapes convention).
 */
export function spring({ stiffness: k, damping: c, mass: m = 1 }) {
  const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
  let x;
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    x = t => 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
  } else if (z === 1) {
    x = t => 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  } else {
    const r1 = -w0 * (z - Math.sqrt(z * z - 1)), r2 = -w0 * (z + Math.sqrt(z * z - 1));
    x = t => 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
  }
  const dt = 1 / 480, eps = 0.002;
  let settle = 0, peak = 0;
  for (let t = 0; t <= 4; t += dt) {
    const v = x(t);
    peak = Math.max(peak, v);
    if (Math.abs(1 - v) > eps) settle = t + dt;
  }
  const n = Math.max(12, Math.min(60, Math.round(settle / 0.012)));
  const points = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * settle;
    points.push(`${i === n ? 1 : +x(t).toFixed(3)} ${+((i / n) * 100).toFixed(1)}%`);
  }
  return { easing: `linear(${points.join(", ")})`, ms: Math.round(settle * 1000), overshoot: Math.max(0, peak - 1), sample: x };
}

/** Put `thumb` (absolutely placed in the same parent) under `target` and glide it there on the collection's
    spring, from wherever it is now, mid-glide included. Under reduced motion it fades in at its new place. */
export function glide(thumb, target) {
  const from = thumb.getBoundingClientRect();
  Object.assign(thumb.style, { left: `${target.offsetLeft}px`, width: `${target.offsetWidth}px` });
  if (!from.width) return;
  if (reduced()) { thumb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" }); return; }
  const to = thumb.getBoundingClientRect();
  thumb.animate([{ translate: `${from.left - to.left}px 0`, width: `${from.width}px` }, { translate: "0 0", width: `${to.width}px` }],
    { duration: ms("--morph-ms"), easing: token("--morph-ease") });
}

/* One live instance per element and kind. Creating a component again on the same element (a framework
   re-running an effect, a hot reload) first undoes the earlier one, so listeners are never bound twice.
   on() listens until destroy(); signal is for anything else that needs undoing (an observer, a timer). */
const instances = new WeakMap();
export function instance(el, kind) {
  const kinds = instances.get(el) ?? instances.set(el, new Map()).get(el);
  kinds.get(kind)?.abort();
  const ac = new AbortController(); kinds.set(kind, ac);
  return { signal: ac.signal, destroy: () => ac.abort(), on: (target, type, fn, capture = false) => target?.addEventListener(type, fn, { capture, signal: ac.signal }) };
}

/** Things arriving: the collection's reveal (condense or pop), or under reduced motion a fade in place. */
export function arrive(parts, delay = 0) {
  parts.forEach(el => el.getAnimations().forEach(a => a.cancel()));   // an earlier leave() holds its last frame
  if (!reduced()) return reveal(parts, delay);
  parts.forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay, easing: "ease-out", fill: "backwards" }));
}

/** Things leaving: the collection's exit, or under reduced motion a fade in place. Resolves when they are gone
    (they keep their last frame, so remove or hide them next). */
export function leave(parts) {
  if (!reduced()) return conceal(parts);
  return Promise.allSettled(parts.map(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-in", fill: "forwards" }).finished));
}

/**
 * Reorder with FLIP. `items()` returns the elements to follow; it is called before and after `change()`, which
 * changes the page (moves, hides, inserts). Each element that stays glides from where it was on screen to its
 * new place on the collection's spring, from mid-glide too; an element that was not there before arrives.
 * Plain FLIP rather than a View Transition, so nothing paints above a fixed header or a glass layer.
 * Under reduced motion nothing travels: elements take their new places and arrivals fade in.
 */
export function flip(items, change, opts) {
  const play = measure(items, opts);
  change();
  return play();
}

/** flip() in two halves, for a change made by someone else (a framework's render): measure `items()` now, and
    call the function it returns once the page has changed. It returns the elements that arrived. */
export function measure(items, { delay = 60 } = {}) {
  const before = new Map(items().map(el => [el, el.getBoundingClientRect()]));
  return () => {
    const arriving = [], still = reduced();
    for (const el of items()) {
      const a = before.get(el);
      el.getAnimations().forEach(x => x.cancel());
      if (!a) { arriving.push(el); continue; }
      if (still) continue;
      const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) + Math.abs(dy) >= .5) el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: ms("--morph-ms"), easing: token("--morph-ease") });
    }
    arrive(arriving, delay);
    return arriving;
  };
}
