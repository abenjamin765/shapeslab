---
name: Accordion
summary: A short list of questions or sections where one opens at a time, growing on the spring.
status: stable
---

# Accordion

A list of headings where each one opens to show its text. Use it for three to eight short answers or sections that most readers will only open one or two of, such as a FAQ or a "how I work" list.

Don't use it for content every reader needs (just show it), for a long text that deserves its own page, or for navigation.

## Anatomy

```html
<div class="sh-accordion">
  <details>
    <summary><span>I start where the work happens</span><svg class="sh-accordion-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></summary>
    <div class="sh-accordion-body"><p>The first two weeks of every project are spent on site: on the quay, at the bedside, in the tower.</p></div>
  </details>
  <details>
    <summary><span>Small team, short loops</span><svg class="sh-accordion-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></summary>
    <div class="sh-accordion-body"><p>I work directly with one or two of your engineers.</p></div>
  </details>
</div>
```

- `.sh-accordion` holds the items. In Lucent it is one glass card with hairlines between the rows. In Tactile each item is its own paper card.
- Each item is a native `<details>` with a `<summary>` heading and a `.sh-accordion-body`.
- `.sh-accordion-icon` is a plus that turns 45 degrees into a cross when the item is open.
- An item that is open when the page loads (`<details open>`) starts open.

## Behaviour

```js
import { createAccordion } from "./shapes/components/accordion/accordion.js";

const accordion = createAccordion(document.querySelector(".sh-accordion"));
accordion.open(0);    // open the first item (and fold any other)
accordion.close(0);   // fold it
```

- Without script it is still a working `<details>` list. The script adds the motion and the one-open-at-a-time rule.
- `data-open` on each `<details>` says which item the user has asked to have open. It changes at the start of the gesture, so the icon can turn at once. The native `open` attribute follows when the motion ends.
- Opening an item folds the one that was open. Press the heading of an open item to fold it.
- **Disabled:** `<details>` has no disabled of its own, so put `aria-disabled="true"` on the `<summary>`. A click, Enter or Space on it does nothing; it dims to `--sh-disabled`, does not light, and keeps the arrow pointer. It stays in the Tab order, so its reason can be read: give it one with `aria-describedby` (a hint, or a Tooltip). `accordion.open()` from script still opens it. Find-in-page can still open a closed item in Chrome and Firefox, and nothing can stop that, so don't put content that must stay hidden inside a disabled item.
- Find-in-page and anchor links open an item through the native `toggle` event, and `data-open` follows.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Opens | the item grows to its new height on the spring, and its words condense out of a blur, 40ms apart | the item grows to its new height on the bounce, and its words pop in, 40ms apart | the item grows to its new height and stops, and its words slide up a short way into place, 40ms apart |
| Icon | turns 45 degrees on the spring | turns 45 degrees on the bounce; the disc turns red with a white cross | the square-ended plus turns 45 degrees into a cross and stops |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Folds | 200ms, eased, then the item is closed | 200ms, eased, then the item is closed | 200ms, eased, then the item is closed |

The item below an opening one is pushed down in step with its growth, since the height is animated and not faked. The fold is held until its animation finishes, so it plays before the native `open` attribute is removed.

## Accessibility

- It uses native `<details>` and `<summary>`, so the role, the expanded state and find-in-page come from the browser.
- **Enter** or **Space** on a heading opens or folds its item. **Tab** moves between headings.
- Headings are at least 3.5rem tall in Lucent and 4rem in Tactile, which is a comfortable target. Graphic's are 3.5rem, set straight on the ground between hairlines, and light under the pointer.
- Contrast, Tactile: headings #111 on paper 17.14:1, body text #3a3a3f on paper 10.26:1, the open icon white on #da3541 4.60:1.
- Contrast, Lucent, measured on the rendered glass over the page ground (`scripts/contrast.mjs` in the Shapes repository): headings (`--ink`) at least 13.55:1 over the page ground and 5.72:1 over the brightest art (a6, laid behind the page with `--bright`); body text (`--ink-quiet`, 84% white) at least 11.00:1 over the ground and 4.77:1 over a6. The Accordion is thick glass (`--lucent-thick`) for that reason: on thin glass its body text measured 1.80:1 over a6, so the card is a darker pane than it was.
- Disabled heading, measured with `scripts/contrast.mjs` (exempt from 1.4.3; the aim is 3:1): Lucent 3.27:1 (at 0.45), Tactile 4.67:1 (at 0.6).
- Focus ring: Lucent 2px white, Tactile 2.5px #111, inset on the heading.
- Contrast, Graphic, measured on the rendered pixels: headings #fff on the ground (#101010) 19.03:1, and 14.74:1 on the heading lit under the pointer; body text `--on-ground-quiet` 10.03:1; the plus #fff 19.03:1; the focus ring, 2px white inside the heading, 19.03:1. Disabled, a heading's words measure 4.53:1 (at 0.45). The hairlines between items (1.70:1) only divide: each heading is told by its words and its plus.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, items open and fold at once, with no growth and no reveal. The icon still shows the state. Nothing scales or travels.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--reveal` | whether the words condense (Lucent) or pop (Tactile) |
| `--paper`, `--deep`, `--press` | Tactile: the card, its shadow and the open icon |
| `--line`, `--tint` | Graphic: the hairlines between items, and the light under the pointer |

## Browser support

Needs `<details>`, the Web Animations API and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
