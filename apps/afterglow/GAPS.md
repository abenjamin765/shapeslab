# Afterglow · gap log

The first application built with Shapes UI, in Lucent. A listening room for Larkspur Tapes: the cover of what is
playing, blurred and dimmed, is the light in the room, and every control is glass over it.

Kit pieces used: Page (ground, tile, grid, art, facts, actions), Island, Drawer (twice), Filter, Lightbox, Menu,
Toast, Tooltip (eight), Dialog (twice), Field, Button (five; two show their work), Icon button (fourteen kinds of place),
Switch (five), Setting row (five rows), Badge, Checkbox (with the mixed state), Tabs, List (three lists), Toast with an
action (Undo). The page loads `dist/lucent.css`, one request instead of about forty; to see it in Tactile, point the
`#collection` link at `dist/tactile.css`.
Not used: **Accordion** (the album's credits are four short facts, and `.sh-facts` says that better than sections
that open) and **Confetti** (nothing in a listening room deserves a burst; creating a playlist is not a celebration).

Local pieces are in `gaps.css` / `gaps.js` with the prefix `gap-`. App layout is in `app.css`.

## Now in the kit (2026-12-11)

Seven of the ranked additions are kit pieces now, and Afterglow uses them; the local versions are deleted.

| Was local | Now | Where Afterglow uses it |
|---|---|---|
| `.gap-icon-button` | **Icon button**: `.sh-button.sh-icon-button`, a Button variant (plain, on a surface, over a picture, primary; s, m, l) | play/pause, next, previous (bar and card), Up Next, remove from queue, the "···" on every song, the phone's menu button, both Drawer close buttons. 14 kinds of place |
| `.gap-settings` | **Setting row**: `.sh-settings` > `.sh-setting` | the four Settings rows, "Shared with the label" in New playlist |
| `.gap-badge` | **Badge**: `.sh-badge` | "Shared" on a playlist |
| `.gap-list`, `.gap-row`, `removeRow()`, `arriveRow()` | **List**: `.sh-list` > `.sh-list-row`, `createList().remove()`, `arrive()` from `motion.js` | the album's songs, Up Next (now playing and next), the "Add to playlist" choice. The "···" on a song is the List's `.sh-list-action` |
| `.gap-progress` | **Progress**: `<progress class="sh-progress" data-size="s" data-continuous>`, `createProgress().set()` | the mini player's line under the song (decorative: the scrubber in the card says the same, so it is `aria-hidden`) |
| `.gap-slider`, `createSlider()` | **Slider**: `<input class="sh-slider" type="range">`, `createSlider(input, { format })` | the scrubber (`data-continuous`: it follows the song's clock, so it never glides) and the volume (keys and clicks glide on the spring) |
| `.gap-toast`, `createActionToast()`, the app's own ⌘Z handler | **Toast** with an action: `toast(message, { action: "Undo", onAction })` | removing from Up Next, removing a song from the library. It sits above the player through `--toast-bottom` |

Also gone: the click-capture workaround for the Tooltip's Esc bug (fixed in the kit; `test.mjs` now opens Up Next by
pointer while its tooltip shows and checks Esc still works, and opens the phone's places from the menu button and
closes them with Esc).

Still private, by the brief: the Island card's `.sh-island-close` (island.js binds it by class) and the Lightbox's
`.sh-lightbox-close` (lightbox.js binds it by class). The kit's other three private ones (`.sh-drawer-close`,
`.sh-menu-button`, `.sh-island-menu`) bind nothing, so Afterglow uses the icon button in their place already.

Still local, and why: the rail, the empty state and glass by class. All three are on the
strategy's "left in the applications until someone asks" list.

Fixed in the application this round: on a phone the album's cover now stands clear of the close button; 36px and
44px thumbnails are drawn without the cover's lettering and film grain (`thumb()` in `covers.js`); the volume does
something you can see (the speaker's waves, and the playing album's mark in the library flattens as it goes down
and lies flat when muted; "Muted" is read out at zero).

Found while moving to the List and the Toast:

- **Trailing meta stood on the row's edge.** A List row's end padding (4px in Lucent) is sized for a trailing action;
  a row that ends in its time, like Up Next's now playing, had the time 4px from the edge. Fixed in the List (a bare
  `.sh-list-trail` at the end gets .5rem more room), with a check in `components/list/test.mjs`. The List demo's
  "Quiet hours" times move 8px in.
- **`remove()` hands focus to the next row's main control.** Up Next wants the next row's remove button, so pressing
  Enter again removes the next song. The app moves focus there itself before calling `remove()` (the List then leaves
  focus alone). A kit option to keep focus on the same control would cover it; not added.
- **A lead's icon is not sized.** The album's playing mark is an svg in the lead; the List sizes images and
  thumbnails, not icons, so the app sizes it (1rem).
