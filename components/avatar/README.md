---
name: Avatar
summary: A person's initials on their own colour, alone or overlapping in a stack.
status: preview
---

# Avatar

A person (or a team) in a small space: who a task is assigned to, who wrote a comment, who is in a call. The initials sit on the person's own colour, so each person is recognisable before their name is read. A photo, when there is one, lies over the initials. It is markup and CSS: no script, and nothing moves.

Use something else when:

- **It is not a person or a team** (a project, a file, a category): a Tag key (the Badge family), or a List thumbnail.
- **It is a count or a status**: the Badge.
- **You are choosing a person**: put avatars inside a Radio group option's lead or a Menu item. The avatar is not a control and takes no focus.

## Anatomy

```html
<!-- one person, named by the avatar itself -->
<span class="sh-avatar" style="--tone: #ffd0a8" role="img" aria-label="Aaron Benjamin">AB</span>

<!-- with a photo over the initials (and the one line that keeps the initials if the photo fails) -->
<span class="sh-avatar" style="--tone: #ffd0a8" role="img" aria-label="Aaron Benjamin">AB<img src="aaron.jpg" alt="" onerror="this.hidden = true"></span>

<!-- a size: data-size="s" is 1.5rem, "l" is 3rem; the default is 2rem -->
<span class="sh-avatar" data-size="l" style="--tone: #a9cbff" role="img" aria-label="Bo Okafor">BO</span>

<!-- a stack: the first is on top; "+3" is an avatar you write yourself -->
<ul class="sh-avatar-stack" role="img" aria-label="In this call: Aaron, Bo, Priya and 3 more">
  <li class="sh-avatar" style="--tone: #ffd0a8" aria-hidden="true">AB</li>
  <li class="sh-avatar" style="--tone: #a9cbff" aria-hidden="true">BO</li>
  <li class="sh-avatar" style="--tone: #b9f0c8" aria-hidden="true">PS</li>
  <li class="sh-avatar sh-avatar-more" aria-hidden="true">+3</li>
</ul>

<!-- beside the name, so the avatar is decorative: in a List row's lead -->
<li class="sh-list-row">
  <span class="sh-list-lead"><span class="sh-avatar" style="--tone: #d3c1ff" aria-hidden="true">TA</span></span>
  <span class="sh-list-main"><span class="sh-list-title">Teo Alvarez</span><span class="sh-list-meta">Developer</span></span>
</li>
```

- **`.sh-avatar`** is a round box, `--avatar` wide (2rem by default), with its initials centred in it. `data-size="s"` is 1.5rem and `"l"` is 3rem. Set `--avatar` on the avatar or on any ancestor (a Tally slip sets `--avatar: 1.625rem` on its row on a phone) for another size; the initials are 41% of it.
- **`--tone`** is the person's colour. Pick pale tones: the initials are `#111`. With no `--tone` the disc is a pale grey. The same person should always have the same tone (store it with the person, or derive it from their id).
- **Initials** are the text. Write one to three letters in capitals; the avatar does not shorten a name for you.
- **The photo** is an `<img alt="">` inside, covering the disc. The initials are already drawn under it, so a slow photo shows initials, not an empty disc. The glass rim (Lucent) and the paper lip (Tactile) are drawn over the photo, so the two kinds of avatar are one family.
- **`.sh-avatar-stack`** is a `<ul>` of avatars (`<li class="sh-avatar">`). Each covers 28% of the one before (`--overlap`, .28), and has a bite taken out of it where the one before sits, `--avatar-gap` (2px) wider than that avatar. The first is on top. `data-size` on the stack sizes them all.
- **`.sh-avatar-more`** is the "+3": an avatar whose text you write. The kit does not count.
- The stack is for a few people: write the first four or five and then a "+N".

## Behaviour

None. There is no script and no event.

A photo that fails to load must leave the initials showing, and Chromium and WebKit draw a broken-image icon for an `<img alt="">` that failed (Firefox draws nothing). The `onerror="this.hidden = true"` on the `<img>` hides it; the kit's CSS honours `hidden`. If your page forbids inline handlers, do the same once for every avatar:

```js
addEventListener("error", e => e.target.matches?.(".sh-avatar > img") && (e.target.hidden = true), true);
```

