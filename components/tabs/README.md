---
name: Tabs
summary: A few views of one thing, side by side, with the selection moving to the one you choose.
status: stable
---

# Tabs

A few views of one thing, side by side, with the selection moving to the one you choose. Use it for two to five short, parallel views of the same subject: Overview, Process, Outcome.

Don't use it to filter a list (use the Filter), to move between pages (use links), or when people need to compare the views (put them on one page). If the labels don't fit on a phone in one row, there are too many. (Graphic sets them as columns that wrap into even rows, so it holds up to six; past that there are too many there too.)

## Anatomy

```html
<div class="sh-tabs">
  <div role="tablist" aria-label="Harbourlight">
    <span class="sh-tabs-thumb" aria-hidden="true"></span>
    <button type="button" role="tab" aria-selected="true" aria-controls="p-overview">Overview</button>
    <button type="button" role="tab" aria-selected="false" aria-controls="p-process">Process</button>
  </div>
  <div role="tabpanel" id="p-overview"><p>Berth planning for a container port, on one tide-aware timeline.</p></div>
  <div role="tabpanel" id="p-process"><p>A month on the quay at night, then weekly tests with the planners.</p></div>
</div>
```

- `.sh-tabs` is the card: tab list on top, panels below.
- `[role="tablist"]` holds the `.sh-tabs-thumb` (the selection indicator, decorative) and the tabs, which share the width equally. In Graphic they are even columns, each under a rule of its own, that wrap into balanced rows (2 + 2, 3 + 2, 3 + 3) when one row is too narrow.
- A panel holds ordinary content: a heading (`<h3 class="sh-card-title">`), paragraphs, a list (`.sh-checks`), a picture (`.sh-art`). `.sh-tabs` is already the surface, so don't put an `.sh-card` inside it.
- Each tab names its panel with `aria-controls`; the script gives tabs ids and panels `aria-labelledby`.
- **You don't hide the other panels.** `createTabs()` puts `hidden` on every panel but the selected one, and the kit's stylesheet makes `hidden` win over any `display` of yours (`display: none !important` inside Shapes components). Don't add `hidden` or your own show/hide CSS to the panels. Without script every panel shows, one under another.

## Behaviour

```js
import { createTabs } from "./shapes/components/tabs/tabs.js";

const tabs = createTabs(element);
tabs.select(1);        // by index, or pass the tab element
tabs.selected();       // the selected tab

element.addEventListener("sh-tabs-change", e => { e.detail.tab; e.detail.panel; });
```

- Automatic activation: arrow keys move focus and select in the same step, so the panel always shows the focused tab.
- Roving tabindex: only the selected tab is in the Tab order. Tab moves on into the panel (which is focusable itself when it holds no controls).
- **Disabled:** put `disabled` or `aria-disabled="true"` on a tab. It dims to `--sh-disabled`, answers no pointer, and the arrow keys, Home and End pass over it. A disabled tab that is selected (by you, at creation or with `tabs.select()`) stays selected and its panel shows; its indicator dims and its words stay readable on it. If it is `aria-disabled` it stays the Tab stop; a natively `disabled` tab can't take focus, so the first tab that can is the Tab stop, and Tab lands on a tab whose panel isn't showing. So use `aria-disabled` on a tab that may be selected. Say why in words near the tabs: a Tooltip on a tab that isn't selected can't be reached with Tab.
- The indicator glides to the chosen tab on the language's spring. It is the same glide as the Filter's thumb (`glide()` in `motion.js`), from wherever it is, so quick presses never jump. Graphic's titles may stand on two rows, so nothing glides there: the chosen column's own rule is drawn in from its start on the spring and stops, and the thumb is hidden.
- The new panel's content arrives with the language's reveal, while the card eases to the new panel's height on the spring.

## Motion

