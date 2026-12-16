---
name: Island
summary: A floating navigation bar that changes shape into a contact card and back.
status: stable
---

# Island

A floating navigation bar that changes shape into a small card. Use it for a site's top navigation when one action, such as Contact, needs a few lines of content (a message, an address, three links) and you don't want to leave the page.

Don't use it for a long menu or a form with many fields (give those a page or a sheet), or for navigation that has to stay visible and unchanged while the user works.

## Anatomy

```html
<nav class="sh-island" aria-label="Site">
  <div class="sh-island-bar">
    <a class="sh-island-brand" href="#"><span class="sh-island-mark" aria-hidden="true"></span>Mara Lind</a>
    <a href="#">Work</a>
    <a href="#">About</a>
    <button class="sh-island-action sh-button" type="button" aria-expanded="false" aria-controls="contact">Contact</button>
    <button class="sh-island-menu" type="button" commandfor="site-menu" command="show-modal" aria-label="Menu"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7h13M3.5 13h13"/></svg></button>
  </div>
  <section class="sh-island-panel" id="contact" aria-labelledby="contact-title" hidden>
    <div class="sh-island-head">
      <h2 id="contact-title">Say hello</h2>
      <button class="sh-island-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
    </div>
    <p class="sh-island-note">Booking two projects for spring. I reply within a day.</p>
    <div class="sh-island-email">
      <span class="sh-island-address">hello@maralind.studio</span>
      <button class="sh-island-copy sh-button" type="button" data-autofocus><span class="sh-island-copy-label">Copy</span></button>
    </div>
    <ul class="sh-island-links">
      <li><a href="#">Read.cv</a></li>
      <li><a href="#">LinkedIn</a></li>
      <li><a href="#">Instagram</a></li>
    </ul>
  </section>
  <p class="sh-sr-only" role="status" aria-live="polite"></p>
</nav>

<!-- the mobile menu: a Drawer with the same links, opened by .sh-island-menu -->
<dialog class="sh-drawer" id="site-menu" closedby="any" aria-labelledby="site-menu-title">
  <div class="sh-drawer-handle" aria-hidden="true"></div>
  <div class="sh-drawer-header">
    <h2 id="site-menu-title">Menu</h2>
    <button class="sh-drawer-close" type="button" commandfor="site-menu" command="close" aria-label="Close menu"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
  </div>
  <div class="sh-drawer-body">
    <nav aria-label="Main">
      <ul>
        <li><a href="#">Work <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
        <li><a href="#">About <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
      </ul>
    </nav>
  </div>
</dialog>
```

- `.sh-island` is the floating shell. It is `position: fixed`, 1.25rem from the top and centred.
- `.sh-island-bar` is the resting state: brand, links and the `.sh-island-action` button that opens the card.
- `.sh-island-panel` is the open state. It starts `hidden`. `[data-autofocus]` marks the element that takes focus when the card opens.
- `.sh-island-close` closes the card. `.sh-island-copy` and `.sh-island-address` are optional: they give a copy-the-address button.
- `[role="status"]` is optional. It tells a screen reader when the address is copied.
- `.sh-island-menu` is the mobile menu button. It is hidden on wide screens and shows below 40rem, where the bar hides its links (it keeps the brand and the action). It opens a Drawer (`components/drawer/README.md`) that holds the same links: give the button `commandfor` with the Drawer's `id` and `command="show-modal"`, and call `createDrawer()` on the Drawer. Keep the two lists of links the same. A page without links in the bar can leave both out.

### Without the contact card

The card is optional. On a page whose main action is something else (a sign-up, a purchase), leave out `.sh-island-panel` and the status line, and make `.sh-island-action` do that instead: a link (`<a class="sh-island-action sh-button" href="#plans">See plans</a>`), or a button that opens a Dialog:

```html
<button class="sh-island-action sh-button" type="button" commandfor="signup" command="show-modal">Get early access</button>
```

Drop `aria-expanded` and `aria-controls` from it; they describe the card. `createIsland()` is then not needed, and does nothing if you call it.

## Behaviour

```js
import { createIsland } from "./shapes/components/island/island.js";

import { createDrawer } from "./shapes/components/drawer/drawer.js";

createDrawer(document.getElementById("site-menu"));   // the mobile menu, opened by .sh-island-menu
const island = createIsland(document.querySelector(".sh-island"), {
  onChange(open) { /* called after every open or close */ },
});
island.setOpen(true);                       // open and focus [data-autofocus]
island.setOpen(false);                      // close and return focus to the button
island.setOpen(true, { focus: false });     // change state without moving focus
island.isOpen();                            // true while the card is showing
island.copy();                              // press the Copy button
island.destroy();                           // stop listening, including for the click outside
```

