# Making a Shapes component

This is the contract every component in Shapes meets. The menu (`components/menu/`) is the worked example. When this page and the menu disagree, follow the menu and fix this page.

## What Shapes is

Shapes has two opinionated collections of animated interface components. They share behaviour and differ in personality.

- **Lucent** treats the controls as a luminous layer above rich content.
  - Material: blurred, saturated glass with a hairline rim.
  - Motion: one spring (k340 c26 m1, 402 ms, 4.4% overshoot). Things condense out of a blur.
  - Ground: dark, colourful content.
- **Tactile** treats the interface as a physical thing.
  - Material: bevelled paper on a hard shadow, sitting on a saturated colour field.
  - Motion: a confident bounce (k440 c26 m1, 471 ms, 8.4% overshoot). Things pop in and are pressed rather than hovered.

The bar is Apple's own interfaces. Every component needs a reason to move: it shows where something came from, where it went, or what changed. A component that only decorates does not ship.

## Folder

```
components/<name>/
  <name>.js       behaviour: one exported create<Name>(element, options) → small handle object
  <name>.css      structure only: layout, sizing, states. No colour, no material, no motion personality
  lucent.css      Lucent skin: look and motion
  tactile.css     Tactile skin: look and motion
  graphic.css     Graphic skin: look and motion
  demo.html       the live demo (see below)
  README.md       the docs page (see below)
  test.mjs        the behaviour test (see below)
```

Add each skin to its collection (`collections/lucent.css`, `collections/tactile.css`, `collections/graphic.css`) as two `@import` lines, structure first and skin second. Class names start with `sh-` (for example `.sh-switch`), and so do the names of its parts (`.sh-switch-thumb`); the foundation's reset keys on that prefix, so a class without it gets no reset. The page around components (ground, type, tile, grid, section spacing) is the page layer in `components/page/`; a demo uses it rather than styling its own page. State lives in attributes such as `data-open`, `data-state`, `aria-*` and `:popover-open`, never in classes added by script.

## Behaviour (JS)

