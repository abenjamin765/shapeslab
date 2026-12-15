/* Shapes · List. The motion of a list whose rows come, go and move: a row arriving takes the collection's
   entrance, a row leaving takes its exit and the rows after it close the gap on the spring, and a moved row
   glides to its new place (motion.js: arrive, leave, flip). It also keeps the keyboard's place: a row that
   leaves with focus in it hands focus to the next row (or the one before), and a moved row keeps focus.
   The rows themselves need no script: pressed, done and current are attributes and CSS. */
import { leave, flip, instance } from "../motion.js";
import { unavailable } from "../rove.js";

export function createList(list) {
  const { destroy } = instance(list, createList);
  const rows = () => [...list.querySelectorAll(":scope > .sh-list-row:not([hidden], [data-leaving])")];
  const focusIn = row => row.contains(document.activeElement) ? document.activeElement : null;
  // where focus goes in a row: its main control, or if that is unavailable (or missing) its next control that is not
  const target = row => [row.querySelector(".sh-list-main"), ...row.querySelectorAll("a[href], button, input, select, [tabindex]")].find(el => el && !unavailable(el));

  return {
    /** Insert `row` before `before` (or at the end) and let it arrive; the rows after it make room. */
    add(row, before = null) { flip(rows, () => list.insertBefore(row, before)); return row; },
    /** Take `row` away. Focus inside it goes to the next row that can take it (its main control, or another of its
        controls if the main one is disabled), or failing that the nearest row before, or `fallback`.
        Resolves when it has gone, with the element that took focus (if focus was in the row). */
    async remove(row, { fallback } = {}) {
      let to = null;
      const all = rows(), i = all.indexOf(row);
      row.setAttribute("data-leaving", "");   // out of rows() from here: a second remove or a move must not hand focus to it or cut its exit short
      if (focusIn(row)) {
        to = [...all.slice(i + 1), ...all.slice(0, i).reverse()].map(target).find(Boolean) ?? fallback ?? null;
        to?.focus({ preventScroll: true });
      }
      await leave([row]);
      flip(rows, () => row.remove());
      return to;
    },
    /** Move `row` before `before` (or to the end of `list`), gliding every row that shifts. Focus stays in it. */
    move(row, before = null) {
      const had = focusIn(row);
      flip(rows, () => list.insertBefore(row, before));
      had?.focus({ preventScroll: true });
    },
    destroy,
  };
}
