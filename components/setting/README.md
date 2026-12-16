---
name: Setting row
summary: One setting on one row: its label and an optional hint, with its control at the end, grouped with hairlines.
status: stable
---

# Setting row

One setting on one row: a label, an optional hint under it, and the control at the end of the row. Rows sit in a group, divided by hairlines, the way every settings screen and preferences sheet is laid out. Use it for a screen or a dialog of options that take effect at once (a Switch), a choice from a few values (a select), a row that opens a deeper page (a value with a chevron), or an action about the setting (a button).

Don't use it for a form someone fills in and sends (use Fields), or for a list of things (tasks, songs, files) that you act on.

## Anatomy

```html
<h2 id="playback">Playback</h2>
<div class="sh-settings" role="group" aria-labelledby="playback">
  <div class="sh-setting">
    <label class="sh-setting-label" for="tint">Tint the room with the artwork</label>
    <span class="sh-setting-hint" id="tint-hint">The cover of what’s playing lights everything behind it.</span>
    <input class="sh-switch" id="tint" type="checkbox" role="switch" checked aria-describedby="tint-hint">
  </div>
  <div class="sh-setting">
    <label class="sh-setting-label" for="quality">Streaming quality</label>
    <select id="quality"><option>Automatic</option><option>High</option><option>Lossless</option></select>
  </div>
  <a class="sh-setting" href="#moods">
    <span class="sh-setting-label">Moods at the top</span>
    <span class="sh-setting-value">4 of 6<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg></span>
  </a>
  <div class="sh-setting">
    <span class="sh-setting-label" id="history">Listening history</span>
    <span class="sh-setting-hint" id="history-hint">312 songs over the last month.</span>
    <button class="sh-button" data-variant="secondary" type="button" aria-describedby="history history-hint">Clear</button>
  </div>
</div>
```

- `.sh-settings` is the group: rows with a hairline between each. It has no background of its own, because it sits inside a surface: a Dialog, a Tabs panel, a Drawer, an `.sh-card`. On the bare ground, add `.sh-surface` to it, and it takes the language's material and pads itself.
- Give the group a heading and point `aria-labelledby` at it when there is more than one group.
- `.sh-setting` is one row. Its first part is `.sh-setting-label`, then an optional `.sh-setting-hint`, then the control. The control sits at the end, centred against the label and hint together.
- **The label is the control's label.** Write it as `<label class="sh-setting-label" for="…">`; it stretches over the whole row, so a click anywhere on the row (the hint too) operates the control, as clicking a label does. The control stays above it and works as usual.
- **The hint describes, it does not name.** Give it an `id` and point the control's `aria-describedby` at it, so a screen reader says "Tint the room with the artwork, switch, on. The cover of what’s playing…". Don't put the hint inside the `<label>`, or it becomes part of the name.
- **The control** can be:
  - a Switch (`.sh-switch`), for a setting that takes effect at once;
  - a `<select>`. A bare `<select>` (no class) is drawn as the row's value with a chevron, and opens the platform's own picker. A Select from the kit keeps its own look;
  - a Button or an icon button, for an action. Its label is then a `<span class="sh-setting-label">` and the button keeps its own words ("Clear"); point the button's `aria-describedby` at the label and hint so it is heard in context. A label `for` a button would rename it and make the whole row press it, which you don't want for "Clear history";
  - a Checkbox, when the change only applies after a Save.
- **A row that opens something** is itself the link or button: `<a class="sh-setting">` or `<button class="sh-setting" type="button">`, with a `.sh-setting-label` and a `.sh-setting-value` holding the current value and the chevron. The whole row is the target.
- A disabled control (`disabled`) dims the row's words to 45%, and its label stops responding. So does `disabled` on a `<button class="sh-setting">`. A disabled option inside a select does not.
- The label keeps at least 40% of the row. A value or a select that is longer than the rest is cut with an ellipsis, so write values short ("4 of 6", not a sentence).
- The quiet colour of hints and values comes from the skin. Your own text beside a group can use `--ink` and `--ink-quiet`.

