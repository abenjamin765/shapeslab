---
name: Filter
summary: A segmented control that filters a grid, with the selection sliding to its option.
status: stable
---

# Filter

A segmented control that decides which items in a set are shown. Use it for two to five mutually exclusive categories over a grid or list, where every choice shows a different subset (All, Product, Research).

It is also the control for **a choice between two to five named options that changes the page at once**, such as Monthly / Yearly prices: give it no items to filter and react in `onChange` (see "A choice with nothing to filter" below). That is a radio choice, not a Switch: a Switch is one setting that is on or off.

Don't use it for choosing a value in a form that is sent later (use a select or radio buttons), for turning several filters on at once (use checkboxes or chips), or for more than about five options.

## Anatomy

```html
<div class="sh-segmented" role="radiogroup" aria-label="Show">
  <span class="sh-segmented-thumb" aria-hidden="true"></span>
  <button type="button" role="radio" aria-checked="true" data-value="all">All</button>
  <button type="button" role="radio" aria-checked="false" data-value="product">Product</button>
  <button type="button" role="radio" aria-checked="false" data-value="research">Research</button>
</div>

<div class="sh-grid">
  <article class="sh-tile" data-tags="product">
    <div class="sh-art sh-art-1"></div>
    <h3 class="sh-tile-title"><button class="sh-tile-open" type="button">Harbourlight</button></h3>
    <p class="sh-tile-text">Berth planning for a container port</p>
  </article>
  <article class="sh-tile" data-tags="research">
    <div class="sh-art sh-art-2"></div>
    <h3 class="sh-tile-title"><button class="sh-tile-open" type="button">Ward Six</button></h3>
    <p class="sh-tile-text">Night-shift handover for nurses</p>
  </article>
</div>
```

- `.sh-segmented` is the track. It has `role="radiogroup"` and a label.
- `.sh-segmented-thumb` is the selection, a lozenge that slides under the chosen option.
- Each option is a `button[role="radio"]` with a `data-value`. Exactly one starts with `aria-checked="true"`.
- Items carry `data-tags` with one or more space-separated values. The value `all` shows every item. The items here are the page layer's tiles (`components/page/README.md`); any elements work.
- **Hidden items must really hide.** The filter hides items with the `hidden` attribute. Items with an `sh-` class, such as `.sh-tile`, always obey it. If your items are your own elements and your CSS gives them a `display` (`.card { display: grid }`), that rule beats `hidden` and they stay visible: add `[hidden] { display: none !important; }` for them. The filter warns once in the console when this happens.

## Behaviour

```js
import { createFilter } from "./shapes/components/filter/filter.js";

const filter = createFilter(group, items, {
  onChange(value) { /* called as soon as an option is chosen */ },
});
filter.select("research");   // choose an option, as a click would
filter.value();              // the chosen value
```

- `items` is an array of the elements to filter. Hidden items get the `hidden` attribute, so they leave the layout and the accessibility tree.
- A newer choice takes over from an older one that is still animating.
- `items` is read each time an option is chosen, so add or remove items by changing that same array (`items.push(el)`).
- The options are read once. To add or remove an option, change the markup, then call `filter.destroy()` and `createFilter()` again.
- **Disabled:** put `disabled` or `aria-disabled="true"` on an option. It dims to `--sh-disabled` (if it is the chosen one, its thumb dims and its words stay readable on it), answers no pointer, and the arrow keys, Home and End pass over it. `filter.select()` from script still chooses it. Say why in words beside the filter: a Tooltip on one option can't be reached with Tab, because only the chosen option is a Tab stop.
- The items are moved with FLIP (measure, change, animate from the old position), not a View Transition, so they never paint above a fixed header or a glass layer.

## A choice with nothing to filter

Pass an empty list of items and do the work in `onChange`. Our home page switches its language this way, and the page layer's plans example (`components/page/README.md`, "Plans with a monthly or yearly price") switches its prices:

```html
<div class="sh-segmented" id="billing" role="radiogroup" aria-label="Billing">
  <span class="sh-segmented-thumb" aria-hidden="true"></span>
  <button type="button" role="radio" aria-checked="true" data-value="monthly">Monthly</button>
  <button type="button" role="radio" aria-checked="false" data-value="yearly">Yearly</button>
</div>
```

