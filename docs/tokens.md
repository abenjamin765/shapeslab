---
summary: The values you can change, and the ones you shouldn't need to.
---

# Tokens

Tokens are CSS custom properties on `:root`. Override them in your own stylesheet, after the kit's:

```css
:root { --field: #0f7a5a; }
```

## Motion

| Token | Lucent | Tactile | Graphic | What it does |
|---|---|---|---|---|
| `--morph-ms` | 402 | 471 | 200 | how long the spring takes to settle, as a bare number in milliseconds |
| `--morph-ease` | `linear(…)` | `linear(…)` | `cubic-bezier(.2, .8, .2, 1)` | the spring itself, sampled as a CSS `linear()` easing; Graphic's is critically damped, so a curve with no overshoot draws it |
| `--spring-k`, `--spring-c`, `--spring-m` | 340, 26, 1 | 440, 26, 1 | 700, 53, 1 | the spring's stiffness, damping and mass, kept for tools that regenerate the curve |
| `--exit` | 160ms ease-in | 140ms ease-in | 120ms ease-in | how things leave |
| `--reveal` | `condense` | `pop` | `slide` | how content arrives: out of a blur, popping up, or sliding a short way into place |

Change `--morph-ms` and `--morph-ease` together, because the duration is the time the curve takes to settle. To make a new spring, use `spring()` from `components/motion.js`:

```js
import { spring } from "./shapes/components/motion.js";
const s = spring({ stiffness: 300, damping: 22, mass: 1 });
document.documentElement.style.setProperty("--morph-ms", s.ms);
document.documentElement.style.setProperty("--morph-ease", s.easing);
```

## Your own text and surfaces, in any language

Every language defines these, so a piece you write yourself works in each.

| Token or class | What it does |
|---|---|
| `--ink`, `--ink-quiet` | text on a surface (glass or paper), and its quieter second line |
| `--on-ground`, `--on-ground-quiet` | text placed straight on the ground (the aurora, the field or the flat ground) |
| `.sh-surface` | the language's material on your own element: glass with its rim in Lucent, bevelled paper on its hard shadow in Tactile, a flat plate with a hairline in Graphic |

The quiet colours are measured on each language's own ground. Over your own pictures or a recoloured field, measure them again.

## Lucent's glass

| Token | What it does |
|---|---|
| `--lucent-thin`, `--lucent-thin-filter` | the glass that floats over content: a light tint and a strong blur |
| `--lucent-thick`, `--lucent-thick-filter` | the glass that text is read on, used by menus and toasts and by the island once you scroll. Keep it at least this thick, or the text will fail contrast over bright art |
| `--lucent-font` | the type |
| `--focus` | the focus ring |
| `--focus-field` | Tactile only: the ring's colour where it is drawn on the field (the ring on paper stays `--focus`). `#ffd23f` on the blue field is 5.4:1. If you change `--field`, keep this at 3:1 or more against it |

## Tactile's paper

| Token | What it does |
|---|---|
| `--paper` | the surface of every object |
| `--field` | the colour everything sits on, and the selected state |
| `--deep` | the hard shadow under objects |
| `--press`, `--press-deep` | primary buttons and their ledge. White text on `--press` measures 4.60:1; check yours with a contrast tool if you change it |
| `--bevel` | the light and dark edges that make paper look thick |
| `--tactile-font` | the type (SF Rounded where it exists) |

## Graphic's ground and plate

| Token | What it does |
|---|---|
| `--bed` | the flat ground everything is set on (#101010) |
| `--panel` | the plate under what floats: a menu, a dialog, a toast, the island |
| `--line`, `--line-strong` | a rule that divides, and the hairline that bounds a control (4.5:1 on the ground and on a plate) |
| `--tint`, `--tint-hover`, `--tint-press` | the white wash behind a control that is hovered or pressed |
| `--accent`, `--on-accent` | the one colour, and the text on it: kept for what you act on and what is chosen. Set both, and keep them 4.5:1 apart |
| `--trouble` | errors |
| `--focus` | the focus ring: white, 2px clear of what it marks |
| `--graphic-font` | the type |

## The page

| Token | What it does |
|---|---|
| `--lucent-ground` | Lucent: the dark colour under the page |
| `--lucent-aurora-1` to `--lucent-aurora-4` | Lucent: the four lights that colour the page: top left, top right, lower middle and bottom left |
| `--lucent-accent` | Lucent: the gradient on the `<em>` in a display heading |
| `--sun` | Tactile: the yellow of the `<em>` in a display heading |
| `--bed` | Graphic: the flat ground under the page. Keep it dark: the quiet text is measured on #101010 |
| `--sh-gutter` | the space either side of `.sh-main` (`clamp(1.25rem, 6vw, 6rem)`) |
| `--sh-columns` | how many columns an `.sh-grid` has on a wide screen (2) |
| `--sh-grid-min` | the narrowest a grid column may get before the grid drops a column (17rem) |
| `--sh-gap` | the space between tiles (1.75rem) |

## Foundation

`shapes.css` holds `--sh-move` (1, or 0 under reduced motion) and `--sh-fade` (120 ms). Components multiply every distance by `--sh-move`, which is how reduced motion keeps the end state and drops the travel. Leave these two alone.
