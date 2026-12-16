---
name: Checkbox
summary: A native checkbox whose mark draws itself, with a mixed state for "some of these".
status: stable
---

# Checkbox

A native checkbox whose mark draws itself, with a mixed state for "some of these". Use it for choices that are applied together later (a checklist, filters in a form, "remember me"), and for a parent that selects a group.

Don't use it for a setting that takes effect at once (use a switch), or for choosing one option from several (use radio buttons or a segmented control).

## Anatomy

```html
<label><input class="sh-checkbox" type="checkbox"> Medication chart signed</label>
```

- `.sh-checkbox` is an `<input type="checkbox">`. Its `::before` is the fill and its `::after` is the mark: a tick, or a dash when it is indeterminate.
- Wrap it in its `<label>` (or point a label at it with `for`) so the whole row toggles it.
- `checked`, `disabled` and the `indeterminate` property are native. State is `:checked` and `:indeterminate`, nothing else.

## Behaviour

There is no script. It toggles, submits, validates (`required`) and sends `input` and `change` like any checkbox. Only the mixed state needs a line of script, as it does everywhere, because HTML has no attribute for it:

```js
parent.indeterminate = some && !every;   // shows the dash; screen readers say "mixed"
```

- The demo shows a "select all" parent kept in step with its items in about ten lines. That logic belongs to the page, not the component.
- The size is set by `--size` on `.sh-checkbox` (22px in Lucent, 24px in Tactile). Let the label carry the hit area.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | the box fills with light, and the mark draws itself in the light | a blue tile pops into a little well in the paper, and the tick is drawn on it | a ruled square fills with the accent, and the dark mark draws itself across it |
| Press | box scales to 0.92 | well gives to 0.86, then springs back on the bounce | nothing moves: the square lights (`--tint-press`), or the accent darkens |
| Fill | white light condenses out of a 4px blur, scale 0.6 → 1, on the spring | tile pops from scale 0.45 → 1 on the bounce | the accent fades in where it is, 90ms; it does not grow |
| Mark | draws left to right in 280ms after 90ms | draws left to right in 240ms after 110ms | draws left to right in 200ms after 40ms |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Unchecking | fill and mark leave in 160ms, ease-in | fill and mark leave in 140ms, ease-in | fill and mark leave in 120ms, ease-in |

Both strokes of the tick (and the dash) run left to right, so revealing the mark from the left draws it the way a hand would.

## Accessibility

- It is a native checkbox: Space toggles it, it is in the tab order, its label names it, and an indeterminate box is announced as "mixed".
- Group related boxes in a `<fieldset>` with a `<legend>`.
- Checked and mixed differ by their mark's shape (tick or dash), not only by colour.
- Contrast, measured with Shapes Color Lab:
  - Lucent: the box's rim, rgb(255 255 255 / .62), against the glass at least 4.41:1; the lit box (#fff) against the glass at least 6.78:1; the mark #111 on #fff 18.88:1; white label text on thick glass at least 5.80:1. Glass values sampled on the rendered backdrop over the brightest parts of art a1, a4 and a6.
  - Tactile: the well's edge (#8c8c87) on paper 3.07:1 and on its white inside 3.38:1; the blue tile (#2433e6) on paper 7.08:1; the white tick on blue 7.80:1.
  - Graphic, measured on the rendered pixels at 2×: the box's 2px line (#7c7c7c) on the ground (#101010) 4.56:1; the accent box on the ground 16.42:1; the tick and the dash (#111) on the accent 16.29:1; the white focus ring, 2px clear of the box, 19.03:1 on the ground; label text #fff on the ground 19.03:1. Unavailable, the line breaks into dashes (the box is not dimmed as well, or the dashes vanish) and a checked one keeps its mark in the accent with no fill; in the demo, where the row is dimmed to .55, the dashes are 2.18:1 and the label 6.23:1.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing scales or blurs and the mark is not wiped in. Fill and mark fade in place over 120ms, already drawn.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--size` (on `.sh-checkbox`) | the box |
| `--tick`, `--dash` (on `.sh-checkbox`) | the marks, as SVG data URLs used as masks |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of the box |
| `--field` | Tactile: the tile |
| `--accent`, `--on-accent`, `--line-strong` | Graphic: the fill, the mark on it, and the box's line |

## Browser support

Needs `appearance: none` with pseudo-elements on a checkbox, CSS masks, `clip-path` transitions and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright.
