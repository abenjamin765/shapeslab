---
name: Radio group
summary: One choice from a short list where each option needs more than a word: a person with a role, a plan with a price, a delivery with a date.
status: preview
---

# Radio group

Choose exactly one option from a short list. Each option is a whole row, so there is room for a lead (a person's initials, an icon), a name and a quieter line under it, and the whole row is the target. The chosen row is lit (Lucent) or pressed into the paper (Tactile), so the choice reads from across the screen.

It is native radios, so it needs no script: the arrow keys, the form's value and `required` are the browser's.

Use something else when:

- **Two to five short labels that switch a view**: the Filter (segmented).
- **More than about seven options**: the Select.

Plain one-word options are fine here: a row needs only its text and its input, `<label class="sh-radio-option"><span class="sh-radio-text">Saturday</span><input class="sh-radio" type="radio" name="day" value="sat"></label>`. For two or three choices that go into a form (Saturday or Sunday), a Radio group beats a Select, which hides them behind a press.
- **Any number of options at once**: Checkboxes.
- **An action rather than a value**: a Menu.

## Anatomy

```html
<fieldset class="sh-field" id="who">
  <legend>Assign to</legend>
  <div class="sh-radio-group">
    <label class="sh-radio-option">
      <span class="sh-radio-lead"><span class="sh-avatar" style="--tone: #ffd0a8" aria-hidden="true">AB</span></span>
      <span class="sh-radio-text">Aaron Benjamin <small class="sh-radio-hint">Design</small></span>
      <input class="sh-radio" type="radio" name="who" value="ab" required>
    </label>
    <label class="sh-radio-option">
      <span class="sh-radio-lead"><span class="sh-avatar" style="--tone: #a9cbff" aria-hidden="true">MO</span></span>
      <span class="sh-radio-text">Mira Okafor <small class="sh-radio-hint">Art direction</small></span>
      <input class="sh-radio" type="radio" name="who" value="mo">
    </label>
  </div>
  <div class="sh-field-message"><span>Choose who to assign this to</span></div>
</fieldset>
```

- **`fieldset.sh-field` and its `<legend>`** name the group and carry its hint and its message. This is the Field's own markup for a group (`components/field/README.md`); there is nothing extra to learn. Hide the legend with `.sh-sr-only` when a heading already names the group.
- **`.sh-radio-group`** lays the options out. The Field asks for a wrapper of your own around the members of a group, because a `<label>` straight inside `.sh-field` takes the field label's type.
- **`.sh-radio-option`** is the row: a `<label>` at least 3.25rem tall. Its parts are in DOM order, so the radio may come first or last.
- **`.sh-radio`** is the native input, redrawn.
- **`.sh-radio-lead`** (optional) is an Avatar (`.sh-avatar`, see `components/avatar/`), an icon or a tag key.
- **`.sh-radio-text`** holds the name and, in a `<small class="sh-radio-hint">`, an optional quieter line. The hint is inside the label, so a screen reader reads it with the name.
- **`.sh-radio-trail`** (optional) is a short value at the end of the row: a price, a date.

## Behaviour

No script and no API. It is a native radio group:

- **Tab** enters the group at the chosen radio (or the first, when none is chosen) and leaves it; the group is one Tab stop.
- **← → ↑ ↓** move to the next or previous option and choose it. They pass over a disabled option. At the ends the keys wrap in Chrome and Firefox and stop in Safari: that is the platform's own choice, and the Radio group leaves it alone.
- **Space** chooses the focused option. A press anywhere on a row chooses it.
- **Disabled:** put `disabled` on an option. It dims to `--sh-disabled`, answers no pointer and is skipped by the arrow keys. A disabled option that is also the chosen one dims its fill and keeps its words at full strength, because words dimmed twice are unreadable. Disabling the whole `<fieldset>` dims the group once, as the Field does. Say why in words beside the option ("On leave until January"): a disabled option is not in the Tab order, so a Tooltip can't explain it.
- **Required and messages:** `required` on one radio in a group makes the group required. The Field judges it when the user has left the group or tried to submit, and shows the message beneath (`data-value-missing` on `.sh-field-message` for a custom sentence). Call `createField(fieldset)` as for any Field.
- **Long names** wrap under themselves, and the radio and the lead stay centred on the row. In a right-to-left page the row mirrors, because its padding and order are logical.
- **A highlight gliding from the old row to the new one** is not part of this piece; the chosen row changes at once, and the dot arrives with the language's motion.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Chosen row | the lit glass fades in over 200 ms and the title firms to weight 600 | the key lands on its ledge: it falls 3 px into place on the bounce (k440 c26, 471 ms) | the row's light and a 3 px accent rule at its start fade in over 90 ms where they are, and the title firms to 600; nothing travels |
| The dot | condenses from a blur: scale from .45, a 4 px blur and the glow clearing on the spring (k340 c26 m1, 402 ms) | pops in on the bounce (k440 c26 m1, 471 ms, 8.4% overshoot) | the ring fills with the accent and the dark dot fades in, 90 ms; it does not grow |
| The old dot | goes at once | goes at once | goes at once |
| Pressed | the ring shrinks to .92 | the radio shrinks to .86 | the row lights a little more (`--tint-hover`); nothing shrinks |
| Spring | k340 c26 m1 · 402 ms · 4.4% overshoot | k440 c26 m1 · 471 ms · 8.4% overshoot | none: fades only |

## Accessibility

- The group is named by its `<legend>`; each option by its `<label>`, whose text includes the hint. The lead is decorative: give it `aria-hidden="true"`.
- The focus ring goes round the whole row (2px white in Lucent, 2.5px `--focus` in Tactile, 1px off the row), not round the small radio. Graphic's is 2px white, 2px off the row, so it stands clear of the chosen row's accent rule.
- The target is the whole row, at least 3.25rem (52 px) tall.
- Forced colours: the radio is the system's own, and the chosen row has a 3px `Highlight` edge, since its fill is lost. A disabled row is `GrayText`.
- Contrast, measured:
  - Lucent over the brightest art (`scripts/contrast.mjs radio bright … lucent --bright`): the hint on the chosen row `--ink` 4.60:1 at lowest (the name is the same ink, larger and heavier, on the same fill); a hint and a trailing value on an unchosen row `--ink-quiet` at least 5.20:1; the ring against the glass round it 4.53:1 at rest (it was .62 white and measured 2.73:1) and 4.64:1 chosen or under the pointer. On the demo's own art the hint on the chosen row is 12.39:1.
  - Tactile: the chosen row's white on the field colours of the Tally application, #2433e6 7.80:1, #6a2fd8 6.97:1, #b01f6e 6.43:1, #0f766e 5.47:1, #c2410c 5.18:1 at worst; the hint `#55555a` on paper 6.73:1 and on the row under the pointer (#e9e9e4) 6.09:1; the ring `#8c8c87` on paper 3.07:1 and on white 3.38:1, and darker under the pointer (`#757570`, 3.80:1 on #e9e9e4, where `#8c8c87` would be 2.77:1); the dot `--field` on its white well 7.80:1.
  - Graphic, measured on the rendered pixels at 2×: names #fff on the ground (#101010) 19.03:1 and on the chosen row's light (#282828) 14.74:1; hints and trailing values `--ink-quiet` 9.52:1 on the ground and 7.97:1 on the chosen row; in a Dialog's plate 8.93:1, and 7.16:1 on its chosen row. Non-text: the ring's 2px line (#7c7c7c) on the ground 4.56:1 and 4.48:1 on a plate (brighter under the pointer); the chosen radio's accent on the lit row 12.72:1, and its dark dot on the accent 16.29:1; the accent rule 16.42:1 on the ground; the white focus ring 19.03:1 on the ground. The radio stays round in Graphic, where everything else is square: the circle is what tells it from a checkbox. A disabled radio's ring breaks into dashes. Disabled words, as dimmed: 2.75:1.
  - Disabled (exempt from 1.4.3; the aim is 3:1), the words as dimmed: Lucent 2.27:1, Tactile 2.52:1. That is below the aim and is what the one shared `--sh-disabled` gives; say why in words beside the option.
- Not yet checked with a screen reader. Native radios announce their group, position and state in every engine, but that has not been confirmed here with VoiceOver.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the dot fades in place over 120 ms: no scale and no blur, and the Tactile key does not fall. The row's fill still changes. Graphic moves nothing in any case, so it is the same with reduced motion.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--exit` | how quickly a row's fill goes when another is chosen |
| `--sh-disabled` | how far a disabled option dims |
| `--field`, `--deep` | Tactile: the chosen row's fill and its ledge. Check white text against `--field` when you change it |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass inside the ring |
| `--accent`, `--on-accent`, `--tint`, `--line-strong` | Graphic: the chosen radio and its row's rule, the dot, the row's light, and the ring |
| `--focus` | the ring round a focused row. In Tactile it is `#111`, which is right on paper; a group sitting straight on the field wants `--focus-field` |

Put a radio group on a surface of its own: Lucent's hint and chosen row are measured on thick glass, and Tactile's on paper.

## Inside a Dialog

The Dialog gives every text input in it a text well's height and padding; it leaves checkboxes, radios and sliders alone, so a radio group in a Dialog keeps its size.

A Dialog opens with focus on its first focusable control, which for a radio group is the first radio, not the chosen one, and Space would then change the choice. Put `autofocus` on the chosen radio (set it from the same code that sets `checked`) and the Dialog opens with focus there, as the Tab key would enter the group. The demo's "Assign to…" dialog shows it, and the test measures it.

## Browser support

Native radios and `appearance: none`, `:has()`, `:focus-visible`, `::before` on an input, and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright.
