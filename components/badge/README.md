---
name: Badge
summary: A count or a few words of status beside a label, which never moves its neighbours when the count changes.
status: stable
---

# Badge

A count or a short status beside a label: the open tasks in a project, the unread messages in an inbox, a playlist that is "Shared". A dot says only "something new here". Use it next to the name of the thing it counts or describes.

A **Tag** (below) is the same family: a name with a small colour key before it, for the category an item belongs to.

Don't use it as a button or a filter (it is not interactive), for a sentence (use the hint of a Setting row, or text), or for a number that is the main content of the screen (set it in type).

## Anatomy

```html
<span class="sh-badge" data-count="7">7<span class="sh-sr-only"> open</span></span>
<span class="sh-badge" data-tone="accent" data-count="12">12<span class="sh-sr-only"> unread</span></span>
<span class="sh-badge" data-count="0" data-done>0<span class="sh-sr-only"> open</span></span>
<span class="sh-badge">Shared</span>
<span class="sh-badge" data-dot data-tone="accent">New</span>
```

- `.sh-badge` is a neutral badge: a count or one or two words.
- `data-tone="accent"`: the one that should be seen (unread, needs you). Lucent and Graphic draw it white, Tactile in the field's colour.
- `data-done`: finished or at zero (a project with nothing open, a backup that is up to date). Lucent draws it mint, Tactile green. It is a state, not a tone, so it wins over `data-tone`.
- `data-dot`: only a dot (8px in Lucent, 10px in Tactile). Keep the words inside it: they are not drawn, but a screen reader still reads them.
- `data-count` is yours to set (or `createBadge` sets it); the badge does not read it, but it is handy for your own CSS.
- **Say what the number means** to a screen reader: a visually hidden word after the number (`<span class="sh-sr-only"> open</span>`), or words in the label beside it. A bare "7" next to "Harbour site" is ambiguous.
- Numbers are tabular, and the badge keeps room for `--digits` of them (2 by default), so a count going from 9 to 10 does not push the words or buttons beside it. Set `style="--digits: 3"` on one that can reach 100.

## Behaviour

A badge needs no script. To change a count while it is on screen, with the language's motion:

```js
import { createBadge } from "./shapes/components/badge/badge.js";

const badge = createBadge(document.querySelector("#harbour"));
badge.set(8);                       // the 7 leaves, the 8 arrives; data-count="8"
badge.set(0, { done: true });       // and sets data-done; { done: false } removes it
badge.set("Shared");                // words work too (data-count is removed)
badge.value();                      // "Shared"
badge.destroy();
```

- `set(value, { done })` swaps the value with the language's motion. Counting up, the new number arrives from below; counting down, from above.
- The value lives in a `.sh-badge-value` that `createBadge` wraps around the badge's text; other children, such as a visually hidden " open", stay where they are.
- While the old value leaves it is `aria-hidden`, so a screen reader that reads the badge then hears only the new value.
- The badge is not a live region: a changing count is not announced. If a change matters (a message arrived), say it in your own polite live region.
- Calling `set` with the value the badge already shows only updates `data-count` and `data-done`.

## Tag

A tag names the category an item belongs to, with a small colour key before the name: the project on a task, the label on an email, the genre on a track. The colour lets the eye group items down a list; the name makes it readable without colour. It is a variant of the Badge, not a new piece, and needs no script.

When another piece is better:

- **A count or a status** ("7", "Shared", "Done"): the Badge above.
- **A tag the user can remove or type**: a Token field.
- **A tag that filters a list when pressed**: the Filter.
- **A person**: an Avatar.

```html
<span class="sh-tag" style="--tone: #e0a400">Northlight</span>

<!-- a key on its own, as a list's lead; the name is next to it -->
<li class="sh-list-row">
  <span class="sh-list-lead"><span class="sh-tag-key" style="--tone: #e0a400" aria-hidden="true"></span></span>
  <span class="sh-list-main"><span class="sh-list-title">Northlight</span></span>
</li>
```

