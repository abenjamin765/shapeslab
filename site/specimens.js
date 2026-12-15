/* The catalog's specimens perform: once when a tile comes into view, and again when it is pointed at or reached
   by keyboard. Each act drives the specimen's own markup (see specimens.css); nothing here can take focus or be
   announced, because every specimen is inert. Under reduced motion a specimen holds its picture. */
import { reduced, reveal, ms, token } from "../components/motion.js";
import { createSlider } from "../components/slider/slider.js";
const wait = ms => new Promise(r => setTimeout(r, ms));

function segment(el, value) {
  const group = el.querySelector(".sh-segmented"), thumb = group.querySelector(".sh-segmented-thumb");
  for (const o of group.querySelectorAll('[role="radio"]')) {
    const on = o.dataset.value === value;
    o.setAttribute("aria-checked", String(on));
    if (on) Object.assign(thumb.style, { left: `${o.offsetLeft}px`, width: `${o.offsetWidth}px` });
  }
  el.querySelector(".spec-stage").dataset.show = value;
}
const spring = () => ({ duration: ms("--morph-ms"), easing: token("--morph-ease") });
function fold(d, open) {   // what accordion.js does, measured in layout pixels: a specimen is scaled to its tile, so its boxes on screen are not its sizes
  const from = d.offsetHeight;
  d.toggleAttribute("data-open", open); if (open) d.open = true;
  const to = open ? d.offsetHeight : d.querySelector("summary").offsetHeight;
  d.animate([{ height: `${from}px` }, { height: `${to}px` }], open ? spring() : { duration: 200, easing: "cubic-bezier(.4, 0, .2, 1)" }).finished.then(() => open || (d.open = false));
  if (open) reveal([...d.querySelector(".sh-accordion-body").children], 40);
}
function tab(el, i, move) {
  const root = el.querySelector(".sh-tabs"), tabs = [...root.querySelectorAll('[role="tab"]')], panels = [...root.querySelectorAll('[role="tabpanel"]')], from = root.offsetHeight;
  tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); panels[j].hidden = j !== i; });
  Object.assign(root.querySelector(".sh-tabs-thumb").style, { left: `${tabs[i].offsetLeft}px`, width: `${tabs[i].offsetWidth}px` });
  if (!move) return;
  root.animate([{ height: `${from}px` }, { height: `${root.offsetHeight}px` }], spring());
  reveal([...panels[i].children], 40);
}
function morph(el, open) {   // what island.js does, in layout pixels
  const island = el.querySelector(".sh-island"), bar = island.querySelector(".sh-island-bar"), panel = island.querySelector(".sh-island-panel");
  const from = [island.offsetWidth, island.offsetHeight];
  bar.hidden = open; panel.hidden = !open;
  island.animate([{ width: `${from[0]}px`, height: `${from[1]}px` }, { width: `${island.offsetWidth}px`, height: `${island.offsetHeight}px` }], spring());
  reveal([...(open ? panel : bar).children]);
}
const reopen = (parts, away) => async el => {
  const all = el.querySelectorAll(parts);
  for (const p of all) p.classList.remove("is-open"); await wait(away);
  for (const p of all) p.classList.add("is-open"); await wait(700);
};
const all = (el, n) => { const a = el.querySelector(".spec-all"); a.checked = n === 2; a.indeterminate = n === 1; };
const sliders = new WeakMap();
const ready = { filter: el => segment(el, "product"), checkbox: el => all(el, 1), tabs: el => tab(el, 1), slider: el => el.querySelectorAll(".sh-slider").forEach(i => sliders.set(i, createSlider(i))) };
const acts = {
  async switch(el) { const s = el.querySelector(".sh-switch"); s.checked = false; await wait(950); s.checked = true; await wait(700); },
  async setting(el) { const s = el.querySelectorAll(".sh-switch")[1]; s.checked = true; await wait(900); s.checked = false; await wait(600); },
  async menu(el) {
    const pane = el.querySelector(".sh-menu"), button = el.querySelector(".sh-menu-button"), lit = el.querySelector(".is-lit");
    pane.classList.remove("is-open"); button.removeAttribute("aria-expanded"); lit?.classList.remove("is-lit");
    await wait(520);
    button.setAttribute("aria-expanded", "true"); pane.classList.add("is-open");
    await wait(620); lit?.classList.add("is-lit"); await wait(300);
  },
  async button(el) {
    const [, work, done] = el.querySelectorAll(".sh-button"), set = (b, s) => (s ? (b.dataset.state = s) : delete b.dataset.state);
    set(work); set(done); await wait(700);
    set(work, "pending"); await wait(420); set(done, "pending"); await wait(1100);
    set(done, "success"); await wait(500);
  },
  async checkbox(el) {
    const one = el.querySelector(".spec-one"), two = el.querySelector(".spec-two");
    one.checked = two.checked = false; all(el, 0); await wait(700);
    one.checked = true; await wait(260); all(el, 1); await wait(800);
    two.checked = true; await wait(260); all(el, 2); await wait(1300);
    two.checked = false; await wait(200); all(el, 1); await wait(300);
  },
  async radio(el) {
    const [a, , c] = el.querySelectorAll(".sh-radio");
    a.checked = true; await wait(900); c.checked = true; await wait(1100); el.querySelectorAll(".sh-radio")[1].checked = true; await wait(600);
  },
  async slider(el) { const s = sliders.get(el.querySelector(".sh-slider")); for (const v of [20, 85, 60]) { s.set(v); await wait(950); } },
  toast: reopen(".sh-toast", 700),
  dialog: reopen(".sh-dialog, .spec-backdrop", 1100),
  drawer: reopen(".sh-drawer, .spec-backdrop", 1000),
  lightbox: reopen(".sh-lightbox", 900),
  async island(el) { morph(el, false); await wait(1400); morph(el, true); await wait(800); },
  async page(el) { const s = el.querySelector(".spec-scroll"); s.classList.add("is-down"); await wait(1900); s.classList.remove("is-down"); await wait(900); },
  async confetti(el) {
    const b = el.querySelector(".sh-button"), burst = el.querySelector(".sh-confetti");
    delete b.dataset.state; burst.classList.add("is-away"); await wait(900);
    b.dataset.state = "success"; burst.offsetWidth; burst.classList.remove("is-away"); await wait(1000);
  },
  async accordion(el) { const [a, b] = el.querySelectorAll("details"); fold(b, false); fold(a, true); await wait(1700); fold(a, false); fold(b, true); await wait(700); },
  async tabs(el) { for (const i of [2, 0, 1]) { tab(el, i, true); await wait(1150); } },
  async field(el) {
    const f = el.querySelector(".sh-field"), input = f.querySelector("input"), text = input.getAttribute("value");
    delete f.dataset.invalid; input.value = ""; await wait(650);
    for (const ch of text) { input.value += ch; await wait(70); }
    await wait(450); f.dataset.invalid = ""; await wait(900);
  },
  async tooltip(el) {
    const stage = el.querySelector(".spec-stage"), [like, copy] = el.querySelectorAll(".sh-tooltip");
    copy.classList.remove("is-open"); delete copy.dataset.instant; stage.dataset.at = 0; await wait(600);
    stage.dataset.at = 1; await wait(520); like.classList.add("is-open"); await wait(1000);
    stage.dataset.at = 2; await wait(300); like.classList.remove("is-open"); copy.dataset.instant = ""; copy.classList.add("is-open"); await wait(500);
  },
  async filter(el) { for (const v of ["research", "all", "product"]) { segment(el, v); await wait(950); } },
};

export function specimens(root = document) {
  for (const el of root.querySelectorAll(".spec")) {
    const name = el.dataset.spec, tile = el.closest(".sh-tile");
    ready[name]?.(el);
    let busy = false;
    const play = async () => { if (busy || reduced() || !acts[name]) return; busy = true; await acts[name](el); busy = false; };
    tile.addEventListener("pointerenter", play);
    tile.addEventListener("focusin", e => !tile.contains(e.relatedTarget) && play());
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(play, 500); } }, { threshold: .7 }).observe(el);
  }
}
