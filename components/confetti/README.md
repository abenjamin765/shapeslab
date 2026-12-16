---
name: Confetti
summary: A short burst out of a control, for the one moment in a flow that deserves it.
status: stable
---

# Confetti

A short burst out of a control, for the one moment in a flow that deserves it: published, paid, liked, checklist finished. It tells the person that the thing they just did was the thing that mattered.

Don't use it for routine changes (a setting toggled, a row saved), more than once in a flow, or as the only sign that something worked. The control still has to say what happened; the confetti only marks it.

## Anatomy

There is no markup to write. Each burst adds one element to the page and removes it when it ends:

```html
<span class="sh-confetti" aria-hidden="true" popover="manual"><i></i><i></i>…</span>
```

- `.sh-confetti` is a zero-size point placed over the middle of the element you gave it. It is shown in the top layer, so it is never clipped by a card and it shows above a dialog.
- Each `<i>` is one piece. Its colour, shape and size come from the language, by position (`:nth-child`).

## Behaviour

```js
import { createConfetti } from "./shapes/components/confetti/confetti.js";

const confetti = createConfetti(button);    // any element: a button, a checkbox, a switch
confetti.fire();                             // throw one burst from the middle of it

// a like button
like.addEventListener("change", () => like.checked && confetti.fire());

// a Shapes button, when its work succeeds
button.addEventListener("sh-button-state", e => e.detail.state === "success" && confetti.fire());

createConfetti(button, { count: 30 });       // more pieces than the language's default
```

- `fire()` is nearly the whole API. Call it when the moment happens, not when the button is pressed. `destroy()` takes down any burst still in the air and makes `fire()` do nothing, for a framework's cleanup.
- The pieces leave from across the element's width. A burst aimed upward (Tactile) leaves from the top edge, so it does not cover the label.
- Where each piece goes is random, so no two bursts are the same. The pieces are spread evenly around the arc first and then jittered, so a burst is never lopsided.
- The element sends `sh-confetti-fire` (it bubbles) each time a burst is thrown.
- The burst ignores the pointer and never takes focus.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | motes of light leave the control and dissolve | cut-paper chips pop out, tumble and fall | a few flat cut squares are thrown up, turn a little and fall |
| Pieces | 18 circles, 4–8px, white with a warm and a cool tint, glowing | 18 chips, 6–10px: squares, circles and strips in red, yellow, mint, blue and white | 12 flat pieces, 8px squares and 3 × 12px strips, in white and grey (#8c8c8c), each with a 1px edge of the ground so it reads over the accent button too; never the accent |
| Direction | every direction (360°) | an upward fan (140°) | an upward fan (120°) |
| Reach | up to 120px, slowing as they go | up to 150px, slowing as they go | up to 130px, slowing as they go |
| Weight | they drift up 18px | they fall 120px, accelerating | they fall 140px, accelerating |
| Turn | none | up to 420° either way | up to 180° either way |
| Arrive | out of a 3px blur, scale 0.4 → 1 | pop from scale 0.2 to 1.2, then 1 | at once, at full size: nothing scales (fade-in 45ms) |
| Leave | fade into a 5px blur from 60% | fade from 78% | fade from 70% |
| Length | 820ms | 950ms | 900ms |

The language's spring is not used here: a thrown piece is not arriving anywhere, so it slows down and, in Tactile, falls.

## Accessibility

- The burst is `aria-hidden`, cannot be focused and does not catch clicks. Focus stays where it was.
- It carries no information of its own. Say what happened in the control or in a status message; the Shapes button announces its outcome through a live region.
- It lasts under a second, does not loop and does not flash.
- The pieces are decoration, so they have no contrast requirement. They cross the label for less than a tenth of a second.
- Contrast, Graphic, measured on the rendered pixels: the demo's title #fff 19.03:1 and its line `--ink-quiet` 9.52:1 on the ground, the button's label #111 on the accent 16.29:1, and its white focus ring 19.03:1 on the ground. The pieces are never the accent: white is 1.1:1 on lime and would vanish crossing the button, so each piece carries a 1px edge of the ground (#101010, 16.3:1 on the accent); grey #8c8c8c is 5.6:1 on the ground and 3.0:1 on the accent.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, `fire()` does nothing. Nothing is thrown and nothing fades in its place, because the control's own change of state already says what happened.

## Customise

Set these on `.sh-confetti`:

| Token | What it changes |
|---|---|
| `--count` | how many pieces (or pass `count`) |
| `--reach` | how far the farthest piece travels, in px |
| `--arc` | the width of the fan in degrees, centred on straight up; 360 is every direction |
| `--fall` | how far gravity pulls a piece down by the end, in px; negative drifts up |
| `--spin` | the most a piece turns, in degrees |
| `--ms` | how long the burst lasts |
| `--size` | the size of a piece |

Colours and shapes are plain rules on `.sh-confetti i:nth-child(…)` in the language's skin.

## Browser support

Needs the Web Animations API, individual transform properties (`translate`, `rotate`, `scale`) and the Popover API, which current Chrome, Edge, Safari and Firefox all have. Without the Popover API the burst is still thrown, but it can be covered by an open dialog. CSS `random()` would let this lose its script, but it is not in every browser yet. Checked with the Chromium, WebKit and Firefox engines in Playwright.
