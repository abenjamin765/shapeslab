---
name: Tooltip
summary: A short label that appears next to a control when you point at it or move to it with the keyboard.
status: stable
---

# Tooltip

A short label that appears next to a control when you point at it or move to it with the keyboard. Use it to name icon-only buttons ("Copy link") or to add a few words about a control ("Visible to anyone with the link").

Don't put anything in it people need to act on or read twice: no links, no buttons, nothing longer than a short phrase (use a popover or inline text). Don't hide essential information in it; touch screens never show it.

## Anatomy

```html
<button type="button" aria-labelledby="tip-copy"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 014 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.5"/></svg></button>
<div class="sh-tooltip" id="tip-copy">Copy link</div>
```

- `.sh-tooltip` is the label: plain text only, one line.
- For an icon-only button the tooltip *is* the name: point `aria-labelledby` at it. For a button that already has a name, leave it alone and the script adds `aria-describedby`.
- It can live anywhere in the page; it is shown in the top layer and placed against its trigger.

## Behaviour

```js
import { createTooltip } from "./shapes/components/tooltip/tooltip.js";

const tip = createTooltip(button, tipElement, { delay: 500 });
tip.show();        // show now (show(true) skips the arrival)
tip.hide();        // play the exit and hide (hide(true) hides this frame)
tip.isOpen();
```

- Pointing at the trigger shows it after `delay` (500ms). Keyboard focus (`:focus-visible`) shows it at once. Touch never shows it.
- **Warm-up.** While one tooltip is showing, and for 600ms after it goes, the next trigger shows its tooltip at once and without travel, so sweeping along a toolbar reads every label without waiting each time.
- It stays up while the pointer is over the tooltip itself; a transparent bridge covers the gap so the pointer can cross to it.
- Pressing the trigger, leaving it, blurring it or pressing **Esc** hides it. Esc hides only the tooltip: focus stays where it is, and a dialog the trigger sits in stays open.
- It is a `popover="hint"` where the browser has one, so showing it never closes an open menu; `popover="manual"` elsewhere. Only one tooltip shows at a time.
- CSS anchor positioning puts it 10px above its trigger, centred, kept inside the window; it flips below when there is no room above. Where anchor positioning is missing the script places it the same way.

## Motion

Both grow out of the edge nearest the trigger, so it is clear which control the label belongs to.

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Arrives | condenses out of a 4px blur, scale 0.88 → 1, 4px toward its place, on the spring | pops from scale 0.5 → 1 on the bounce | a square plate slides 6px away from its trigger into place and stops, fading in over 90ms |
| Warm | fades in place, 80ms, no travel | fades in place, 80ms, no travel | fades in place, 80ms, no travel |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Leaves | 160ms ease-in, back into a blur | 140ms ease-in, shrinking toward the trigger | 120ms ease-in, fading where it is |

## Accessibility

- `role="tooltip"`, named or described by its trigger through `aria-labelledby` or `aria-describedby`.
- Shown on keyboard focus as well as hover; dismissible with **Esc** without moving focus; hoverable; it stays until the pointer or focus leaves (WCAG 1.4.13).
- Never contains interactive content, so nothing in it needs to be reachable by keyboard.
- Contrast, measured with Shapes Color Lab: Lucent 13px white on thick glass is at least 5.74:1 over the brightest band of `.sh-art-6` (sampled on the rendered backdrop) and 6.82:1 in the demo's place; Tactile #111 on paper is 17.14:1.
- Contrast, Graphic, measured on the rendered pixels: 13px #fff on the plate (#1b1b1b) 17.22:1. The plate is opaque, so the picture behind it does not change that; its hairline is not what marks it out (its words and its place by the trigger do). In the demo the toolbar's glyphs are #fff 13.79:1 on their dark plate, the plate 11.65:1 against the brightest picture, and a button's focus ring, 2px white inside it, 13.20:1.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing scales, blurs or travels. The tooltip fades in place over 120ms.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--exit` | how quickly it leaves |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass behind the label |
| `--paper`, `--deep` | Tactile: the tag and its ledge |
| `--panel`, `--line` | Graphic: the plate and its hairline |

The delay is the `delay` option; the warm-up window is `WARM` in `tooltip.js`.

## Browser support

Uses `popover="hint"` where it exists and `popover="manual"` elsewhere, CSS anchor positioning (`position-area`, `anchor-center`, `position-try-fallbacks`) with a script fallback, `@starting-style` and `linear()` easing. Checked with the Chromium, WebKit and Firefox engines in Playwright.
