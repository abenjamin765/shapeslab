---
name: Page
summary: The page around the components: the ground, the type, the tile, the grid and the spacing of sections. Start every new page here.
status: stable
group: Page
---

# Page

The page around the components: the language's ground on `<body>`, a type scale, the tile that the Filter sorts and the Lightbox opens, a grid, and the spacing of the hero and the sections, with room under the fixed Island. Start every new page from the markup below, so the page and the components look designed together.

It is CSS only and comes with the language's stylesheet. Don't use it inside an app shell or a page that already has its own design system; there, use the components on their own.

## Anatomy

A whole page, ready to copy. It links the stylesheet once, puts `.sh-page` on `<body>`, and uses the Island (with its mobile menu, a Drawer), the Filter, tiles with a Menu each, the Lightbox and the Accordion. Replace the words and the pictures; keep the classes.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ines Vale · Photographer</title>
<link rel="stylesheet" href="./shapes/collections/lucent.css">
</head>
<body class="sh-page">

<nav class="sh-island" aria-label="Site">
  <div class="sh-island-bar">
    <a class="sh-island-brand" href="#"><span class="sh-island-mark" aria-hidden="true"></span>Ines Vale</a>
    <a href="#work">Work</a>
    <a href="#questions">Questions</a>
    <button class="sh-island-action sh-button" type="button" aria-expanded="false" aria-controls="contact">Contact</button>
    <button class="sh-island-menu" type="button" commandfor="site-menu" command="show-modal" aria-label="Menu"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7h13M3.5 13h13"/></svg></button>
  </div>
  <section class="sh-island-panel" id="contact" aria-labelledby="contact-title" hidden>
    <div class="sh-island-head">
      <h2 id="contact-title">Say hello</h2>
      <button class="sh-island-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
    </div>
    <p class="sh-island-note">Booking commissions for the spring.</p>
    <div class="sh-island-email">
      <span class="sh-island-address">ines@example.com</span>
      <button class="sh-island-copy sh-button" type="button" data-autofocus><span class="sh-island-copy-label">Copy</span></button>
    </div>
  </section>
  <p class="sh-sr-only" role="status" aria-live="polite"></p>
</nav>
<!-- the mobile menu: the island's links in a Drawer, opened by .sh-island-menu on a phone -->
<dialog class="sh-drawer" id="site-menu" closedby="any" aria-labelledby="site-menu-title">
  <div class="sh-drawer-handle" aria-hidden="true"></div>
  <div class="sh-drawer-header">
    <h2 id="site-menu-title">Menu</h2>
    <button class="sh-drawer-close" type="button" commandfor="site-menu" command="close" aria-label="Close menu"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
  </div>
  <div class="sh-drawer-body">
    <nav aria-label="Main">
      <ul>
        <li><a href="#work">Work <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
        <li><a href="#questions">Questions <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
      </ul>
    </nav>
  </div>
</dialog>

