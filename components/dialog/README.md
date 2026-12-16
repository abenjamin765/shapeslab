---
name: Dialog
summary: A modal question or small task that grows out of the button that asked for it.
status: stable
---

# Dialog

A modal question or small task that grows out of the button that asked for it. Use it when the page can't go on until someone answers: renaming something, confirming a destructive action, a short form of one or two fields.

Don't use it for anything people need to compare with the page behind (use an inline panel), for long forms (give them a page), or for news that needs no answer (use a toast). Use the alert variant only for actions that can't be undone.

## Anatomy

```html
<button class="sh-button" data-variant="secondary" type="button" commandfor="rename" command="show-modal">Rename…</button>

<dialog class="sh-dialog" id="rename" closedby="any" aria-labelledby="rename-title">
  <form method="dialog">
    <h2 id="rename-title">Rename project</h2>
    <label>Name <input name="name" required></label>
    <div class="sh-dialog-actions">
      <button type="button" commandfor="rename" command="close" value="cancel">Cancel</button>
      <button value="save" data-primary>Save</button>
    </div>
  </form>
</dialog>

<dialog class="sh-dialog" id="delete" role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-desc">
  <form method="dialog">
    <h2 id="delete-title">Delete “Harbourlight”?</h2>
    <p id="delete-desc">The case study and its images will be removed. You can’t undo this.</p>
    <div class="sh-dialog-actions">
      <button type="button" commandfor="delete" command="close" value="cancel" autofocus>Cancel</button>
      <button value="delete" data-danger>Delete</button>
    </div>
  </form>
</dialog>
```

- `.sh-dialog` is a native `<dialog>`. Its content goes in a `<form method="dialog">` (or a `.sh-dialog-body` if there is no form).
- Openers and Cancel are invoker-command buttons (`commandfor` + `command`). Cancel is not a submit button, so Enter in a field submits the main action, not Cancel.
- `.sh-dialog-actions` holds the buttons, side by side at equal width (stacked under 22rem). The safe action comes first.
- `data-primary` marks the main action; `data-danger` marks a destructive one.
- **Which button.** A bare `<button>` with `data-primary` is right for an action that finishes at once (Save, Delete): the dialog closes as it is pressed. When the action waits for something (a request) and should show it, use a Shapes Button instead, `<button class="sh-button" type="submit">`, with `createButton()`: in the actions it is the same primary button, and it can show pending, success and error. Cancel stays a bare `<button>`. See "A form that shows its work" below.
- `closedby="any"` lets a click on the backdrop close it. Leave it off for alert dialogs and for forms where a stray click would lose typing.
- `role="alertdialog"` makes it a confirmation. Put `autofocus` on the safe button.

## Behaviour

```js
import { createDialog } from "./shapes/components/dialog/dialog.js";

const dialog = createDialog(dialogElement);
dialog.open(button);        // open, growing out of `button` (optional: without it the dialog grows from the centre)
dialog.close("save");       // close with a returnValue (optional)
dialog.isOpen();            // true while open

dialogElement.addEventListener("close", () => dialogElement.returnValue);   // the native event: "save", "cancel", or "" for Esc
```

- `command="show-modal"` buttons open it from themselves with no script of your own; `command="close"` buttons close it with their `value`. The script takes the command over so the motion plays, and where the browser has no invoker commands it handles the click itself.
- `showModal()` does the work it is good at: the top layer, the inert page, focus moving in, and Esc.
- The dialog's grow origin is set to the centre of the button you pass, so it visibly comes from that button and goes back into it.
- Esc, the backdrop (with `closedby="any"`), `command="close"` buttons and every `<form method="dialog">` submit close through the same exit. The exit is held with `data-closing` until it has played, then the dialog really closes with the button's `value` as its `returnValue`.
- Focus goes back to the button that opened it (or, without one, to whatever had focus before).
- Where the browser supports `closedby`, its light dismiss is used; elsewhere the script closes on a click that both starts and ends outside the dialog, so a text selection dragged out of the field never dismisses it.
- The page behind doesn't scroll while a dialog is open.
- **A submit the page handles keeps the dialog open.** If a `submit` listener of yours on the form calls `preventDefault()`, the dialog does not close: close it yourself with `dialog.close(value)` when the work is done. Listen on the `<form>`, not on the `<dialog>` or the document, so your listener runs first.

