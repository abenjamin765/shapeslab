---
name: Select
summary: A native select drawn as a Field's well, with the Field's label, hint and message.
status: stable
---

# Select

Choosing one value from a list the reader knows (a shift, a project, a person), when there are too many options for radios or a segmented control, usually more than five. It is the platform's own `<select>` inside a Field: the picker that opens is the system's, so it works with every keyboard, screen reader and touch screen, and only the closed control is drawn, as the Field's well with a chevron.

Don't use it for two to five options that should all be seen (use radios or a segmented control), for choosing several (use checkboxes), or for search-as-you-type among hundreds (use a text Field with a datalist).

## Anatomy

```html
<div class="sh-field">
  <label for="shift">Shift</label>
  <div class="sh-field-hint" id="shift-hint">Only shifts in the next two weeks</div>
  <select id="shift" name="shift" required>
    <option value="">Choose a shift</option>
    <option>Mon 14 Dec · Night</option>
    <option>Tue 15 Dec · Night</option>
  </select>
  <div class="sh-field-message"><span>Choose the shift you need covered</span></div>
</div>
```

- It is a Field (`components/field/README.md`): one `<label>`, an optional `.sh-field-hint`, the `<select>`, and a `.sh-field-message`.
- `required` with a first option whose value is empty ("Choose a shift") makes "not chosen yet" wrong. A select that always has a value needs no message and no script: leave out `.sh-field-message` and `required`.
- `disabled` dims it to half and it cannot be opened.
- No `multiple` or `size`: those are list boxes, not this control.

## Behaviour

```js
import { createSelect } from "./shapes/components/select/select.js";

const shift = createSelect(element);   // element is the .sh-field
shift.validate();   // judge it now; returns true when valid
shift.reset();      // forget the choice's judgement and hide the message
shift.isValid();
shift.destroy();
```

- It behaves exactly like a Field, because it is one: not judged until the reader has chosen and left it, or a submit is tried; once judged, choosing a valid option clears the message at once; a submit with it wrong shows the message and puts focus on it. `data-invalid` on `.sh-field`, `aria-invalid` and the message in `aria-describedby` while it shows. It also fires `sh-field-validate`.
- `createSelect()` is `createField()` under another name: a Field looks for an input, a textarea or a select.
- A field with no `.sh-field-message` is given an empty one, which shows the browser's own sentence.
- Only call it on a select that can be wrong. An always-valid select is plain HTML.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Rest | a well of thick glass, a 1px rim at 45% white, a white chevron | a white well pressed into the paper, a 2px #8c8c87 edge, an ink chevron | a box ruled in a 1px line at 45% white, a white chevron with square ends |
| Hover | the rim brightens to 65% | the edge darkens to #6e6e69 | the line brightens to 70% |
| Pressed | the glass darkens a little | the well's inner shade deepens | the box lights (`--tint-press`) |
| Wrong | the rim catches a warm light (#ff9fb2) and flickers over 700ms, then stays lit; the message condenses out of a blur | the well shakes its head (5, 4, 2, 1px over 380ms) and its edge turns red (`--press`); the message drops out on the bounce | the line thickens to 2px in the trouble colour (#ff8b70); the message fades in, nothing shakes |
| Picker | the system's, dark (`color-scheme: dark`) | the system's, light | the system's, dark (`color-scheme: dark`) |

The message's motion and timing are the Field's, on each language's spring (Lucent k340 c26 m1 · 402ms; Tactile k440 c26 m1 · 471ms).

## Accessibility

- The `<label>` names it; the hint describes it from the start; the message joins the description only while it shows.
- Keys are the platform's: Tab reaches it, Space, Enter or the arrow keys open the picker (or step through options, depending on the system), typing a letter jumps to an option.
- The focus ring is the page's own: 2px white on glass in Lucent; in Tactile 2.5px ink `#111` on paper (17:1), or `--focus-field` where it stands straight on the field.
- Forced colours: the system draws its own select and arrow.
- Contrast, measured with Shapes Color Lab:
  - Lucent (sampled on the rendered backdrop, the form on thick glass): the value #fff on the well at least 17.42:1 (1100 and 375); the rim at 45% white 4.46:1 against the well; the wrong rim #ff9fb2 at least 8.94:1.
  - Graphic, measured on the rendered pixels at 2× (the demo sits on the ground, #101010): the value, the label #fff 19.03:1; the hint `--ink-quiet` 9.52:1; the chevron #fff 19.03:1; the box's line (#7c7c7c) 4.56:1; the wrong line and the message `--trouble` 8.32:1; the white focus ring, closed round the box, 19.03:1. A disabled select's line breaks into dashes, and the field dims as one (its words 4.53:1).
  - Tactile: the value #111 on #fff 18.88:1; the chevron #111 on #fff 18.88:1; the edge #8c8c87 3.07:1 on paper and 3.38:1 on white; the wrong edge #da3541 on white 4.60:1.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the well does not shake and the message fades in place, as in a Field. Lucent's rim lights once softly instead of flickering. Graphic never shakes or flickers, so it is the same with reduced motion.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, for the message |
| `--exit` | how quickly a cleared message folds away |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of the well |
| `--press`, `--press-deep` | Tactile: the wrong edge and the message |
| `--line-strong`, `--trouble`, `--tint-press` | Graphic: the box's line, the wrong line and the message, and the box pressed |

## Browser support

Needs `appearance: none` on `<select>`, constraint validation, `:user-invalid` and `:has()`, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
