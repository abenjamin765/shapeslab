---
name: Drawer
summary: A sheet that slides over the page, from the bottom on phones and from the side on wide screens: the mobile menu, or a short task.
status: stable
---

# Drawer

A sheet that slides over the page, from the bottom on phones and from the side on wide screens. Use it as a site's mobile menu, or for a short task that belongs beside the page: filters, a cart, settings.

Don't use it for a question that needs an answer (use the Dialog), for anything people must compare with the page behind (lay it out on the page), or as a second page of content.

## Anatomy

```html
<button type="button" commandfor="nav" command="show-modal" aria-label="Menu"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7h13M3.5 13h13"/></svg></button>

<dialog class="sh-drawer" id="nav" closedby="any" aria-labelledby="nav-title">
  <div class="sh-drawer-handle" aria-hidden="true"></div>
  <div class="sh-drawer-header">
    <h2 id="nav-title">Menu</h2>
    <button class="sh-drawer-close" type="button" commandfor="nav" command="close" aria-label="Close menu"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
  </div>
  <div class="sh-drawer-body">
    <nav aria-label="Main">
      <ul>
        <li><a href="/work" aria-current="page">Work <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
        <li><a href="/about">About <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
      </ul>
    </nav>
  </div>
</dialog>
```

- `.sh-drawer` is a native `<dialog>`. Below 40rem it is a bottom sheet; from 40rem it is a panel floating at the inline end (the right in left-to-right pages). `data-sheet="bottom"` keeps it a bottom sheet at every width.
- `.sh-drawer-handle` is the grabber of the bottom sheet (hidden on the side panel). It and `.sh-drawer-header` are where a drag starts.
- `.sh-drawer-body` scrolls on its own when the content is long.
- `nav a[aria-current="page"]` marks where you are. `.sh-drawer-note` is a quiet line under the list.
- **With the Island.** On a site whose navigation is the Island, the menu button is the Island's own `.sh-island-menu`: put it in `.sh-island-bar` with `commandfor` pointing at this Drawer, instead of a button of your own. It shows only below 40rem, where the Island hides its links, and the Drawer lists the same links. The complete markup is in `components/island/README.md`.

## Behaviour

```js
import { createDrawer } from "./shapes/components/drawer/drawer.js";

const drawer = createDrawer(dialogElement);
drawer.open(button);       // optional when the button uses command="show-modal"
drawer.close();
drawer.isOpen();
```

- It is the Dialog underneath (`createDrawer` calls `createDialog`), so it has the same top layer, inert page, Esc, `closedby="any"` backdrop click, invoker commands, held exit and focus return to the button.
- A link inside closes it, so a menu that changes the page (or the hash) gets out of the way.
- **Dragging the bottom sheet.** Press on the handle or the header and it follows the pointer, resisting if pulled upward. Let go and:
  - if it was flicked down (faster than 0.5px/ms), or pulled past a third of its height without being flicked back up, it carries on down at the speed it was thrown (120–300ms) and closes;
  - otherwise it springs back on the language's spring.
  - The backdrop lightens as it is pulled. The end of a drag is never taken as a click.
- Drags start only on the handle and header (`touch-action: none` there), so a long list in the body still scrolls natively.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Arrives | rises from the edge out of an 8px blur, on the spring | pops up from the edge on the bounce, overshooting and landing | a flat plate slides in from the edge in 280ms and stops dead, fading in over 120ms |
| Behind | the page dims and blurs (10px), 260ms | the field darkens to deep blue (72%), 200ms | the page darkens under the scrim (`--scrim`), 160ms |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · no overshoot |
| Leaves | 160ms ease-in, back to the edge, blurring | 140ms ease-in, back to the edge | 120ms ease-in, back to the edge, fading |
| Let go | springs back on the spring, or carries on at its own speed | springs back on the bounce, or carries on at its own speed | slides back and stops, or carries on at its own speed |

The bottom sheet reaches 64px below the window and pads that back, so the overshoot never lifts its bottom edge into view. The side panel floats 8px in from the edges, so its overshoot needs no room.

## Accessibility

- A native modal `<dialog>`: the page behind is inert, focus moves in, and goes back to the menu button when it closes. Name it with `aria-labelledby`.
- **Esc** closes it; so do the close button, a link, the backdrop and a drag. The drag is never the only way.
- Give the menu button an `aria-label` ("Menu") and the close button one too ("Close menu"). Mark the current page with `aria-current="page"`.
- Contrast, measured with Shapes Color Lab on the rendered pixels (Lucent sampled with the brightest art, `.sh-art-6`'s colours, behind the sheet):

| Pair | Lucent | Tactile |
|---|---|---|
| Heading | #fff on glass: 12.68:1 | #111 on paper: 17.14:1 |
| Links | `--ink` on glass: 9.54:1 (6.74:1 over the brightest art, a6) | #111 on paper: 17.14:1 |
| Current link | #fff on the lit row: 6.93:1 | #fff on --field: 7.80:1 |
| Note | `--ink-quiet` on glass: 8.78:1 (7.78:1 over a6) | #55555a on paper: 6.73:1 |
- Contrast, Graphic, measured on the rendered pixels (the plate is opaque, so the page behind does not change these): the heading and the note at `--ink-quiet` on the plate (#1b1b1b) 8.93:1; links #fff 17.22:1, and 12.82:1 on a lit link; the current link's 3px accent rule 14.86:1 on the plate; the chevrons 5.97:1; the close glyph #fff on its square 12.82:1; the handle (`--line-strong`) 4.48:1; the white focus ring 17.22:1 inside a link and round the close square, and 19.03:1 round the menu button on the ground. The plate's own hairline is not what marks the drawer out (the scrim and the links do). In forced colours the current link keeps a 3px rule in the system highlight.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, it does not travel or blur: the sheet and its backdrop fade in place over 120ms and out over the language's exit. Dragging still works, because the sheet only follows your own hand.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the arrival and the spring back |
| `--exit` | how quickly it leaves |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of the sheet |
| `--paper`, `--field`, `--deep` | Tactile: the sheet, the current link and its pressed edge |
| `--panel`, `--scrim`, `--accent` | Graphic: the plate, the darkened page and the current link's rule |

The flick speed and pull distance are `FLICK` and `PULL` in `drawer.js`.

## Browser support

Needs `<dialog>` with `showModal()`, `@starting-style` (including on `::backdrop`), `linear()` easing and pointer events with pointer capture. `closedby` and invoker commands are used where they exist; elsewhere the Dialog's script handles them. Checked with the Chromium, WebKit and Firefox engines in Playwright; the drag is tested with a mouse. Touch drags use the same pointer events, but touch input was not run in these tests.
