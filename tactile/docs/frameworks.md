---
summary: Using Tactile from React, Vue, Svelte or a server-rendered app, and next to Tailwind or an app's own layered styles.
---

# Frameworks

Tactile is not written for a framework, so it works in all of them. The stylesheet styles your markup whatever rendered it. The components that need behaviour are functions you call on an element once it exists.

There are no wrapper packages in this release. What follows is the whole integration.

## The rule

Every component that listens for input is created by one function and returns an object with `destroy()`:

```js
const menu = createMenu(button, panel);   // start
menu.destroy();                           // stop: removes every listener it added
```

Creating a component again on the same element first undoes the earlier one. So a framework that runs your setup twice (React's Strict Mode does this in development) still gets one working component, and a hot reload does not stack listeners.

Server-rendered pages (Astro, Rails, Laravel, Django, Eleventy, plain files) need none of this: create the components once when the page loads.

## React

Create in an effect and return `destroy` as its cleanup.

```jsx
import { useEffect, useRef } from "react";
import { createMenu } from "./shapes/components/menu/menu.js";

export function MoreMenu({ label, onSelect }) {
  const button = useRef(null), panel = useRef(null);
  useEffect(() => createMenu(button.current, panel.current).destroy, []);
  useEffect(() => {
    const el = panel.current, pick = e => onSelect(e.detail.item.dataset.action);
    el.addEventListener("sh-menu-select", pick);
    return () => el.removeEventListener("sh-menu-select", pick);
  }, [onSelect]);
  return (
    <>
      <button ref={button} className="sh-menu-button" type="button" aria-label={label}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6" /><circle cx="10" cy="10" r="1.6" /><circle cx="15.5" cy="10" r="1.6" /></svg>
      </button>
      <div ref={panel} className="sh-menu">
        <button role="menuitem" type="button" data-action="copy"><span>Copy link</span></button>
        <button role="menuitem" type="button" data-action="remove" data-danger><span>Remove</span></button>
      </div>
    </>
  );
}
```

Two things to know:

- **The component owns some attributes** on its elements while it runs (`aria-expanded`, `data-open`, `hidden` and the like). Leave those to it: don't also set them from React state. Ask the component instead (`menu.isOpen()`), or listen for its `sh-…` events.
- **Components report through events,** named `sh-<component>-<event>` and bubbling, as in the example. Each component's page lists its own.

## Vue

```js
import { onMounted, onBeforeUnmount, ref } from "vue";
import { createTabs } from "./shapes/components/tabs/tabs.js";

const root = ref(null); let tabs;
onMounted(() => (tabs = createTabs(root.value)));
onBeforeUnmount(() => tabs.destroy());
```

## Svelte

An action is the same two calls:

```js
import { createAccordion } from "./shapes/components/accordion/accordion.js";
export const accordion = node => ({ destroy: createAccordion(node).destroy });
```

```svelte
<div class="sh-accordion" use:accordion>…</div>
```

## An app that has its own styles

Linked on its own, the kit's stylesheet is not in a cascade layer. Unlayered rules beat every layered rule, so if your app keeps its styles in layers (Tailwind v4 does), the kit's small reset wins over them inside Tactile components: your margins on a paragraph in a card, or your link styles, stop applying.

Put the kit in a layer of its own, between your reset and your components. In Tailwind v4, in the CSS file that imports Tailwind:

```css
/* first: this line fixes the order */
@layer theme, base, shapes, components, utilities;
@import "tailwindcss";
@import "./shapes/dist/tactile.css" layer(shapes);
```

Then:

- the kit beats Tailwind's reset (`base`), so its components keep their look;
- your `components` and `utilities` beat the kit, so `class="sh-button p-4"` gets your padding, and your rules for text inside a card apply.

The `@layer` line has to come before the imports: a layer is placed where it is first named. Any app with its own layers works the same way: name `shapes` after your reset and before everything else. Rules of yours that are not in any layer still beat the whole kit, so if a plain `button { … }` rule of yours changes Tactile's buttons, move it into a layer.

The components' scripts are unchanged: import them as above.

## What is tested

- The layer order above, against Tailwind v4's own order and the parts of its reset that touch the kit, in Chromium, WebKit and Firefox on every run (`scripts/check-layers.mjs`). It also checks that without the layer the fault is there, so the check can fail. It is a slice of Tailwind, not Tailwind itself.
- Creating twice and destroying are tested in the kit on every run (`scripts/check-lifecycle.mjs`).
- The React example above was run as written in React 19 with Vite, in Strict Mode: one click opens the menu, a choice reaches React state, and it works again after the component is unmounted and mounted (checked by hand on 2026-12-11; it is not part of the automatic tests).
- The Vue and Svelte examples follow the same two calls and have not been run. If one does not work in your setup, that is a bug we want to hear about.