- **⌘Z works only while the notice shows.** The local version undid the last removal at any time; the kit's Toast
  answers ⌘Z only while it is on screen. That is the kit's rule and the app follows it.

Found while building the three pieces:

- **`--ink-quiet` fails over bright art.** 72% white on thick glass over the brightest demo art measures 3.99:1. The
  Setting row's hints and values use 84% white in Lucent (4.77:1 there). The token is documented as measured on the
  dark ground; it should be raised, or a second, safe quiet ink added. Not fixed (a kit token).
- **A light bead washes white figures out.** The first Lucent badge, white text on a pane of white light, measured
  2.64:1 over bright art; the neutral badge is a dark bead now (5.08:1).

## What I would add to the kit, ranked

| # | Piece | Kind | Where it came up | Local | Uses |
|---|---|---|---|---|---|
| 1 | **List row** *(in the kit)*: a row with a lead (number, thumbnail), a title and subtitle, meta, trailing actions, a main button stretched over it (the tile's pattern), `aria-current`, hairlines, leave and arrive motion | missing piece | the album's songs, Up Next, the "Add to playlist" choice | `.gap-list`, `.gap-row`, `removeRow()`, `arriveRow()` | 3 lists, ~40 rows. The thing an application repeats most |
| 2 | **Icon button** *(in the kit)*: a round button holding one icon, in plain, glass and primary, three sizes | missing piece (or a Button variant) | play, pause, next, previous (bar and card), Up Next, remove from queue, the phone's menu button | `.gap-icon-button` | 9. The kit has five private ones (`.sh-island-close`, `.sh-drawer-close`, `.sh-menu-button`, `.sh-lightbox-close`, `.sh-island-menu`) and none to use on its own |
| 3 | **Slider** *(in the kit)*: a native range input in the language, with a lit track and a bead that swells | missing piece | the scrubber, the volume | `.gap-slider`, `createSlider()` | 2 |
| 4 | **Toast with an action** (Undo) *(in the kit)* | missing variant | removing from Up Next, removing a song from the library | `.gap-toast`, `createActionToast()` | 2. The Toast's README forbids a button. An application that deletes needs one. It must live inside the open modal dialog, or the button is inert (see composition failures) |
| 5 | **Rail / sidebar**: the app's few places in a column at the edge, becoming a Drawer on a phone, with its selection gliding vertically | missing piece | Library, Playlists, Settings | `.gap-rail`, `createRail()` | 1 per app, but every app has one. `motion.js`'s `glide()` only moves sideways, so the vertical glide is local |
| 6 | **Settings row** *(in the kit)*: a label and hint with its control at the end, grouped with hairlines | missing piece (or a Switch layout) | Settings (four rows), the New playlist dialog | `.gap-settings` | 5 |

Smaller, each used once or twice: **progress line** (`.gap-progress`, the mini player; in the kit), **badge** (`.gap-badge`,
"Shared"; in the kit), **empty state** (`.gap-empty`, Up Next and an emptied album), and **glass by class** (`.gap-glass`: the
material in `collections/lucent/tokens.css` is a closed selector list, so a new floating thing cannot use the glass
without copying it).

## Composition failures (each piece fine, broken together)

1. **Tooltip + Dialog or Drawer: Esc stops working everywhere.** A button with a tooltip that opens a modal from the
   keyboard shows its tooltip on focus. `showModal()` closes that popover itself. The Tooltip's `hide()` then returns
   early ("not open") and never removes its document-level Esc listener, so every later Esc is swallowed. A kit bug.
   *Local:* `app.js` hid open tooltips on any click, in the capture phase, before the opener ran. Every icon button
   that opens a modal hit this. **Fixed in the kit; the workaround is removed.**
2. **Muted text and thin glass were measured only on the kit's own dark ground.** Over a lit room the page layer's
   `.sh-tile-text` (72% white) measured **2.20–3.54:1**, `.sh-kicker` **3.74:1**, and the Filter's unselected labels
   on its thin glass **2.83–4.33:1** (`scripts/contrast-app.mjs`, five albums). *Local:* the room dims itself by the
   cover's measured lightness (`lightness()` in `covers.js`), tile text and kicker went to 86% white, and the Filter
   took the thick glass. **Fixed in the kit (L1):** Lucent's text reads the shared ink tokens (`--on-ground-quiet` for
   the ground, `--ink-quiet` on glass) and the Filter and Accordion are thick glass, so all three local overrides are
   deleted. Over the five brightest rooms (Paper Moons, Slow Weather, Low Tide Choir, Heatwave Static, Copper Lung:
   tile text, kicker, Filter labels) the lowest pair measures **4.96:1** with nothing set by the application.
3. **The Island only lives at the top.** A player belongs at the foot of the window. *Local:* `top: auto; bottom`, and
   the scroll-driven thin-to-thick glass is turned off (it assumes dark page-top behind it). It came up 3 ways:
   - the Toast also sits at the bottom centre, exactly under the bar, so it is moved above the bar;
   - when the card is open, the Toast lands on the card, so it moves to the top;
   - `.sh-island-action` is assumed to be a white call-to-action pill; the player's action is a cover and a title,
     so its look is overridden.
