---
summary: Every icon the components use, as inline SVG to copy. No icon font and no sprite file to load.
---

# Icons

The components draw their icons as inline SVG: a stroke, no fill, in `currentColor`. Each component's stylesheet sets the size and the stroke width for the icons inside it, so paste the markup as it is and don't add `width`, `height`, `fill` or `stroke` attributes. Every icon is decorative (`aria-hidden="true"`); the button around it carries the name, as text or as an `aria-label`.

## In buttons and menu items (16 × 16)

| Icon | Used for | Markup |
|---|---|---|
| Close | Island card, Lightbox, Drawer | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>` |
| Open | a menu item that opens something | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5h7v7M12.5 3.5l-9 9"/></svg>` |
| Link | Copy link | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 014 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.5"/></svg>` |
| Share | Share… | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M5 5.5l3-3 3 3M4.5 8.5H3.5v5h9v-5h-1"/></svg>` |
| Download | Download | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M5 7.5l3 3 3-3M3.5 13.5h9"/></svg>` |
| Remove | a `data-danger` menu item | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.5 8.5h5l.5-8.5"/></svg>` |
| Previous | the Lightbox pager | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg>` |
| Next | the Lightbox pager, Drawer links | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>` |
| Plus | the Accordion (add `class="sh-accordion-icon"`) | `<svg class="sh-accordion-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>` |
| Quiet, Loud | the two ends of a Slider (a row of `.sh-slider-row`) | `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.2h2L8 3.5v9l-3.5-2.7h-2z"/></svg>` and `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.2h2L8 3.5v9l-3.5-2.7h-2z"/><path d="M10.5 6a3 3 0 010 4M12.5 4.2a5.5 5.5 0 010 7.6"/></svg>` |

## On their own (20 × 20)

| Icon | Used for | Markup |
|---|---|---|
| More | the "···" `.sh-menu-button` | `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></svg>` |
| Menu | the button that opens a Drawer | `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7h13M3.5 13h13"/></svg>` |

The Toast draws its own tick, and the Button, Checkbox and Switch draw their own marks; you never write those.

## Your own icons

Any 16 × 16 stroke icon works in a menu item or a pager button, and any 20 × 20 one on its own, if it is drawn the same way: paths only, no fills, no fixed colours. An icon-only button needs an `aria-label` that names what it does to what: "More for Salt Season", not "More".
