/* Shapes · rove. One Tab stop for a group, and the arrow keys inside it: the roving tabindex of the WAI-ARIA
   Authoring Practices, written once. Tabs, the Filter and the Menu use it, and so does every later toolbar,
   list, grid and tree. A group of focusable members uses rove(); don't write arrow keys by hand.

     const roving = rove(group, { items, axis, wrap, typeahead, tabstop, onMove, signal });

   group      the element that holds the members. It gets the listeners; the members get nothing but tabindex.
   items      () => the members, in order. Called on every key, so members may come, go, hide or be disabled
              at any time.
   axis       "inline" (default)  ← → ; mirrored when the group is right-to-left
              "block"             ↑ ↓
              "both"              all four step through the one list (← → mirrored when right-to-left)
              { columns: n }      a grid in row order: ← → step, ↑ ↓ move a row. Home and End go to the ends of
                                  the row; with Ctrl (⌘) to the ends of the grid.
   wrap       past the last member comes the first, and back. Default true; false in a grid. Rows never wrap.
   typeahead  typing moves to the next member whose words start with what was typed (data-text if set, else
              its text), whatever the case. The letters are forgotten after 500 ms of no typing; one letter
              typed again walks through its matches. Default false.
   tabstop    true (default): one member has tabindex 0 and the rest −1, kept so as members change.
              false: every member is −1, for a group that Tab does not enter (a Menu, opened by its button).
   onMove     (item, event) => {}, after a key has moved focus to item. Select there if selection follows focus.
   signal     the signal from the component's instance(); when it aborts, so does this.

   Returns { focus(to, options), tabstop(item), destroy }:
   focus(to)      focus a member, or "first" or "last" for the first or last available one. onMove is not called.
   tabstop(item)  make item the group's Tab stop without moving focus: after a selection by click or script.
   Created again on the same group, it replaces the earlier one (motion.js: instance()).

   Unavailable members are skipped by every key: disabled, aria-disabled="true", and those that are (or are
   inside) hidden or inert. The Tab stop may rest on an aria-disabled member (the selected one, say), so the
   group can still be reached and its reason read; from there the arrows go to its available neighbours. If
   the Tab stop cannot take focus (disabled, hidden, removed), the first available member holds it.
   A press on an unavailable member, or on the group between members, leaves focus where it was.
   Keys held with Alt, Ctrl or ⌘ are left to the browser, except Ctrl+Home and Ctrl+End in a grid.

   Not here: focus kept on the group with aria-activedescendant, selection, and members that take text (an
   input would lose its arrow keys). */
import { instance } from "./motion.js";

/** The kit's one meaning of "unavailable": disabled, natively or by ARIA. Components and this engine share it. */
export const unavailable = el => el.matches(':disabled, [aria-disabled="true"]');
const gone = el => !!el.closest("[hidden], [inert]");
const ok = el => !unavailable(el) && !gone(el);

export function rove(group, { items, axis = "inline", wrap = typeof axis === "string", typeahead = false, tabstop = true, onMove, signal } = {}) {
  const { on, signal: own, destroy } = instance(group, rove);
  signal?.addEventListener("abort", destroy, { signal: own });
  const cols = axis.columns ?? 0;
  let stop, typed = "", timer;

  /* One member at 0 (the Tab stop if it can take focus, else the first available), the rest at −1. */
  function sync() {
    const list = items();
    const keep = tabstop && (list.includes(stop) && !stop.matches(":disabled") && !gone(stop) ? stop : list.find(ok));
    for (const it of list) { const t = it === keep ? "0" : "-1"; if (it.getAttribute("tabindex") !== t) it.setAttribute("tabindex", t); }
  }
  function focus(to, options) {
    if (to === "first" || to === "last") to = to === "first" ? items().find(ok) : items().findLast(ok);
    if (!to) return;
    stop = to; sync();
    to.focus(options);
    return to;
  }
  /* From index i in steps of d: the first available member met, or nothing if the list ends first. */
  function seek(list, i, d, around) {
    for (let n = list.length; n--;) {
      i += d;
      if (around) i = (i + list.length) % list.length;
      if (!list[i]) return;
      if (ok(list[i])) return list[i];
    }
  }
  function type(e, list, i) {
    if (e.key.length !== 1 || (e.key === " " && !typed)) return;   // Space presses the member, unless a word is being typed
    e.preventDefault();
    typed += e.key.toLowerCase();
    clearTimeout(timer); timer = setTimeout(() => (typed = ""), 500);
    const q = [...typed].every(c => c === typed[0]) ? typed[0] : typed;   // "ss" is s twice: the next match for s
    const text = it => (it.dataset.text ?? it.textContent).trim().toLowerCase();
    const from = q.length === 1 ? i + 1 : i;                              // more letters may stay where they are
    return [...list.slice(from), ...list.slice(0, from)].find(it => ok(it) && text(it).startsWith(q));
  }

  on(group, "keydown", e => {
    if (e.defaultPrevented || e.altKey || e.isComposing) return;
    const list = items(), i = list.findIndex(it => it.contains(e.target));
    if (i < 0) return;
    const mod = e.ctrlKey || e.metaKey, end = e.key === "Home" || e.key === "End";
    const next = getComputedStyle(group).direction === "rtl" ? -1 : 1;   // right-to-left: the next member is on the left
    const step = (axis !== "block" && { ArrowRight: next, ArrowLeft: -next }[e.key]) || (axis !== "inline" && { ArrowDown: cols || 1, ArrowUp: -cols || -1 }[e.key]);
    let to;
    if (end && (cols || !mod)) {
      const row = cols && !mod ? list.slice(i - i % cols, i - i % cols + cols) : list;
      to = e.key === "Home" ? row.find(ok) : row.findLast(ok);
    } else if (mod) return;
    else if (step) to = seek(list, i, step, wrap && Math.abs(step) === 1);
    else if (typeahead) to = type(e, list, i);
    else return;
    if (step || end) e.preventDefault();
    if (to && to !== list[i]) { focus(to); onMove?.(to, e); }
  });
  /* A press that lands on no available member (a disabled one, which takes no pointer, so the press falls to the group;
     a separator; the padding) keeps focus where it is, rather than blurring to the page. */
  on(group, "mousedown", e => { const it = items().find(it => it.contains(e.target)); if (!it || unavailable(it)) e.preventDefault(); });
  /* A Space that was typed into a word must not press the member when it comes up. */
  on(group, "keyup", e => { if (e.key === " " && typed) e.preventDefault(); });

  const seen = new MutationObserver(sync);
  seen.observe(group, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "inert", "disabled", "aria-disabled"] });
  own.addEventListener("abort", () => { seen.disconnect(); clearTimeout(timer); });
  sync();

  return { focus, tabstop(item) { stop = item; sync(); }, destroy };
}