4. **Island card + a Drawer opened from it.** The card closes on any pointerdown outside the island, which includes
   the Drawer that the card's own Up Next button opened. Focus then returns to a hidden button. *Local:*
   `data-study` on the Drawer, an **undocumented** escape hatch found in `island.js`.
5. **Lightbox + live content.** The Lightbox fills its sheet from a `<template>` and fires nothing when it opens or
   pages, so rows with menus cannot be wired. *Local:* a `MutationObserver` on `.sh-lightbox-case`. Its layout also
   assumes a 2:1 banner and a facts column; an album needs a square cover beside its songs, so `app.css` relays it out.
6. **Menu + an action that removes the row.** `sh-menu-select` fires after the menu has closed without returning focus,
   so focus is on a hidden item. The README covers "focus the ··· again", but not the case where the ··· goes away
   with its row. *Local:* `removeTrack()` moves focus to the next row before the List's `remove()`, which cannot find it in the row any more.
7. **An interactive toast inside a modal.** A popover outside an open modal dialog is inert, so an Undo shown while Up
   Next is open could not be pressed. *Fixed in the kit:* the Toast moves into the topmost open modal while it is
   open. It still centres on the window rather than on the side Drawer: readable, but not placed with the thing it
   talks about.
8. **Dialog focus return + Tooltip.** Closing Up Next returns focus to its icon button, which shows its tooltip, and
   the next Esc only dismisses the tooltip (correct per WCAG 1.4.13). The user wanted Esc to close the player card.
   Noise more than a bug; logged because every icon button that opens a modal does it.
9. **Field + more than one rule.** The Field reads its message once, at creation, so "Give the playlist a name" and
   "You already have a playlist called …" cannot both be said. *Fixed in the kit:* the Field chooses its message
   when it judges; "Give the playlist a name" is the message's `data-value-missing`, and only the name in use
   speaks through `setCustomValidity()`.
10. **Filter + changing options.** The Filter cannot add or remove options after `createFilter()`. *Local:* the
    Settings' "Moods in the filter" rebuilds the element and creates the Filter again.
11. **Tile + album art.** `.sh-art` is fixed at 4:3 with a 24px radius; album covers are square and want a smaller
    radius. Overridden in `app.css`. A token for the art's ratio would do.
12. **Firefox and the blurred room.** In headless Firefox a 120ms animation takes 137–408ms to finish, because it
    waits on a paint of the blurred room. The test waits for conditions instead of fixed times. Not seen in Chromium
    or WebKit; not checked on a real Firefox with a GPU.

## Doc and tool gaps

- `components/page/README.md` says not to use `.sh-page` inside an app shell, but nothing else gives an application
  the reset and the ground. Afterglow uses it anyway; the docs need an application starter beside the page starter.
- `data-study` (Island) is undocumented.
- **Tools.** `scripts/contrast.mjs` only opens a component's demo; `scripts/page.mjs` can't act before the picture;
  `scripts/test.mjs` only runs components. Added `scripts/contrast-app.mjs`, `scripts/app-shot.mjs` and
  `scripts/test-app.mjs` for applications.
- Playwright's Chromium cannot start inside this machine's sandbox (it can't create its profile socket); every
  browser script here was run outside it.
- **Installer (2026-12-11, from main 7b8882a, not fixed here).** `studio/index.html` now links `../dist/<c>.css`,
  but `bin/shapes.mjs:48` still rewrites `../collections/lucent.css`. The installed portfolio asks for
  `./dist/lucent.css`, which is not in the install, and gets a 404. Without the tokens, `animate()` throws "Easing
  may not be the empty string". `scripts/test-install.mjs` fails on main itself.

## The same app in Tactile (stylesheet swapped once, not fixed)

Shots: `shots/tactile-main.png`, `shots/tactile-player.png`. The three worst failures, all caused by the app writing
Lucent into its own CSS:

1. **The player vanishes.** The always-thick override names `--lucent-thick`, which Tactile doesn't define, so the
   Island is transparent: the bar's white title and controls float unreadably over the covers, and the open card has
   no surface at all.
2. **Artist names disappear.** The tile text, raised to 86% white for the lit room, lands on Tactile's paper tiles:
   white on near-white.
3. **The Filter goes dark and grey.** The thick-glass override on `.sh-segmented` leaves Tactile's grey labels on a
   dark, nearly transparent track.

Also: the rail, icon buttons and rows in `gaps.css` are Lucent-only (white on glass), and the room
replaces Tactile's colour field. The lesson for the kit: application CSS reaches for the language's tokens and colours
because the kit has no neutral ones for "text on the ground" or "a surface". The gap pieces would need a Tactile
skin each, as kit components have.
