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

## Server rendering

Importing a component's script only defines it: nothing reads `document`, `window` or `navigator` until you call a function. So a server can import any component, as Next.js, Astro and SvelteKit do when they render on the server. Create the component where only the browser runs: in an effect, in `onMount`, in an action.

In Next.js's App Router, the component that calls `createMenu()` and the like is a client component: its file starts with `"use client"`. Import the stylesheet in `app/layout.js`:

```js
import "../shapes/dist/tactile.css";
```

## React

Create in an effect and return `destroy` as its cleanup. The imports below are written for a file in `src/` of a Vite app, with `shapes/` at the project's root where `npx shapeslab tactile` puts it.

```jsx
import { useEffect, useRef } from "react";
import { createMenu } from "../shapes/components/menu/menu.js";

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

When you need a component's methods, keep what it returns in a ref. A dialog that renames, and a toast that confirms:

```jsx
import { useEffect, useRef, useState } from "react";
import { createDialog } from "../shapes/components/dialog/dialog.js";
import { createToaster } from "../shapes/components/toast/toast.js";

export function Project() {
  const [name, setName] = useState("Ward Six");
  const dialog = useRef(null), toast = useRef(null);
  useEffect(() => createDialog(dialog.current).destroy, []);
  useEffect(() => { toast.current = createToaster(); return toast.current.destroy; }, []);   // one toaster per page: in an app, make it in your top component
  function closed(e) {
    if (e.currentTarget.returnValue !== "save") return;
    const next = new FormData(e.currentTarget.querySelector("form")).get("name");
    setName(next);
    toast.current(`Renamed to ${next}`);
  }
  return (
    <>
      <h2>{name}</h2>
      <button className="sh-button" type="button" commandfor="rename" command="show-modal">Rename…</button>
      <dialog ref={dialog} className="sh-dialog" id="rename" closedby="any" aria-labelledby="rename-title" onClose={closed}>
        <form method="dialog">
          <h2 id="rename-title">Rename project</h2>
          <label>Name <input name="name" defaultValue={name} required /></label>
          <div className="sh-dialog-actions">
            <button type="button" commandfor="rename" command="close" value="cancel">Cancel</button>
            <button value="save" data-primary>Save</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
```

A List whose rows React renders: React owns the rows, and List only moves them. Tell the list just before the rows change, then change your state; to take a row away, let it leave first:

```jsx
import { useEffect, useRef, useState } from "react";
import { createList } from "../shapes/components/list/list.js";

export function Tasks() {
  const [tasks, setTasks] = useState([{ id: 1, title: "Obs for bed 4" }, { id: 2, title: "Call pharmacy about bed 9" }, { id: 3, title: "Restock the drug trolley" }]);
  const ul = useRef(null), list = useRef(null), next = useRef(4);
  useEffect(() => { list.current = createList(ul.current); return list.current.destroy; }, []);
  function add() {
    const id = next.current++;
    list.current.arrive();                                   // the new row arrives, the rows after it make room
    setTasks(t => [{ id, title: `Task ${id}` }, ...t]);
  }
  function toTop(task) {
    list.current.reorder();                                  // every row that shifts glides; focus stays in the moved row
    setTasks(t => [task, ...t.filter(x => x !== task)]);
  }
  async function done(task, row) {
    await list.current.leave(row);                           // it leaves and hands focus to the next row; then take it out
    setTasks(t => t.filter(x => x !== task));                // the rows after it close the gap
  }
  return (
    <>
      <button className="sh-button" type="button" onClick={add}>Add a task</button>
      <ul ref={ul} className="sh-list">
        {tasks.map(task => (
          <li key={task.id} className="sh-list-row">
            <button className="sh-list-main" type="button" onClick={() => toTop(task)}><span className="sh-list-title">{task.title}</span></button>
            <button className="sh-list-action" type="button" aria-label={`Done: ${task.title}`} onClick={e => done(task, e.currentTarget.closest("li"))}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.4 4 10 8.6 14.6 4 16 5.4 11.4 10 16 14.6 14.6 16 10 11.4 5.4 16 4 14.6 8.6 10 4 5.4z" /></svg>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
```

Link the stylesheet and put `sh-page` on `<body>` in `index.html`, which React does not render. Vite bundles the stylesheet in `vite build`.

```html
<link rel="stylesheet" href="./shapes/collections/tactile.css">
…
<body class="sh-page">
```

What to know:

- **Write `commandfor`, `command` and `closedby` in lower case.** React 19 does not know these attributes yet: it passes lower-case names through and warns about `commandFor`.
- **The component owns some attributes** on its elements while it runs (`aria-expanded`, `data-open`, `hidden`, a Field's `aria-invalid` and `aria-describedby`, and the like). Leave those to it: don't also set them from React state. Ask the component instead (`menu.isOpen()`), or listen for its events.
- **Components report through events.** Their own are named `sh-<component>-<event>` and bubble, as in the menu. A dialog's is the native `close`, which React's `onClose` receives after the exit has played, with the button's `value` as `returnValue`.
- **Form controls stay React's.** A Select in a Field (`createSelect()`) and a Switch work with `value` or `checked` and `onChange` as usual.
- **Give List's rows to React, and use `arrive()`, `reorder()` and `leave()`.** List's `add()`, `remove()` and `move()` insert, take away and reorder the rows themselves, for a page that owns its markup; on rows React renders, React's next render throws. `arrive()` and `reorder()` measure the rows, and List plays the motion when React's render changes them, if that comes within a second (a change from a click does). Give each row a stable `key`, so a row that moves is the same element.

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
- Every component's script is imported in Node with no `document`, `window` or `navigator`, each in a fresh process, on every run (`scripts/check-server.mjs`).
- In a new Next.js 16.5 app with React 19.3 and the App Router (once, on 2026-12-15, with this repo's `components`, `collections` and `dist` copied into `shapes/`; not part of the automatic tests): a server component renders a client component that imports all 18 components and creates the menu in an effect. `next build` prerenders the page, and `next start` and `next dev` serve it. The server's HTML holds the menu; in Chromium, WebKit and Firefox the page hydrates, one click opens the menu and a choice reaches React state, with no console errors or warnings. With shapeslab 1.1.0 the same app fails in `next build`: `ReferenceError: document is not defined`.
- Creating twice and destroying are tested in the kit on every run (`scripts/check-lifecycle.mjs`).
- The three React examples above, as written, on every run (`scripts/check-react.mjs`): compiled with esbuild against React 19 and run with Lucent's stylesheet in Chromium, WebKit and Firefox, in development with Strict Mode (so every effect runs twice) and in a production build. One click opens the menu and a choice reaches React state; Enter opens the dialog and puts focus in it; Esc closes it with focus back on its button; a saved name reaches React state and one toast confirms it. In the list, a task added to React state arrives and the rows after it glide; a row moved to the top by keyboard glides there with the rows it passes, and keeps focus; a row marked done by keyboard leaves, focus goes to the next row, React takes it out of state and the rows after it close the gap. Every one of those animations is checked by name. After the components are unmounted and mounted again they work the same, with the same listeners as the first time and none left behind; no console errors or warnings.
- In a new Vite app with React 19, with the kit installed by `npx shapeslab@latest lucent` (once, on 2026-12-15, driven by Playwright in the same three engines, in development and after `vite build`; not part of the automatic tests): the dialog and toaster above, a required Select in a Field with `value` and `onChange`, and a Switch with `checked`. Also that List's `remove()` on a row React renders makes React throw, as above.
- The Vue and Svelte examples follow the same two calls and have not been run. If one does not work in your setup, that is a bug we want to hear about.
