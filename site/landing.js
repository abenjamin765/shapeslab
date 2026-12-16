/* The collection landing pages: the page is built from the collection's own components. The island is the
   navigation, the catalog is tiles with menus that open into a lightbox, the filter sorts it, and the FAQ is
   the accordion. The hero plays once: its menu opens, picks "Copy link" and the toast confirms. */
import { createDrawer } from "../components/drawer/drawer.js";
import { createIsland } from "../components/island/island.js";
import { createMenu } from "../components/menu/menu.js";
import { createLightbox } from "../components/lightbox/lightbox.js";
import { createFilter } from "../components/filter/filter.js";
import { createToaster } from "../components/toast/toast.js";
import { createAccordion } from "../components/accordion/accordion.js";
import { spring, token, reduced } from "../components/motion.js";
import { specimens } from "./specimens.js";

const wait = ms => new Promise(r => setTimeout(r, ms));
const $ = s => document.querySelector(s);
const toast = createToaster();
createIsland($(".sh-island"));
createDrawer(document.getElementById("site-menu"));   // the mobile menu
createAccordion($("#faq .sh-accordion"));
const root = document.documentElement, home = "home" in root.dataset;
const docs = () => (home ? `${root.dataset.collection}/docs/` : "docs/");
const copy = (text, said) => { navigator.clipboard?.writeText(text).catch(() => {}); toast(said); };

/* ── catalog ────────────────────────────────────────────────────────────────────────────────────── */
const tiles = [...document.querySelectorAll(".catalog .sh-tile")];
const lightbox = createLightbox($("dialog.sh-lightbox"), { tiles: () => tiles.filter(t => !t.hidden) });
createFilter($("#components .sh-segmented"), tiles);
/* Each tile's picture is the component's own demo, framed (see landing.css). It is scaled to the tile, shown in
   the page's collection, and performs its state again when the tile is pointed at or reached by keyboard. The
   frame is inert, so nothing in it can take focus or be read out. */
const catalog = $(".catalog");
new ResizeObserver(() => catalog.style.setProperty("--tile-w", catalog.querySelector(".sh-tile:not([hidden]) .sh-art").clientWidth)).observe(catalog);
specimens(catalog);
/* Opened, the picture becomes the demo itself, live and usable. */
const stage = $("dialog .sh-lightbox-art"), heading = $("dialog .sh-lightbox-title");   // the real lightbox, not the one pictured in the catalog
new MutationObserver(() => {
  const tile = tiles.find(t => t.querySelector(".sh-tile-title").textContent.trim() === heading.textContent);
  if (!tile) return stage.replaceChildren();
  const demo = Object.assign(document.createElement("iframe"), { title: `${heading.textContent} demo`, src: `${tile.querySelector("[data-demo]").dataset.demo}?collection=${root.dataset.collection}` });
  stage.replaceChildren(demo);
}).observe(heading, { childList: true, characterData: true, subtree: true });
for (const tile of tiles) {
  const name = tile.dataset.name, title = tile.querySelector(".sh-tile-title").textContent;
  tile.append($("#tile-menu").content.cloneNode(true));
  const more = tile.querySelector(".sh-tile-more");
  more.setAttribute("aria-label", `More for ${title}`);
  createMenu(more, tile.querySelector(":scope > .sh-menu"));   // the tile's own menu, not one pictured in its specimen
  tile.querySelector(".sh-tile-open").addEventListener("click", () => lightbox.open(tile));
  tile.addEventListener("sh-menu-select", e => {
    const a = e.detail.item.dataset.action;
    if (a === "docs") location.href = `${docs()}${name}.html`;
    else if (a === "demo") open(`../components/${name}/demo.html?collection=${document.documentElement.dataset.collection}`, "_blank");
    else { copy(`import { create${title.replace(/\W/g, "")} } from "./shapes/components/${name}/${name}.js";`, "Import copied"); more.focus(); }
  });
}

/* ── hero: a short performance, once, and again on request ───────────────────────────────────────── */
if ($(".hero-tile")) {
const heroMenu = createMenu($(".hero-tile .sh-menu-button"), $(".hero-tile .sh-menu"));
$(".hero-tile").addEventListener("sh-menu-select", e => {
  const said = e.detail.item.dataset.toast;
  toast(said ?? `${e.detail.item.textContent.trim()} would happen here`);
  $(".hero-tile .sh-menu-button").focus();
});
/* The performance is a picture, not an action: the menu is inert while it plays, so focus never moves and a
   screen reader is told nothing; the item is lit with a class; and its toast has no live region, because
   nothing was copied. Any key or press hands the page straight back. */
const shown = createToaster();
document.body.lastElementChild.remove();                    // the demo toast's live region
let playing = false;
async function perform() {
  if (playing) return;
  playing = true;
  const menu = $(".hero-tile .sh-menu"), item = menu.querySelectorAll('[role="menuitem"]')[1];
  let stopped = false;
  const stop = () => { stopped = true; item.classList.remove("is-shown"); if (menu.inert) { heroMenu.close(false); menu.inert = false; } };
  for (const type of ["keydown", "pointerdown"]) addEventListener(type, stop, { once: true, capture: true });
  menu.inert = true; heroMenu.open();
  await wait(900); if (!stopped) item.classList.add("is-shown");
  await wait(700); if (!stopped) { stop(); shown("Link copied"); }
  for (const type of ["keydown", "pointerdown"]) removeEventListener(type, stop, { capture: true });
  await wait(600); playing = false;
}
$(".replay").addEventListener("click", perform);
// once, the first time the tile's menu button is on screen (on a phone it starts below the fold)
if (!reduced()) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => document.activeElement === document.body && perform(), 700); } },
  { rootMargin: "0px 0px -180px" }).observe($(".hero-tile .sh-menu-button"));
}