## A form that shows its work

A sign-up form: two Fields, Cancel, and a Shapes Button that goes pending while the request runs, shows success, and then the dialog closes. Paste it into a page that links the stylesheet (the starter in `components/page/README.md`), and replace `send()` with your request.

```html
<button class="sh-button" type="button" commandfor="signup" command="show-modal">Get early access</button>

<dialog class="sh-dialog" id="signup" aria-labelledby="signup-title">
  <form method="dialog" novalidate>
    <h2 id="signup-title">Get early access</h2>
    <p>We’ll write once, on launch day.</p>
    <div class="sh-field">
      <label for="signup-name">Name</label>
      <input id="signup-name" name="name" autocomplete="name" required>
      <div class="sh-field-message"><span>Tell us what to call you</span></div>
    </div>
    <div class="sh-field">
      <label for="signup-email">Email</label>
      <input id="signup-email" name="email" type="email" autocomplete="email" required>
      <div class="sh-field-message"><span>Enter an email address, like ana@fieldwork.org</span></div>
    </div>
    <div class="sh-dialog-actions">
      <button type="button" commandfor="signup" command="close" value="cancel">Cancel</button>
      <button class="sh-button" type="submit" value="signup" data-success="You’re in" data-error="Try again">Sign up</button>
    </div>
  </form>
</dialog>

<script type="module">
  import { createDialog } from "./shapes/components/dialog/dialog.js";
  import { createField } from "./shapes/components/field/field.js";
  import { createButton } from "./shapes/components/button/button.js";

  const signupEl = document.getElementById("signup"), signup = createDialog(signupEl);
  const form = signupEl.querySelector("form");
  form.querySelectorAll(".sh-field").forEach(createField);
  const submit = createButton(form.querySelector(".sh-button"), { hold: 0 });
  // stands in for your request, for example fetch("/signup", { method: "POST", body: data })
  const send = data => new Promise(resolve => setTimeout(resolve, 1200));

  form.addEventListener("submit", async e => {
    e.preventDefault();                       // the page handles this submit, so the dialog stays open
    if (submit.state() !== "rest") return;
    submit.pending();
    try { await send(new FormData(form)); } catch { return submit.error(); }
    submit.success();
    setTimeout(() => signup.close("signup"), 1000);   // let the tick be seen, then close
  });
  signupEl.addEventListener("close", () => { form.reset(); submit.reset(); });
</script>
```

- **Your submit listener only runs when every Field is valid.** An empty or wrong submit shows every message, puts focus in the first wrong field, and stops there: the dialog stays open and the button stays at rest. This holds with `novalidate` on the form too (the Field judges it instead of the browser), and without it (the browser's check, with the Field's messages instead of its bubble).
- `preventDefault()` in your listener is what keeps the dialog open while the request runs. Without it the dialog closes at once and the button's progress is never seen.
- `{ hold: 0 }` keeps the success on the button until the dialog has gone; the `close` listener puts the form and the button back for next time.
- Enter in a field submits, as the Sign up button would. While the button is pending, more presses are swallowed, so the form cannot be sent twice.
- There is no `closedby="any"`: a stray click on the backdrop would lose what was typed. Esc and Cancel still close it.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Arrives | condenses out of light at the button: blur 14px → 0, brightness 1.8 → 1, scale 0.6 → 1 on the spring | pops out of the button: scale 0.5 → 1 on the bounce | slides up 16px into the middle as it fades in (140ms), and stops; nothing scales |
| Behind | the page dims and blurs (10px), 260ms ease-out | the field darkens to deep blue (72%), 200ms ease-out | the page darkens under the scrim (`--scrim`, 78% of the ground), 160ms; no blur |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Leaves | 160ms ease-in, back into the button, blurring | 140ms ease-in, back into the button | fades where it is, 120ms ease-in |