- **`.sh-tag`** is inline, with no fill of its own. Its words inherit the surrounding ink, and the key is drawn before them by `::before`, so there is no extra element. It does not wrap (`white-space: nowrap`); in a narrow row, the row's own truncation applies (a List's meta ends in an ellipsis, in the tag's name too: it is plain inline text, not a flex box).
- **`--tone`** is the key's colour. The words never sit on it, so any colour works and the text's contrast never depends on the colour a user picks. With no `--tone` the key takes the text colour.
- **`.sh-tag-key`** is the same key standing alone, at 1rem where the key in a tag is .625rem: one rule draws both (`.sh-tag::before, .sh-tag-key`). Set `--tag-key` on the tag, the key, or any ancestor to change the size.
- **`--tag-ring`** (optional) adds a 1.5px outer ring in the colour you give it, for a key sitting straight on a ground it would otherwise melt into (Tally's projects list on the colour field).
- It sits in a List row's meta, in a definition list, and in a Radio group option's lead. In a right-to-left page the key stays before the name.
- The key is decorative: `::before` is not read, and a standalone key takes `aria-hidden="true"`. Use a lone key only where the name is next to it, so colour is never the only signal.
- It does not move: no hover, no focus, no transition.

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| The key | a small square of light in the tone, with a white glass rim (`inset 0 0 0 1px rgb(255 255 255 / .8)`) and a soft glow of the tone | a paper square of the tone with a fine edge: the tone mixed half with black | a flat square of the tone, edged in a lighter shade of it: the tone mixed half with white |
| The words | `inherit` | `inherit` | `inherit` |
| Motion | none | none | none |

Edge contrast, measured on the rendered pixels (the key's own edge against the surface 3px outside it, with Shapes Color Lab; the demo's tones include one as pale as the paper and one nearly black):

- Lucent, thick glass, the demo's panel: at least 9.89:1 (the nearly black tone, the lowest); over the brightest art (a6) 4.60:1 at lowest (the nearly black tone again), 5.63:1 for the palest. The rim started at .35 white as Tally's look suggested, and measured 2.68:1 for the nearly black tone there, so it is .8.
- Tactile on paper: 3.90:1 for a tone as pale as the paper (#f4f4f1), and at least 6.58:1 for the three project tones, 18.36:1 for the nearly black one. A flat 12% black edge, Tally's look, would be 1.4:1 on a pale tone, so the edge is the tone's own darker shade.
- Graphic, on the ground (#101010): 5.18:1 for the nearly black tone (its edge is #85858a), 12.90:1 for #e0a400, 18.21:1 for the palest. A darker edge, as on paper, would vanish on the dark ground, so the edge is the tone's own lighter shade.
- Forced colours: the fill is lost, so the key is a square with a `CanvasText` edge.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | a bead of light; a new value condenses out of a blur from the side it counts towards | a stamp pressed into the paper; a new value pops up out of the well | a count in a small flat block; a new value slides in a short way from the side it counts towards and stops |
| Arrives | from 4px blur, 0.6em below (or above), on the spring | from scale 0.45 and 0.35em below, on the bounce | from 0.7em below (or above), in 200ms, no overshoot; it never scales |
| Leaves | into 4px blur, 0.6em the other way, in 160ms ease-in | shrinks to 0.6 and fades in 140ms ease-in | fades where it is in 120ms, under the new one |
| Done | fills with mint in 300ms | turns green in 90ms | the block empties to a ruled box and its figures go quiet, 90ms |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |

## Accessibility

- It is text. It has no role and takes no focus.
- The meaning of a number comes from the words after it or the label beside it (see Anatomy). A dot keeps its words for screen readers.
- Done never relies on colour alone: a done count is a 0, and a done dot is a ring where the others are filled (and says "Up to date" to a screen reader). Accent is emphasis, not meaning: don't make it the only sign of anything.
- Contrast, measured:
  - Lucent, sampled on thick glass over the brightest art (a6) with `scripts/contrast.mjs badge bright`: neutral #fff on its dark bead at least 5.08:1 (an earlier bead of white light measured 2.64:1 there, which is why the neutral bead is dark); accent #111 on #fff 18.88:1; done #0c2a17 on #c8ffd9 13.80:1.
  - Tactile: neutral #111 on #e6e6e1 15.08:1; accent #fff on #2433e6 7.80:1; done #fff on #00884a 4.54:1. If you change `--field`, keep white on it at 4.5:1.
  - Graphic, measured on the rendered pixels: neutral #fff on its block (#3d3d3d on the ground) 10.86:1; accent #111 on white 18.88:1 (white, not the accent: in Graphic the accent is only for acting and choosing); done `--ink-quiet` on the ground 9.52:1, in a box ruled at 4.56:1. A done dot is a ring (#bcbcbc, 10.02:1 on the ground) where the others are filled: a dot #7c7c7c 4.56:1, an accent dot #fff 19.03:1. The neutral block itself is 1.75:1 on the ground: it is the figures that carry the count.
- Forced colours: the pill keeps a 1px outline in the text colour, an accent badge is the system highlight, a dot is drawn in the text colour (an accent dot in the highlight), and a done dot stays a ring.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the new value does not travel, scale or blur: it fades in over 120ms where it lands, and the old one fades out.

## Customise

| Token | What it changes |
|---|---|
| `--digits` (on `.sh-badge`) | how many figures of room the badge keeps (2) |
| `--h`, `--pad` (on `.sh-badge`) | its height and its side padding |
| `--morph-ms`, `--morph-ease`, `--exit` | how a new value arrives and the old one leaves |
| `--field`, `--deep` | Tactile: the accent well and its shadow |
| `--tint-hover`, `--line-strong` | Graphic: the neutral block, and a done box's line and a dot (an accent badge is white with #111 figures) |

## Browser support

Needs CSS grid, `font-variant-numeric`, `linear()` easing and individual transform properties, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright.
