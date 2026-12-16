---
name: Field
summary: Any form control with its label, hint and message, that tells the user what is wrong only once they have finished with it.
status: stable
---

# Field

A form control with its label, hint and validation message. It tells the user what is wrong only once they have finished with the field (left it, or tried to submit), never while they are still typing it the first time. It is the one way every control in a form is labelled, described and judged: a text input or textarea, a select (see Select), a required checkbox or switch, a slider, and a group of radios or checkboxes.

Don't use it for a control that is not part of a form's data (a Filter, Tabs, a setting that takes effect at once): there is nothing to judge. Not for search-as-you-type either.

## Anatomy

```html
<div class="sh-field">
  <label for="email">Email</label>
  <div class="sh-field-hint">We’ll send you a copy</div>
  <input id="email" type="email" autocomplete="email" required>
  <div class="sh-field-message" data-value-missing="Enter your email, so we can send you a copy">
    <span>Enter an email address, like ana@wardsix.org</span>
  </div>
</div>
```

- `.sh-field` holds one `<label>`, an optional `.sh-field-hint`, one control, and one `.sh-field-message` whose words sit in an inner element (`<span>`). Leave the message out and an empty one is added; write it as bare text and its words are wrapped for you.
- The rules are the platform's own: `required`, `type`, `minlength`, `maxlength`, `pattern`, `min`/`max`, `step`, or `setCustomValidity()`.
- Write each message as one sentence that fixes the problem ("Enter an email address, like …"), not one that names it ("Invalid email").
- **The hint is wired for you**: it is given an id if it has none and joins the control's `aria-describedby` when the Field is created. Ids you put in `aria-describedby` yourself are kept, after the hint's. The message joins only while it shows.

### A message for each mistake

The message is chosen each time the field is judged, in this order:

1. a custom error from `setCustomValidity()` says its own text, on whichever control in the field it is set (a rule only your page knows: "You already have a playlist called …");
2. else the message's `data-<flag>` for the first failing validity flag;
3. else the message's `data-message`: yours if you set it, otherwise the Field writes the message's text there when it is created (change `data-message` to change this fallback later: words written into the message itself are replaced at the next judgement);
4. else the browser's `validationMessage`.

| Attribute on `.sh-field-message` | When |
|---|---|
| `data-value-missing` | `required` and empty (a required group with nothing chosen, a required checkbox or switch off) |
| `data-type-mismatch` | not an email or URL, for `type="email"` or `type="url"` |
| `data-pattern-mismatch` | does not match `pattern` |
| `data-too-long` | longer than `maxlength` |
| `data-too-short` | shorter than `minlength` (after the user has typed; a value set by script is not judged by length) |
| `data-range-underflow` | under `min` |
| `data-range-overflow` | over `max` |
| `data-step-mismatch` | between the steps of `step` |
| `data-bad-input` | the browser can't read what was typed (letters in a number field) |

Flags are checked in that order, which is `ValidityState`'s own. Spaces around any message are trimmed. The text in the markup is also what shows without script (with `:user-invalid`), so make it the sentence that fits most mistakes.

### Rules across the form

A rule that needs more than one field ("the end comes after the start", "the passwords match") is your page's, through `setCustomValidity()`:

```js
const endField = createField(end.closest(".sh-field"));
form.addEventListener("input", () => {
  end.setCustomValidity(end.value && end.value <= start.value ? "Choose an end after the start" : "");
  if (end.closest(".sh-field").hasAttribute("data-invalid")) endField.validate();   // showing: follow the start at once
});
```

- Put the error on the control whose field should say it (the end, the second password). That field shows the message.
- Set it and clear it in one listener on the form, so it follows every field it reads. A custom error stays until you clear it with `setCustomValidity("")`.
- An edit in the field that shows it is seen at once, whether your listener runs before the Field's or after. An edit in another field is not an input to that field: if its message is showing, call its `validate()` so the message follows; otherwise it is judged when the user leaves it or submits, like any mistake.

### Groups, toggles and the slider

```html
<fieldset class="sh-field">
  <legend>Handing over to</legend>
  <div class="options">
    <label><input type="radio" name="to" value="late" required> Late shift</label>
    <label><input type="radio" name="to" value="night"> Night shift</label>
  </div>
  <div class="sh-field-message"><span>Choose the shift that takes over</span></div>
</fieldset>

<div class="sh-field">
  <label for="signed">Drug chart signed</label>
  <div class="sh-field-hint">The next shift can’t give medicines until it is</div>
  <input class="sh-switch" id="signed" type="checkbox" role="switch" required>
  <div class="sh-field-message"><span>Sign the drug chart before you hand over</span></div>
</div>
```

