/* The portfolio page: a navigation island with a contact card, a filtered grid of projects, a menu on every
   card, a case study each one opens into, and an FAQ. This file wires the page's markup to the components;
   change the markup freely and keep the class names. It works the same in every collection. */
import { createDrawer } from "../components/drawer/drawer.js";
import { createIsland } from "../components/island/island.js";
import { createMenu } from "../components/menu/menu.js";
import { createLightbox } from "../components/lightbox/lightbox.js";
import { createFilter } from "../components/filter/filter.js";
import { createToaster } from "../components/toast/toast.js";
import { createAccordion } from "../components/accordion/accordion.js";

export const island = createIsland(document.querySelector(".sh-island"));
createDrawer(document.getElementById("site-menu"));   // the mobile menu
export const tiles = [...document.querySelectorAll(".sh-tile")];
export const lightbox = createLightbox(document.querySelector(".sh-lightbox"), { tiles: () => tiles.filter(t => !t.hidden) });
export const filter = createFilter(document.querySelector(".sh-segmented"), tiles);
export const toast = createToaster();
export const accordion = createAccordion(document.querySelector(".sh-accordion"));
export const menus = [];
const menuTemplate = document.getElementById("tile-menu");
for (const tile of tiles) {
  tile.append(menuTemplate.content.cloneNode(true));
  const more = tile.querySelector(".sh-tile-more"), name = tile.querySelector(".sh-tile-title").textContent;
  more.setAttribute("aria-label", `More for ${name}`);
  menus.push(createMenu(more, tile.querySelector(".sh-menu")));
  tile.querySelector(".sh-tile-open").addEventListener("click", () => lightbox.open(tile));
  // every project has an address: the page's URL plus #its-name
  tile.id ||= name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  tile.addEventListener("sh-menu-select", async e => {
    const action = e.detail.item.dataset.action, url = new URL(`#${tile.id}`, location.href).href;
    if (action === "open") return lightbox.open(tile);
    // Share uses the system share sheet where there is one, and copies the link where there is not
    if (action === "share" && navigator.share) await navigator.share({ title: name, url }).catch(() => {});
    else { await navigator.clipboard?.writeText(url).catch(() => {}); toast("Link copied"); }
    more.focus();
  });
}
// a copied link opens its project
const linked = document.getElementById(decodeURIComponent(location.hash.slice(1)));
if (linked?.matches(".sh-tile")) lightbox.open(linked);
