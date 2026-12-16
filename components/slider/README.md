---
name: Slider
summary: Chooses a value from a continuous range where the feel matters more than the number: volume, a scrubber, brightness. A native range input.
status: stable
---

# Slider

Chooses a value from a continuous range where the feel of the value matters more than its exact number: a volume, a scrubber, a brightness, a price ceiling. It is the platform's `<input type="range">`, so the keys, the form value, `step`, `list` and the screen-reader output are the platform's. `createSlider()` adds the lit fill, the glide of the thumb on the spring and the words a screen reader says.

Don't use it:

- when the exact number matters (a quantity, a year): use a number input;
- when there are fewer than about six separate choices: use the Radio group or the Filter;
- for a reading nobody can change (how far a task has got): use Progress, or a `<meter>`;
- for a range with two thumbs (a minimum and a maximum). That is not here yet.

## Anatomy

```html
<label for="volume">Volume</label>
<input class="sh-slider" id="volume" type="range" min="0" max="100" step="5" value="60">

<!-- with icons at the ends: decorative, so the label above still names the slider -->
<div class="sh-slider-row">
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.2h2L8 3.5v9l-3.5-2.7h-2z"/></svg>
  <input class="sh-slider" id="volume" type="range" min="0" max="100" step="5" value="60">
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.2h2L8 3.5v9l-3.5-2.7h-2z"/><path d="M10.5 6a3 3 0 010 4M12.5 4.2a5.5 5.5 0 010 7.6"/></svg>
</div>

<!-- with marks: a datalist, named by list -->
<label for="bright">Brightness</label>
<input class="sh-slider" id="bright" type="range" min="0" max="100" step="5" value="50" list="marks">
<datalist id="marks"><option value="0"></option><option value="25"></option><option value="50"></option><option value="75"></option><option value="100"></option></datalist>

<!-- a value that follows a clock: it never glides -->
<input class="sh-slider" id="scrub" type="range" min="0" max="184" value="80" aria-labelledby="song" data-continuous>
```

- `.sh-slider` is the input itself. It fills its container's width; set the width where you place it. In a Setting row it takes 11rem at the end of the row.
- A visible `<label for>` (or `aria-labelledby`) names it. The `.sh-slider-row` icons are `aria-hidden`; they are meaning for the eye (quiet, loud), not names. The icons are in `docs/icons.md`.
- `min`, `max`, `step`, `value` and `disabled` are the native attributes.
- `list` names a `<datalist>`; its options are drawn as marks under the track. A mark is only drawn for an option inside the range.
- `data-continuous` turns the glide off, for a value that follows a clock (the position of a song). The fill follows the value at once.
- In a Field (label above, hint under it) the slider sits as the field's own child and the Field draws nothing round it: its well is for text inputs. A slider can only be judged through `setCustomValidity()` (see `components/field/README.md`).

## Behaviour

```js
import { createSlider } from "./shapes/components/slider/slider.js";

const volume = createSlider(document.querySelector("#volume"), {
  format: (value, max) => `${value} percent`,   // optional: becomes aria-valuetext
});
volume.set(30);     // value, fill and aria-valuetext; the thumb glides there; clamped to min and max by the platform
volume.value();     // 30
volume.destroy();   // back to the native slider
```

