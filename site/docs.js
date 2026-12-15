/* Docs pages: the island is the navigation, source files sit in an accordion, code has copy buttons, and the
   demo frame can be played and switched to reduced motion. */
import { createDrawer } from "../components/drawer/drawer.js";
import { createIsland } from "../components/island/island.js";
import { createAccordion } from "../components/accordion/accordion.js";
import { createToaster } from "../components/toast/toast.js";

createIsland(document.querySelector(".sh-island"));
createDrawer(document.getElementById("site-menu"));   // the mobile menu
/* On phones the list of docs moves into the menu drawer, so the page starts with its content. */
const nav = document.querySelector(".docs-nav"), phone = matchMedia("(max-width: 40rem)");
const placeNav = () => phone.matches ? document.querySelector("#site-menu .sh-drawer-body").append(nav) : document.querySelector(".docs").prepend(nav);
placeNav(); phone.addEventListener("change", placeNav);
/* The list is taller than a laptop window: bring the current page into view, and fade the top edge once something is above it. */
nav.addEventListener("scroll", () => nav.toggleAttribute("data-scrolled", nav.scrollTop > 8));
{ const here = nav.querySelector("[aria-current]"); if (here) nav.scrollTop = here.offsetTop + here.offsetHeight + 64 - nav.clientHeight; }
for (const a of document.querySelectorAll(".sh-accordion")) createAccordion(a);
const toast = createToaster();
for (const b of document.querySelectorAll(".code-copy")) b.addEventListener("click", () => {
  navigator.clipboard?.writeText(b.nextElementSibling.textContent).catch(() => {});
  toast("Copied");
});
const frame = document.querySelector(".docs-demo iframe");
document.querySelector(".demo-play")?.addEventListener("click", () => frame.contentWindow.postMessage({ shapes: "play" }, "*"));
document.querySelector(".demo-motion")?.addEventListener("click", e => {
  const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
  e.currentTarget.setAttribute("aria-pressed", String(on));
  frame.contentWindow.postMessage({ shapes: "motion", value: on ? "reduce" : "full" }, "*");
});
