---
name: Button
summary: A primary or secondary button, or an icon button, that can show the work it started, and how it went, without changing size.
status: stable
---

# Button

A primary or secondary button that can show the work it started, and how it went, without changing size. Use it for the one or two actions that finish a card, a form or a dialog: Publish, Send, Save draft. Give it `createButton()` when the action takes a moment and might fail.

Don't use it for navigation (use a link), for a choice between values (use a segmented control or a switch), or for more than two actions side by side (put the rest in a menu). Don't use the pending state for work that finishes in under about 300ms; the ring would only flicker.

The **icon button** is the same button, round, holding one icon: play, close, more, download. Use it where the icon is understood at a glance and space is short: a player's controls, a card's close, the "···" a menu hangs from. Give it a name (below), and a Tooltip when the icon alone might not say enough. Don't use it for an action people look for by its words (Publish, Delete account); write those out.

## Anatomy

```html
<button class="sh-button" type="submit"
        data-success="Published" data-error="Couldn’t publish">Publish</button>
<button class="sh-button" data-variant="secondary" type="button">Save draft</button>
```

- `.sh-button` is a primary button. `data-variant="secondary"` makes it secondary.
- `data-success` and `data-error` are the words shown with the tick and the cross. They default to "Done" and "Try again".
- The script wraps the label in `.sh-button-label` and adds `.sh-button-spinner` (the progress ring) and two `.sh-button-outcome` parts. All four sit in one grid cell, so the button is as wide as its longest state from the start. Keep outcome words about as long as the label, or the button will be wider than its label needs.
- Without script it is a plain, styled `<button>`.

### Icon button

```html
<button class="sh-button sh-icon-button" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
<button class="sh-button sh-icon-button" data-variant="plain" data-size="l" type="button" aria-label="Next"><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M3.5 5.2v9.6a.8.8 0 001.2.7l7.2-4.8a.8.8 0 000-1.4L4.7 4.5a.8.8 0 00-1.2.7zM13.5 4.5h2.5v11h-2.5z"/></svg></button>
<button class="sh-button sh-icon-button" data-variant="primary" data-size="l" type="button" aria-label="Play"><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M6.5 4.6v10.8a.9.9 0 001.36.77l8.6-5.4a.9.9 0 000-1.54l-8.6-5.4A.9.9 0 006.5 4.6z"/></svg></button>
<button class="sh-button sh-icon-button" data-variant="over" type="button" aria-label="More for Salt Season"><svg viewBox="0 0 20 20" aria-hidden="true"><circle fill="currentColor" cx="4.5" cy="10" r="1.6"/><circle fill="currentColor" cx="10" cy="10" r="1.6"/><circle fill="currentColor" cx="15.5" cy="10" r="1.6"/></svg></button>
```

- `.sh-icon-button` on an `.sh-button` makes it round and sized for one icon. Everything a Button does, it does: it presses, shows pending and its outcome with `createButton()`, and keeps focus.
- **A name is required.** The button has no words, so give it `aria-label` ("Close", "More for Salt Season": what it does, to what), or `aria-labelledby` pointing at the Tooltip that shows on hover. `createButton()` warns in the console when an icon button has neither, and the test fails without one.
- `data-variant` picks the look. Default: **on a surface**, a lighter pane of the glass or a key one shade down from the paper, for a card, a sheet, a dialog, the Island. `"plain"`: the glyph alone in the surrounding text colour, with a disc only under the pointer, for a row of controls or a toolbar. `"over"`: its own disc of dark glass or paper with a ledge, and a focus ring that reads on any picture, for an icon placed on artwork. `"primary"`: the one main action (Play), white in Lucent and the red key in Tactile. Graphic draws all four square: a tint on a surface, the glyph alone, a dark plate over a picture, and the accent block.
- `data-size`: `"s"` 2rem, default 2.5rem, `"l"` 3.5rem. Hit targets of 2rem and up meet WCAG 2.5.8; use `"l"` for the main control of a player.
- The icon is any 16 × 16 or 20 × 20 icon from [Icons](icons.md), drawn one CSS pixel per unit at s and default size (a 16 × 16 icon is 1rem) and at 1.4 × at `"l"`. Strokes take `currentColor`; a shape with `fill="currentColor"` is drawn solid with no stroke (the "···" dots, a play triangle). Don't add `width`, `height` or `stroke` attributes.
- While pending, the icon gives way to the progress ring; the outcome shows only the tick or the cross, and its words (`data-success`, `data-error`) are read out but not drawn.
- `disabled` dims it to `--sh-disabled` (45%), as it does a text button.

## Behaviour

```js
import { createButton } from "./shapes/components/button/button.js";

const button = createButton(element, { hold: 2400 });
button.pending();            // the label gives way to the progress ring
button.success("Sent");      // tick draws, "Sent"; back to the label after `hold` ms (0 keeps it)
button.error();              // cross, the data-error words; back after `hold` ms
button.reset();              // back to the label now
button.state();              // "rest" | "pending" | "success" | "error"

element.addEventListener("sh-button-state", e => e.detail.state);
```

