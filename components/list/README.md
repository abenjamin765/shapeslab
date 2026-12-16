---
name: List
summary: Rows you can press, tick, reorder and remove, as separate slips or as ruled rows on a surface.
status: stable
---

# List

Rows of things of one kind: tasks, songs, people, files. Each row has a lead (a checkbox, a number, a thumbnail or an avatar), a title with one line of meta under it, and trailing meta and actions. The whole row presses. Rows can be done, current, pressed, and can arrive, leave and move without losing the reader's place.

Don't use it for a grid of pictures (use tiles), for navigation between pages (use links in a nav), or for a table with columns to compare (use a table).

## Anatomy

```html
<ul class="sh-list">
  <li class="sh-list-row">
    <span class="sh-list-lead"><input class="sh-checkbox" type="checkbox" aria-label="Done: Obs for bed 4"></span>
    <button class="sh-list-main" type="button">
      <span class="sh-list-title">Obs for bed 4</span>
      <span class="sh-list-meta">22:00 · Ana</span>
    </button>
    <span class="sh-list-trail">3:42</span>
    <span class="sh-avatar" style="--tone: #ffd0a8" aria-hidden="true">AN</span>
    <button class="sh-list-action" type="button" aria-label="More for Obs for bed 4"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></svg></button>
  </li>
  <li class="sh-list-row" data-done>
    <span class="sh-list-lead"><input class="sh-checkbox" type="checkbox" id="t2" checked></span>
    <label class="sh-list-main" for="t2"><span class="sh-list-title">Handover from the day shift</span><span class="sh-list-meta">19:30 · Everyone</span></label>
  </li>
  <li class="sh-list-row" aria-current="true">
    <button class="sh-list-main" type="button"><span class="sh-list-title">Restock the drug trolley</span><span class="sh-list-meta">23:30 · Tomás</span></button>
  </li>
</ul>
```

- `.sh-list` is a `<ul>` or `<ol>`. Each `.sh-list-row` is an `<li>`.
- `.sh-list-lead` (optional) holds one of:
  - a checkbox (`.sh-checkbox`), labelled with `aria-label` because the title is in another control (in a lead it is at least 24 px, a tap target in both languages);
  - a number, as text;
  - a thumbnail: an `<img>` or an element with class `.sh-list-thumb`, drawn 2.5rem square;
  - an avatar: an Avatar (`.sh-avatar`, `components/avatar/`), which is round and 2rem. Name it with `aria-hidden="true"` when the person's name is in the row's words, as in the demo.
- `.sh-list-main` is the row's own action: a `<button>` (open it, play it), an `<a href>` (go to it), or a `<label for>` the lead's checkbox when ticking is what the row is for (a to-do list: press the slip anywhere and it is done; the checkbox keeps its own name and focus ring). A row without one is a row of facts: it does not light under the pointer. It holds `.sh-list-title` and, optionally, `.sh-list-meta`. It is stretched over the whole row, so the row presses anywhere. Its words are its accessible name, so keep the meta short.
- `.sh-list-trail` (optional) is short trailing meta: a duration, a count, a time. An Avatar can sit here too, after it and before the actions (Tally's owner of a slip).
- Trailing controls (`.sh-list-action` for a quiet icon button, a `.sh-menu-button`, a link) and the lead's control sit above the stretched main control and stay their own.
- The title is clamped (Lucent: 1 line, Tactile: 2 lines, Graphic: 2 lines) and ends in an ellipsis; the meta is one line. Give the full title somewhere the row opens (a drawer, a page).

### Variants

Each language has its own natural list, and the other is one attribute away:

| `data-variant` | What it is | Natural in |
|---|---|---|
| `slips` | separate pieces, with space between them | Tactile (the default there) |
| `rows` | rows ruled by hairlines, inside a surface (`.sh-surface`, a dialog, a drawer); Graphic: straight on the ground | Lucent (the default there); Graphic, where it is the default too |

Without `data-variant` the list takes the language's default. Name it when the same markup must look the same kind in both languages.

### States

- **Pressed** while the main control is held (`:active`), or when the page sets `data-pressed` on the row (for example while the lead's checkbox is held, if ticking is the row's main act).
- **Done**: `data-done` on the row. The row goes quiet; pair it with a ticked checkbox.
- **Disabled**: `aria-disabled="true"` (or `disabled`) on the main control. Its words dim to `--sh-disabled`, the row does not light or press under the pointer, and the pointer is the arrow. With `aria-disabled` it stays in the Tab order, so a Tooltip or the row's meta can say why; you ignore its clicks. The row's meta dims with its words, and its controls don't. The rule is one line: a part of the row that is a control, or holds one, is a control. So a number, thumbnail or avatar lead, the trail and an avatar dim; the lead's checkbox, `.sh-list-action`, a menu button and a link stay as they are and keep their own disabled state (disable them too if they no longer apply).
- **Current**: `aria-current="true"` (or `"page"`, `"step"` …) on the row, for the one that is playing, open or selected.

## Behaviour

The rows need no script. `createList()` adds the motion of rows that come, go and move, and keeps the keyboard's place:

```js
import { createList } from "./shapes/components/list/list.js";

const list = createList(document.querySelector(".sh-list"));
list.add(row, before);        // insert row before `before` (null: at the end); it arrives, the rows after make room
await list.remove(row);       // it leaves, the rows after close the gap; resolves with the element that took focus
list.move(row, before);       // it glides to its new place, and so does every row that shifts
list.destroy();
```

- `remove()` and `leave()`: if focus is in the row, focus goes to the next row's main control. If that control is disabled (or the row has none), it goes to the row's next control that isn't; a row with nothing that can take focus is passed over. With no row after that can take it, focus goes back to the nearest row before. A row that is already leaving is never chosen. With no rows left it goes to `remove(row, { fallback })` (or `leave(row, { fallback })`) if you pass one (an "Add" button, the list's heading with `tabindex="-1"`). Focus moves before the row leaves, so it is never lost to the page.
- `move()`: a moved row keeps focus (moving an element in the DOM drops focus in most browsers; this puts it back).
- For a change the list's methods don't cover (sorting, filtering, moving rows between two lists), use the same motion from `components/motion.js`:

```js
import { flip, arrive, leave } from "./shapes/components/motion.js";

flip(() => [...document.querySelectorAll(".sh-list-row")], () => { /* move, hide or insert rows here */ });
arrive([row]);            // the language's entrance; a fade in place under reduced motion
await leave([row]);       // the language's exit; a fade under reduced motion. Remove the row afterwards
```

`flip(items, change)` measures `items()` before and after `change()`. Rows that stay glide from where they were on screen, mid-glide too, on the language's spring; rows that were not there before arrive. It is plain FLIP rather than a View Transition, so nothing paints above a fixed header or a glass layer. The Filter uses the same function. `measure(items)` is its first half, for a change someone else makes: it measures now and returns the function to call after.

### When a framework renders the rows

`add()`, `remove()` and `move()` change the rows themselves. If React, Vue or Svelte renders them, leave the rows to it, and use the three methods that only animate. Call `arrive()` or `reorder()` just before your state changes; the list measures the rows, and plays the motion when your framework's render changes them (it watches its own children). To take a row away, let it leave first:

```js
list.arrive();               // then add rows to your state: they arrive, the rows after make room
list.reorder();              // then reorder, sort or filter your state: every row that shifts glides
await list.leave(row);       // it leaves and hands focus on, as remove() does; then take it out of your state
```

