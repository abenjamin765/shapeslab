---
name: Toast
summary: A short confirmation that rises near the bottom of the screen and goes by itself.
status: stable
---

# Toast

A short message that confirms something the reader just did ("Link copied", "Saved") and then leaves on its own. Use it for results that need no decision.

It may carry one action, almost always **Undo**, for something the reader did that can be taken back (archived, moved, deleted). Then it stays longer, waits while the pointer or focus is on it, and answers ⌘Z / Ctrl+Z from anywhere.

Don't use it for errors the reader must act on (put them where the problem is), for a choice that must be made (use a Dialog), for more than one action, or for anything longer than a few words.

## Anatomy

There is no markup to write. The toaster builds one element and appends it to `<body>`:

```html
<div class="sh-toast" popover="manual" aria-hidden="true">
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 10.5l3 3 6-7"/></svg>
  <span>Link copied</span>
</div>
<p role="status" style="…visually hidden…"></p>
```

- `.sh-toast` is the visible toast. It is a `popover="manual"`, so it sits in the top layer above everything, including a modal dialog.
- The tick is the only icon. The `<span>` holds the text.
- The `<p role="status">` is a separate live region, always present and hidden from sight, that screen readers hear.

With an action, the same element becomes a named group with one button at the end:

```html
<div class="sh-toast" popover="manual" role="group" aria-label="Ward Six archived">
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 10.5l3 3 6-7"/></svg>
  <span>Ward Six archived</span>
  <button class="sh-toast-action" type="button">Undo</button>
</div>
```

- `.sh-toast-action` is the action. The text gives way to it: one line, ending in an ellipsis.
- While a modal Dialog or Drawer is open, the toast and its live region live inside it (see Behaviour).

## Behaviour

```js
import { createToaster } from "./shapes/components/toast/toast.js";

const toast = createToaster({ duration: 2400, actionDuration: 6000 });   // milliseconds on screen; these are the defaults
toast("Link copied");
toast("Ward Six archived", { action: "Undo", onAction: () => restore() });   // one action
toast("Ward Six archived", { action: "Undo", onAction, spoken: "Ward Six archived. Undo with Command Z." });   // what screen readers hear, if not the default
toast.hide();      // take it away now
toast.destroy();
```

- Make one toaster for the page and share it: two would draw their toasts on top of each other.
- One toast at a time. A new message replaces the one showing: the text changes and the toast gives a small nudge (scale 1 to 1.06 and back, 260ms), and the timer starts again.
- It sits at the bottom centre, 1.5rem from the edge, and is as wide as its text up to the window width minus 2rem.
- It never takes focus, so what the reader was doing carries on.
- When the time is up it leaves, and the popover is hidden after the exit finishes.

With an action:

- It stays for `actionDuration` (6 seconds), and waits for as long as the pointer is on it or focus is in it; the time starts again when both have left.
- Pressing the action runs `onAction` and takes the toast away. So does ⌘Z (Mac) or Ctrl+Z (elsewhere) anywhere on the page while it shows, except in a text field or select, which keep their own undo. Because the shortcut is Undo's, give a toast an action only when that action takes back what was just done.
- Esc, with focus in the toast, dismisses it. When it goes with focus in it, focus goes back to where it was before it entered the toast.
- A newer toast replaces it; a plain toast after it has no button.
- Six seconds is short for someone using a screen reader on a touch screen, who has no ⌘Z and must find the toast first. Where undoing matters, raise `actionDuration`, and keep another way to undo in the page.
- **Inside a modal.** While a modal Dialog or Drawer is open, everything outside it is inert: a toast left in `<body>` could be seen but not pressed or heard. So each time it shows, and when a modal opens while it is showing, the toast (and its live region) moves into the topmost open modal, and moves back to `<body>` when that closes. A dialog that is already closing (held with `data-closing`) is not a home; a toast shown then waits to be announced until the dialog has closed.

### Where it sits

