# Tally: gap log

The first application built from Shapes UI, in Tactile. Every entry is something an application needed that the kit
did not give. Kinds: **missing piece** (a new component), **missing variant** (an existing piece lacks a size, state
or slot), **composition failure** (two pieces that are fine alone clash together), **doc gap**.

"Uses" counts the places in Tally that needed it. Local work is in `app.css` / `app.js` (Tally only); `gaps.css` and `gaps.js` are gone, because
every piece they held is the kit's now.

## Now in the kit

Tally uses these from the kit; the local versions are deleted (`gaps.js` and `gaps.css` are gone):

- **List** (`components/list/`) replaces `gap-row`. A slip is a List row whose main control is a `<label>` for its
  checkbox, so pressing a slip anywhere still finishes it; details moved to the "···" menu. Titles stop at two lines
  (the kit's Tactile clamp), which fixes the three-line rows at 375. The projects column is a List of facts too.
- **`flip`, `arrive`, `leave`** in `components/motion.js` replace `gapFlip`; the Filter uses the same `flip`.
- **Toast with an action** (`toast(text, { action, onAction })`) replaces `createActionToaster` and `.gap-toast`.
- **Select** (`components/select/`) replaces `.gap-select`. Tally's two selects are always valid, so they are plain
  HTML in an `.sh-field` and need no `createSelect()`.
- **Badge** (`components/badge/`) replaces `gap-badge`. Each project's open count is an `.sh-badge` with a hidden
  " open"; `createBadge().set(n, { done: !n })` swaps the number with the kit's motion and turns it green at zero.
- **Setting row** (`components/setting/`) replaces `gap-setting` for "Remind me the day before" in New task. Inside a
  Dialog its label went grey, because the Dialog colours every `<label>` in it; the Setting row now gives its label
  `--ink` (fixed in the kit, with a test).
- **Radio group** (`components/radio/`) replaces `gap-choice`. Assign's five people are `.sh-radio-option` rows in a
  `fieldset.sh-field`, with an avatar lead and the role as the hint. The Dialog no longer reaches the radios, so the
  local size reset is gone.
- **Tag** (`components/badge/`, the Badge family) replaces `gap-tag` and `.proj-key`. A project is
  `<span class="sh-tag" style="--tone:…">`; the standalone key in the projects list is `.sh-tag-key`. Straight on the
  field the key takes the kit's optional `--tag-ring`.
- **Avatar** (`components/avatar/`) replaces `gap-avatar`. A person is `<span class="sh-avatar" style="--tone:…">`: the slips
  (named by the Tooltip), the detail's Who row and the Assign dialog's radio leads. Tactile draws Tally's own look (the lip
  and the fine edge), so nothing changed on the page; Tally keeps its 1.75rem size with `--avatar` on the root, and the slip
  on a phone still sets `--avatar: 1.625rem`.
- **Icon button** (`components/button/`) had nothing local to replace: the slip's "···" is the Menu's button in the
  List's quiet action, and the island menu and the Drawer's close are their own kit parts.
- Kit fixes on main, local workarounds removed: the Dialog's input rule no longer reaches the Switch; the backdrops
  follow `--deep`; the Tabs' panel defaults are `:where()`, so `.pile-head` needs no extra specificity.

Nothing is local (`gap-`) any more.
The side column no longer uses the Accordion: four bevelled cards competed with the
sheet, so the projects are now a quiet List of facts straight on the field.

## Headline (as first logged)

Pieces I would add to the kit, ranked by how much an application leans on them:

1. **List row** (`gap-row`). Every task on every day is one: 26 rows plus duplicates and new tasks. The kit has tiles and
   cards for sites, but nothing for the commonest object in software: a row with a leading control, a title, a line
   of meta and trailing actions, with a pressed and a done state.
2. **Toast with an action** (`createActionToaster`). Undo after move and delete. The kit's Toast is aria-hidden and
   has no controls on purpose, so it cannot carry Undo. Every application that deletes things needs this.
3. **A list-reorder motion helper** (`gapFlip`). The Filter already does FLIP privately; `motion.js` should export it.
   Without it, a list that changes jumps. That is most lists in an application.