<main class="sh-main">
  <header class="sh-hero">
    <p class="sh-kicker">Photographer · Lisbon</p>
    <h1 class="sh-display">People at work, and the light <em>after</em>.</h1>
    <p class="sh-lede">Portraits for magazines and small cultural institutions, and landscapes at the edges of the day.</p>
    <p class="sh-actions">
      <a class="sh-button" href="#work">See the work</a>
      <a class="sh-button" data-variant="secondary" href="#questions">Questions</a>
    </p>
  </header>

  <section class="sh-section" id="work" aria-labelledby="work-title">
    <div class="sh-section-head">
      <h2 class="sh-title" id="work-title">Selected work</h2>
      <div class="sh-segmented" role="radiogroup" aria-label="Show">
        <span class="sh-segmented-thumb" aria-hidden="true"></span>
        <button type="button" role="radio" aria-checked="true" data-value="all">All</button>
        <button type="button" role="radio" aria-checked="false" data-value="portrait">Portrait</button>
        <button type="button" role="radio" aria-checked="false" data-value="landscape">Landscape</button>
      </div>
    </div>
    <div class="sh-grid" style="--sh-columns: 3">
      <article class="sh-tile" data-tags="portrait">
        <div class="sh-art sh-art-1"></div>   <!-- with a real picture: <img class="sh-art" src="photos/salt-season.jpg" alt="A salt raker at dusk"> -->
        <h3 class="sh-tile-title"><button class="sh-tile-open" type="button">Salt Season</button></h3>
        <p class="sh-tile-text">Portrait · Faro, 2024</p>
        <template class="sh-tile-case">
          <p>The salt pans at the end of summer, and the people who still rake them by hand.</p>
          <dl class="sh-facts"><div><dt>Client</dt><dd>Expresso</dd></div><div><dt>Year</dt><dd>2024</dd></div></dl>
        </template>
      </article>
      <article class="sh-tile" data-tags="landscape">
        <div class="sh-art sh-art-4"></div>
        <h3 class="sh-tile-title"><button class="sh-tile-open" type="button">Basalt Coast</button></h3>
        <p class="sh-tile-text">Landscape · Azores, 2024</p>
      </article>
      <!-- …one <article class="sh-tile"> per project -->
    </div>
  </section>

  <section class="sh-section sh-narrow" id="questions" aria-labelledby="questions-title">
    <h2 class="sh-title" id="questions-title">Questions</h2>
    <div class="sh-accordion">
      <details>
        <summary><span>Do you travel for commissions?</span><svg class="sh-accordion-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></summary>
        <div class="sh-accordion-body"><p>Yes, anywhere in Portugal and Spain, and further for longer projects.</p></div>
      </details>
    </div>
  </section>

</main>
<footer class="sh-foot">
  <p>© 2026 Ines Vale</p>
  <p class="sh-muted">Write to <a href="mailto:ines@example.com">ines@example.com</a></p>
</footer>

<!-- one menu per tile: the script clones this into each tile -->
<template id="tile-menu">
  <button class="sh-menu-button sh-tile-more" type="button" aria-label="More"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></svg></button>
  <div class="sh-menu">
    <button role="menuitem" type="button" data-action="open"><span>Open</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5h7v7M12.5 3.5l-9 9"/></svg></button>
    <button role="menuitem" type="button" data-action="copy"><span>Copy link</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 014 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.5"/></svg></button>
    <button role="menuitem" type="button" data-action="share"><span>Share…</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M5 5.5l3-3 3 3M4.5 8.5H3.5v5h9v-5h-1"/></svg></button>
  </div>
</template>

<dialog class="sh-lightbox" aria-labelledby="lightbox-title">
  <button class="sh-lightbox-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
  <div class="sh-lightbox-scroll">
    <div class="sh-lightbox-art"></div>
    <div class="sh-lightbox-body">
      <p class="sh-lightbox-kicker">Series</p>
      <h2 class="sh-lightbox-title" id="lightbox-title"></h2>
      <p class="sh-lightbox-sub"></p>
      <div class="sh-lightbox-case"></div>
      <nav class="sh-lightbox-pager" aria-label="More work">
        <button class="sh-lightbox-prev" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg><span><small>Previous</small><span class="sh-lightbox-pager-name"></span></span></button>
        <button class="sh-lightbox-next" type="button"><span><small>Next</small><span class="sh-lightbox-pager-name"></span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg></button>
      </nav>
    </div>
  </div>
</dialog>

