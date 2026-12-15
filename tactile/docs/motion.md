---
summary: One spring for the whole language, a quick exit, and a reduced-motion mode that still explains what changed.
---

# Motion

Every movement in Tactile answers one of three questions: where did this come from, where did it go, and what changed? Movement that answers none of them was removed.

## One spring

Tactile uses one spring for everything that arrives or changes shape: k440 c26 m1 · 471 ms · 8.4% overshoot. A single spring is what makes a language feel like one material rather than a set of effects. The spring is written as a CSS `linear()` easing, sampled from the real spring equation, so it runs on the compositor with no JavaScript animation loop.

## Arriving and leaving

- **Lucent** condenses things out of light. They start slightly smaller and blurred and come into focus on the spring. Its items follow 22 ms apart.
- **Tactile** pops things up from smaller, and they overshoot a little and land. Its items drop into place 30–40 ms apart.

Leaving is always quick and eased in, at 140–160 ms. Nobody waits to watch something go. Exits are held with a `data-closing` attribute until they finish, so they play in every browser before the element is hidden.

## Where it comes from

Things grow out of the place that caused them:

- a menu grows from the corner nearest its button;
- the lightbox grows out of the tile you opened;
- the island changes shape from the bar into the card.

The origin is what lets someone follow the change without reading it.

## Reduced motion

Under `prefers-reduced-motion: reduce`, or `html[data-motion="reduce"]`, nothing travels or scales. The end state and the information stay, and changes cross-fade over 120 ms so they never jump-cut. Every component's docs describe exactly what it does in this mode.

## Tuning

You can change the spring for the whole language with two tokens (see [Tokens](tokens.md)). Keep the overshoot under about 10%. More than that reads as a toy, which is a different language.
