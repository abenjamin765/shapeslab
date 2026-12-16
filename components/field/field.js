/* Shapes · Field. Any form control with its label, hint and validation message, judged by the browser's own
   constraint validation (required, type, minlength, pattern, setCustomValidity …): a text input, textarea or
   select, a required checkbox or switch, a slider, or a group of radios or checkboxes in a fieldset.sh-field.
   This adds the timing. A field is judged only once the user has changed it and left it, or tried to submit
   the form; never while they type the first time. Once judged, a fix clears the message at once, but a new
   mistake waits until they leave again. A control that does not take part (willValidate false: disabled, in a
   disabled fieldset, readonly) is never judged. The message is chosen when the field is judged: a custom error's
   own text, else the message's data-<flag> for the first failing validity flag, else its data-message (its text), else
   the browser's. It wires the hint and, while it shows, the message into aria-describedby, and aria-invalid,
   on every control in the field, and replaces the browser's bubble with the field's own message.
   With novalidate on the form the browser checks nothing on submit; a Field still does: the submit is stopped
   before any listener of the page's sees it, every message shows and the first wrong control takes focus.
   Without script the same timing comes from :user-invalid, and the browser's bubble shows on submit. */
let uid = 0;

import { instance } from "../motion.js";

/* ValidityState's flags, in the order the interface declares them; the first one that fails picks the message. */
const FLAGS = ["valueMissing", "typeMismatch", "patternMismatch", "tooLong", "tooShort", "rangeUnderflow", "rangeOverflow", "stepMismatch", "badInput"];