| | Lucent | Tactile | Graphic |
|---|---|---|---|
| Indicator | a lit glass pill, flat 36% white with a bright top rim and a soft glow, glides over a dark track | a field-blue key pressed into the paper (shaded at its top edge) bounces across | the titles are column heads on the ground, each under a 1px rule of its own; the chosen column's rule is drawn 4px heavy in the accent from its start and stops. Nothing glides |
| Spring | k340 c26 m1 · 402ms · 4.4% overshoot | k440 c26 m1 · 471ms · 8.4% overshoot | k700 c53 m1 · 200ms · no overshoot |
| Panel | content condenses out of a 10px blur, scale 0.94 → 1, 22ms apart, 340ms | content pops from scale 0.86 and 8px down, 40ms apart, on the bounce | content slides up 8px and fades in, 18ms apart, 200ms |
| Height | the card eases to the new height on the spring | the card eases to the new height on the bounce | the space below eases to the new height and stops |

## Accessibility

- `role="tablist"`, `role="tab"` with `aria-selected` and `aria-controls`, `role="tabpanel"` with `aria-labelledby`. Name the tab list with `aria-label`.
- **← / →** move and select, wrapping at the ends; in a right-to-left page **←** is next. **Home / End** go to the first and last tab. All of them skip a disabled tab (`rove()` in `components/rove.js`). **Tab** goes on into the panel.
- Contrast, measured with Shapes Color Lab on the rendered pixels (Lucent sampled over the hot spot of `.sh-art-1`, the brightest place the card sits):

| Pair | Lucent | Tactile |
|---|---|---|
| Selected label on the indicator | #fff on the lit pill: 5.03:1 | #fff on --field: 7.80:1 |
| Other labels | `--ink-quiet` on the track: 10.75:1 | #55555a on paper: 6.73:1 |
| Indicator against its track (non-text, 3:1) | 3.13:1 | --field on paper: 7.08:1 |
| Panel heading | #fff on glass: 9.76:1 | #111 on paper: 17.14:1 |
| Panel text | `--ink-quiet` on glass: 7.86:1 (5.38:1 over the brightest art, a6) | #3a3a3f on paper: 10.26:1 |

- Disabled, measured with `scripts/contrast.mjs` (inactive controls are exempt from 1.4.3; the aim is 3:1): a tab's words Lucent 2.84:1, Tactile 2.05:1. Disabled and selected, the words on the dimmed indicator: Lucent white 9.80:1, Tactile white 2.52:1.
- Focus ring: Lucent 2px white inside the tab; Tactile 2.5px #111 around the tab.
- Contrast, Graphic, on the ground (#101010), where there is no card: the chosen title #fff 19.03:1; the others `--on-ground-quiet` 10.03:1; each column's rule (non-text) 4.53:1, the chosen one's accent rule 16.42:1; panel heading #fff 19.03:1; panel text `--on-ground-quiet` 10.03:1. Disabled, a title is dimmed from white, 4.53:1; disabled and chosen, the dimmed accent rule 4.05:1. The focus ring is 2px white, 19.03:1, 2px outside the column (the tabs keep 8px of room for it inside their edge) and 6px outside a panel, clear of its words.

## Reduced motion

With `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, the indicator fades in under the new tab (in Graphic, the chosen column's rule fades in where it is) and the panel fades in place over 120ms. Nothing glides, scales or changes height over time.

## Customise

| Token | What it changes |
|---|---|
| `--morph-ms`, `--morph-ease` | the glide and the height change |
| `--reveal` | how the panel's content arrives (`condense` or `pop`) |
| `--lucent-thick`, `--lucent-thick-filter` | Lucent: the glass of the card |
| `--paper`, `--field`, `--deep` | Tactile: the card, the selected key and its shaded edge |
| `--accent` | Graphic: the rule over the chosen column |

## Browser support

Plain buttons, ARIA and the Web Animations API, with `linear()` easing for the spring. Checked with the Chromium, WebKit and Firefox engines in Playwright.
