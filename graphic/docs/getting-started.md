---
summary: Install the kit, start the page from the page layer, then add the components you need.
---

# Getting started

Graphic is one of the three design languages of Shapes UI. In file names a language is still called a collection (`collections/graphic.css`). It is plain HTML, CSS and a little JavaScript. There is no build step and no framework. One command copies the kit into your project; you link one stylesheet and import the components you use.

## 1. Add the files

```sh
npx shapeslab graphic
```

This puts the kit in `shapes/` (`shapes.css`, `collections/`, `components/`, these guides and `llms-full.txt`) and the skill for coding assistants in `.agents/skills/graphic/` and `.claude/skills/graphic/`. Paths in these docs (`./shapes/…`) are written for a page at the site's root, next to the `shapes/` folder; from a page or script in a subfolder, go up (`../shapes/…`). Open the page through a local server (`npx serve`, or `python3 -m http.server`), not by double-clicking it: module scripts do not run from a `file://` address. Then link the language once, in the `<head>`. It brings the foundation, the page layer and every component's styles:

```html
<link rel="stylesheet" href="./shapes/collections/graphic.css">
```

That stylesheet imports each component's own file, which is the easiest form to read and edit. For production, link `./shapes/dist/graphic.css` instead: the same styles in one file and one request (about 29 KB compressed).

A whole application stays small. The two on our site, measured with everything they load (page, kit, their own styles and scripts, text compressed): Afterglow sends 73 KB and Tally 60 KB. The font stack starts with the system's font, so Apple devices fetch no font file; elsewhere the language's one font file is fetched (39 to 48 KB).

`dist/graphic.css` is built when we release. If you change a component's CSS, keep linking `collections/graphic.css`, which reads the files you changed.

### Or start from a finished site

```sh
npx shapeslab graphic --portfolio
```

This also writes a one-page portfolio into the folder: `index.html` (the page) and `portfolio.js` (its wiring). It has the navigation that opens into a contact card, a filtered grid of projects, a menu on each card, a case study per project and an FAQ. Change the words and pictures and it is yours. It never overwrites an existing `index.html`.

## 2. Start from the page layer

A new page starts from the page layer, not from a blank `<body>`. It gives you the language's ground, the type, the tile, the grid and the spacing, so the page looks designed before the first component is added. `components/page/README.md` has a whole page to copy; this is its skeleton:

```html
<body class="sh-page">
  <main class="sh-main">
    <header class="sh-hero">
      <p class="sh-kicker">Photographer · Lisbon</p>
      <h1 class="sh-display">People at work, and the light <em>after</em>.</h1>
      <p class="sh-lede">Portraits for magazines and small cultural institutions.</p>
    </header>
    <section class="sh-section" id="work" aria-labelledby="work-title">
      <h2 class="sh-title" id="work-title">Selected work</h2>
      <div class="sh-grid">
        <article class="sh-tile">
          <img class="sh-art" src="photos/salt-season.jpg" alt="A salt raker at dusk">
          <h3 class="sh-tile-title"><button class="sh-tile-open" type="button">Salt Season</button></h3>
          <p class="sh-tile-text">Portrait · Faro, 2024</p>
        </article>
      </div>
    </section>
    <footer class="sh-foot"><p>© 2026 Ines Vale</p></footer>
  </main>
</body>
```

No pictures yet? Use `<div class="sh-art sh-art-1"></div>` to `sh-art-6`, six placeholders drawn in the language's colours.

## 3. Add a component

Every component documents its markup under **Anatomy**, complete and ready to copy. Here is the menu:

```html
<button class="sh-menu-button" type="button" aria-label="More for Ward Six"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></svg></button>
<div class="sh-menu">
  <button role="menuitem" type="button"><span>Copy link</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 014 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.5"/></svg></button>
  <button role="menuitem" type="button"><span>Share…</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M5 5.5l3-3 3 3M4.5 8.5H3.5v5h9v-5h-1"/></svg></button>
</div>
```

The icons are listed in [Icons](icons.md).

## 4. Bring it to life

```html
<script type="module">
  import { createMenu } from "./shapes/components/menu/menu.js";
  createMenu(document.querySelector(".sh-menu-button"), document.querySelector(".sh-menu"));
</script>
```

Each component exports one `create…` function. It takes the element (or elements) and returns a small handle such as `open()`, `close()` or `select()`. Components that work without script, such as the switch and the page layer, say so in their docs.

## The ground

Graphic is designed to sit on a particular kind of page, and `.sh-page` gives it that page:

- **Lucent** wants rich, dark, colourful content underneath it: photography, gradients, artwork. Its glass takes its colour from whatever is behind it, so a plain white page gives it nothing to work with. The ground's four lights are tokens (`--lucent-aurora-1` to `4`), so the site can be its own colour.
- **Tactile** wants a saturated colour field. Its paper objects cast a hard shadow onto it. `--field` sets the colour.
- **Graphic** wants a flat, near-black ground and your own words and pictures set straight on it. There are no cards and no shadows; only what floats over the page (a menu, a dialog, a toast) gets a plate. `--bed` sets the ground, and `--accent` the one colour, kept for what you act on and what is chosen.

Use one language per site. Each was designed as a whole. The components keep the same markup and class names in every language, but anything you designed yourself for one (your layout, your colours, your pictures) will need designing again for another.

## Class names

Every class starts with `sh-`, so none of them collide with yours. Anything with an `sh-` class, and everything inside it, gets a small reset of its own, so components look right on a page that has no reset. With `.sh-page` on `<body>`, that reset covers the whole page.

## Respecting reduced motion

You don't need to do anything. Under `prefers-reduced-motion: reduce`, every component keeps its end state and its information and drops the travel: things fade in place over 120 ms instead of moving. To let visitors choose for themselves, set `data-motion="reduce"` or `data-motion="full"` on `<html>`.

## Next

- [Tokens](tokens.md): the handful of values you can change.
- [Motion](motion.md): the spring, and how each component uses it.
- [Icons](icons.md): every icon the components use, as inline SVG.
- [Assistants](assistants.md): using Graphic with an AI coding assistant.
