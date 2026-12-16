---
name: Lightbox
summary: A tile opens into its full page, and closes back into the same tile.
status: stable
---

# Lightbox

A tile opens into a large sheet. The tile becomes the sheet and its picture becomes the sheet's picture, so it is clear where the content came from. Use it for a case study, a product or a photo that deserves more room than its tile, in a set the reader may want to page through.

Don't use it for a short confirmation or a form (use a dialog or a sheet without the morph), or for content that has its own URL the reader will want to share (give it a page).

## Anatomy

```html
<article class="sh-tile">
  <div class="sh-art sh-art-1"></div>
  <h3 class="sh-tile-title"><button class="sh-tile-open" type="button">Harbourlight</button></h3>
  <p class="sh-tile-text">Berth planning for a container port</p>
  <template class="sh-tile-case">
    <p>Planners at the port juggled forty vessels a week across a whiteboard, three spreadsheets and the radio.</p>
    <dl class="sh-facts"><div><dt>Role</dt><dd>Lead designer</dd></div><div><dt>Year</dt><dd>2025</dd></div></dl>
  </template>
</article>

<dialog class="sh-lightbox" aria-labelledby="lb-title">
  <button class="sh-lightbox-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
  <div class="sh-lightbox-scroll">
    <div class="sh-lightbox-art"></div>
    <div class="sh-lightbox-body">
      <p class="sh-lightbox-kicker">Case study</p>
      <h2 class="sh-lightbox-title" id="lb-title"></h2>
      <p class="sh-lightbox-sub"></p>
      <div class="sh-lightbox-case"></div>
      <nav class="sh-lightbox-pager" aria-label="More projects">
        <button class="sh-lightbox-prev" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg><span><small>Previous</small><span class="sh-lightbox-pager-name"></span></span></button>
        <button class="sh-lightbox-next" type="button"><span><small>Next</small><span class="sh-lightbox-pager-name"></span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg></button>
      </nav>
    </div>
  </div>
</dialog>
```

- A tile has a `.sh-art` picture, a `.sh-tile-title` and a `.sh-tile-text` that become the sheet's title and subtitle (the tile itself is documented in `components/page/README.md`), and a `<template class="sh-tile-case">` holding the sheet's text. Put a `<dl class="sh-facts">` in it and it sits beside the text.
- The sheet's picture is copied from the tile's `.sh-art`: an `<img class="sh-art">` by its URL, anything else (a placeholder such as `.sh-art-1`, or your own background) by its computed background. You don't need a class or a rule for the sheet's picture.
- `.sh-lightbox` is a native `<dialog>`. `.sh-lightbox-scroll` holds the content and scrolls, so the pane, its rim and the close button stay put.
- `.sh-lightbox-prev` and `.sh-lightbox-next` step through the tiles. `.sh-lightbox-pager-name` shows the neighbour's title. With fewer than two tiles the buttons are hidden.

## Behaviour

```js
import { createLightbox } from "./shapes/components/lightbox/lightbox.js";

const lightbox = createLightbox(document.querySelector(".sh-lightbox"), {
  tiles: () => [...document.querySelectorAll(".sh-tile")].filter(t => !t.hidden),   // the tiles the pager steps through
});
tile.querySelector(".sh-tile-open").addEventListener("click", () => lightbox.open(tile));
await lightbox.open(tile);   // morph from the tile; resolves when the morph ends
await lightbox.step(1);      // next tile; step(-1) for previous. Wraps at the ends
await lightbox.close();      // morph back to the tile and focus its .sh-tile-open button
lightbox.isOpen();
```

- The morph is a View Transition from the tile to the sheet, and from the sheet back to the tile. Without View Transitions the sheet fades.
- The dialog is modal: it traps focus, makes the page inert and closes on Esc. Esc runs the same morph as the close button.
- ← and → page between tiles. A click on the dimmed area outside the sheet closes it.
- Paging does not close the sheet and resets the scroll to the top.
- On close the sheet scrolls its tile into view first, so it always lands on a tile you can see.
- The sheet's content is cloned from the tile's `<template>` each time it opens or pages, so listeners on the template's content are lost. The dialog fires `sh-lightbox-fill` (it bubbles, `detail.tile` is the tile) each time the content is new. Wire live content there:

