/* The studio: the portfolio page (portfolio.js), plus a switch between the collections and a spring you can
   tune while you watch. Tuning only overrides --morph-ms and --morph-ease on <html>; Reset removes the override. */
import { island, tiles, lightbox, filter, toast, accordion, menus } from "./portfolio.js";
import { spring, token } from "../components/motion.js";

const root = document.documentElement;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ── collection switch ──────────────────────────────────────────────────────────────────────────── */
const sheets = document.querySelectorAll("[data-collection-sheet]");
function pick(name) {
  island.setOpen(false, { focus: false });
  menus.forEach(m => m.close(false));
  lightbox.close();
  for (const s of sheets) s.disabled = s.dataset.collectionSheet !== name;
  root.dataset.collection = name;
  for (const b of document.querySelectorAll("[data-pick]")) b.setAttribute("aria-pressed", String(b.dataset.pick === name));
  history.replaceState(null, "", `#${name}`);
  resetSpring();
}
for (const b of document.querySelectorAll("[data-pick]")) b.addEventListener("click", () => pick(b.dataset.pick));

/* ── spring tuning ──────────────────────────────────────────────────────────────────────────────── */
const form = document.querySelector(".tune");
const inputs = { k: form.elements.k, c: form.elements.c, m: form.elements.m };
const resetButton = document.getElementById("reset");

function show({ k, c, m }, tuned, runs) {
  const s = spring({ stiffness: k, damping: c, mass: m });
  for (const [key, input] of Object.entries(inputs)) { input.value = { k, c, m }[key]; input.nextElementSibling.textContent = input.value; }
  let d = "";
  for (let i = 0; i <= 120; i++) { const t = (i / 120) * (s.ms / 1000); d += `${i ? "L" : "M"}${(i * 2).toFixed(1)} ${(72 - s.sample(t) * 54).toFixed(1)}`; }
  form.querySelector(".line").setAttribute("d", d);
  form.querySelector(".readout").textContent = `${runs ?? s.ms} ms · ${(s.overshoot * 100).toFixed(1)}% overshoot${tuned ? " · tuned" : ""}`;
  resetButton.disabled = !tuned;
  return s;
}
function tune() {
  const v = { k: +inputs.k.value, c: +inputs.c.value, m: +inputs.m.value };
  const s = show(v, true);
  root.style.setProperty("--morph-ms", s.ms);
  root.style.setProperty("--morph-ease", s.easing);
}
function resetSpring() {
  root.style.removeProperty("--morph-ms");
  root.style.removeProperty("--morph-ease");
  if (!token("--spring-k")) return requestAnimationFrame(resetSpring);   // the collection's sheet is still loading
  show({ k: +token("--spring-k"), c: +token("--spring-c"), m: +token("--spring-m") }, false, +token("--morph-ms"));
}
form.addEventListener("input", tune);
resetButton.addEventListener("click", resetSpring);

/* ── play each hero, so the motion can be judged without driving it ─────────────────────────────── */
const PLAYS = {
  async island() { island.setOpen(true, { focus: false }); await wait(1300); island.copy(); await wait(1400); island.setOpen(false, { focus: false }); },
  async menu() { const m = menus[1]; m.open(); await wait(1500); m.close(false); },
  async lightbox() { await lightbox.open(tiles.find(t => !t.hidden)); await wait(1400); await lightbox.step(1); await wait(1400); await lightbox.close(); },
  async filter() { document.querySelector("#work").scrollIntoView({ block: "start", behavior: "smooth" }); await wait(500); filter.select("research"); await wait(1300); filter.select("product"); await wait(1300); filter.select("all"); },
  async toast() { toast("Link copied"); await wait(900); toast("Message sent"); },
  async accordion() { document.querySelector(".sh-accordion").scrollIntoView({ block: "center", behavior: "smooth" }); await wait(500); accordion.open(0); await wait(1300); accordion.open(2); await wait(1300); accordion.close(2); },
};
for (const b of document.querySelectorAll("[data-play]")) b.addEventListener("click", () => PLAYS[b.dataset.play]());

/* The collection switch is always there; the tuner opens by itself only where it fits beside the page, and
   otherwise waits behind its button, so it never covers the page it is showing. */
const toggle = document.querySelector(".studio-toggle");
const tuner = open => { toggle.setAttribute("aria-expanded", String(open)); document.getElementById("studio-body").hidden = !open; };
toggle.addEventListener("click", () => tuner(toggle.getAttribute("aria-expanded") !== "true"));
tuner(matchMedia("(min-width: 116rem)").matches);
document.getElementById("motion").addEventListener("click", e => {
  const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
  e.currentTarget.setAttribute("aria-pressed", String(on));
  root.dataset.motion = on ? "reduce" : "full";
});

const fromHash = () => pick(["tactile", "graphic"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "lucent");
addEventListener("hashchange", fromHash);
fromHash();
window.studio = { island, menus, lightbox, filter, toast, accordion, pick, play: PLAYS };
