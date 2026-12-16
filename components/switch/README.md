---
name: Switch
summary: An on/off setting that takes effect at once, drawn on a native checkbox and needing no script.
status: stable
---

# Switch

An on/off setting that takes effect at once: notifications, a quiet mode, sharing. It is the native checkbox with `role="switch"`, drawn in CSS, so it works with no script at all.

Don't use it:

- **for a choice between two named options**, such as Monthly / Yearly, Map / List or Light / Dark. A switch says "on" or "off", and neither name is "on". Use the segmented control: the Filter with no items to filter (`createFilter(group, [], { onChange })`, in `components/filter/README.md` under "A choice with nothing to filter").
- when the choice only applies after the user presses Save (use a checkbox);
- for an action (use a button).

## Anatomy

```html
<label for="quiet">Quiet alarms at night</label>
<input class="sh-switch" id="quiet" type="checkbox" role="switch">
```

- `.sh-switch` is an `<input type="checkbox" role="switch">`. Its `::before` is the thumb and its `::after` is a fill the language may use (Lucent's light).
- Give it a visible `<label>`. Put the label first and the switch at the end of the row.
- `checked` and `disabled` are the native attributes. State is `:checked`, nothing else.

## Behaviour

There is no script. Click, tap, the label, and Space all toggle it, and it sends the native `input` and `change` events and submits with its form like any checkbox:

```js
document.querySelector("#quiet").addEventListener("change", e => save(e.target.checked));
```

- The size is set by `--w` and `--h` on `.sh-switch` (52 × 32 in Lucent, 54 × 32 in Tactile).

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | pressed, the thumb swells into a clear lens; let go, it glides and condenses back into a solid bead while the track fills with light | a paper knob in a slot: pressed, it sinks into the slot; let go, it bounces across and lands | a square block in a ruled slot: pressed, it stretches toward where it will go; let go, it slides there and stops |
| Press | thumb swells evenly to 1.12 (it stays round, clear of the track edge) in 180ms and turns to clear glass with a bright rim | knob sinks evenly to 0.92 toward its base in 80ms (it stays round); its 2px shadow goes | block stretches to 1.35 × its width toward the far end in 90ms; nothing else moves |
| Travel | thumb glides 20px on the spring and condenses back to white in 240ms | knob travels 22px on the bounce and springs back to its shape | block slides 24px in 200ms and stops dead, no overshoot |
| On | white fill condenses out of a 5px blur, scale 0.7 → 1, on the spring | slot turns blue (#2433e6) in 70ms | slot fills with the accent (#d3ff33) and the block turns dark (#111), 120ms |
| Off | fill leaves in 160ms, ease-in | slot turns grey in 70ms | slot empties to its ruled line, 120ms |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |

## Accessibility

- It is a native checkbox with `role="switch"`, so screen readers announce "switch, on" or "off". Space toggles it; it is in the tab order; its label names it.
- The 2px (Lucent) or 2.5px (Tactile) focus ring sits 3px outside the track. Graphic's 2px white ring sits 3px outside it too.
- On and off differ by the thumb's position and the track's lightness, not by hue alone.
- Contrast (non-text, 3:1 needed), measured with Shapes Color Lab:
  - Lucent: white thumb on the off track at least 6.34:1; the lit on track (#ededee) against the glass around it at least 5.31:1. Both sampled on the rendered backdrop with the switch over the brightest parts of art a1, a4 and a6.
  - Tactile: paper knob (#f4f4f1) on the off slot (#8c8c87) 3.07:1 (Color Lab fix from #c9c9c2); knob on the on slot (#2433e6) 7.08:1; the on slot against the paper card 7.08:1.
  - Graphic, sampled from the rendered pixels at 2×: white block (#fff) on the empty slot (the ground, #101010) 19.03:1; the slot's 2px line (#7c7c7c) on the ground 4.56:1; the dark block (#111) on the accent 16.29:1; the accent slot on the ground 16.42:1; the white focus ring on the ground 19.03:1, kept 3px clear of the slot, so it reads round the accent slot too. Disabled, the slot's line breaks into dashes, as every unavailable control in Graphic does.
  - The demo's hint text: Lucent rgb(255 255 255 / .82) on thick glass at least 5.07:1 over the art; Tactile #55555a on paper 6.73:1; Graphic `--ink-quiet` on the ground 9.52:1.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the thumb does not travel, swell or squash. It goes straight to its new end and fades in there over 120ms (`--sh-fade`); Lucent's fill fades in place without its blur. Graphic's block does not stretch under the finger.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--w`, `--h`, `--gap` (on `.sh-switch`) | the track size and the space around the thumb |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of the track |
| `--field`, `--paper` | Tactile: the on slot and the knob |
| `--accent`, `--on-accent`, `--line-strong` | Graphic: the on slot, the block on it, and the slot's line |

## Browser support

Needs `appearance: none` with pseudo-elements on a checkbox, individual transform properties and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright.
