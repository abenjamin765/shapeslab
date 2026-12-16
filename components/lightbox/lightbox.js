/* Shapes · Lightbox. A project tile opens into its case study: the tile becomes the sheet and its picture
   becomes the sheet's picture, on the collection's spring (a View Transition), then the words are revealed.
   It closes back into the same tile. A modal <dialog> does the focus trap, Esc and the inert page; without
   View Transitions, or with reduced motion, the sheet simply fades. */
import { reduced, reveal, token, ms, instance } from "../motion.js";

/* tiles(): the tiles the pager steps through (the visible ones, in order). */
export function createLightbox(dialog, { tiles = () => [] } = {}) {
  const { on, destroy } = instance(dialog, createLightbox);
  const art = dialog.querySelector(".sh-lightbox-art");
  const body = dialog.querySelector(".sh-lightbox-body");
  const scroller = dialog.querySelector(".sh-lightbox-scroll") ?? dialog;
  let tile = null, busy = Promise.resolve();

  const name = (el, n) => el && (el.style.viewTransitionName = n || "");
  const fade = (frames, done) => dialog.animate(frames, { duration: 120, easing: "ease-out" }).finished.then(done, done);
  /* A type keeps this timing off every other View Transition on the page. An engine that rejects the options
     object, or has no :active-view-transition-type, still morphs, on the browser's own timing. */
  const start = update => {
    if (CSS.supports("selector(:active-view-transition-type(sh-lightbox))")) {
      try { return document.startViewTransition({ update, types: ["sh-lightbox"] }); }
      catch { /* this engine takes a callback, not an options object */ }
    }
    return document.startViewTransition(update);
  };
  const morph = (change, opening) => {
    if (document.startViewTransition && !reduced()) return start(change).finished.catch(() => {});
    if (opening) { change(); return fade([{ opacity: 0 }, { opacity: 1 }], () => {}); }
    return fade([{ opacity: 1 }, { opacity: 0 }], change);
  };

  /* The sheet's picture is the tile's picture: an <img> is shown by its URL, anything else (a placeholder
     .sh-art-1 … 6, or your own background) by its computed background. */
  function paint(pic) {
    art.style.background = "";
    if (!pic) return;
    if (pic.tagName === "IMG") return Object.assign(art.style, { backgroundImage: `url("${pic.currentSrc || pic.src}")`, backgroundSize: "cover", backgroundPosition: getComputedStyle(pic).objectPosition });
    const s = getComputedStyle(pic);
    for (const p of ["backgroundColor", "backgroundImage", "backgroundSize", "backgroundPosition", "backgroundRepeat"]) art.style[p] = s[p];
  }

  function fill(from) {
    paint(from.querySelector(".sh-art"));
    dialog.querySelector(".sh-lightbox-title").textContent = from.querySelector(".sh-tile-title").textContent.trim();
    dialog.querySelector(".sh-lightbox-sub").textContent = from.querySelector(".sh-tile-text")?.textContent.trim() ?? "";
    const story = from.querySelector("template.sh-tile-case");   // optional: a tile can be just its picture
    body.querySelector(".sh-lightbox-case").replaceChildren(...(story ? [story.content.cloneNode(true)] : []));
    const list = tiles(), i = list.indexOf(from);
    for (const [sel, d] of [[".sh-lightbox-prev", -1], [".sh-lightbox-next", 1]]) {
      const b = dialog.querySelector(sel), to = list[(i + d + list.length) % list.length];
      if (!b) continue;
      b.hidden = list.length < 2;
      b.querySelector(".sh-lightbox-pager-name").textContent = to?.querySelector(".sh-tile-title").textContent.trim() ?? "";
    }
    dialog.dispatchEvent(new CustomEvent("sh-lightbox-fill", { bubbles: true, detail: { tile: from } }));   // the content is new: wire it here
  }

  /* Next or previous project, without leaving the sheet: the old one slips out one way, the new one arrives
     from the other on the spring (condensing out of a blur where the collection condenses). */
  let queue = Promise.resolve();
  const step = d => (queue = queue.then(() => stepNow(d)));   // presses in quick succession each count
  async function stepNow(d) {
    const list = tiles(), next = list[(list.indexOf(tile) + d + list.length) % list.length];
    if (!dialog.open || !next || next === tile) return;
    const parts = [art, body], blur = token("--reveal") === "condense";
    if (!reduced()) await Promise.allSettled(parts.map(p => p.animate(
      [{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: `${-d * 24}px 0`, ...(blur && { filter: "blur(6px)" }) }],
      { duration: 140, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" }).finished));
    tile = next;
    fill(next);
    scroller.scrollTop = 0;
    parts.forEach(p => p.getAnimations().forEach(a => a.cancel()));
    if (!reduced()) parts.forEach((p, k) => p.animate(
      [{ opacity: 0, translate: `${d * 32}px 0`, ...(blur && { filter: "blur(6px)" }) }, { opacity: 1, translate: "0 0", ...(blur && { filter: "blur(0)" }) }],
      { duration: ms("--morph-ms"), delay: k * 40, easing: token("--morph-ease"), fill: "backwards" }));
    else parts.forEach(p => p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" }));   // reduced motion: the next project fades in; never a jump-cut
  }

  function open(from) {
    if (dialog.open) return busy;
    tile = from;
    fill(tile);
    name(tile, "sh-lightbox"); name(tile.querySelector(".sh-art"), "sh-lightbox-art");
    busy = morph(() => {
      name(tile, ""); name(tile.querySelector(".sh-art"), "");
      name(dialog, "sh-lightbox"); name(art, "sh-lightbox-art");
      dialog.showModal();
      scroller.scrollTop = 0;
      if (!reduced()) reveal([...body.querySelectorAll(".sh-lightbox-body > *, .sh-lightbox-case > *")], 120);
    }, true).then(() => { name(dialog, ""); name(art, ""); });
    return busy;
  }

  function close() {
    if (!dialog.open) return busy;
    tile?.scrollIntoView({ block: "nearest" });                      // the sheet goes back to a tile you can see
    name(dialog, "sh-lightbox"); name(art, "sh-lightbox-art");
    busy = morph(() => {
      name(dialog, ""); name(art, "");
      dialog.close();
      tile?.querySelector(".sh-tile-open")?.focus({ preventScroll: true });   // after close: the page is inert until then
      name(tile, "sh-lightbox"); name(tile?.querySelector(".sh-art"), "sh-lightbox-art");
    }).then(() => { name(tile, ""); name(tile?.querySelector(".sh-art"), ""); });
    return busy;
  }

  on(dialog, "cancel", e => { e.preventDefault(); close(); });        // Esc plays the morph too
  on(dialog, "click", e => {
    if (e.target === dialog || e.target.closest(".sh-lightbox-close")) close();
    else if (e.target.closest(".sh-lightbox-prev")) step(-1);
    else if (e.target.closest(".sh-lightbox-next")) step(1);
  });
  on(dialog, "keydown", e => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d && !e.target.closest("input, textarea, [contenteditable]")) { e.preventDefault(); step(d); }
  });
  return { open, close, step, isOpen: () => dialog.open, destroy };
}