Bottom centre, `--toast-bottom` (1.5rem) above the edge of the window, as wide as its words. That is where the eye already is after acting on a list, and it never covers the Island at the top. Two things can be under it:

- **A bottom bar** (a player, a tab bar): set `--toast-bottom` so the toast clears it, on `:root` or on the bar's page: `:root { --toast-bottom: calc(var(--player-h) + 1.5rem); }`. The toast inherits it from where it lives, so a Drawer with actions at its foot can set its own (`.sh-drawer { --toast-bottom: 6rem; }`).
- **The foot of a list**: give the scrolling page room below its last row, at least the toast's height plus its gap, `padding-bottom: calc(var(--toast-bottom, 1.5rem) + 4rem)`, so the last row can always be scrolled clear of it. The toast does not move the page.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Arrives | condenses out of a 6px blur, scale 0.92 → 1, rising 12px, on the spring | pops up from below, travelling its own height and then some (140%), on the bounce | slides up 16px and stops, 200ms, no overshoot |
| Fades in | opacity over 200ms, blur over 260ms | opacity over 90ms | opacity over 120ms |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Replaced | a 260ms nudge to 1.06 and back | a 260ms nudge to 1.06 and back | the new message's parts slide up 8px into place, 18ms apart; nothing scales |
| Action | a white pill, the one bright thing on the glass; pressed, it gives (scale 0.95) | a key in the field's colour on its deep ledge; pressed, it goes down onto the ledge | the accent block, as a primary Button; pressed, it gives a little (scale 0.97) and darkens |
| Leaves | 160ms, ease-in, back into the blur | 140ms, ease-in, back down | 120ms, ease-in, fading where it is |

The exit is held with `data-closing` until its transition ends, so it plays in every browser before the popover is hidden.

## Accessibility

- A plain toast is `aria-hidden`, because it comes and goes. Screen readers hear the message through the separate `role="status"` live region, which is polite and always in the page. It is cleared and set again for each message, so repeated text is announced again.
- A toast never moves focus.
- With an action, the toast is a `role="group"` named by its message, so its button can be found; the live region says the message and how to reach the action: "Ward Six archived. Undo with Command Z." (Control Z off a Mac). Keyboard users press the shortcut without leaving what they were doing; the button is also in the tab order (last in the page, or last in the open modal), and the toast waits while focus is in it.
- Two and a half seconds is short for a screen magnifier user. For longer messages, pass a larger `duration`.
- Contrast: Lucent toasts use thick glass, the same as the menu, so the text stays readable over bright art (measured on the rendered backdrop). Tactile text is #111 on paper at 17.14:1, and the tick is white on #00884a at 4.54:1. The Lucent action is #111 on #fff, 18.9:1; the Tactile action is white on `--field` (#2433e6, 7.6:1; measure your own field). Focus rings: 2px white on the glass in Lucent; 2.5px #111 on paper in Tactile (17:1).
- Contrast, Graphic, measured on the rendered pixels: the message #fff on the plate (#1b1b1b) 17.22:1; the tick #fff 17.22:1; the action #111 on the accent 16.29:1; its focus ring, white, 2px clear of the block, 17.22:1 on the plate. The plate's hairline is 1.95:1 on the ground; the toast is told by its words. In forced colours the tick takes the system text colour.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the toast fades in and out in place. It does not rise, scale or blur, and a replacement does not nudge. In Graphic a replacement does not slide in again either.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--exit` | how quickly the toast leaves |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass behind the text |
| `--paper`, `--deep` | Tactile: the paper ticket and its shadow |
| `--field`, `--deep` | Tactile: the action key and its ledge |
| `--panel`, `--ink`, `--accent`, `--on-accent` | Graphic: the plate, the tick and the action |
| `--toast-bottom` | how far above the bottom edge it sits (1.5rem); set it to clear a bottom bar |

## Browser support

Needs popover, `@starting-style`, `:has()`, `dialog:modal` and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