```js
dialog.addEventListener("sh-lightbox-fill", e => {
  for (const b of dialog.querySelectorAll(".sh-lightbox-case .sh-menu-button")) createMenu(b, b.nextElementSibling);
});
```

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Opens | the tile grows into the sheet on the spring, the picture grows with it, then the words condense out of a blur, 120ms after | the tile grows into the sheet on the bounce, then the words pop in, 120ms after | the tile becomes the flat plate without overshoot, the picture running to its edges, then the words slide up 8px into place one after another, 120ms after |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Page behind | dims and blurs 6px | covered by a deep blue wash | darkened under the scrim (`--scrim`) |
| Pages | the old page slips 24px aside and blurs out over 140ms, the new one arrives 32px from the other side on the spring, picture first and text 40ms after | the same, without the blur | the same, without the blur, and the new page stops dead |
| Closes | the sheet shrinks back into its tile on the same spring | the sheet shrinks back into its tile on the same spring | the plate goes back into its tile and stops |

The sheet and the picture cross-fade for 220ms (`--sh-base`) while they morph, and the rest of the page cross-fades for 0.6 times the spring (245ms in Lucent, 283ms in Tactile, 120ms in Graphic). That timing belongs to the Lightbox's own View Transition. A page that loads this CSS and runs a View Transition of its own keeps the browser's timing. Where the browser has no view-transition types, the Lightbox still opens and closes, on the browser's default timing.

## Accessibility

- The dialog is labelled by its title. It is modal, so keyboard focus stays inside while it is open and the page behind is inert.
- Opening focuses the first control (the close button). Closing returns focus to the `.sh-tile-open` button of the tile that was showing, even after paging.
- **Esc** closes. **← / →** page, except in an input or text area. **Tab** and **Shift+Tab** move between the close button and the pager.
- Contrast, Tactile (all on paper, #f4f4f1): title and body #111 and #2a2a2e at 17.14:1 and 12.97:1, the subtitle and "Case study" #55555a at 6.73:1, and the facts' labels #6a6a70 on their white well at 5.37:1. The pager's small "Previous" and "Next" labels are #55555a on the pager's #e6e6e1 button, at 5.92:1.
- Contrast, Lucent, measured on the rendered pane (22, 22, 32 at 64% over the blurred page): title 15.75:1, body text (`--ink-quiet`) at least 10.97:1, subtitle (`--ink-quiet`) 11.16:1, the facts' labels (`--ink-quiet`, raised from 60%) at least 10.83:1 and their values at least 14.32:1, the pager's "Previous" and "Next" (`--ink-quiet`, raised from 60%) at least 9.99:1 and its names at least 13.58:1. Over the brightest art (a6) behind the page the lowest quiet line is 7.03:1.
- Contrast, Graphic, measured on the rendered pixels (the plate, #1b1b1b, is opaque): title, the facts' values and the pager's names #fff 17.22:1; "Case study", the subtitle, body text, the facts' labels and the pager's "Previous" and "Next" at `--ink-quiet` 8.93:1. Non-text: the pager's lines 4.48:1 on the plate and its chevrons 17.22:1; the close glyph #fff on its dark square 16.86:1 (the square itself is 2.26:1 against a mid-grey picture: the glyph marks the control); focused, the close square is ringed dark and then white, 7.46:1 against the picture, and every other ring is white, 17.22:1 on the plate. The rule beside the facts is a divider, not a control.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, there is no View Transition: the sheet fades in and out over 120ms in place, the words do not move, and paging swaps the content at once.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the language's spring, shared with every component |
| `--reveal` | whether the words condense (Lucent) or pop (Tactile) |
| `--paper`, `--deep`, `--field` | Tactile: the sheet, its shadow and the wash behind it |
| `--panel`, `--scrim`, `--line-strong` | Graphic: the plate, the darkened page and the pager's lines |

The sheet is `min(50rem, 100vw - 2rem)` wide and `100dvh - 2rem` tall at most. Under 40rem the facts move below the text.

## Browser support

Needs `<dialog>` with `showModal()`, View Transitions (same-document), and `linear()` easing, which current Chrome, Edge, Safari and Firefox all have. Where View Transitions are missing the sheet fades instead of morphing. The spring timing uses a view-transition type (`sh-lightbox`); where types are missing the morph still runs, on the browser's default timing. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
