---
name: Progress
summary: A thin line that shows how far a task has got, measured or unknown, on a native progress element.
status: stable
---

# Progress

A thin line that shows how far a task has got: an upload, an import, the position in a song. Use it when something takes more than about a second and the person should see it moving. Give it a value when you know how far along you are; take the value away when you don't, and it sweeps instead.

Don't use it:

- for a value someone can change (a scrubber, a volume): use a slider;
- for a measurement that is not a task (disk space, a score): that is a `<meter>`;
- on a button whose action is running: the Button has its own pending ring (see `components/button/README.md`);
- for a wait shorter than about a second: show nothing.

It is the platform's `<progress>`, so it already has the `progressbar` role and works with no script at all. `createProgress()` adds the glide, the words for a screen reader and the done state.

## Anatomy

```html
<label for="upload">Uploading photos</label>
<progress class="sh-progress" id="upload" max="12" value="5">5 of 12</progress>

<!-- unknown: no value -->
<label for="import">Importing your library</label>
<progress class="sh-progress" id="import">Working…</progress>

<!-- in a dense place (a mini player) the same line, small, and decorative -->
<progress class="sh-progress" data-size="s" data-continuous max="1" value="0" aria-hidden="true"></progress>
```

- `.sh-progress` on a `<progress>` is the track and the fill. It fills its container's width; set the width where you place it.
- A visible `<label for>` (or `aria-labelledby`) names it. A bar that repeats something a nearby control already says may be `aria-hidden="true"` instead.
- The text inside the element is the fallback for browsers with no `<progress>`; put the value or "Working…" in it.
- `data-size="s"` is a 2px line (the default is 4px).
- `data-continuous` turns the glide off, for a value that changes many times a second (the position of a song). The fill then follows the value at once.
- `data-done` is set by `createProgress()` when the value reaches `max`. It is a state, not something to set by hand.

## Behaviour

```js
import { createProgress } from "./shapes/components/progress/progress.js";

const bar = createProgress(document.querySelector("#upload"), {
  format: (value, max) => `${value} of ${max} photos`,   // optional: becomes aria-valuetext
});
bar.set(7);       // value, fill, aria-valuetext and data-done; clamped between 0 and max
bar.set(null);    // unknown: removes the value, and the line sweeps
bar.value();      // 7, or null when unknown
bar.destroy();    // back to the native bar
```

- `set(value)` sets `value` and the fill (`--sh-progress`, from 0 to 1). A value above `max` is clamped to it, one below 0 to 0. With `max="0"` the bar stays empty.
- `format` is called with the value and `max` each time and its text becomes `aria-valuetext`. Without it a screen reader says the percentage. Use it when the percentage alone is not what people want to hear ("3 of 12 photos").
- `data-done` is set when the value reaches `max` and removed when it goes down again. A `data-continuous` bar is a position, not a task, so it is never done: a song that ends does not turn the line to the done colour.
- Removing the value (`set(null)`, or `el.removeAttribute("value")`) makes the bar indeterminate: `:indeterminate` draws the sweep, and `aria-valuetext` is removed. `set(n)` makes it a measured bar again. The platform's own API works on an enhanced bar too: after `removeAttribute("value")` or `el.value = n` the words, `data-done` and the fill follow the next microtask. Pick one for a task and keep to it; a bar that switches back and forth reads as broken.
- Creating the component on a bar that already has a value draws it at once, with no glide up from empty.
- Without script the element is still a working native progress bar in the skin's colours, without the glide and without `data-done`. The direction follows the page: the fill starts at the right in RTL.
- It never takes focus and announces nothing by itself. If the end of a task matters, say so in your own polite live region (a Toast does this).

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | a line of light on glass | a groove pressed into the paper, filled with the field's colour | a flat rule, filled white from its start (a bar is watched, not acted on, so it is not the accent) |
| Value changes | the fill's end glides on the spring | the fill's end steps on the bounce | the fill's end slides there and stops |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot (clipped at the track's end) | k440 c26 m1 · 471ms · 8.4% overshoot (clipped at the track's end) | k700 c53 m1 · 200ms · no overshoot |
| Done | the fill turns mint `#c8ffd9` over 300ms | the fill turns green `#00884a` over 90ms | the fill goes quiet (`--ink-quiet`) over 120ms: nothing more to watch |
| Unknown | a soft band of light sweeps across, 1.6s a pass | a stripe marches along the groove, 0.7s a period | a square white band crosses at an even pace, 1.4s a pass |
| `data-continuous` | no glide; the fill follows at once | the same | the same |

The glide is a transition on a registered number (`--sh-progress`), over `--morph-ms` on `--morph-ease`, so the numbers come from the collection and a collection can change them.

## Accessibility

- Native `progressbar` semantics from `<progress>`: value, max and an indeterminate state when `value` is absent.
- A name is required (label, or `aria-labelledby`) unless the bar is decorative and `aria-hidden`.
- `aria-valuetext` through `format` when the percentage is not meaningful.
- It never takes focus and is not a live region.
- Contrast of the fill against what is next to it (non-text, 3:1), colours sampled from 2× shots of the demo (the fill, the empty track and the surface beside it), ratios by the WCAG formula and spot-checked with Shapes Color Lab (`measure --usage non-text`):
  - Lucent, white fill on thick glass: 15.60:1 against the glass and 8.41:1 against the empty track; over the brightest art (a6) 5.93:1 and 3.81:1. The mint fill when done: 13.94:1 and 7.51:1, and over the brightest art 5.30:1 and 3.40:1.
  - Tactile, `--field` `#2433e6` fill: 7.08:1 against the paper and 5.66:1 against the groove (`#dcdcd5`). The done green `#00884a`: 4.12:1 and 3.30:1. If you change `--field`, keep it at 3:1 against both.
  - Graphic, on the rendered pixels: the white fill 19.03:1 against the ground and 4.17:1 against the empty track (`--line-strong`, #7c7c7c on the ground); the track 4.56:1 against the ground; the quiet done fill (#b7b7b7) 9.49:1. The count beside it, `--ink-quiet`, 9.52:1.
- Forced colours: the track is outlined in `CanvasText` on `Canvas`, and the fill, the sweep and the stripe are `Highlight`.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the fill jumps to its value with no glide, and the done colour fades in over 120ms. An unknown bar neither sweeps nor marches: it breathes in place (its opacity pulses, with the same keyframes as the Button's pending ring), as a steady wash in Lucent and as still stripes in Tactile. Graphic's unknown bar is the whole rule in white, breathing.

## Customise

| Token | What it changes |
|---|---|
| `--sh-progress-track`, `--sh-progress-fill` (on `.sh-progress`) | the colours of the groove and the fill |
| `--h` (on `.sh-progress`) | the line's thickness (4px, or 2px for `data-size="s"`) |
| `--morph-ms`, `--morph-ease` | how the fill glides |
| `--period` (Tactile, on `.sh-progress`) | the width of one stripe and its gap |
| `--field` | Tactile: the fill's colour |
| `--ink`, `--ink-quiet`, `--line-strong` | Graphic: the fill, the done fill and the empty rule |

## Browser support

Needs `<progress>` with `appearance: none`, registered custom properties (`@property`) for the glide, `color-mix()` and `:dir()`, which current Chrome, Edge, Safari and Firefox all have. Without `@property` the fill still follows the value, without the glide. Checked with the Chromium, WebKit and Firefox engines in Playwright.