export function createField(el) {
  const { on, destroy, signal } = instance(el, createField);
  const controls = [...el.querySelectorAll("input, textarea, select")];
  const form = controls[0]?.form;
  const message = el.querySelector(".sh-field-message") ?? el.appendChild(Object.assign(document.createElement("div"), { className: "sh-field-message" }));
  message.id ||= `sh-field-message-${++uid}`;
  /* The authored fallback lives in data-message: the author's, or the message's text when first enhanced. Kept in
     the markup, so a Field made again (or the author) never has to tell its own last words from the author's. */
  message.dataset.message ??= message.textContent.trim();
  /** The words sit in an element of their own, which the styles fold, animate and give the glyph; found each time. */
  const words = () => message.firstElementChild ?? (message.replaceChildren(Object.assign(document.createElement("span"), { textContent: message.textContent.trim() })), message.firstElementChild);
  words();
  const hint = el.querySelector(".sh-field-hint");
  if (hint) hint.id ||= `sh-field-hint-${++uid}`;
  // each control's description: the author's own ids, and the hint
  const described = new Map(controls.map(c => {
    const ids = (c.getAttribute("aria-describedby") || "").split(/\s+/).filter(id => id && id !== message.id);
    return [c, hint && !ids.includes(hint.id) ? [hint.id, ...ids] : ids];
  }));
  let shown = el.hasAttribute("data-invalid"), dirty = shown;   // created again while its message shows
  let named;   // the mistake the message names: [control, its validity flag]
  el.dataset.enhanced = "";

  /** The first control that takes part and is wrong; a group is wrong when any of its members is. */
  const wrong = () => controls.find(c => c.willValidate && !c.validity.valid);
  const say = c => {
    if (c.validity.customError) return c.validationMessage;
    const flag = FLAGS.find(f => c.validity[f]);
    return (flag && message.dataset[flag]?.trim()) || message.dataset.message?.trim() || c.validationMessage;
  };

  /** The control whose mistake the field would name now: a custom error on any member speaks first. */
  const culprit = () => { const bad = controls.filter(c => c.willValidate && !c.validity.valid); return bad.find(c => c.validity.customError) ?? bad[0]; };

  /** Judge the field (or, with false, clear it), and put aria-invalid and the message on every control that takes part. */
  function show(invalid) {
    const c = invalid ? culprit() : undefined;
    invalid = !!c;                                        // a control that does not take part is never judged
    if (c) {
      const w = say(c);
      if (words().textContent !== w) words().textContent = w;   // the same words again are not news to a live message
      named = [c, c.validity.customError ? "customError" : FLAGS.find(f => c.validity[f])];
    }
    for (const [control, ids] of described) {
      const marked = invalid && control.willValidate;
      if (marked) control.setAttribute("aria-invalid", "true"); else control.removeAttribute("aria-invalid");
      const all = marked ? [...ids, message.id] : ids;
      if (all.length) control.setAttribute("aria-describedby", all.join(" ")); else control.removeAttribute("aria-describedby");
    }
    if (invalid === shown) return speak();
    shown = invalid;
    speak();
    if (invalid) el.dataset.invalid = ""; else delete el.dataset.invalid;
    el.dispatchEvent(new CustomEvent("sh-field-validate", { bubbles: true, detail: { valid: !wrong(), shown: invalid, control: c || controls[0] } }));   // valid is the truth, not the message: a fixed mistake can hide while another waits
  }
  /* The message is not a live region when it arrives: the user has moved on, and reads it when they come back.
     While they are in the field with the message showing, it is one (polite), so new words are read out. */
  function speak() {
    if (shown && el.contains(el.ownerDocument.activeElement)) message.setAttribute("aria-live", "polite");
    else message.removeAttribute("aria-live");
  }
  show(shown);   // settle what an earlier Field left: a control may have stopped taking part, or the hint moved

  /* Reward a fix at once: the message goes as soon as the mistake it names is gone, even if another has taken
     its place (that one waits until they leave, like any new mistake). Asked of the flag, not the words: the
     browser's own sentences change as the user types ("you are currently using 4 characters"). A custom error
     is the page's own rule, named for the whole field: while any control still has one, the mistake stands and
     the message says the current one's words (one custom error replaced by another, on any member). */
  function recheck() {
    if (!shown) return;
    const [c, flag] = named ?? [];
    if (flag === "customError") controls.some(m => m.willValidate && m.validity.customError) ? show(true) : show(false);
    else if (!(c?.willValidate && c.validity[flag])) show(false);
  }
  /* Listen on the field, not on each control, so a group is one field: moving between its members is not
     leaving it. `invalid` does not bubble, hence capture. */
  let later;
  on(el, "input", () => {
    dirty = true;
    recheck();
    clearTimeout(later); later = setTimeout(recheck);    // again once the page's own listeners for this input have run
  });
  signal.addEventListener("abort", () => clearTimeout(later));
  on(el, "focusout", e => {
    if (el.contains(e.relatedTarget)) return;            // moving between a group's members is not leaving it
    if (dirty) show(true);
    message.removeAttribute("aria-live");
  });
  on(el, "focusin", speak);
  on(el, "invalid", e => {                                // a submit was tried, or checkValidity() was called
    e.preventDefault();                                   // our message instead of the browser's bubble
    dirty = true;
    show(true);
    const first = form?.querySelector("input:invalid, textarea:invalid, select:invalid");
    if (first === e.target && !el.contains(document.activeElement)) first.focus();
  }, true);
  on(form, "reset", () => { dirty = false; show(false); });
  /* novalidate: judge on submit anyway. Capture, so this runs before the page's own submit listeners on the form;
     checkValidity() fires `invalid` on every wrong control, which the listener above turns into its message. */
  on(form, "submit", e => {
    if (!form.noValidate || e.submitter?.formNoValidate || form.checkValidity()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  /* A control that stops (or starts) taking part, disabled or made readonly, while the message shows: judge again,
     so the message, aria-invalid and the description follow the controls that still take part. */
  const stopped = new MutationObserver(records => {
    if (shown && records.some(r => r.target.contains(el) || el.contains(r.target))) show(true);
  });
  stopped.observe(el.ownerDocument, { subtree: true, attributeFilter: ["disabled", "readonly"] });
  signal.addEventListener("abort", () => stopped.disconnect());

  return {
    /** Judge the field now, as if the user had left it. */
    validate() { dirty = true; show(true); return !wrong(); },
    /** Forget the user's edits and hide the message. */
    reset() { dirty = false; show(false); },
    isValid: () => !wrong(),
    destroy,
  };
}