- State lives in `data-state` on the button (`pending`, `success`, `error`; absent at rest).
- `disabled` dims the button to `--sh-disabled` and it stops answering the pointer: no light, no press. Prefer leaving it enabled and saying what is missing when it is pressed; a disabled button can't say why.
- While pending the button is `aria-disabled="true"`, not `disabled`, so it keeps focus, and clicks and Enter are swallowed, so a form cannot be sent twice.
- The button never changes width between states.
- An icon button behaves the same. `aria-expanded="true"` (set by the Menu on its "···") holds it pressed in Tactile and lit in Lucent. Graphic lights it a step, as if pressed.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | the label dissolves into light and the result condenses out of it | a key that stays held down while it works and pops back up with the answer | a flat block that holds its colour while it works and answers in place |
| Pending | label blurs out (5px, scale 1.06) in 160ms; ring condenses from 5px blur and scale 0.9 on the spring | the key goes down onto its ledge (4px) and stays there; the ring pops from scale 0.6 on the bounce | the label fades out in 120ms and the ring fades in over 120ms after 60ms; nothing scales |
| Success | fill turns mint; tick draws in 340ms after 120ms; words condense out of a blur | the key comes back up on the bounce and lights green; tick draws in 260ms; words pop in | the block keeps the accent; tick draws in 220ms after 80ms; words fade in. A secondary one's line turns white; an icon button that is not primary gets a white line round it |
| Error | the rim catches a cold light and flickers twice over 900ms; cross and words condense in | the key comes back up shaking its head: 7, 6, 4, 2px over 440ms; cross and words pop in | the block turns to the trouble colour (#ff8b70) with dark words, or a secondary one's line and words do; cross and words fade in; nothing shakes |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Leaves | 160ms ease-in | 140ms ease-in | 120ms ease-in |

Failure never relies on colour: the cross, the words and the flicker or the shake each say "no" on their own. Graphic neither flickers nor shakes: its cross and its words say "no".

The icon button presses the language's way: in Lucent it shrinks to 0.92 under the finger and its pane brightens on hover (200ms); in Tactile it goes down 3px onto its ledge (80ms) and comes back up, and a plain one sinks a dimple into what it sits on. Graphic's is a square that gives 3% under the finger (90ms) and lights a step, from `--tint` to `--tint-hover`.

## Accessibility

- It is a native `<button>`: Enter and Space press it, and it is in the tab order.
- The outcome is read out through one shared polite live region (`role="status"`), so screen readers hear "Published" or "Couldn’t save". Write outcome words that make sense on their own.
- The visible outcome is `aria-hidden`, so the button keeps its name (its label) in every state.
- Focus stays on the button through pending and the outcome.
- Contrast, measured with Shapes Color Lab:
  - Lucent primary: #111 on #fff 18.88:1; success #111 on #c8ffd9 16.87:1.
  - Lucent secondary: #fff on thick glass at least 5.72:1, sampled on the rendered backdrop over the brightest art (a6) and four positions on a1, a3 and a6.
  - Tactile primary: #fff on #da3541 4.60:1; success #fff on #00884a 4.54:1.
  - Tactile secondary: #111 on #e6e6e1 15.08:1.
  - Graphic, measured on the rendered pixels: primary #111 on the accent (#d3ff33) 16.29:1, and the same when it succeeds; secondary #fff on the ground (#101010) 19.03:1, its success #fff 19.03:1, in a white line and its error in `--trouble` 8.32:1. Non-text: the secondary's line (#7c7c7c) 4.56:1 on the ground; the accent block 16.42:1 on the ground; icon glyphs #fff on their tint (#323232) 12.82:1, plain on a plate 17.22:1, the "···" dots on their dark plate 17.40:1, and #111 on the accent 16.29:1. An icon button's tint is 1.34:1 against the plate: the glyph is what marks it.
  - Icon button glyphs (non-text, 3:1 needed), Lucent, sampled over the brightest art (a6) behind the glass: on a surface at least 3.94:1, over a picture 7.89:1, plain 6.53:1; primary #111 on #fff 18.88:1. Tactile: #111 on #e6e6e1 15.08:1, on paper 17.14:1; primary #fff on #da3541 4.60:1.
- Disabled (exempt from 1.4.3; the aim is 3:1), the words as drawn at `--sh-disabled` against the dimmed fill: Lucent primary 4.64:1, secondary 3.52:1; Tactile secondary 2.86:1, primary (white on the dimmed red) 2.47:1; Graphic 4.53:1 for both, whose words and dashed line are drawn white so that dimmed they still read (the dashes 4.56:1). Pair a disabled button with words that say why.
- Focus ring: Lucent 2px white, at least 5.75:1 against thick glass over the brightest art; the `"over"` icon button adds a dark band inside its ring so the ring reads on a white picture too. Tactile 2.5px #111 on paper 17.14:1, and `"over"` draws a paper band inside the ink ring. Graphic: 2px white, 2px clear of the button, 19.03:1 on the ground and round the accent block alike; the `"over"` icon button fills the gap with a dark band, 18.88:1 between the two.
- Forced colours (Windows high contrast): every button keeps a 1px border in the button text colour, so neither a key nor a disc vanishes when the system removes backgrounds.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing scales, blurs, shakes or turns. The parts cross-fade in place over 120ms, the tick and cross arrive already drawn, and the progress ring holds still and breathes (its opacity pulses) instead of turning. The Lucent rim lights once instead of flickering. A Lucent icon button does not shrink under the finger; a Tactile key still sits down on its ledge, as a pressed key must, without the bounce on the way back. Graphic has nothing that scales or shakes to begin with; a button does not give under the finger either.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--exit` | how quickly the old part leaves |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of the secondary button |
| `--press`, `--press-deep` | Tactile: the primary key and its ledge |
| `--ledge`, `--lip` (on `.sh-button`) | Tactile: the ledge colour and the top highlight of one button |
| `--accent`, `--on-accent`, `--trouble`, `--line-strong`, `--tint` | Graphic: the primary block and its words, an error, the secondary's line, an icon button's tint |
| `--size`, `--unit` (on `.sh-icon-button`) | an icon button's diameter, and how large one viewBox unit of its icon is drawn |

## Browser support

Needs CSS grid, `linear()` easing, `color-mix()` (a plain icon button's disc) and individual transform properties (`scale`, `translate`, `rotate`), which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright. Safari on macOS does not move focus to a button on click; the pending state still swallows the click.
