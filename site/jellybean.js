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
   A click (or Space, the player's own key) pauses or plays it; one you paused stays paused until you play it.
   With reduced motion every film starts paused on its poster frame. */
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mark = p => p.closest(".jb-film").classList.toggle("is-paused", p.paused);
const seen = new IntersectionObserver(entries => {
  for (const e of entries) { if (e.isIntersecting && !e.target.dataset.held) e.target.play(); else if (!e.isIntersecting) e.target.pause(); mark(e.target); }
}, { threshold: .6 });
customElements.whenDefined("ui-production").then(() => {
  for (const p of document.querySelectorAll(".jb-film ui-production")) {
    p.setAttribute("role", "button");
    p.setAttribute("aria-label", `${p.getAttribute("aria-label")} (press to play or pause)`);
    if (reduced) p.dataset.held = "";
    p.addEventListener("click", () => {
      if (p.paused) { delete p.dataset.held; p.play(); } else { p.dataset.held = ""; p.pause(); }
      mark(p);
    });
    p.addEventListener("keydown", e => { if (e.key === " " || e.key === "k") queueMicrotask(() => { p.paused ? p.dataset.held = "" : delete p.dataset.held; mark(p); }); });
    seen.observe(p);
  }
});