The origin is computed from the button's position against the centre of the viewport (the dialog is centred there), so nothing is measured after the dialog appears and the first frame is already in the right place.

## Accessibility

- A native modal `<dialog>`: the page behind is inert and focus moves into the dialog (to the `autofocus` element, or the first control).
- Name it with `aria-labelledby` pointing at its heading; describe an alert dialog with `aria-describedby`.
- **Esc** closes it. **Tab** moves through its controls. **Enter** in a field submits the main action (Cancel is a command button, not a submit button).
- `role="alertdialog"` is for confirmations: screen readers announce it as an alert, and focus starts on the safe action.
- Contrast, measured with Shapes Color Lab on the rendered pixels (Lucent sampled over the brightest art, `.sh-art-6`, behind the dimmed backdrop; the form rows with `scripts/contrast.mjs` in the Shapes repository):

| Pair | Lucent | Tactile | Graphic |
|---|---|---|---|
| Title | #fff on glass: 10.41:1 | #111 on paper: 17.14:1 | #fff on the plate (#1b1b1b): 17.22:1 |
| Body and label | `--ink-quiet` on glass: 7.74:1 | #55555a on paper: 6.73:1 | `--ink-quiet` on the plate: 8.93:1; labels #fff 17.22:1 |
| Field text | #fff on field: 13.90:1 | #111 on #fff: 18.9:1 | #fff on the plate (the box is clear): 17.22:1 |
| Secondary button | #fff on 14% white: 8.10:1 | #111 on #e6e6e1: 15.08:1 | #fff on the plate, in a 4.48:1 line: 17.22:1 |
| Primary button | #111 on #fff: 18.9:1 | #fff on --field: 7.80:1 | #111 on the accent #d3ff33: 16.29:1 |
| Danger button | #fff on #e3231f: 4.64:1 | #fff on --press: 4.60:1 | #111 on `--trouble` #ff8b70: 8.25:1 |
| Shapes Button (`.sh-button`) | #111 on #fff: 18.9:1; success #111 on #c8ffd9: 16.87:1 | #fff on --field: 7.80:1; success #fff on #00884a: 4.54:1 | #111 on the accent: 16.29:1; success keeps the accent with a tick: 16.29:1 |
| Field label in the form | `--ink-quiet` on glass: 8.33:1 | #55555a on paper: 6.73:1 | #fff on the plate: 17.22:1 |
| Field message in the form | #ffc2cd on glass: 7.28:1 | #961b24 on paper: 7.69:1 | `--trouble` on the plate: 7.53:1 |

- Focus ring: Lucent 2px white; Tactile 2.5px #111 drawn round the button and its ledge together; Graphic 2px white, 2px clear of the control, 17.22:1 on the plate and on the gap that parts it from an accent or trouble button. In Graphic the field's and the buttons' lines are 4.48:1 on the plate; the plate's own hairline is not what marks the dialog out (the scrim and the title do).

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing scales or blurs. The dialog and its backdrop fade in place over 120ms, and out over the language's exit.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--exit` | how quickly it leaves |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass behind the text |
| `--paper`, `--deep`, `--field`, `--press` | Tactile: the sheet, its ledge, the primary and danger buttons |
| `--panel`, `--scrim`, `--accent`, `--trouble` | Graphic: the plate, the darkened page, the primary and danger buttons |

## Browser support

Needs `<dialog>` with `showModal()`, `@starting-style` (including on `::backdrop`) and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. `closedby` and invoker commands (`commandfor`) are used where they exist; elsewhere the script handles the backdrop click and the command buttons. Checked with the Chromium, WebKit and Firefox engines in Playwright.
