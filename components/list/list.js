/* Shapes · List. The motion of a list whose rows come, go and move: a row arriving takes the collection's
   entrance, a row leaving takes its exit and the rows after it close the gap on the spring, and a moved row
   glides to its new place (motion.js: arrive, leave, flip). It also keeps the keyboard's place: a row that
   leaves with focus in it hands focus to the next row (or the one before), and a moved row keeps focus.
   The rows themselves need no script: pressed, done and current are attributes and CSS.
   Two forms. add/remove/move change the rows themselves, for a page that owns its markup. leave/arrive/reorder
   only animate, for a framework that owns the rows (React, Vue, Svelte): List measures the rows when told a change
   is coming, and plays the motion when the framework's render changes them (a MutationObserver sees it). */
import { leave, flip, measure, instance } from "../motion.js";
import { unavailable } from "../rove.js";

export function createList(list) {
  const { destroy, signal } = instance(list, createList);
  const rows = () => [...list.querySelectorAll(":scope > .sh-list-row:not([hidden], [data-leaving])")];
  const focusIn = row => row.contains(document.activeElement) ? document.activeElement : null;
  // where focus goes in a row: its main control, or if that is unavailable (or missing) its next control that is not
  const target = row => [row.querySelector(".sh-list-main"), ...row.querySelectorAll("a[href], button, input, select, [tabindex]")].find(el => el && !unavailable(el));

  // the row leaves: out of rows() from here (a second remove or a move must not hand focus to it or cut its exit
  // short), focus in it goes on first, then its exit plays. Resolves with the element that took focus.
  async function go(row, fallback) {
    let to = null;
    const all = rows(), i = all.indexOf(row);
    row.setAttribute("data-leaving", "");
    if (focusIn(row)) {
      to = [...all.slice(i + 1), ...all.slice(0, i).reverse()].map(target).find(Boolean) ?? fallback ?? null;
      to?.focus({ preventScroll: true });
    }
    await leave([row]);
    return to;
  }

  // the framework form: measure now; the next change to the list's rows plays from there
  let play = null, timer;
  const expect = () => {
    const done = measure(rows), had = list.contains(document.activeElement) ? document.activeElement : null;
    play = () => { done(); if (had?.isConnected && !list.contains(document.activeElement)) had.focus({ preventScroll: true }); };   // a row the framework moved keeps focus
    clearTimeout(timer);
    timer = setTimeout(() => (play = null), 1000);   // ponytail: a render more than 1 s after the call just jumps; a longer wait would play stale positions
  };
  const watch = new MutationObserver(() => { const p = play; play = null; p?.(); });
  watch.observe(list, { childList: true });
  signal.addEventListener("abort", () => { watch.disconnect(); clearTimeout(timer); });

  return {
    /** Insert `row` before `before` (or at the end) and let it arrive; the rows after it make room. */
    add(row, before = null) { flip(rows, () => list.insertBefore(row, before)); return row; },
    /** Take `row` away. Focus inside it goes to the next row that can take it (its main control, or another of its
        controls if the main one is disabled), or failing that the nearest row before, or `fallback`.
        Resolves when it has gone, with the element that took focus (if focus was in the row). */
    async remove(row, { fallback } = {}) {
      const to = await go(row, fallback);
      flip(rows, () => row.remove());
      return to;
    },
    /** Move `row` before `before` (or to the end of `list`), gliding every row that shifts. Focus stays in it. */
    move(row, before = null) {
      const had = focusIn(row);
      flip(rows, () => list.insertBefore(row, before));
      had?.focus({ preventScroll: true });
    },
    /** remove() without the removing: `row` leaves and hands focus on as remove() does, and stays in the page,
        unseen. Take it out afterwards (from your framework's state): the rows after it close the gap. */
    async leave(row, { fallback } = {}) {
      const to = await go(row, fallback);
      expect();
      return to;
    },
    /** Call just before your framework adds rows: they arrive, and the rows after them make room. */
    arrive: expect,
    /** Call just before your framework reorders, sorts or filters the rows: every row that shifts glides. */
    reorder: expect,
    destroy,
  };
}