The motion is the same as `add()`, `remove()` and `move()`, under reduced motion too. A row your framework moves keeps focus. The render has to come within a second of `arrive()` or `reorder()` (one that follows a click does), or the rows take their new places without moving. Give rows a stable key, so a row that moves stays the same element. Tested with React 19 under Strict Mode; the whole example is in the Frameworks guide. Vue and Svelte render the same way but have not been run.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | rows of light: they light under the pointer and brighten as they are pressed | slips of paper: pressed, a slip goes down onto its ledge; done, it lies flat | rows of type: set straight on the ground, split by hairlines; slips are ruled boxes. Nothing moves but light |
| Pressed | rows: light rises to 16% white; slips: the pane gives, scale 0.985 | slips: down 3px onto the ledge in 120ms; rows: pushed into the paper (inset shade) | the row's light rises from 10% to 19% white; nothing moves |
| Done | the words dim to `--ink-quiet`; a slip loses its rim and shadow | the slip lies flat in the paper (#ebebe5, an inset shade) and its title goes quiet | the title goes to `--ink-quiet`; a slip's line steps back to a hairline |
| Current | lit at 8% white with a hairline rim, title at 600 | a slip: still paper at its edge and on its ledge, with a well of the field's colour and white words. A row: the field's colour, pushed in | a 3px accent rule at its start, the title at 700 and the lead in the accent |
| Arrives | condenses out of a 10px blur, scale 0.94 → 1 | pops in, scale 0.86 → 1, rising 8px, on the bounce | slides up 8px as it fades in, 200ms |
| Leaves | 160ms, ease-in, into a blur | 140ms, ease-in, dropping away | 120ms, ease-in, fading where it is |
| Moves, closes a gap | glides on the spring: k340 c26 m1 · 402ms · 4.4% overshoot | glides on the bounce: k440 c26 m1 · 471ms · 8.4% overshoot | eases in 200ms, without overshoot: k700 c53 m1 · 200ms · no overshoot |

## Accessibility

- It is a real list (`<ul>`/`<ol>`), so screen readers say how many rows there are.
- The main control is a `<button>` or `<a>`, named by its title and meta. Trailing buttons need their own `aria-label` that names the row ("More for Obs for bed 4").
- Keys are the platform's: Tab reaches the lead's control, the main control and each trailing control in order; Space ticks a checkbox; Enter or Space presses the main control.
- The focus ring of the main control is drawn round the whole row: 2px white in Lucent (inside the row), 2.5px in Tactile, ink `#111` (17:1) on paper and `--focus-field` (#ffd23f, 5.4:1 on #2433e6) where a slip stands straight on the field; Graphic: 2px white, 2px clear of the row so the current row's accent rule still shows, 19.03:1 on the ground and 17.22:1 in a plate.
- `aria-current` marks the current row; `data-done` is visual only, so pair it with a checked checkbox, or say "done" in the meta.
- A row that leaves with focus in it hands focus on (see Behaviour).
- Disabled title, measured with `scripts/contrast.mjs` (exempt from 1.4.3; the aim is 3:1): Lucent 3.70:1 (the current row) to 4.20:1, Tactile 3.03:1 on a slip and 2.68:1 on the current slip; Graphic 4.46:1 (the current row, on its plate) to 4.53:1.
- Contrast, measured with Shapes Color Lab (on glass, sampled from the rendered backdrop at 1100 and 375, over the demo's ground and over lit art, `.sh-art-6`, behind the glass):
  - Lucent: title #fff on thick glass at least 4.92:1 over lit art (the current row included); meta, trailing meta and numbers at `--ink-quiet` (84% white) at least 4.60:1 over lit art (a6, `--bright`) and 9.95:1 over the ground (it was 88%; 80% white fell to 4.36:1 over lit art, and 84% is the lowest shared quiet strength that holds); a done slip on thin glass fell to 2.80:1, so done slips keep the thick glass; the current row lit at 14% fell to 4.38:1 even for white words, so it is lit at 8%.
  - Tactile: title #111 on the slip #fdfdfb 18.6:1; meta #55555a on the slip 7.2:1 and on a done slip #ebebe5 6.03:1; white on the current row's `--field` #2433e6 7.6:1 (measure your own field: white needs 4.5:1).
  - Graphic, on the rendered pixels: titles #fff on the ground (#101010) 19.03:1 and on a plate 17.22:1; meta, trailing meta, numbers and a done title at `--ink-quiet` 9.52:1 on the ground and 8.93:1 on a plate; on a pressed row 10.86:1 and 6.28:1 (5.61:1 on a plate). Over a bright picture the list is content on a picture, so it takes the scrim (`--scrim`): titles 10.07:1 and meta 5.91:1 over the lit art. Non-text: a slip's line (#7c7c7c) 4.56:1 on the ground; the current rule, the accent, 16.42:1 on the ground and 14.86:1 on a plate; the "···" glyph 9.49:1.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing travels: a moved row takes its new place at once, a new row fades in over 120ms, a leaving row fades out over 120ms, and a pressed slip does not go down (it still shows its pressed shade).

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring: rows gliding and closing gaps |
| `--exit`, `--reveal` | how rows leave and arrive |
| `--list-lines` (on `.sh-list`) | how many lines a title may take before its ellipsis (Lucent 1, Tactile 2) |
| `--list-r` (on `.sh-list`) | the corner radius of a row |
| `--list-rule` (on `.sh-list`) | the hairline between rows (Lucent 18% white, Tactile #e4e4de, Graphic `--line`); on a coloured ground, with `--ink` and `--ink-quiet` set to `--on-ground` and `--on-ground-quiet`, a list of facts sits straight on the ground |
| `--ink`, `--ink-quiet` | Tactile: the words and the quiet words |
| `--field`, `--deep` | Tactile: the current row |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of slips |
| `--accent`, `--line-strong`, `--tint` | Graphic: the current row's rule, a slip's line, and the light under the pointer |

## Browser support

Needs `:has()`, `line-clamp` (with its `-webkit-` form), the Web Animations API and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