/* ── the hero's window runs the language's application at its own size, scaled to the window. On a phone it is
   the phone layout and a picture only (inert): a page inside a page is no good under a thumb. ─────── */
{
  const frame = $(".app-window iframe"), win = frame?.parentElement;
  if (frame) new ResizeObserver(() => {
    const w = win.clientWidth, phone = w < 640, base = phone ? 390 : 1280, h = phone ? 720 : 800;
    Object.assign(frame.style, { width: `${base}px`, height: `${h}px`, scale: w / base });
    win.style.aspectRatio = `${base} / ${h}`;
    frame.inert = phone;
  }).observe(win);
}

/* ── the spring, drawn from the collection's own numbers ─────────────────────────────────────────── */
function drawSpring() {
  if (!$(".spring-curve")) return;
  if (!token("--spring-k")) return requestAnimationFrame(drawSpring);
  const s = spring({ stiffness: +token("--spring-k"), damping: +token("--spring-c"), mass: +token("--spring-m") });
  let d = "";
  for (let i = 0; i <= 160; i++) d += `${i ? "L" : "M"}${(i * 2).toFixed(1)} ${(150 - s.sample((i / 160) * s.ms / 1000) * 110).toFixed(1)}`;
  $(".spring-curve .line").setAttribute("d", d);
}
drawSpring();

/* ── copy buttons on code ───────────────────────────────────────────────────────────────────────── */
for (const b of document.querySelectorAll(".code-copy")) b.addEventListener("click", () => copy(b.nextElementSibling.textContent, "Copied"));
$(".copy-prompt")?.addEventListener("click", () => copy(`Run "npx shapeslab ${root.dataset.collection}" in this project, then ${$(".the-prompt").textContent.replace(/^U/, "u")}`, "Prompt copied"));

/* ── home: the whole page changes collection ─────────────────────────────────────────────────────
   Both stylesheets are on the page and one is disabled. Switching enables the other inside a View
   Transition, so the new material spreads out from the switch. Without View Transitions, or with
   reduced motion, it simply changes. */
const group = $(".collection-switch");
if (group) {
  const sheets = [...document.querySelectorAll("[data-collection-sheet]")];
  for (const s of sheets) s.disabled = s.dataset.collectionSheet !== root.dataset.collection;   // sheets further down the page (an experiment's skins) arrive after the head has chosen
  // Lucent and Tactile each have an application; Graphic has none, so its window holds the starter page and says so.
  const APPS = { lucent: { name: "Afterglow", path: "apps/afterglow/", skip: "Skip the application", caption: "<strong>Afterglow</strong>, a listening room for a record label. It is built with the components below and it is running: use it." },
                 tactile: { name: "Tally", path: "apps/tally/", skip: "Skip the application", caption: "<strong>Tally</strong>, a week planner for a small studio. It is built with the components below and it is running: use it." },
                 graphic: { name: "Ines Vale", path: "components/page/demo.html?collection=graphic", skip: "Skip the page", caption: "Graphic has no application. This is <strong>Ines Vale</strong>, a photographer's site: the starter page that comes with the kit, built with the components below. It is running, so open a project." } };
  const frame = $(".app-window iframe");
  const relink = () => {
    const c = root.dataset.collection;
    for (const a of document.querySelectorAll("[data-c-href]")) a.href = `${c}/${a.dataset.cHref}`;
    for (const el of document.querySelectorAll("[data-c]")) el.textContent = c;
    for (const el of document.querySelectorAll("[data-kb]")) el.textContent = el.dataset[c];   // each language's own size
    const app = APPS[c];
    if (frame.getAttribute("src") !== app.path) frame.src = app.path;
    frame.title = `${app.name}, running`;
    for (const el of document.querySelectorAll("[data-app]")) el.textContent = app.name;
    for (const el of document.querySelectorAll("[data-app-caption]")) el.innerHTML = app.caption;   // our own text, above
    for (const el of document.querySelectorAll("[data-app-skip]")) el.textContent = app.skip;
    for (const el of document.querySelectorAll("[data-app-href]")) el.href = app.path;
    for (const t of tiles) t.querySelector("template").content.querySelector(".docs-link")?.setAttribute("href", `${c}/docs/${t.dataset.name}.html`);
  };
  const apply = name => new Promise(done => {
    const next = sheets.find(s => s.dataset.collectionSheet === name);   // the language's stylesheet; the others marked with it (the site's own, an experiment's skin) come too
    const ready = () => done();   // no rAF here: rendering is paused while a View Transition updates the page
    if (next.disabled) next.addEventListener("load", ready, { once: true });
    for (const s of sheets) s.disabled = s.dataset.collectionSheet !== name;
    root.dataset.collection = name;
    relink();
    if (next.sheet) ready();
    try { localStorage.setItem("shapes-collection", name); } catch {}
  });
  const start = root.dataset.collection;
  for (const o of group.querySelectorAll('[role="radio"]')) o.setAttribute("aria-checked", String(o.dataset.value === start));
  relink();
  createFilter(group, [], { onChange(name) {
    if (name === root.dataset.collection) return;
    if (!document.startViewTransition || reduced()) return apply(name);
    const r = group.getBoundingClientRect();
    root.style.setProperty("--wx", `${r.left + r.width / 2}px`);
    root.style.setProperty("--wy", `${r.top + r.height / 2}px`);
    root.dataset.switching = "";
    document.startViewTransition(() => apply(name)).finished.finally(() => delete root.dataset.switching);
  } });
}