- **A group of radios or checkboxes** is a `fieldset.sh-field` whose `<legend>` names it. It is judged as one: wrong when any member is (radios in a group share `valueMissing`, so `required` on one is enough). Moving between its members is not leaving it; leaving the group is. `aria-invalid`, the hint and the message go on every member.
- Wrap the members in an element of your own (`.options` above) and lay them out there: a `<label>` straight inside `.sh-field` takes the field label's type.
- A rule across checkboxes ("choose at least one") is yours: call `setCustomValidity()` on the first checkbox.
- **A required checkbox or switch, or a slider**, sits in a `.sh-field` like a text input: label, hint, control, message. A slider can only be wrong through `setCustomValidity()`.
- The Field draws the well of text inputs, textareas and selects only; checkboxes, radios, switches and sliders keep their own look, and the message under them says what is wrong.
- A placeholder is an example, not an instruction: put the instruction in the hint. In Lucent a placeholder is `--ink-placeholder` (60% white) at weight 400 and a typed value is `--ink` at weight 500, so it reads as clearly fainter by tone and weight. `--ink-placeholder` is for `::placeholder` in a field's well only: the well's dark fill is what lets 60% white pass 4.5:1 there. In Tactile a placeholder is #68686d at weight 550 against typed #111.

## Behaviour

```js
import { createField } from "./shapes/components/field/field.js";

const field = createField(element);   // element is the .sh-field
field.validate();   // judge it now, as if the user had left it; returns true when valid
field.reset();      // forget the user's edits and hide the message
field.isValid();    // the browser's verdict, without showing anything
field.destroy();    // stop listening (and watching for disabled controls) before you remove the field

element.addEventListener("sh-field-validate", e => e.detail.valid);   // fires when the message shows or hides; valid is the browser's verdict, shown is the message
```

- Not judged until the user has changed the field and left it, or a submit is tried. Tabbing through an empty field says nothing.
- **A control that does not take part is never judged**: disabled, inside a disabled fieldset, or `readonly` (`willValidate` is false). When a control is disabled or made readonly while the message shows, the field is judged again over the controls that still take part: the message goes, or changes, and the control that left loses `aria-invalid` and the message.
- Once judged, a fix clears the message at once while they type. A new mistake waits until they leave again. That holds when one mistake turns into another: an empty note that gets "Bed 4" loses "Write the note" at once, and says "at least 20 characters" only when they leave. A custom error is the exception, because it is your page's one rule for the field: while any control in it still has one, the mistake stands, and when your page replaces one custom error with another (on the same control or another member of a group), the message says the new words at once. It looks again after your own listeners for the same `input` have run, so it doesn't matter whether yours run before the Field's or after.
- Submitting a form with wrong fields shows every message, puts focus in the first wrong field, and replaces the browser's bubble. Your `submit` listener on the form only runs when every field is valid. A form `reset` clears the messages.
- **`novalidate` does not turn the Field off.** With `novalidate` on the form the browser checks nothing on submit, so the Field does it: it stops the submit before your listeners on the form see it, shows every message and focuses the first wrong field. A submit button with `formnovalidate` (Save draft) is let through unjudged. Without `novalidate` the browser's own check runs, as above.
- In a Dialog, see "A form that shows its work" in `components/dialog/README.md`: Fields, a Shapes Button that shows progress, and a dialog that stays open until the request is done.
- Calling `createField()` again on the same element replaces the earlier Field. If its message was showing, the field is judged again at once, over the controls that take part now.
- **Disabled:** `disabled` on the control (or on a `<fieldset>` round it) dims the whole field, label and hint with it, to `--sh-disabled`, and its rim does not light under the pointer. If the user can do something to make the field available, leave it enabled and let its message say what is missing: a disabled field can't say why. A group (`fieldset.sh-field`) dims only when the fieldset itself is disabled: one disabled option dims alone, its words with it (an option is `<label><input> words</label>`), and the group stays as it is. A field's label keeps the field's ink inside a Dialog, whose own labels are quiet.
- State: `data-invalid` on `.sh-field` while the message shows, and `aria-invalid="true"` on the control.
- **Without script** the field still works: `:user-invalid` gives the same timing (after editing and leaving, or after a submit), the message shows, and the browser shows its own bubble on submit.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | the rim catches a warm light and flickers, and the message condenses out of a blur beneath it | the field shakes its head once, its edge turns red, and the message drops out from under it | a ruled box: its line thickens in the trouble colour and the message unfolds beneath it; nothing moves |
| Field reacts | rim flickers twice over 700ms, glowing #ff8ca5, then stays lit at 1.5px #ff9fb2 | shakes 5, 4, 2, 1px over 380ms; edge goes to 2.5px #da3541 | the 1px line goes to 2px #ff8b70 in 90ms |
| Message | space opens on the spring; text condenses out of a 4px blur in 300ms after 60ms | space opens on the bounce; text drops 10px into place on the bounce after 40ms | space opens in 200ms and stops; text fades in over 120ms after 60ms |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Clears | message folds away in 160ms, ease-in | message folds away in 140ms, ease-in | message folds away in 120ms, ease-in |