<script type="module">
  import { createDrawer } from "./shapes/components/drawer/drawer.js";
  import { createIsland } from "./shapes/components/island/island.js";
  import { createFilter } from "./shapes/components/filter/filter.js";
  import { createMenu } from "./shapes/components/menu/menu.js";
  import { createLightbox } from "./shapes/components/lightbox/lightbox.js";
  import { createAccordion } from "./shapes/components/accordion/accordion.js";
  import { createToaster } from "./shapes/components/toast/toast.js";

  createIsland(document.querySelector(".sh-island"));
  createDrawer(document.getElementById("site-menu"));
  createAccordion(document.querySelector(".sh-accordion"));
  const toast = createToaster();
  const tiles = [...document.querySelectorAll(".sh-tile")];
  createFilter(document.querySelector(".sh-segmented"), tiles);
  const lightbox = createLightbox(document.querySelector(".sh-lightbox"), { tiles: () => tiles.filter(t => !t.hidden) });

  for (const tile of tiles) {
    const name = tile.querySelector(".sh-tile-title").textContent;
    tile.append(document.getElementById("tile-menu").content.cloneNode(true));
    const more = tile.querySelector(".sh-tile-more");
    more.setAttribute("aria-label", `More for ${name}`);
    createMenu(more, tile.querySelector(".sh-menu"));
    tile.querySelector(".sh-tile-open").addEventListener("click", () => lightbox.open(tile));
    // every project has an address: the page's URL plus #its-name
    tile.id ||= name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    tile.addEventListener("sh-menu-select", async e => {
      const action = e.detail.item.dataset.action, url = new URL(`#${tile.id}`, location.href).href;
      if (action === "open") return lightbox.open(tile);
      // Share uses the system share sheet where there is one, and copies the link where there is not
      if (action === "share" && navigator.share) await navigator.share({ title: name, url }).catch(() => {});
      else { await navigator.clipboard?.writeText(url).catch(() => {}); toast("Link copied"); }
      more.focus();
    });
  }
  // a copied link opens its project
  const linked = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (linked?.matches(".sh-tile")) lightbox.open(linked);