## Behaviour

There is no script. Everything is native: the label and the control are joined by `for`, the Switch toggles on click, Space and its label, the select opens its picker, a link row follows its `href`.

```js
document.querySelector("#tint").addEventListener("change", e => room.tint(e.target.checked));
```

- Rows are as tall as they need to be: at least 3.25rem in Lucent and 3.5rem in Tactile, and taller when the label or hint wraps.
- The row reaches `--pad` past the group on each side (0.75rem in Lucent, 0.875rem in Tactile), so the pressed wash of a link row has room around its words, while the words line up with the text around the group.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | rows of light on the glass they sit in | rows printed on the paper; a row you can open is a strip of it that goes down | words set plainly, split by hairlines; nothing moves but light |
| Hairline | 0.5px of white light at 16% | a 2px rule, #e2e2dc | a 1px rule, `--line` (white 18%) |
| Pointing at a link row | a wash of light (white 8%) in 200ms, and the hairlines either side step aside | the strip greys to #ebebe6 in 120ms | the row lights (`--tint`, white 10%) in 90ms, and the hairlines either side step aside |
| Pressing a link row | the wash brightens to 13% and the chevron nudges 2px towards where it leads | the strip goes down 1px into the paper with a 2px shadow at its top edge, in 80ms | the light brightens to 19%; nothing moves |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot (the Switch and Button inside it) | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot (the Switch and Button inside it) |

## Accessibility

- Every control keeps its native role and keys; the row adds no role. A group with a heading is a `role="group"` named by that heading.
- The label names the control and the hint describes it (`aria-describedby`), so the name stays short and the hint is still heard.
- The whole row is a click target for the control, which helps a pointer and a finger; the keyboard reaches the control itself.
- A link row is one link: its label and value are read together ("Moods at the top, 4 of 6, link").
- Focus: the control shows its own ring. A link row draws the ring inside its edge, 2px white in Lucent (at least 5.75:1 against thick glass over the brightest art) and 2.5px #111 in Tactile (17.14:1 on paper).
- Contrast, measured:
  - Lucent, sampled on thick glass over the brightest art (a6) with `scripts/contrast.mjs setting bright`: label #fff at least 5.75:1; hint and value at `--ink-quiet` (84% white) at least 4.77:1 (and 10.03:1 or more on the kit's dark ground). The old 72% measured 3.99:1 here, which is why the shared token is 84%.
  - Tactile: label #111 on paper 17.14:1; hint and value #55555a on paper 6.73:1, on a hovered link row (#ebebe6) 6.20:1.
  - Graphic, measured on the rendered pixels at 2× (the demo sits on the ground, #101010): label and the select's value #fff 19.03:1; hint and value `--ink-quiet` 9.52:1, 7.97:1 on a lit link row and 6.28:1 on a pressed one; the link's chevron 9.52:1 and the select's 19.03:1; the white focus ring 19.03:1, inside a link row's edge. A disabled row's words, dimmed: label 4.53:1, hint 2.81:1. The hairline between rows is a divider, not a control's bound.
- Forced colours: the hairlines are drawn in the system's grey text colour, a hovered link row is outlined, and a bare select is the system's own.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the chevron does not nudge and a Tactile row does not go down; the wash and the grey still fade in over 120ms. Graphic moves nothing in any case. The Switch inside follows its own reduced-motion rules.

## Customise

| Token | What it changes |
|---|---|
| `--pad` (on `.sh-setting`) | how far a row reaches past its group on each side, and where the hairline starts |
| `--ink`, `--ink-quiet` | the words of the label; your own quiet text beside a group |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of an `.sh-settings.sh-surface` |
| `--paper` | Tactile: the paper of an `.sh-settings.sh-surface` |
| `--line`, `--tint`, `--tint-hover` | Graphic: the hairline, and a link row's light pointed at and pressed |

## Browser support

Needs CSS grid and `:has()` (to centre the control on a label with a hint), which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright. Without `:has()` the control still sits at the end of the row, aligned to the label.
