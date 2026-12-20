// JellyBean's landing page: the island, the menu, Copy on code, and films that play while they are on screen.
import { createIsland } from "../components/island/island.js";
import { createDrawer } from "../components/drawer/drawer.js";
import { createToaster } from "../components/toast/toast.js";

createIsland(document.querySelector(".sh-island"));
createDrawer(document.getElementById("site-menu"));
const toast = createToaster();
for (const b of document.querySelectorAll(".code-copy")) b.addEventListener("click", () => {
  navigator.clipboard?.writeText(b.nextElementSibling.textContent).catch(() => {});
  toast("Copied");
});

/* A film plays while most of it is in view and stops when it leaves, so only what you are looking at runs.
   With reduced motion the player shows its poster frame and waits for its own play button. */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) e.isIntersecting ? e.target.play?.() : e.target.pause?.();
  }, { threshold: .6 });
  customElements.whenDefined("ui-production").then(() => { for (const p of document.querySelectorAll("ui-production")) seen.observe(p); });
}
