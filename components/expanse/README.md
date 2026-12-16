---
name: Expanse
summary: Experiment. A page wider than its window. A few places side by side, with a backdrop that moves more slowly behind them.
status: experiment
group: Page
---

# Expanse

Experiment. A page wider than its window. A few places side by side, with a backdrop that moves more slowly behind them, and you travel between them sideways. Use it for the front of something with three to five parts of equal standing, where a glimpse of the next part is an invitation: Tonight, Tides, Crew.

**This is an experiment.** It works and it is tested, but nobody has been watched using it yet, and sideways travel is less familiar with a mouse than with a finger. Its markup and its name may change. Tell us what you find.

Don't use it for a sequence people must finish (use steps), for long reading, or for more than about five places. Each place's heading is a link to its own place, as below: the next one peeks in at the edge, and pressing it travels there.

## Anatomy

```html
<main class="sh-expanse">
  <div class="sh-expanse-field" aria-hidden="true"></div>
  <h1 class="sh-expanse-title">Harbourlight</h1>
  <div class="sh-expanse-view" tabindex="0" role="region" aria-label="Harbourlight: two places, side by side">
    <div class="sh-expanse-world">
      <section class="sh-expanse-place" id="tonight" aria-labelledby="h-tonight">
        <h2 id="h-tonight"><a href="#tonight">Tonight</a></h2>
        <p>MV Tern is alongside until the 04:10 tide.</p>
      </section>
      <section class="sh-expanse-place" id="tides" aria-labelledby="h-tides">
        <h2 id="h-tides"><a href="#tides">Tides</a></h2>
        <p>High water 04:10, 5.2 metres.</p>
      </section>
    </div>
  </div>
</main>
```

- `.sh-expanse-field` is the backdrop. Give it a background, or put a picture in it. It is optional.
- `.sh-expanse-title` names the whole, small and still above the places. It is optional. The big type is each place's heading.
- Each place's `<h2>` holds a link to its own place (`<a href="#tonight">`): the headings are the navigation, so there is no separate row of links repeating them. A link to `#<place id>` anywhere else inside the Expanse works the same way.
- `.sh-expanse-view` is the window onto the places. It needs `tabindex="0"`, `role="region"` and a name, so the keyboard can reach it and a screen reader can say what it is.
- `.sh-expanse-place` is a place. Each needs an `id` and a heading.
- Without the script the places stack down the page, in order, and the links are ordinary links.

## Behaviour

An experiment is not part of the language's stylesheet, so nobody pays for one they do not use. Add its two files after the language's, structure then skin:

```html
<link rel="stylesheet" href="./shapes/components/expanse/expanse.css">
<link rel="stylesheet" href="./shapes/components/expanse/lucent.css">   <!-- or tactile.css, graphic.css -->
```

```js
import { createExpanse } from "./shapes/components/expanse/expanse.js";

const expanse = createExpanse(element);          // createExpanse(element, { depth: 0.38 })
expanse.go("tides");                             // by id, index or the place itself; { animate: false } to arrive at once
expanse.current();                               // the current place
expanse.destroy();

element.addEventListener("sh-expanse-change", e => { e.detail.place; });
```

- **Touch and trackpad.** The browser's own scrolling, snapping to the start of each place. Each place stops short of the window's edge, so the next one shows.
- **Mouse.** Drag the page sideways. A drag of more than 30px always moves on to the next place; a throw lands on the place it was heading for.
- **Wheel.** A notch of a wheel is one place.
- **Keyboard.** With the window focused, **← / →** move one place and **Home / End** go to the first and last.
- **Links.** A link to a place travels there sideways, hands focus to the place's heading, and carries `aria-current="location"` while its place is the current one.
- `depth` is how far the backdrop travels, as a part of the journey: 0 is still, 1 moves with the places. The default is 0.38.

## Motion

The backdrop rides the scroll position itself, as a scroll-driven animation: the browser moves them in the same frame as the scroll, with no script between. Where a browser has no scroll-driven animation it stays still, and nothing else changes.

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Place heading | up to 112px, semibold, on the backdrop | up to 112px, extra bold, paper on the colour field | up to 72px, bold, on the ground |
| Title | 15px, quiet, on the backdrop | 15px, bold, paper on the colour field | 15px, semibold, quiet |
| Places | headings on the backdrop; what is read at length goes on glass (`.sh-card`) | headings on the field; what is read at length goes on paper (`.sh-card`) | a folio rule: one hairline runs across every place and on out of the window, each place standing on it with its number (01, 02…). The current number is lit and the accent is drawn along the rule at its start, 200ms, and stops. The rule and the next number at the edge say there is more |

## Accessibility

- The window is a named region that takes focus, so it can be scrolled from the keyboard.
- Each place is a section named by its heading. A link moves focus to that heading, so reading carries on from the place you went to.
- The headings are links, so they are in the Tab order; the current place's carries `aria-current="location"`.
- Everything a drag does, a link or a key does too.
- Graphic, measured over the brightest part of the demo's backdrop (#1d1d1d): headings #fff 16.86:1; the numbers and the title `--on-ground-quiet` 9.24:1; the rule (non-text) 4.43:1; the accent on it 14.55:1. In forced colours the rule is a border and the current number is underlined in Highlight.
- Not yet done: contrast measured with Shapes Color Lab over your own backdrop (type sits directly on it), and a pass with a screen reader.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the backdrop stays still, and a link or a key arrives at once with the places fading in over 120ms. Scrolling by hand is unchanged: it is the person's own movement.

## Limits

- Type sits on the backdrop, so a busy or bright picture needs a scrim of your own.
- Some mice report a wheel as a stream of small steps. Those are treated as a trackpad, and in Chromium a short roll snaps back.
- The browser's back button does not step through places.

## Customise

| Token | What it changes |
|---|---|
| `--expanse-peek` | how much of the next place shows at the edge |
| `--expanse-pad` | the space around each place, and beside the title |
| `--expanse-place-width` | a fixed width for every place, in place of the window's width less the peek |

## Browser support

Scroll snap everywhere. Scroll-driven animation for the backdrop: Chrome and Edge 115, Safari 26, Firefox 159; elsewhere they stay still. Checked with the Chromium, WebKit and Firefox engines in Playwright; not yet on a phone in the hand.
