# Shapes UI

A UI kit in two complete design languages, for people who care how their software looks:

- **Lucent: interfaces made of light.** Glass controls above rich content. They condense out of a blur and settle on one spring (k340 c26 m1, 402 ms, 4.4% overshoot).
- **Tactile: interfaces you can press.** Bevelled paper on a colour field. Pressed rather than hovered, it lands with a bounce (k440 c26 m1, 471 ms, 8.4% overshoot).

It is plain HTML, CSS and ES modules, with no build step and no dependencies. Each piece is one function that returns `destroy()`, so it also fits React, Vue and Svelte (`docs/frameworks.md`).

Two working applications show each language doing real work and are tested with the kit: **Afterglow** (`apps/afterglow/`, Lucent, a listening room) and **Tally** (`apps/tally/`, Tactile, a week planner).

Site and docs: [shapeslab.dev](https://shapeslab.dev). Start a project with `npx shapeslab lucent` (or `tactile`).

## Run it

```sh
npm run dev      # http://127.0.0.1:4310/ : home, /lucent/, /tactile/, /apps/afterglow/, /apps/tally/, /lab/
npm run build    # regenerate the docs pages, catalogs, llms.txt and skill tables from the READMEs
npm test         # every component and both applications in Chromium, WebKit and Firefox, then the install, links and pages
npm run shoot -- menu [--motion reduce] [--film open]   # 2× screenshots of every demo state
node scripts/page.mjs lucent/ shots/lucent.png          # screenshot a site page
```

## Layout

| Path | What it is |
|---|---|
| `shapes.css` | the foundation: base timings and the reduced-motion contract |
| `collections/<c>.css`, `collections/<c>/tokens.css` | a language (a "collection" in file names): its spring, its material, and the imports of every component |
| `components/<name>/` | one component: behaviour (`<name>.js`), structure (`<name>.css`), two skins (`lucent.css`, `tactile.css`), `demo.html`, `README.md`, `test.mjs` |
| `components/page/` | the page layer: ground, type, tile, grid and section spacing. Every new page starts here |
| `components/motion.js` | shared motion helpers: tokens, reduced motion, reveal and conceal, `spring()` |
| `components/rove.js` | the keyboard for a group: one Tab stop, arrow keys, Home and End, typeahead, disabled members skipped |
| `docs/` | the guides, written once with `{{C}}` placeholders and rendered for each language |
| `skills/<c>/SKILL.md` | the skill for coding assistants, one per language |
| `index.html`, `lucent/`, `tactile/`, `site/` | the site: home, the two landing pages with their generated docs, and the site's styles |
| `studio/` | a designer's portfolio built from both languages, with a live spring tuner. `npx shapeslab <collection> --portfolio` installs the same page (`portfolio.js`) without the tuner |
| `COMPONENTS.md` | the contract every component meets. Read this before writing one |

Generated files are committed, so the site is static: `<c>/docs/`, `<c>/llms*.txt`, `llms.txt`, the catalog block in each landing page, and the table in each skill. Edit the READMEs and `docs/`, then run `npm run build`.

## Where it comes from

Shapes UI is made by Shapes (shapeslab.dev). It was built with the Shapes research instruments: the springs come from the Shapes motion model, and contrast is measured with Color Lab (`shapes-color` on npm). Nothing here needs either at run time.