</script>
</body>
</html>
```

The parts, from the outside in:

- `.sh-page` goes on `<body>`. It sets the language's ground (Lucent: four soft lights on near-black; Tactile: the colour field), the text colour, the font and smooth scrolling for anchor links that stop below the Island. It also turns on the Shapes reset for the whole page: margins on headings and paragraphs, list bullets, and the browser's button and link styles are cleared. Running text links (`<a>` without a class directly inside a `<p>`) stay underlined. Graphic's ground is flat #101010 with nothing on it.
- **The Island is the page's navigation.** It is fixed at the top of the window, outside `<main>`, and floats over the page as it scrolls; don't add a header of your own. On a phone it hides its links and shows its menu button (`.sh-island-menu`), which opens the Drawer `#site-menu` holding the same links. Keep the bar's links and the Drawer's links the same. See `components/island/README.md`.
- `.sh-main` is the column: at most 76rem wide, centred, with 9rem at the top so the first thing on the page starts below the fixed Island. Anchor links and `.sh-section`s also stop below it. Put everything except the Island and the dialogs inside it.
- `.sh-hero` holds the opening: `.sh-kicker` (a short line above), `.sh-display` (the one big heading; an `<em>` in it gets the language's accent), `.sh-lede` (one or two sentences) and `.sh-actions` (a row of `.sh-button`s; links are fine). Graphic keeps its accent for what you act on, so there the `<em>` is set bold in the light heading instead.
- `.sh-section` is each part of the page after the hero. It brings the space above it and lands anchor links below the Island. `.sh-section-head` puts the `.sh-title` and a control such as the Filter on one row. Add `.sh-narrow` to a section of reading text or an accordion (46rem wide).
- `.sh-grid` lays tiles out, at most `--sh-columns` across (2 by default; 3 in the example) and fewer when a column would be narrower than `--sh-grid-min` (17rem). One column on a phone.
- `.sh-tile` is the card. Its parts:
  - `.sh-art` is the picture. Use a real `<img class="sh-art" src="…" alt="…">`; it is cropped to 4:3 with `object-fit: cover`. Before the real pictures exist, use `<div class="sh-art sh-art-1"></div>` to `sh-art-6`: six placeholder pictures drawn in the language's own colours.
  - `.sh-tile-title` is the heading (`<h3>` under a section's `<h2>`), holding the `.sh-tile-open` button. That button is stretched over the whole tile, so a click anywhere on the tile opens it, and a keyboard user reaches the tile with one Tab stop. The tile shows the focus ring.
  - `.sh-tile-text` is one line under the title. The Lightbox uses it as the sheet's subtitle.
  - `.sh-tile-more` is the optional "···" button, placed in the top right corner and above the stretched click target. Give it the Menu's class too: `class="sh-menu-button sh-tile-more"`.
  - `<template class="sh-tile-case">` is optional: the text the Lightbox shows for this tile. Put a `<dl class="sh-facts">` in it and it sits beside the text.
- `.sh-card` is a surface that text is read on: a pricing plan, a feature, a quote (Lucent: thick glass; Tactile: paper with the bevel on the hard shadow). Put them in an `.sh-grid` and they share a height. Graphic's card has no plate: a rule above it, and the words set straight on the ground. Its parts, all optional:
  - `.sh-card-title` is its heading (`<h3>` under the section's `<h2>`). A plain `<p>` in it is its text.
  - `.sh-price` is a price with its period: `<p class="sh-price">€8 <small>a month</small></p>`.
  - `.sh-checks` is a `<ul>` of short lines, each with a check mark.
  - `.sh-actions` holds its buttons and sits at the foot of the card, so the buttons of cards in a row line up.
  - Use `.sh-tile` for work that has a picture and opens; use `.sh-card` for words.
  - A form sits on an `.sh-card` too (`<form class="sh-card">`): the Field's contrast is measured on that surface.
- `.sh-muted` goes on any text element (`<p class="sh-muted">`) for quieter text, measured to pass on the ground.
- `.sh-foot` is the `<footer>`, placed after `</main>` so it is the page's footer landmark: it takes the same width and gutter as `.sh-main`, its children sit at the two ends of one row, and stack on a phone.
- `.sh-facts` is a `<dl>` of short label and value pairs, each pair in a `<div>` (`<div><dt>Year</dt><dd>2024</dd></div>`).
- A page with no projects to show does not need tiles: delete the grid of `.sh-tile`s, the `#tile-menu` template, the `.sh-lightbox` dialog and the `for (const tile of tiles)` block with the three lines that create the filter and the lightbox. What is left is the Island, the hero, your sections and the Accordion.
- The starter's script gives each tile an `id` made from its title, so "Copy link" copies an address that opens that project. Serve the page over `http://localhost` or HTTPS: module scripts do not run from a `file://` address, and the clipboard needs a secure address too.
- `.sh-sr-only` hides text from sight but not from screen readers (status lines, labels).

## A tile with a menu and a lightbox

How a "···" menu lives on a card that also opens when clicked:

- **Listen on `.sh-tile-open`, not on the `<article>`.** The open button is stretched over the tile, and the "···" button sits above it (`z-index: 1`). A click on "···" never reaches the open button, and the menu itself opens in the top layer, so choosing an item never reaches the tile either. If you add a click listener to the whole `<article>`, every click inside it, including the menu's, opens the lightbox.
- Other links or buttons you put inside a tile are lifted above the click target in the same way, so they keep working.
- The Menu's `sh-menu-select` event bubbles to the tile, so one listener per tile handles its menu (see the script above).
- After a menu action that stays on the page (Copy link), put focus back on the "···" button: `more.focus()`.

## Plans with a monthly or yearly price

Two plans on cards, and a choice between monthly and yearly prices. The choice is the Filter's segmented control with no items to filter (`createFilter(group, [], { onChange })`): it is a choice between two named options, so it is a radio group, not a Switch. Paste the section into `<main>` and the script after the page's own.

```html
<section class="sh-section" id="plans" aria-labelledby="plans-title">
  <div class="sh-section-head">
    <h2 class="sh-title" id="plans-title">Plans</h2>
    <div class="sh-segmented" id="billing" role="radiogroup" aria-label="Billing">
      <span class="sh-segmented-thumb" aria-hidden="true"></span>
      <button type="button" role="radio" aria-checked="true" data-value="monthly">Monthly</button>
      <button type="button" role="radio" aria-checked="false" data-value="yearly">Yearly</button>
    </div>
  </div>
  <p class="sh-sr-only" id="billing-status" role="status"></p>
  <div class="sh-grid">
    <article class="sh-card">
      <h3 class="sh-card-title">Solo</h3>
      <p>For one photographer and their archive.</p>
      <p class="sh-price"><span data-monthly="€8" data-yearly="€80">€8</span> <small data-monthly="a month" data-yearly="a year, two months free">a month</small></p>
      <ul class="sh-checks">
        <li>Unlimited galleries</li>
        <li>Client proofing with comments</li>
        <li>Your own domain</li>
      </ul>
      <p class="sh-actions"><a class="sh-button" data-variant="secondary" href="#plans">Choose Solo</a></p>
    </article>
    <article class="sh-card">
      <h3 class="sh-card-title">Studio</h3>
      <p>For a studio that shares one archive.</p>
      <p class="sh-price"><span data-monthly="€24" data-yearly="€240">€24</span> <small data-monthly="a month" data-yearly="a year, two months free">a month</small></p>
      <ul class="sh-checks">
        <li>Everything in Solo</li>
        <li>Five seats, each with its own login</li>
        <li>Print sales with no commission</li>
      </ul>
      <p class="sh-actions"><a class="sh-button" href="#plans">Choose Studio</a></p>
    </article>
  </div>
</section>
<script type="module">
  import { createFilter } from "./shapes/components/filter/filter.js";

  // A choice between two named options: the Filter's segmented control, with no items to filter.
  createFilter(document.getElementById("billing"), [], {
    onChange(period) {
      for (const el of document.querySelectorAll("#plans [data-monthly]")) el.textContent = el.dataset[period];
      document.getElementById("billing-status").textContent = `Showing ${period} prices`;   // for screen readers
    },
  });
</script>
```

- Each price that changes carries both versions, `data-monthly` and `data-yearly`; `onChange` gets the chosen option's `data-value` and writes the matching one in.
- Make the second plan the one you recommend by giving its button the primary look (no `data-variant`); the other is `data-variant="secondary"`.
- On a phone the cards stack, and the choice sits under the title.
- The prices change in place, which a screen reader would not hear, so the hidden status line says it.
- This script can live in the page's one `<script type="module">` with the rest; it is separate here only so the example stands alone.

## Behaviour

There is no script. Linking `collections/lucent.css` or `collections/tactile.css` brings the page layer with everything else. Graphic's is `collections/graphic.css`.

- **`hidden` always hides.** The Filter hides tiles with the `hidden` attribute. Any element whose class starts with `sh-` (and anything inside one) is `display: none` when `hidden`, even if a rule of yours gives it a `display`. If you filter your own elements without an `sh-` class, don't give them a `display` in your CSS, or add `[hidden] { display: none !important; }` for them: otherwise `display: grid` on a card beats the browser's `hidden` and the card stays visible.
- The rhythm (space between kicker, heading, lede, actions and sections) is set with class selectors, so a bare reset such as `* { margin: 0 }` doesn't flatten it. A class rule of yours that comes later still wins.
- Anchor links (`href="#work"`) scroll smoothly and stop 6.5rem below the top, under the Island. Under reduced motion they jump.

## Motion

The page itself barely moves; the components do.

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Anchor links | scroll smoothly | scroll smoothly | scroll smoothly |
| Tile, hover | the picture brightens a little over 300ms | nothing | the title is underlined, 2px, in 90ms; the picture is left alone |
| Tile, press | nothing (the Lightbox opens) | the card goes down 3px onto its shadow in 120ms | the tile gives a little (98%) and dims to 80% in 90ms; under reduced motion it only dims |
| Opening a tile | the Lightbox: the tile grows into the sheet on the spring, 402ms | the same, on the bounce, 471ms | the same, critically damped, never overshooting |

## Accessibility

- One `<h1>` (`.sh-display`), an `<h2>` per section (`.sh-title`) and an `<h3>` per tile (`.sh-tile-title`).
- A tile is one Tab stop (its title button) plus its "···" button. The tile draws the focus ring when its title button has keyboard focus. Label the "···" button with the tile's name: "More for Salt Season".
- Give every `<img class="sh-art">` an `alt` that says what is in the picture. Placeholder `div`s have no text, which is right for decoration.
- The rhythm leaves room under the Island; anchor targets are not hidden behind it.
- Contrast, measured on the rendered page (text hidden, sampled over the brightest pixels behind it):
  - Lucent (`--on-ground-quiet` at 78% white, the lowest value that passes, sampled with `scripts/contrast.mjs page work`): kicker 5.08:1, lede 6.37:1, tile text 4.56:1 (the Azores tile, the brightest part of the ground in the grid; .72 measured 4.14:1 there), footer at least 6.53:1, muted 4.56:1 or better (the same colour as tile text). Display and titles are `--on-ground`.
  - Tactile, on the field: kicker 5.40:1, lede 5.79:1, footer and muted 5.40:1. On a paper tile: title #111 at 17.14:1, text #55555a at 6.73:1.
  - Graphic, on the flat ground (#101010, so every sample is the same): kicker, lede, tile text, the price's period, footer and muted `--on-ground-quiet` (72% white) 10.03:1; display, titles, tile titles, card text, price and checks #fff 19.03:1. The card's rule `--line-strong` 4.5:1; the tile's hover underline and the focus ring #fff 19.03:1.
  - Card, Lucent (thick glass, sampled at 1100px and 375px with `scripts/contrast.mjs` in the Shapes repository): title `--ink` at least 15.73:1, text and list `--ink-quiet` at least 10.24:1, the price's period `--ink-quiet` 10.24:1; the check marks are `--ink`. Tactile (paper): title and price #111 17.14:1, text and list #3a3a3f 10.26:1, the period #55555a 6.73:1, the check marks --field 7.08:1.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, anchor links jump instead of scrolling, and the components fade in place as each one's README says.

## Customise

| Token | What it changes |
|---|---|
| `--lucent-ground` | Lucent: the near-black under everything |
| `--lucent-aurora-1` … `--lucent-aurora-4` | Lucent: the four lights in the ground (top left, top right, middle, bottom left). Use your own colours to make the site yours; keep them saturated and the ground dark |
| `--lucent-accent` | Lucent: the gradient on an `<em>` in `.sh-display` |
| `--field`, `--deep` | Tactile: the field and the hard shadow under paper |
| `--sun` | Tactile: the colour of an `<em>` in `.sh-display` |
| `--ink`, `--ink-quiet` | text on glass (a surface): the strong and the quiet strength. Every Lucent component reads these two |
| `--on-ground`, `--on-ground-quiet` | text straight on the page's ground: `.sh-page`, `.sh-kicker`, `.sh-lede`, `.sh-foot`, `.sh-muted`, `.sh-tile-text` |
| `--bed` | Graphic: the flat ground. Keep it dark: the quiet text is measured on #101010 |
| `--sh-columns`, `--sh-grid-min` | the most tiles across, and the narrowest a column may get, on a `.sh-grid` |
| `--sh-gutter` | the space either side of `.sh-main` (default `clamp(1.25rem, 6vw, 6rem)`) |

Set tokens on `:root` in a stylesheet linked after the kit's:

```css
:root { --lucent-aurora-1: #ff9f1c; --lucent-aurora-3: #0b6e4f; }
```

**A brighter ground.** The kit's contrast numbers are measured on its own ground, the dark page with four soft lights. If your application puts the page over lighter art (a lit photograph, a bright album cover), measure the quiet text on that (`node scripts/contrast-app.mjs`), and change the token once on your application's root instead of overriding each selector:

```css
:root { --on-ground-quiet: rgb(255 255 255 / .9); }   /* one value; every quiet line on the ground follows */
```

If glass sits over that art, set `--lucent-thick` (and `--lucent-thick-filter`) once the same way. Don't write a white alpha on a selector: the kit checks that its own skins never do.

## Browser support

Needs `:has()`, `aspect-ratio`, `object-fit` and CSS math functions (`min()`, `max()`), which current Chrome, Edge, Safari and Firefox all have. Checked with the Chromium, WebKit and Firefox engines in Playwright 1.62.