- Plain ES modules with no dependencies. Import helpers from `../motion.js`: `token`, `ms`, `reduced`, `reveal`, `conceal`, `settled` and `spring`; `arrive` and `leave` (the reveal and exit, with the reduced-motion fade built in), and `flip` (reorder: things glide from where they were, the way the Filter and the List move).
- Read the numbers from the collection's tokens (`--morph-ms`, `--morph-ease`, `--reveal`, `--exit`). Never hard-code a collection's timing in JS.
- Start from the platform: `<dialog>`, `popover`, `<details>`, native inputs, `@starting-style`, anchor positioning and View Transitions. Use script only where the platform can't do the job, and leave a fallback where support is uneven.
- A form control is labelled, described and judged through the Field (`components/field/README.md`): its label (or a group's `<legend>`), its hint and its message live in a `.sh-field` or `fieldset.sh-field`, and `createField()` wires `aria-describedby` and `aria-invalid` and chooses the message. A new input builds on it rather than drawing its own error.
- Emit `sh-<name>-<event>` CustomEvents for anything a page needs to react to.
- Start with `const { on, signal, destroy } = instance(el, createName)` from `../motion.js`. Listen with `on(target, type, fn)`, never `addEventListener`, and undo anything else (an observer, a timer) on `signal`'s abort. Return `destroy` in the API. That is what makes a component safe to create twice and to remove (`scripts/check-lifecycle.mjs`).
- No `innerHTML` with caller data.
- A group whose members the arrow keys move between (tabs, options, menu items, a toolbar, a grid) uses `rove()` from `../rove.js`: one Tab stop, the arrows for its axis, Home and End, typeahead, and unavailable members skipped. Its options are at the top of that file. Don't write arrow keys by hand.
- `unavailable(el)` from `../rove.js` is the one test for "disabled" in script: `disabled` or `aria-disabled="true"`.

## Motion rules

- Use the collection spring for things that arrive or change shape. Leaving is fast and eased in, using `--exit` (about 150 ms). Nobody waits to watch something go.
- Hold exits with `data-closing` until the transition ends, so they play before `hidden` or `hidePopover()` takes effect.
- Write every distance and scale through `--sh-move`, as `calc(<travel> * var(--sh-move))` or `calc(1 - .14 * var(--sh-move))`, and every duration that moves as `max(var(--sh-fade), calc(var(--morph-ms) * 1ms * var(--sh-move)))`.
- Under reduced motion (`prefers-reduced-motion` or `html[data-motion="reduce"]`), keep the end state and the information and drop the travel. Things fade in place over 120 ms; they never jump-cut.
- Lucent uses blur as its arrival language. Tactile uses scale with overshoot plus the hard shadow. Don't swap them.

## Looks

- Lucent is white text on glass:
  - thin glass (`--lucent-thin`) for chrome over content;
  - thick glass (`--lucent-thick`) wherever lines of text are read.
  - text reads the four ink tokens and never a written white: `--ink` and `--ink-quiet` on a surface, `--on-ground` and `--on-ground-quiet` straight on the ground. Never write a white alpha for text (`scripts/check-dist.mjs` fails on it). Hierarchy below "quiet" comes from size and weight, not from a fainter white. Something that can sit in either place (a Field, a Setting row) uses the surface pair, which is the stricter one.
  - Focus ring: 2px white.
- Tactile is `#111` on `--paper`:
  - selected is `--field` with white text;
  - pressable actions sit on a ledge (`0 4px 0` darker shade) and go down when pressed;
  - danger is `--press` `#da3541`.
  - Focus ring: 2.5px `#111`.
- Reuse the materials in `collections/<c>/tokens.css`. If your component floats, add its class to the material selector there rather than copying the material.
- Type: Lucent uses `--lucent-font` (SF / Inter), weights 400–600. Tactile uses `--tactile-font` (SF Rounded), weights 500–800.

## States

- Disabled is one look: the control dims its whole self to `--sh-disabled` (0.45 in `shapes.css`; Tactile sets 0.6 in its tokens, since paper is light) and stops answering the pointer. It does not light and it does not go down. Don't write another opacity. Becoming disabled has no motion.
- In a group (Filter options, Tabs, Menu items), a disabled member is skipped by the keys, whether it is `disabled` or `aria-disabled="true"`. `rove()` does this.
- A control on its own (an Accordion item, a List row's main control) takes `aria-disabled="true"`: it stays in the Tab order, so a Tooltip or a hint can say why, and the component ignores it. A native `disabled` still works and leaves the Tab order.
- Script can still do what the user can't: `select()` and `open()` work on a disabled member.
- In forced colours, disabled words and edges are `GrayText` at full strength (the block at the end of `shapes.css`).

## Contrast (measured, not assumed)

Every text/background pair must reach WCAG AA (4.5:1 for body text, 3:1 for large text and for non-text indicators). Measure it with Shapes Color Lab:

```sh
node ~/Sites/shapes/packages/color-lab/dist/cli.js measure --fg "#fff" --bg "#da3541"
node ~/Sites/shapes/packages/color-lab/dist/cli.js fix --fg "#fff" --bg "#ff5a5f"    # nearest passing colour
```

On glass the background is not a colour, so measure the rendered pixels: `node scripts/contrast.mjs <component> <state> "<selector>" [collection]` does this and prints the lowest ratio. By hand: Hide the text and turn off transitions, take a screenshot of the area behind the text over the brightest demo art, and pass the sampled colours to Color Lab (`run measure --json` with `backgroundSamples`). If it fails, thicken the glass; don't darken the art.

## demo.html

This is a single page that loads `../demo.js` (which picks the collection from `?collection=lucent|tactile|graphic` and injects the stylesheets) and shows the component on its real ground. Use the shared sample art (`.sh-art.sh-art-1`–`.sh-art-6`) and `.demo-card` from `components/demo.css`. End with:

```js
demoStage({
  async play() { /* one short performance of the component, ~2 s, ending where it began */ },
  states: { rest() {}, open() {}, /* every state worth looking at, each leaves the page in that state */ },
});
```

The site embeds demos in iframes and sends `{shapes: "play"}` and `{shapes: "motion", value: "reduce"}`. `demo.js` handles both.

## README.md

```
---
name: Switch
summary: One sentence, plain words.
status: stable | preview
---
```

Then these sections in this order: **Anatomy** (the complete markup, ready to copy: every `<svg>` written out from `docs/icons.md`, no `…` in place of markup; then bullets naming each part), **Behaviour** (the JS API in a code block, then bullets), **Motion** (a two-column table, Lucent | Tactile, with the real numbers), **Accessibility** (roles, keys, labels, measured contrast), **Reduced motion**, **Customise** (the tokens that matter), and **Browser support** (features named, no version numbers). Open with when to use it and when not to. The site is generated from these files, so keep them true.

## test.mjs

```js
export default async function test({ page, collection, browser, assert, wait }) { … }
```

It runs against `demo.html` in Chromium, WebKit and Firefox, in every collection. A shared engine has no folder, so its test sits beside it: `components/rove.test.mjs` runs against `components/rove.test.html` (`node scripts/test.mjs rove`). Cover the keyboard path, focus return, the ARIA state, and one reduced-motion assertion: nothing scales or travels.

WebKit skips buttons on Tab unless macOS "Keyboard navigation" is on, so a test that Tabs to a button passes in Chromium and Firefox and fails in WebKit. Focus the button directly, or use the arrow keys the component defines.

## Done means

1. `node scripts/test.mjs <name>` passes in all 6 runs (3 engines × 2 collections) with no page errors.
2. `node scripts/shoot.mjs <name>` and `node scripts/shoot.mjs <name> --motion reduce` have produced every state, and you have **looked at every image** at 2× and fixed what was off: alignment, clipping, optical centring, ring overlap, and text over art.
3. `node scripts/shoot.mjs <name> --film <state>` shows the motion doing what the README says.
4. Contrast for every text pair is measured, and the numbers are in the README.
5. It works at a 375px-wide viewport.
6. `node scripts/shoot.mjs <name> --forced` (Windows high contrast) still shows every edge, selection and state. Fills and shadows are gone there; the block at the end of `shapes.css` gives surfaces an edge and selections the system highlight. Add your piece to it if it draws itself with a fill.