Wrong never relies on colour alone: the message has an alert glyph and words, and the field moves. Graphic's field does not move: its line doubles in weight as it changes colour.

## Accessibility

- The `<label>` names the control (the `<legend>` names a group). The hint is in `aria-describedby` from the start, with no wiring; the message joins it only while it shows, and leaves when fixed, so screen readers read "Email, invalid entry, We’ll send you a copy, Enter an email address …".
- A hidden message is also `visibility: hidden`, so it is never read out of place.
- After a failed submit, focus goes to the first wrong field, which reads its message. In a group, every radio carries `aria-invalid` and the message, so whichever one is focused reads it.
- In forced colours (Windows high contrast) the wells keep a system edge and the alert glyph is drawn in `CanvasText`.
- The message is not a live region when it arrives: the user has moved on, and it is read when they come back. While they are in the field with the message showing it is one (`aria-live="polite"`), so words that change under them (one custom error replaced by another) are read out.
- Contrast, measured with Shapes Color Lab:
  - Lucent, sampled on the rendered backdrop with the form on thick glass, both centred and pushed into the bright orange corner of the ground: message #ffc2cd at least 5.46:1; hint `--ink-quiet` (84% white) at least 4.95:1 over the brightest art (a6) and 10.06:1 on the demo; placeholder `--ink-placeholder` (60% white) on the well at least 6.21:1 (a6, 375) and 6.80:1 on the demo at 375 (6.22:1 and 6.98:1 at 1100); label #fff at least 6.10:1 over a6; the well's rim rgb(255 255 255 / .45) at least 4.46:1 (it was 2.70:1 at .3, so it was raised); the invalid rim #ff9fb2 at least 8.94:1. On thin glass the message measured 4.20:1 in the orange corner, so the demo card uses thick glass. Under a radio group and a switch, lower on the card over the blue (`scripts/contrast.mjs field group`): message at least 8.15:1.
  - Tactile: message #961b24 on paper 7.69:1 (the same under a radio group and a switch); hint #55555a on paper 6.73:1; text #111 on #fff 18.88:1; placeholder #68686d on the well 4.86:1 at 1100 and 375 (#6e6e73 measured 4.45:1, so it was darkened); the well's edge #8c8c87 on paper 3.07:1 and on white 3.38:1; the invalid edge #da3541 on white 4.60:1.
  - Graphic, measured on the rendered pixels: label and text #fff on the ground (#101010) 19.03:1; hint `--ink-quiet` 9.52:1; placeholder (55% white) 6.23:1; message `--trouble` (#ff8b70) 8.32:1. Non-text: the box's line (#7c7c7c) 4.56:1; the invalid 2px line and the alert glyph 8.32:1; the focus ring, 2px white closed round the box, 19.03:1.
  - Disabled (exempt from 1.4.3; the aim is 3:1), the label as dimmed, `scripts/contrast.mjs`: Lucent 4.36:1 (at 0.45), Tactile 4.79:1 (at 0.6); Graphic 4.53:1 (at 0.45), its hint 3.59:1, and the box's dashed line 4.56:1.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the field does not shake and the message does not drop or blur: it fades in place while its space opens over 120ms. Lucent's rim lights once softly instead of flickering. Graphic's field never moves, so nothing else changes.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--exit` | how quickly a cleared message folds away |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of the well |
| `--press`, `--press-deep` | Tactile: the invalid edge and the message |
| `--trouble`, `--line-strong`, `--accent` | Graphic: the invalid line and the message, the box's line, the caret |
| `--sh-alert` (on `.sh-field`) | the alert glyph, as an SVG data URL used as a mask |

## Browser support

Needs constraint validation, `:user-invalid`, `:has()`, transitions of `grid-template-rows`, and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright, including the no-script path.
