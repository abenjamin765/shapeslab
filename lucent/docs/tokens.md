---
summary: The values you can change, and the ones you shouldn't need to.
---

# Tokens

Tokens are CSS custom properties on `:root`. Override them in your own stylesheet, after the kit's:

```css
:root { --field: #0f7a5a; }
```

## Motion

| Token | Lucent | Tactile | What it does |
|---|---|---|---|
| `--morph-ms` | 402 | 471 | how long the spring takes to settle, as a bare number in milliseconds |
| `--morph-ease` | `linear(…)` | `linear(…)` | the spring itself, sampled as a CSS `linear()` easing |
| `--spring-k`, `--spring-c`, `--spring-m` | 340, 26, 1 | 440, 26, 1 | the spring's stiffness, damping and mass, kept for tools that regenerate the curve |
| `--exit` | 160ms ease-in | 140ms ease-in | how things leave |
| `--reveal` | `condense` | `pop` | how content arrives: out of a blur, or popping up |

Change `--morph-ms` and `--morph-ease` together, because the duration is the time the curve takes to settle. To make a new spring, use `spring()` from `components/motion.js`:

```js
import { spring } from "./shapes/components/motion.js";
const s = spring({ stiffness: 300, damping: 22, mass: 1 });
document.documentElement.style.setProperty("--morph-ms", s.ms);
document.documentElement.style.setProperty("--morph-ease", s.easing);
```

## Your own text and surfaces, in either language

Both languages define these, so a piece you write yourself works in both.

| Token or class | What it does |
|---|---|
| `--ink`, `--ink-quiet` | text on a surface (glass or paper), and its quieter second line |
| `--on-ground`, `--on-ground-quiet` | text placed straight on the ground (the aurora or the field) |
| `.sh-surface` | the language's material on your own element: glass with its rim in Lucent, bevelled paper on its hard shadow in Tactile |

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

## The page

| Token | What it does |
|---|---|
| `--lucent-ground` | Lucent: the dark colour under the page |
| `--lucent-aurora-1` to `--lucent-aurora-4` | Lucent: the four lights that colour the page: top left, top right, lower middle and bottom left |
| `--lucent-accent` | Lucent: the gradient on the `<em>` in a display heading |
| `--sun` | Tactile: the yellow of the `<em>` in a display heading |
| `--sh-gutter` | the space either side of `.sh-main` (`clamp(1.25rem, 6vw, 6rem)`) |
| `--sh-columns` | how many columns an `.sh-grid` has on a wide screen (2) |
| `--sh-grid-min` | the narrowest a grid column may get before the grid drops a column (17rem) |
| `--sh-gap` | the space between tiles (1.75rem) |

## Foundation

`shapes.css` holds `--sh-move` (1, or 0 under reduced motion) and `--sh-fade` (120 ms). Components multiply every distance by `--sh-move`, which is how reduced motion keeps the end state and drops the travel. Leave these two alone.