- The island measures its size before and after the swap and springs between the two. The bar and the card are never visible together.
- Esc, the close button, or a click or tap outside the island closes it.
- Copy writes the address to the clipboard. The button changes its word to "Copied" and its width follows. It goes back after 1.8 seconds.
- The menu button and its Drawer need no script of the Island's: the Drawer opens from the button and gives focus back to it when it closes, and a link in the Drawer closes it. On a wide screen the button is hidden and the links are in the bar.
- Because the island is fixed, the page under it scrolls. Give the page enough content to scroll, and the island shows over all of it.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Changes shape | width and height spring between bar and card | width and height spring between bar and card | width and height ease between bar and card in 200ms, without overshoot |
| Arrives | the card's parts condense out of a 10px blur, scale 0.94 → 1, 22ms apart, after 70ms | the card's parts pop from scale 0.86 and 8px low, 40ms apart, after 70ms, on the bounce | the card's parts slide up 8px as they fade in, 200ms, 18ms apart, after 70ms |
| Material | thin glass at the top of the page, thickening to thick glass over the first 96px of scroll | bevelled paper on a hard shadow | a flat plate (#1b1b1b) with a hairline inside, square; the same at every scroll position |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Leaves | what leaves goes at once; the bar's parts condense back in | what leaves goes at once; the bar's parts pop back in | what leaves goes at once; the bar's parts slide back in |
| Copied | the button grows to fit "Copied" in 245ms and turns pale green | the button grows to fit "Copied" in 283ms and turns green | the accent block empties into a white outline, and grows to fit "Copied" in 120ms |

In Lucent the glass thickens with `animation-timeline: scroll()`, so it follows the scroll position and not a timer. It stays thick while the card is open, and wherever scroll timelines are not supported.

## Accessibility

- The island is a `<nav>` with a label. The `.sh-island-action` button gets `aria-expanded` and `aria-controls`. The card is a labelled section.
- Opening moves focus to the `[data-autofocus]` element (the Copy button). Esc and the close button close it and return focus to Contact. A click outside closes it and leaves focus where the user clicked.
- Copy tells a screen reader "Email address copied" through the status line.
- The menu button needs `aria-label="Menu"`. Its Drawer is a modal dialog named by its heading; Esc closes it and focus returns to the button.
- Contrast, Tactile: brand name #111 on paper is 17.14:1, nav links #55555a on paper 6.73:1, the card's note #55555a on paper 6.73:1, "Copied" white on #00884a 4.54:1, Contact and Copy white on #da3541 4.60:1.
- Contrast, Graphic, measured on the rendered pixels with `scripts/contrast.mjs` (the plate is opaque, so the page behind it does not change these): brand name and the card's title #fff on the plate (#1b1b1b) 17.22:1; nav links and the card's note `--ink-quiet` 8.93:1; Contact and Copy #111 on the accent (#d3ff33) 16.29:1; "Copied" #fff on the plate 17.22:1, in a white outline; the address and the links #fff on the plate 17.22:1. Non-text: the close and menu glyphs #fff on their square 12.82:1; the address box's line 4.48:1 on the plate; the focus ring, white, 17.22:1 on the plate (inside a link; round Contact and Copy it stands 2px clear of the accent, on the plate). The plate's own hairline is 1.95:1 on the ground: the island is told by its words, not by its edge.
- Contrast, menu button (non-text, 3:1 needed): Lucent white on its 12% white disc over thin glass at least 4.29:1 at the top of the page and 7.40:1 scrolled; Tactile #111 on #e6e6e1 15.08:1. Measured at 375px with `scripts/contrast.mjs` in the Shapes repository.
- Contrast, Lucent: the island is `--ink` and `--ink-quiet` on glass. Over its own demo the bar links measure at least 7.68:1 and the open panel's links at least 5.32:1 and note 4.60:1 (over the brightest art, a6). At rest the bar is thin glass: over a6 with nothing scrolled under it the links measure 2.12:1 (it was 2.08:1 before the tokens; this is the design, a light bar over a dark top), and over the brightest art it passes once it has thickened as content scrolls under it (and wherever scroll timelines are missing), or when open. If your page puts bright art directly under a resting island, keep it thick: `.sh-island { animation: none; }` in a stylesheet linked after the kit's.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the island does not change size and nothing scales or travels. The new state fades in place over 120ms. The Copy button changes its word without growing.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--island-r`, `--bar-h`, `--bar-inset`, `--panel-pad` | corner radius, bar height, the gap round the buttons, the card's padding |
| `--lucent-thin`, `--lucent-thick` | Lucent: the two thicknesses of glass |
| `--paper`, `--deep`, `--press` | Tactile: the paper, its shadow and the action colour |
| `--panel`, `--line`, `--accent` | Graphic: the plate, its hairline, and Contact and Copy (the brand mark is `--ink`, white) |

## Browser support

Copying the address uses the Clipboard API, which browsers allow only on HTTPS and on `localhost`. Elsewhere the button does nothing.


Needs `linear()` easing and the Web Animations API, which current Chrome, Edge, Safari and Firefox all have. The Lucent scroll-driven thickening needs scroll-driven animations (`animation-timeline`); where they are missing the glass is simply thick all the time. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