(Run it before the photos are requested, or also hide the ones that have already failed: `img.complete && !img.naturalWidth`.)

The stack's order needs no script and no `z-index`. Each later avatar is masked where the one before it sits, so the first is on top in any engine, and in a right-to-left page the stack runs from the right with the first still on top. The test reads the pixels to prove it.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Idea | a bead of the person's colour in the glass: a glass rim and a soft light across the top | a paper disc with a lip of light on its top edge and a fine dark edge | a flat square of the person's colour, nothing drawn over it; a photo fills it edge to edge |
| Initials | `#111`, weight 600 | `#111`, weight 800 | `#111`, weight 600 |
| "+N" | a darker glass disc, `--ink` | a disc of grey paper one shade down, `--ink` | an empty square ruled in `--line-strong`, `--ink` |
| Between avatars in a stack | the cut-out shows the glass | the cut-out shows the paper | each later square is cut straight down: a 2px slot of whatever is behind |
| Motion | none | none | none |

An avatar has nothing to say with motion, so it has none. A stack whose avatars join or leave is not covered.

## Accessibility

- **Name it, or hide it.** Beside the person's name the avatar is decoration: `aria-hidden="true"`. Where it is the only place the name appears, it is `role="img"` with `aria-label` the person's name. Tally's slip names it with a Tooltip: `aria-labelledby` the tooltip's id (`apps/tally/app.js`).
- A stack is one image: `role="img"` and one `aria-label` that says who and how many more, on the list, and every avatar inside is `aria-hidden`. (A bare `<ul>` with hidden children would be read as an empty list, which is why the list takes `role="img"`.)
- The photo is `alt=""`: the name is on the avatar, not on the photo.
- An avatar takes no focus and has no state. If the person must be pressable (open their profile), wrap the avatar in a `<button>` or `<a>` with its own label.
- Contrast, measured with Shapes Color Lab (`#111` on each tone the demo and Tally use): `#ffd0a8` 13.34:1, `#a9cbff` 11.40:1, `#b9f0c8` 14.71:1, `#ffb4a6` 11.09:1, `#d3c1ff` 11.55:1, `#ffd23f` 13.08:1, `#8de0c2` 12.21:1, and the no-tone greys `#e4e4ec` 14.93:1 (Lucent) and `#e6e6e1` 15.08:1 (Tactile). Lucent draws a soft light over the top of the disc, which lightens the ink a little where they overlap; with the ink taken as `#222` the lowest is 9.34:1 (`#ffb4a6`). **Measure a new tone**: a tone darker than about `#888` fails `#111` at 4.5:1.
- The "+N" disc: Lucent `--ink` (`#fff`) on the dark glass, 14.97:1 at lowest on the rendered disc over the brightest art (a6) in the demo's glass panel (straight on bare art the disc is 72% dark over the art, so it is lighter there: about 7:1 over cream, estimated and not measured); Tactile `#111` on `#d6d6d0` 12.94:1.
- Contrast, Graphic, measured on the rendered pixels: the initials are `#111` on the tone, as above (11.40:1 on `#a9cbff`), with nothing drawn over them; the "+N" `--ink` (#fff) on the ground (#101010) 19.03:1, and its line (#7c7c7c) 4.56:1 on the ground.
- Forced colours: the disc is a 1px `CanvasText` edge on `Canvas`, the initials are `CanvasText`, and the sheen and lip are dropped; a photo stays.
- Not yet checked with a screen reader. `role="img"` with `aria-label` is read as the person's name by every engine, but that has not been confirmed here with VoiceOver.

## Reduced motion

Nothing moves, so nothing changes.

## Customise

| Token | What it changes |
|---|---|
| `--avatar` | the diameter (2rem); the initials follow at 41% (36% in a stack) |
| `--tone` | the person's colour |
| `--avatar-gap`, `--overlap` (on `.sh-avatar-stack`) | the gap between stacked avatars (2px), and how much of the one before each avatar covers (.28: 28% of the one before) |

## Browser support

Needs CSS `mask` with a radial gradient, `:dir()`, `calc()` with custom properties, and `inline-grid`, which current Chrome, Edge, Safari and Firefox all have. The stack's order does not depend on `sibling-index()` or `z-index`. Checked with the Chromium, WebKit and Firefox engines in Playwright, in both languages and in a right-to-left page.