4. **Avatar** (`gap-avatar`; now the kit's Avatar, done). Initials on a tone. 26 rows, the Who filter, the Assign dialog, the detail and the
   projects.
5. **Select** (`gap-select`). Field takes only input and textarea. Every form that chooses from a known list needs it.
6. **Radio choice list** (`gap-choice`; now the kit's Radio group, done). One choice from a few rich options (a person, with a name and a role). The
   segmented control is too small for this and the Menu cannot hold a submenu.

Smaller, and could be variants rather than pieces: **badge** (`gap-badge`), **tag with a colour key** (`gap-tag`; now the kit's Tag, done),
**setting row** (`gap-setting`).

The composition failures that matter most:

- **Dialog styles every `<input>` in it as a text well**, which breaks the Switch and radios inside it.
- **Dialog and Drawer backdrops are fixed to Tactile's default blue**, so they ignore a recoloured `--field`.
- **There is no application layout.** The page layer is shaped for a site with a hero. Tally's shell (a sheet and a
  side column, collapsing to one column and a Drawer) is all app CSS.

## Missing pieces

| What and where | Local work | Uses |
|---|---|---|
| **List row.** Every slip: checkbox, title button, meta line (project, estimate), owner avatar, "···" menu. Needs a pressed state and a done state that sits flat in the paper. | `gaps.css` `.gap-row`, `.gap-row-body`, `.gap-row-title`, `.gap-row-meta`, `[data-pressed]`, `[data-done]` | 26+ rows |
| **List motion.** When a slip finishes it moves to the done pile and the others close up; when one is moved, deleted, duplicated or added, the list changes. `motion.js` has `glide`, `reveal`, `conceal` but no FLIP; the Filter has one inside it that is not exported. | `gaps.js` `gapFlip(items, change)` | every list change (finish, reopen, move, delete, undo, duplicate, add, filter) |
| **Toast with an action.** "Moved to Friday · Undo", "Deleted … · Undo". Needs to stay longer, pause on hover and focus, be reachable from the keyboard (⌘Z / Ctrl+Z) and announce the shortcut. | `gaps.js` `createActionToaster`, `gaps.css` `.gap-toast`, `.gap-toast-action` (wears `.sh-toast` for the look) | 2 with Undo, 3 plain (duplicate, assign, add) |
| **Avatar.** A person's initials on their own tone, in rows, in the Who filter's tooltips' triggers, in the Assign list, in the detail and on each project. | `gaps.css` `.gap-avatar` (`--tone`, `--avatar`). **Done: the kit's Avatar (`.sh-avatar`).** | ~35 |
| **Select.** Project and Who in New task. | `gaps.css` `.gap-select`, drawn as the Field's well, inside an `.sh-field` | 2 |
| **Radio choice list.** "Assign to…" picks one of five people, each with a name and a role. **Done: the kit's Radio group (`components/radio/`).** | none | 1 dialog, 5 options |
| **Badge.** Each project's open count; turns green at zero. | `gaps.css` `.gap-badge` (`data-tone="field"`, `data-count="0"`). **Now the kit's Badge.** | 4 |
| **Tag with a colour key.** The project on every slip and in the detail. | none. **Done: the kit's Tag (`.sh-tag`, `.sh-tag-key`).** | 26+ |
| **Progress.** How much of a day is done. I made it Tally's own signature (hand-drawn tally marks, inked as slips finish, ghosts for the rest) rather than a kit bar, but an application without a strong idea would have nothing. | `app.js` `strokes()`, `app.css` `.marks` | 5 |
| **Application layout.** A main column and a side column, collapsing to one column, with the side moving into a Drawer on a phone. `.sh-main` brings 9rem of top padding for a hero; `.sh-grid` is for tiles. | `app.css` `.tally` grid areas; `app.js` moves the Accordion between the side and the Drawer on a `matchMedia` change | 1 shell |

## Missing variants

| What and where | Local work | Uses |
|---|---|---|
| **Setting row for a Switch.** The Switch README says "label first, switch at the end of the row" but gives no row. | `gaps.css` `.gap-setting`. **Now the kit's Setting row.** | 1 |
| **Menu: submenu or chained choice.** "Assign to…" wants a list of people next to the menu; the Menu has no submenu, so it opens a Dialog instead (one more step). | Dialog `#assign` with the kit's Radio group | 1 |
| **Menu item disabled state is unstyled.** "Move to tomorrow" is disabled on Friday; the Menu skips it for focus (good) but it looks the same as the others. | none; left as is | 5 rows on Friday |
| **Island: a text slot and an icon action.** The week ("8–12 December") is plain text in the bar; the Island's narrow rule hides only `<a>`, so the text stays and crowds the bar on a phone. The only icon button it offers is the hamburger `.sh-island-menu`, which I used to open the Projects Drawer (labelled "Projects" by its tooltip, but the icon still says "menu"). | `app.css` `.island-week` hidden under 40rem | 1 |
| **Dialog size.** 24rem is right for a question, tight for a five-control form. | `app.css` `.new-task { width: min(28rem, …) }` | 1 |
| **Tabs with two-line labels.** Day and date stack on a phone; the tab's fixed 2.75rem height only just holds them. | `app.css` `.sheet [role=tab]` under 40rem | 5 |
| **Filter with more than five options.** Everyone plus five people is six; the README caps it at five. It works with initials, but at 375 the options need their padding cut to fit. | `app.css` `.who [role=radio]` | 1 |
| **Field with a select.** `createField` looks only for input and textarea, so a select in an `.sh-field` gets the label and nothing else. | `.gap-select` inside `.sh-field`, no `createField` | 2 |

## Composition failures

| What clashed | Local work | Uses |
|---|---|---|
| **Dialog × Switch, Dialog × radio.** `.sh-dialog :where(input)` gives every input in a dialog a text well's height (2.75rem), padding and white fill. The Switch's off slot turns white and the switch grows to 44px tall; radios become ovals because the padding widens them. The rule should be limited to text-like inputs. | `app.css` `.sh-dialog .sh-switch` puts size and slot back (the radio reset is gone: the Dialog's rule no longer reaches radios, and the Radio group is tested inside a Dialog) | 2 dialogs |
| **Dialog and Drawer backdrop × a recoloured field.** Both backdrops are `rgb(14 20 96 / .72)`, Tactile's default blue, not `--deep`. On Wednesday's orange room the dim behind a dialog is blue. | `app.css` backdrops from `color-mix(… var(--deep) 74%, transparent)` | 4 dialogs and drawers |
| **Tabs panel × content.** The Tabs skin sets `[role=tabpanel] > * + * { margin-top }` and styles every `h3` in a panel (18px, margins). A sheet with its own lists and headings has to beat both with higher specificity. | `app.css` `.sheet .slips`, `.sheet h3.pile-head` | 5 panels |
| **Filter × Tabs, colour.** The Filter's selection is a red key (`--press`), the Tabs' a field-coloured key (`--field`). Side by side they are two different "selected" colours, and the red one is the same as New task. On the orange and berry days the red key sits uneasily on the field. **Fixed in the kit (2026-12-11):** the Filter's selection is now the same field-coloured well as the Tabs'. | none needed | was always |
| **Menu × a row that leaves.** After a menu action, the Menu closes without returning focus (`close(false)`), and the README says to put focus back on the "···". When the action removes the row (move, delete, assign out of the filter), there is nowhere to put it. The application has to find the neighbour. | `app.js` `neighbour()`, `land()` | 4 actions |
| **Dialog focus return × a removed opener.** Delete opens from the row's "···"; when the row is gone, the Dialog's focus return silently does nothing (`isConnected` check), and focus falls to `<body>`. | `app.js` focuses the neighbouring row | 2 |
| **Checkbox × a pressable row.** The Checkbox gives under the finger only when it is pressed itself. When the whole slip is pressed, the slip goes down but the box does not give. | none | 26 |
| **Toast × the sheet.** The toast sits 1.5rem from the bottom, over the foot of the sheet on a short window. Fine for a few seconds; not for one that waits for Undo. | now: the kit's `--toast-bottom`, and `.tally` leaves that much room at its foot | 2 |
| **Page reset × application classes.** The `sh-` reset does not reach `gap-` classes, so each gap piece resets its own margins, buttons and box sizing. Writing a component outside the prefix costs this boilerplate. | `gaps.css`, every piece | 8 pieces |

## Doc gaps

- **No application page.** `components/page/README.md` starts every page from a hero, sections and tiles. There is no
  starter for an app shell, and the Island README describes navigation for a site (links, a contact card), not an
  app's title bar with a primary action.
- **Tabs panels outside the card** are not mentioned. I kept them inside so the sheet is the Tabs card, which works,
  but the README does not say whether panels must live in `.sh-tabs`.
- **Focus after a destructive action.** No piece says where focus goes when the thing you acted on disappears.
- **Recolouring the field at runtime** (`--field`, `--deep` on `<html>`) works for most pieces, but nothing says which
  pieces read it and which have it baked in (the backdrops).
- **WebKit and Tab.** WebKit skips buttons on Tab unless macOS "Keyboard navigation" is on. Tests that Tab to a
  button pass in Chromium and Firefox and fail in WebKit; worth one line in COMPONENTS.md.

## The other language: Tally with `collections/lucent.css`, main screen

Screenshot: `shots/tally-main-1280-lucent.png`. Not fixed, by design. The three worst failures:

1. **The words on the sheet disappear.** The day's name, the date line and the pile heading are `#111`, written in
   `app.css` for paper. On Lucent's dark glass they are black on near-black. The kit has no shared text tokens
   (an ink, a quiet ink) that both languages define, so any app text not inside a component is written for one
   language only.
2. **Every gap piece is paper.** The rows are white slips with a grey ledge on dark glass; the Lucent Checkbox inside
   them is a pale glass square on white and nearly invisible. Avatars, badges and tags are Tactile only. A kit
   piece would ship both skins; these were written for one.
3. **The idea is gone.** The room colour (`--field` per day) means nothing in Lucent, whose ground is the aurora, so
   changing the day changes nothing but the tally's ink (still `--field` blue). The Island's week reads `#55555a` on
   glass. The app's one idea does not translate, which is the point the strategy makes: the languages are not themes.

## Shapes tools

- **No runner for an application.** `scripts/test.mjs` runs only `components/*/test.mjs` against demos;
  `scripts/shoot.mjs` only shoots demos; `scripts/contrast.mjs` takes a component and a state. I added
  `scripts/test-app.mjs` (an app's `test.mjs` in three engines, failing on any console error or failed request) and
  `scripts/app-shots.mjs` (scenes from `apps/<app>/scenes.mjs` at 2×, optionally with reduced motion or the other
  stylesheet). Contrast for Tactile is solid colours, so I measured with Color Lab directly.
- **Color Lab** `--usage non-text` works. I logged it as broken by mistake: my zsh helper
  `m(){ node $CL measure --fg "$1" --bg "$2" ${3:+--usage $3}; }` passed `--usage non-text` as one argument (zsh does not
  split an unquoted expansion), and Color Lab rightly said "Unknown option '--usage non-text' is not a flag of this
  command". Run as two arguments it measures (`#8c8c87` on `#f4f4f1`: 3.0657, meets 3).
- Playwright's Chromium does not start inside this session's sandbox (it cannot create its profile socket); every
  browser run was made outside it.

## Contrast measured (Shapes Color Lab)

| Pair | Ratio |
|---|---|
| Paper text (`#f4f4f1`) on the five fields (side labels, the projects list and its meta) | teal 4.97, violet 6.33, orange 4.70, cobalt 7.08, berry 5.83 |
| White on the five fields (selected tab, chosen Assign row) | teal 5.47, violet 6.97, orange 5.18, cobalt 7.80, berry 6.43 |
| Row meta `#55555a` on the slip `#fdfdfb` | 7.28 |
| Done row text `#55555a` on `#ebebe5` | 6.19 |
| `#111` on the avatar tones | 11.09 (coral) to 13.08 (yellow) |
| Badge `#111` on `#e6e6e1`; zero badge white on `#00884a` | 15.08; 4.54 |
| Assign hover row `#55555a` on `#e9e9e4` | 6.09 |

The chosen Assign row's role line was 90% white (4.15 on orange) and is now white. The unselected tab dates were at
78% opacity (about 4.0) and are now full `#55555a`.