```js
createFilter(document.getElementById("billing"), [], {
  onChange(period) {   // "monthly" or "yearly": the chosen option's data-value
    for (const el of document.querySelectorAll("[data-monthly]")) el.textContent = el.dataset[period];
  },
});
```

- The selection slides, the keys work and the ARIA is a radio group's, exactly as when it filters.
- Name the group for what it chooses (`aria-label="Billing"`), and keep the labels to a word or two.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Selection | a white lozenge glides to the new option, stretching to its width, on the spring | a well of the field's colour, pressed into the track, moves across to the new option on the bounce | a square block of the accent slides to the new option, taking its width, and stops; the word on it turns dark as it arrives |
| Items that go | condense into an 8px blur, scale 0.94, 150ms ease-in | shrink to scale 0.82 and fade, 150ms ease-in | fade where they are, 120ms ease-in |
| Items that stay | glide to their new places on the spring | glide to their new places on the bounce | slide to their new places and stop |
| Items that come | condense out of a 10px blur, 60ms after the others have moved | pop in from scale 0.86 and 8px low, 60ms after | slide up 8px and fade in, 18ms apart |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |

The leaving items go first, then the layout changes, so the grid never shows old and new at once.

## Accessibility

- The group is a `radiogroup`; each option is a `radio` with `aria-checked`. Only the chosen option is in the tab order (`tabindex="0"`); the others are `-1`.
- **← / →** and **↑ / ↓** move to the next or previous option, wrap at the ends, move focus with them and select at once; in a right-to-left page **←** is next. **Home / End** go to the first and last option. All of them skip a disabled option (`rove()` in `components/rove.js`). **Tab** leaves the group.
- Give the group a label that says what it filters ("Show"). Option labels should be short enough to sit on one line.
- Contrast, Lucent: the selected label is #111 on the white lozenge at 18.88:1. Unselected labels are `--ink-quiet` (84% white) on the track, which is thick glass: at least 11.43:1 over the page ground and 4.85:1 over the brightest art (a6, `scripts/contrast.mjs ... --bright`). On the thin glass it had before, the same labels measured 1.89:1 over a6, so the track is a darker pill than it was (the same glass as the secondary button).
- Contrast, Tactile: unselected labels #55555a on paper 6.73:1; the selected label white on #da3541 4.60:1.
- Disabled, measured with `scripts/contrast.mjs` (inactive controls are exempt from 1.4.3; the aim is 3:1): Lucent an option's words 2.78:1, Tactile 2.05:1. Disabled and chosen, the words on the dimmed thumb: Lucent #111 9.89:1, Tactile white 3.01:1.
- Focus ring: Lucent 2px white, Tactile 2.5px #111, both inset so they stay inside the track.
- Contrast, Graphic, measured on the rendered pixels: the chosen word #111 on the accent block (#d3ff33) 16.29:1; the others `--on-ground-quiet` on the ground (#101010) 10.03:1, and #fff 14.74:1 on the light under the pointer. Non-text: the block 16.42:1 on the ground; the strip's line (#7c7c7c) 4.56:1. Disabled, an option's words are dimmed from white, 4.53:1; disabled and chosen, the dimmed block measures 4.07:1 on the ground and #111 on it 4.04:1. The focus ring is 2px white, 2px clear of the option, 19.03:1 on the ground, so it reads round the accent block too.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the selection jumps to its option and the items change at once. Nothing scales, travels or blurs.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--reveal` | whether arriving items condense (Lucent) or pop (Tactile) |
| `--seg-pad` | the gap between the track and the selection (4px Lucent, 5px Tactile) |
| `--paper`, `--press`, `--press-deep` | Tactile: the track, the key and its ledge |
| `--accent`, `--on-accent`, `--line-strong` | Graphic: the chosen block, the word on it, and the strip's line (`--seg-pad` is 0: the block covers the line) |

## Browser support

Needs the Web Animations API, `ResizeObserver` and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