- The value changes live on `input` and `change` fires on release, as native. Listen to them on the element.
- The keys are native: the arrows step by `step`, Page Up and Page Down take a larger step, Home and End go to the ends.
- `format(value, max)` is called each time the value changes, and its text becomes `aria-valuetext`. Without it a screen reader says the number. Use it when the number alone is not what people want to hear ("1 minute 20 seconds of 3 minutes 4 seconds").
- The fill is `--sh-slider-value`, a number from 0 to 1, set on the element. `createSlider()` keeps it in step on every `input` and on `set()`. Setting `input.value` yourself changes the value but not the fill: use `set()`. A form `reset` puts the fill back by itself.
- A jump glides the thumb on the spring: a key, a click on the track and `set()`. A drag follows the pointer exactly, with no lag and no spring, because the thumb is under the finger. A press that moves more than 3px is a drag.
- `data-held` is set on the element while it is pressed (it is what the skins draw the held thumb from, since `:active` does not hold on every touch screen). `data-detent` is set once the thumb has landed on one of the marks: when a glide reaches it (about a third of the way through the spring, before the overshoot), or at once when nothing glides. It goes as soon as the value changes, so from one mark to the next it is set again. `data-empty` is set when `min` and `max` are the same, which draws it empty and unavailable.
- Created twice on one element, the last one wins; after `destroy()` the element is the native slider and `set()` does nothing.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | a lit track, light coming through; a white bead | a groove pressed into the paper; a paper key on a ledge | a flat rule filled with the accent; a square white block |
| Fill | white, up to the thumb's centre, over a glass track | the field's blue, up to the thumb's centre, over a groove | the accent, up to the block's centre, over a rule in `--line-strong` |
| Jump (key, click on the track, `set()`) | the thumb and the fill glide to the new value on the spring | the same, on the bounce; the key stays on the track at both ends | the block slides there and stops |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Drag | follows the pointer exactly | follows the pointer exactly | follows the pointer exactly |
| Held | the bead swells to 1.4× and turns to a clear lens with a white rim; the fill runs on under the whole lens, so the lens shows the lit track and not the fill's end | the key drops onto its ledge: it goes 4% narrower and 10% lower, and its ledge shortens from 3px to 1px | the block stretches up and down to 1.4× its height, into a bar, in 90ms |
| On a mark | none | each time the thumb lands on a mark (as it reaches it, not when the value changes) the key clicks down onto its ledge and comes straight back up (about a quarter of the spring's length; a cross-fade under reduced motion); at rest on a mark it looks like any other | none |
| Hover | a halo of light round the bead | none (Tactile is pressed, not hovered) | a square of light (`--tint-hover`) round the block, held or not |

The glide is a registered number (`--sh-slider-lag`, how far behind its value the thumb still is) played with the Web Animations API over `--morph-ms` on `--morph-ease`, so the numbers come from the collection. The native thumb stays the real one: it is where the pointer, the keys and the screen reader find it.

## Accessibility

- Native `slider` semantics from `<input type="range">`: the value, the range, the step, and the orientation. It is in the Tab order.
- A visible name is required (label, or `aria-labelledby`). `aria-valuetext` through `format` whenever the number alone is not meaningful.
- Target size: the input is at least 24px tall (44px on a touch screen) and as wide as its container, and pressing anywhere on it takes the thumb there and starts a drag. So the target is larger than the 20px (Lucent) or 24px (Tactile) thumb you see.
- Focus ring on the thumb: 2px white in Lucent, 2.5px `#111` in Tactile, 3px outside the thumb in Lucent and 5px outside the key in Tactile (5px at the top and sides, and 2px clear below the 3px ledge, so the ring does not sit on it).
- Disabled is the one look: the whole slider dims to `--sh-disabled` and does not answer.
- Contrast (non-text, 3:1 needed), sampled from 2× shots of the demo (the volume slider at 60%) and checked with Shapes Color Lab (`measure --usage non-text`):
  - Lucent, on thick glass over the demo art / over the brightest art (a6): the white fill against the glass track 7.88:1 / 3.44:1; the white thumb against the glass beside it 17.06:1 / 5.74:1, and against the empty track 7.95:1 / 3.46:1. Held, the lens is white at 80% with a white 1.5px rim, over the lit track: on the demo art the lens against the glass round it is 11.28:1 and against the empty track 5.10:1 (the same under reduced motion); on the brightest art (a6) the lens was not re-measured after it was made brighter, so the rim carries it there as before. The focus ring against the glass round it 17.80:1 / 5.93:1. The marks (white at 80%) against the glass 11.19:1 / 4.36:1.
  - Tactile, on paper: the fill `--field` `#2433e6` against the paper 7.08:1 and against the groove (`#dcdcd5`) 5.66:1; the key's edge `#8c8c87` against the paper 3.07:1 (the same edge as the Checkbox's); the focus ring `#111` against the paper 17.14:1; the marks `#6e6e73` against the paper 4.60:1. The empty groove against the paper is 1.25:1: it shows where the range goes, and the fill and the key carry the value. If you change `--field`, keep it at 3:1 against the paper and the groove.
  - Graphic, on the rendered pixels, on the ground (#101010): the accent fill against the ground 16.42:1 and against the empty rule (#7c7c7c) 3.60:1; the rule against the ground 4.56:1; the white block against the ground round it 19.03:1 (where the 4px fill meets it, 1.16:1: the block is read by its square against the ground); the white focus ring, 3px clear of the block, 19.03:1; the marks (`--ink-quiet`) 9.52:1. Disabled, the rule breaks into dashes with no fill, 3.31:1 at `--sh-disabled`.
- Forced colours: the track is outlined in `CanvasText` on `Canvas`, the fill is `Highlight`, the thumb and the marks are `CanvasText`, and disabled is `GrayText` at full strength.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing glides and nothing swells. A jump moves the thumb and the fill straight to the new value; a press shows by colour only (Lucent's bead turns to the clear lens at its own size; Tactile's key keeps its size and its ledge shortens). A drag is unchanged. Graphic's block does not stretch; under a pointer, the square of light round it stays.

## Customise

| Token | What it changes |
|---|---|
| `--sh-slider-track`, `--sh-slider-fill` (on `.sh-slider`) | the colours of the track and the fill |
| `--sh-slider-thumb`, `--sh-slider-track-h` (on `.sh-slider`) | the thumb's size (20px, or 24px in Tactile) and the track's thickness (6px, or 8px) |
| `--sh-slider-tick`, `--sh-slider-ring` | the marks' colour and the focus ring |
| `--morph-ms`, `--morph-ease` | how the thumb glides |
| `--field` | Tactile: the fill's colour |
| `--accent`, `--line-strong` | Graphic: the fill and the empty rule |

## Browser support

Needs `<input type="range">` with `appearance: none` and its pseudo-elements (`::-webkit-slider-thumb`, `::-moz-range-thumb`), registered custom properties (`@property`) so the glide can be animated, `clamp()`, `translate` and `:dir()`, which current Chrome, Edge, Safari and Firefox all have. Without `@property` the thumb and the fill follow the value without gliding. Without script the slider is still a native range input in the skin's colours, and Firefox fills its own track. Checked with the Chromium, WebKit and Firefox engines in Playwright.
