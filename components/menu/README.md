---
name: Menu
summary: A short list of actions that grows out of the button it belongs to.
status: stable
---

# Menu

A short list of actions that grows out of the button it belongs to. Use it for the three to six things you can do to one object, such as a project, a file or a post.

Don't use it for navigation between pages (use links), for choosing a value (use a select or a segmented control), or for more than about seven actions (give them their own view).

## Anatomy

```html
<button class="sh-menu-button" type="button" aria-label="More for Ward Six">
  <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></svg>
</button>
<div class="sh-menu">
  <button role="menuitem" type="button"><span>Open case study</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5h7v7M12.5 3.5l-9 9"/></svg></button>
  <button role="menuitem" type="button"><span>Copy link</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 014 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.5"/></svg></button>
  <div role="separator"></div>
  <button role="menuitem" type="button" data-danger><span>Remove</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.5 8.5h5l.5-8.5"/></svg></button>
</div>
```

- `.sh-menu-button` is the optional round "···" trigger. Any button works as the trigger.
- `.sh-menu` holds `[role="menuitem"]` buttons and optional `[role="separator"]` dividers. A checkable item is `role="menuitemcheckbox"` or `role="menuitemradio"` with `aria-checked`; it is an item like the others, and setting `aria-checked` when it is chosen is yours.
- Icons go after the label (trailing), at 16 × 16.
- `data-danger` marks a destructive item.

On a tile that also opens a Lightbox, the menu button also takes `.sh-tile-more`, which places it above the tile's click target. The whole pattern is in `components/page/README.md`, under "A tile with a menu and a lightbox".

## Behaviour

```js
import { createMenu } from "./shapes/components/menu/menu.js";

const menu = createMenu(button, menuElement);
menu.open();        // open and focus the first item (open(true) focuses the last)
menu.close();       // close and return focus to the button (close(false) leaves focus alone)
menu.isOpen();      // true while open

menuElement.addEventListener("sh-menu-select", e => {
  e.detail.item;    // the chosen item: menuitem, menuitemcheckbox or menuitemradio
  e.detail.button;  // the button the menu belongs to
});
```

- The menu is a native `popover="manual"` element, so it sits in the top layer above everything, including fixed headers.
- It is placed under the button, right edges level, with CSS anchor positioning. It flips above or to the other side when it would leave the window. Where anchor positioning is missing, the script places it.
- A click outside, Esc, Tab, or choosing an item closes it.

## Motion

Lucent and Tactile grow the menu out of the corner nearest its button, so it is clear where it came from; Graphic does not grow things into place, so its menu drops a short way out of the button instead.

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Arrives | condenses out of a 6px blur, scale 0.86 → 1 on the spring | pops from scale 0.55 → 1 on the bounce | drops 8px out of its button as it fades in (120ms), and stops; it rises instead when it opens above the button |
| Items | fade out of a blur, 22ms apart, after 40ms | drop 8px into place, 30ms apart, on the bounce | follow it down 6px, 18ms apart, after 20ms |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Leaves | 160ms, ease-in, back toward the button | 140ms, ease-in | 120ms, ease-in, fading where it is |

The exit is held with `data-closing` until its transition ends, so it plays in every browser before the popover is hidden.

## Accessibility

- The button gets `aria-haspopup="menu"`, `aria-controls` and `aria-expanded`. The menu gets `role="menu"`.
- **↓ / ↑** move between items and wrap at the ends. **Home / End** jump to the first or last item. **↓** or **↑** on the button opens the menu at the first or last item.
- Typing moves to the next item whose words start with what was typed, whatever the case: "co" finds "Copy link". Typing the same letter again walks through the items that start with it. The letters are forgotten after half a second. Set `data-text` on an item whose words are not what people would type (an icon and a label, say). The keys come from `rove()` in `components/rove.js`.
- **Esc** closes it and returns focus to the button. **Tab** closes it and moves on.
- Choosing an item closes the menu and leaves focus to you. Put it back on the button, or, when the action removed the thing the button belonged to (delete, move), on its neighbour: the next row, else the previous, else the list's heading. The Dialog does the same: if its opener is gone when it closes, focus is yours to place.
- A disabled item (`disabled`, or `aria-disabled="true"`) is dimmed to `--sh-disabled` and skipped by the arrow keys, Home, End and typing. The pointer does not focus it and a click on it does nothing.
- Moving the pointer over an item focuses it, so keyboard and pointer never show two highlights.
- Give an icon-only trigger an `aria-label` that names the object: "More for Ward Six", not "More".
- Contrast: Lucent menus use thick glass, so item text measures at least 5.16:1 over the brightest art (measured on the rendered backdrop). Tactile item text is #111 on paper.
- Contrast, Graphic, measured on the rendered pixels: items #fff on the plate (#1b1b1b) 17.22:1, and 9.44:1 on the lit item; Remove in `--trouble` 7.53:1. The item reached by the keys is also ringed in white inside its edge, 9.44:1 against its light and 6.69:1 against the picture beyond the plate, so keyboard focus is not told by the light alone. The "···" button is a dark plate on a picture: its dots #fff 16.48:1 on it; open, it is the accent with dark dots, 16.29:1; focused, it is ringed by a dark band and then a white one, 8.86:1 against the darker band and the picture. The menu's own hairline on a mid-grey picture is 1.10:1; the plate is darker than the picture (2.58:1 against its lightest part) and its words carry it.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing travels or scales. The menu and its items fade in place over 120ms.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--exit` | how quickly things leave |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass behind the items |
| `--paper`, `--deep`, `--field` | Tactile: the paper, its shadow and the selected item |
| `--panel`, `--tint-hover`, `--accent`, `--trouble` | Graphic: the plate, the lit item, the open button, a danger item |

## Browser support

Needs popover, `@starting-style` and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62. Where CSS anchor positioning exists the browser places the menu; elsewhere the script does.
