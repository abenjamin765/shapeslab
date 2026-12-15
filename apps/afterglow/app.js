/* Afterglow · a listening room for the Larkspur Tapes catalogue. Playback is simulated: time advances, the queue
   moves, nothing makes a sound. The one idea: the cover of what is playing is the light in the room. */
import { createDrawer } from "../../components/drawer/drawer.js";
import { createIsland } from "../../components/island/island.js";
import { createFilter } from "../../components/filter/filter.js";
import { createMenu } from "../../components/menu/menu.js";
import { createLightbox } from "../../components/lightbox/lightbox.js";
import { createToaster } from "../../components/toast/toast.js";
import { createTooltip } from "../../components/tooltip/tooltip.js";
import { createDialog } from "../../components/dialog/dialog.js";
import { createField } from "../../components/field/field.js";
import { createButton } from "../../components/button/button.js";
import { createTabs } from "../../components/tabs/tabs.js";
import { createList } from "../../components/list/list.js";
import { createProgress } from "../../components/progress/progress.js";
import { createSlider } from "../../components/slider/slider.js";
import { reveal, arrive } from "../../components/motion.js";
import { ALBUMS, MOODS, PLAYLISTS, LABEL, album, track, fmt, length } from "./data.js";
import { cover, thumb, lightness } from "./covers.js";
import { createRail } from "./gaps.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const wait = t => new Promise(r => setTimeout(r, t));

/* html`` builds markup from the app's own templates with every interpolated value escaped. */
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const html = (s, ...v) => new Safe(s.reduce((o, str, i) => o + str + (i < v.length ? [v[i]].flat().map(x => x instanceof Safe ? x : esc(x)).join("") : ""), ""));
const frag = h => { const t = document.createElement("template"); t.innerHTML = h; return t.content; };
const songs = n => `${n} ${n === 1 ? "song" : "songs"}`;
const minutes = s => `${Math.round(s / 60)} min`;

const toast = createToaster();
const offerUndo = (message, undo) => toast(message, { action: "Undo", onAction: undo });   // ⌘Z / Ctrl+Z too, while it shows

/* ── Playback ─────────────────────────────────────────────────────────────────────────────────────── */
const state = { queue: [], index: 0, pos: 0, playing: false, from: "", remaining: true };
const current = () => state.queue[state.index];
let timer = null, scrubbing = false;

function playList(list, i = 0, from = list[i].album.title) {
  state.queue = list.filter(t => !t.removed); state.index = Math.max(0, state.queue.indexOf(list[i])); state.from = from; state.pos = 0;
  setPlaying(true);
  changed({ announce: true });
}
function setPlaying(on) {
  state.playing = on && !!current();
  clearInterval(timer);
  if (state.playing) timer = setInterval(tick, 250);
  root.toggleAttribute("data-playing", state.playing);
  for (const tip of [$("#tip-toggle"), $("#tip-toggle-bar")]) tip.textContent = state.playing ? "Pause" : "Play";
}
function tick() {
  state.pos += .25;
  if (state.pos < current().seconds) return renderTime();
  if (state.index < state.queue.length - 1) skip(1, { announce: true });
  else { state.pos = current().seconds; setPlaying(false); renderTime(); }
}
function skip(d, { announce = false } = {}) {
  if (d < 0 && state.pos > 3) state.pos = 0;              // back: to the top of this song first, as every player does
  else {
    const i = state.index + d;
    if (i < 0 || i >= state.queue.length) return;
    state.index = i; state.pos = 0;
  }
  changed({ announce });
}
const toggle = () => { if (current()) { if (!state.playing && state.pos >= current().seconds) state.pos = 0; setPlaying(!state.playing); renderTime(); } };

/* ── The room: two layers of light; the new cover fades up over the old one ──────────────────────────── */
const lights = $$(".ag-room-light");
let lit = 0, roomAlbum = null;
function setRoom(a) {
  if (roomAlbum === a) return;
  roomAlbum = a;
  const next = lights[1 - lit];
  next.style.backgroundImage = cover(a.id);
  requestAnimationFrame(() => { next.dataset.on = ""; delete lights[lit].dataset.on; lit = 1 - lit; });
  root.style.setProperty("--ag-cover", cover(a.id));
  root.style.setProperty("--ag-thumb", thumb(a.id));
  lightness(a.id).then(l => roomAlbum === a && root.style.setProperty("--room-dim", Math.min(.62, Math.max(.08, .08 + l * 1.1)).toFixed(2)));
  for (const tile of $$(".ag-album-tile")) tile.toggleAttribute("data-playing", tile.dataset.album === a.id);
}

/* ── The player (the Island) ──────────────────────────────────────────────────────────────────────── */
const player = $(".ag-player");
const island = createIsland(player);
const scrub = $("#scrub"), scrubber = createSlider(scrub, { format: (v, max) => `${fmt(v)} of ${fmt(max)}` });   // the time moves with the clock, so the slider does not glide (data-continuous)
const npProgress = createProgress($(".ag-np-progress"));   // the mini player's line: a continuous value, so it never glides
/* Volume: there is no sound, so the level shows where it can be seen: the speaker's waves, and the bars of the
   playing album's mark in the library, which flatten as it goes down and lie flat when muted. */
const volume = $("#volume");
createSlider(volume, { format: v => (v === 0 ? "Muted" : `${v}%`) });
function setVolume() {
  const v = +volume.value;
  root.style.setProperty("--vol", v / 100);
  $(".ag-vol-icon").dataset.level = v === 0 ? 0 : v <= 50 ? 1 : 2;
}
volume.addEventListener("input", setVolume);
setVolume();

function changed({ announce = false } = {}) {
  const t = current();
  if (!t) return;
  setRoom(t.album);
  $(".ag-np-title").textContent = $("#player-title").textContent = t.title;
  $(".ag-np-artist").textContent = $(".ag-player-artist").textContent = t.album.artist;
  $(".ag-player-album").textContent = state.from;
  scrub.max = t.seconds;
  if (announce) $("#np-status").textContent = `Now playing ${t.title} by ${t.album.artist}`;
  renderTime();
  markCurrent();
  renderQueue();
}
function renderTime() {
  const t = current(); if (!t) return;
  player.style.setProperty("--progress", state.pos / t.seconds);
  npProgress.set(state.pos / t.seconds);
  if (!scrubbing) scrubber.set(state.pos);
  $(".ag-elapsed").textContent = fmt(state.pos);
  $(".ag-left").textContent = state.remaining ? `−${fmt(t.seconds - state.pos)}` : fmt(t.seconds);
}
scrub.addEventListener("pointerdown", () => (scrubbing = true));
addEventListener("pointerup", () => (scrubbing = false));
scrub.addEventListener("input", () => { state.pos = +scrub.value; renderTime(); });

$$(".ag-toggle").forEach(b => b.addEventListener("click", toggle));
$$(".ag-next").forEach(b => b.addEventListener("click", () => skip(1)));
$(".ag-prev").addEventListener("click", () => skip(-1));
for (const [trigger, tip] of [[".ag-toggle[aria-labelledby=tip-toggle-bar]", "tip-toggle-bar"], [".ag-next[aria-labelledby=tip-next-bar]", "tip-next-bar"], [".ag-toggle[aria-labelledby=tip-toggle]", "tip-toggle"],
  [".ag-next[aria-labelledby=tip-next]", "tip-next"], [".ag-prev", "tip-prev"], [".ag-upnext-open", "tip-upnext"], [".ag-player .sh-island-close", "tip-close"], [".ag-np", "tip-expand"]])
  createTooltip($(trigger), document.getElementById(tip));

/* Space plays and pauses, when it isn't pressing a button or typing. */
addEventListener("keydown", e => {
  if (e.key === " " && e.target === document.body) { e.preventDefault(); toggle(); }
});

/* ── Up Next (a Drawer) ───────────────────────────────────────────────────────────────────────────── */
createDrawer($("#upnext"));
const rowOf = (t, remove) => html`<li class="sh-list-row" data-track="${t.id}"><span class="sh-list-lead"><span class="sh-list-thumb" data-thumb="${t.album.id}"></span></span><button class="sh-list-main" type="button"><span class="sh-list-title">${t.title}</span><span class="sh-list-meta">${t.album.artist}</span></button><span class="sh-list-trail">${fmt(t.seconds)}</span>${remove ? html`<button class="sh-button sh-icon-button" type="button" data-size="s" data-variant="plain" data-remove aria-label="Remove ${t.title} from Up Next"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>` : ""}</li>`;
const paintCovers = el => {
  $$("[data-cover]", el).forEach(c => (c.style.backgroundImage = cover(c.dataset.cover)));
  $$("[data-thumb]", el).forEach(c => (c.style.backgroundImage = c.dataset.thumb ? thumb(c.dataset.thumb) : ""));
};

function renderQueue() {
  const t = current();
  $("#q-now").replaceChildren(frag(rowOf(t)));
  $("#q-now .sh-list-row").setAttribute("aria-current", "true");
  const next = state.queue.slice(state.index + 1);
  $("#q-next").replaceChildren(frag(html`${next.map(t => rowOf(t, true))}`));
  paintCovers($("#upnext"));
  countQueue();
}
function countQueue() {
  const next = state.queue.slice(state.index + 1);
  $("#q-next-label").textContent = next.length ? `Next · ${songs(next.length)}, ${minutes(next.reduce((n, x) => n + x.seconds, 0))}` : "Next";
  $("#q-empty").hidden = next.length > 0;
}
const queueList = createList($("#q-next"));
$("#q-next").addEventListener("click", async e => {
  const row = e.target.closest(".sh-list-row"); if (!row) return;
  const i = state.index + 1 + [...row.parentElement.children].indexOf(row);
  if (!e.target.closest("[data-remove]")) { state.index = i; state.pos = 0; setPlaying(true); return changed({ announce: true }); }
  // remove, with undo. Focus goes to the remove button of the row that takes this one's place, so pressing again
  // removes the next; the List would give it the row's main control. Then the row leaves and the rest close up.
  const to = row.nextElementSibling ?? row.previousElementSibling;
  (to ? $("[data-remove]", to) : $("#upnext .sh-drawer-close")).focus({ preventScroll: true });
  const [gone] = state.queue.splice(i, 1);
  await queueList.remove(row);
  countQueue();
  offerUndo(`Removed “${gone.title}”`, () => {
    state.queue.splice(Math.min(i, state.queue.length), 0, gone);
    const back = frag(rowOf(gone, true)).firstElementChild;
    paintCovers(back);
    queueList.add(back, $$("#q-next .sh-list-row")[i - state.index - 1] ?? null);
    countQueue();
    $(".sh-list-main", back).focus();
  });
});

/* ── Library ──────────────────────────────────────────────────────────────────────────────────────── */
const grid = $("#albums");
grid.append(frag(html`${ALBUMS.map(a => html`<article class="sh-tile ag-album-tile" id="album-${a.id}" data-album="${a.id}" data-tags="${a.moods.join(" ")}">
  <div class="sh-art" data-cover="${a.id}"></div>
  <h2 class="sh-tile-title"><button class="sh-tile-open" type="button">${a.title}</button></h2>
  <p class="sh-tile-text"><span class="ag-artist">${a.artist}</span><span class="ag-year"> · ${a.year}</span></p>
  <template class="sh-tile-case"><div class="ag-case" data-album="${a.id}"></div></template>
</article>`)}`));
paintCovers(grid);
const tiles = $$(".ag-album-tile");

/* The Filter cannot change its options after it is made, so a new set of moods means a fresh element. */
let enabledMoods = MOODS.map(m => m.value);
function buildFilter() {
  const old = $("#moods"), was = old.querySelector('[aria-checked="true"]')?.dataset.value ?? "all";
  const keep = enabledMoods.includes(was) ? was : "all";
  const el = frag(html`<div class="sh-segmented" id="moods" role="radiogroup" aria-label="Mood"><span class="sh-segmented-thumb" aria-hidden="true"></span>${[{ value: "all", label: "All" }, ...MOODS.filter(m => enabledMoods.includes(m.value))].map(m =>
    html`<button type="button" role="radio" aria-checked="${m.value === keep}" data-value="${m.value}">${m.label}</button>`)}</div>`).firstElementChild;
  old.replaceWith(el);
  if (keep !== was) tiles.forEach(t => (t.hidden = false));
  createFilter(el, tiles, { onChange(v) {
    const n = tiles.filter(t => !t.hidden).length, label = MOODS.find(m => m.value === v)?.label;
    $("#library-status").textContent = v === "all" ? `Showing all ${n} albums` : `Showing ${n} albums for ${label}`;
  } });
}
buildFilter();

/* ── Album (the Lightbox) ─────────────────────────────────────────────────────────────────────────── */
const sheet = $(".ag-album");
const lightbox = createLightbox(sheet, { tiles: () => tiles.filter(t => !t.hidden) });
tiles.forEach(tile => $(".sh-tile-open", tile).addEventListener("click", () => lightbox.open(tile)));
const sheetAlbum = () => album($(".ag-case", sheet)?.dataset.album);

/* The Lightbox fills its sheet from the tile's template and says nothing when it pages, so the live parts of an
   album (rows with menus) are drawn whenever its case changes. */
new MutationObserver(renderAlbum).observe($(".sh-lightbox-case", sheet), { childList: true });
function renderAlbum() {
  const a = sheetAlbum(); if (!a) return;
  const list = a.tracks.filter(t => !t.removed), total = list.reduce((n, t) => n + t.seconds, 0);
  $(".sh-lightbox-kicker", sheet).textContent = `Album · ${a.year}`;
  $(".sh-lightbox-sub", sheet).textContent = a.artist;
  $(".ag-case", sheet).replaceChildren(frag(html`
    <p class="ag-about">${a.about}</p>
    <p class="sh-actions ag-album-actions">
      <button class="sh-button" type="button" data-act="play">Play</button>
      <button class="sh-button" data-variant="secondary" type="button" data-act="shuffle">Shuffle</button>
    </p>
    <ol class="sh-list ag-tracks" aria-label="Songs on ${a.title}">${list.map(t => html`<li class="sh-list-row" data-track="${t.id}">
      <span class="sh-list-lead"><span class="ag-n">${t.n}</span><svg class="ag-eq" viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="6.5" width="2.6" height="7" rx="1"/><rect x="6.7" y="2.5" width="2.6" height="11" rx="1"/><rect x="10.9" y="5" width="2.6" height="8.5" rx="1"/></svg></span>
      <button class="sh-list-main" type="button"><span class="sh-list-title">${t.title}</span></button>
      <span class="sh-list-trail">${fmt(t.seconds)}</span>
    </li>`)}</ol>
    <p class="gap-empty" ${list.length ? "hidden" : ""}>Every song on this album has been removed from your library.</p>
    <dl class="sh-facts ag-credits">
      <div><dt>Songs</dt><dd>${songs(list.length)}, ${minutes(total)}</dd></div>
      <div><dt>Recorded</dt><dd>${a.recorded}</dd></div>
      <div><dt>Produced by</dt><dd>${a.producer}</dd></div>
      <div><dt>Released</dt><dd>${LABEL}, ${a.year}</dd></div>
    </dl>`));
  for (const row of $$(".ag-tracks .sh-list-row", sheet)) {
    row.append($("#track-menu").content.cloneNode(true));
    const more = $(".sh-list-action", row);
    more.setAttribute("aria-label", `More for ${$(".sh-list-title", row).textContent}`);
    createMenu(more, $(".sh-menu", row));
  }
  markCurrent();
}
function markCurrent() {
  const id = current()?.id;
  for (const row of $$(".ag-tracks .sh-list-row", sheet)) {
    const on = row.dataset.track === id;
    on ? row.setAttribute("aria-current", "true") : row.removeAttribute("aria-current");
    $(".sh-list-main", row).setAttribute("aria-description", on ? (state.playing ? "Playing" : "Paused") : "");
  }
}
sheet.addEventListener("click", e => {
  const a = sheetAlbum(); if (!a) return;
  const list = a.tracks.filter(t => !t.removed);
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "play") playList(list, 0, a.title);
  if (act === "shuffle") { const s = [...list].sort(() => Math.random() - .5); playList(s, 0, `${a.title}, shuffled`); }
  const main = e.target.closest(".sh-list-main");
  if (main) {
    const t = track(main.closest(".sh-list-row").dataset.track);
    if (t === current()) toggle(); else playList(list, list.indexOf(t), a.title);
  }
});

/* a track's "···": Play next, Add to playlist…, Copy link, Remove from library (with undo) */
sheet.addEventListener("sh-menu-select", e => {
  const { item, button } = e.detail, row = button.closest(".sh-list-row"), t = track(row.dataset.track);
  const act = item.dataset.action;
  if (act === "next") {
    const at = state.queue.indexOf(t);
    if (at > state.index) state.queue.splice(at, 1);
    if (t !== current()) state.queue.splice(state.index + 1, 0, t);
    renderQueue(); toast(`“${t.title}” plays next`); button.focus();
  }
  if (act === "add") openAddTo(t, button);
  if (act === "copy") {
    navigator.clipboard?.writeText(new URL(`#album/${t.album.id}/${t.n}`, location.href).href).catch(() => {});
    toast("Link copied"); button.focus();
  }
  if (act === "remove") removeTrack(t, row);
});
async function removeTrack(t, row) {
  t.removed = true;
  const later = state.queue.indexOf(t) > state.index ? state.queue.indexOf(t) : -1;
  if (later > -1) state.queue.splice(later, 1);
  const to = row.nextElementSibling ?? row.previousElementSibling;
  (to ? $(".sh-list-main", to) : $('[data-act="play"]', sheet)).focus({ preventScroll: true });
  await createList(row.parentElement).remove(row);   // focus moved first: the menu has just closed, so it may not be in the row
  refreshAlbum(t.album);
  offerUndo(`Removed “${t.title}” from your library`, () => {
    t.removed = false;
    if (later > -1) state.queue.splice(Math.min(later, state.queue.length), 0, t);
    refreshAlbum(t.album);
    const back = $(`.sh-list-row[data-track="${t.id}"]`, sheet);
    if (back) { arrive([back]); $(".sh-list-main", back).focus(); }
    renderQueue();
  });
  renderQueue();
}
/* redraw the open album's rows (and its counts) after its songs change, keeping focus where it was */
function refreshAlbum(a) {
  if (sheetAlbum() !== a || !sheet.open) return;
  const focusId = document.activeElement?.closest(".sh-list-row")?.dataset.track, act = document.activeElement?.dataset.act;
  renderAlbum();
  const f = focusId && $(`.sh-list-row[data-track="${focusId}"] .sh-list-main`, sheet) || act && $(`[data-act="${act}"]`, sheet);
  f?.focus({ preventScroll: true });
}

/* ── Playlists ────────────────────────────────────────────────────────────────────────────────────── */
const playlists = PLAYLISTS.map(p => ({ ...p, tracks: p.tracks.map(track) }));
function renderPlaylists(arrived) {
  $("#playlist-grid").replaceChildren(frag(html`${playlists.map((p, i) => {
    const list = p.tracks.filter(t => !t.removed), covers = [...new Set(list.map(t => t.album.id))].slice(0, 4);
    return html`<article class="sh-tile ag-playlist" data-playlist="${i}">
      <div class="sh-art ag-mosaic" data-count="${covers.length}">${covers.map(id => html`<span data-cover="${id}"></span>`)}</div>
      <h2 class="sh-tile-title"><button class="sh-tile-open" type="button">${p.name}</button></h2>
      <p class="sh-tile-text">${list.length ? `${songs(list.length)} · ${minutes(list.reduce((n, t) => n + t.seconds, 0))}` : "No songs yet"}${p.shared ? html` <span class="sh-badge">Shared</span>` : ""}</p>
    </article>`;
  })}`));
  paintCovers($("#playlist-grid"));
  if (arrived != null) reveal([$(`[data-playlist="${arrived}"]`)], 0);
}
renderPlaylists();
$("#playlist-grid").addEventListener("click", e => {
  const tile = e.target.closest(".sh-tile-open")?.closest(".ag-playlist"); if (!tile) return;
  const p = playlists[tile.dataset.playlist], list = p.tracks.filter(t => !t.removed);
  if (!list.length) return toast("Add songs from an album’s ··· menu");
  playList(list, 0, p.name);
});

/* New playlist: a Field that won't take a name already in use, a Switch, a Button that shows its work */
const newEl = $("#new-playlist"), newDialog = createDialog(newEl), newForm = $("form", newEl);
const nameInput = $("#np-name");
createField($(".sh-field", newEl));
const create = createButton($(".sh-button", newEl), { hold: 0 });
let pendingTrack = null;
/* An empty name is the markup's data-value-missing; a name in use is the one rule the platform can't know. */
function judgeName() {
  const name = nameInput.value.trim(), taken = playlists.some(p => p.name.toLowerCase() === name.toLowerCase());
  nameInput.setCustomValidity(taken ? `You already have a playlist called “${name}”` : "");
}
nameInput.addEventListener("input", judgeName);
judgeName();
newForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (create.state() !== "rest") return;
  create.pending();
  await wait(900);                                        // stands in for saving to the label's server
  create.success();
  const p = { name: nameInput.value.trim(), shared: $("#np-shared").checked, tracks: pendingTrack ? [pendingTrack] : [] };
  playlists.push(p);
  renderPlaylists(playlists.length - 1);
  await wait(800);
  newDialog.close("create");
  toast(pendingTrack ? `Added to “${p.name}”` : `Created “${p.name}”`);
  pendingTrack = null;
});
newEl.addEventListener("close", () => { newForm.reset(); create.reset(); judgeName(); pendingTrack = null; });

/* Add to playlist: the Menu has no submenu, so the choice is a short Dialog of rows */
const addEl = $("#add-to"), addDialog = createDialog(addEl);
let adding = null, addFrom = null;
function openAddTo(t, from) {
  adding = t; addFrom = from;
  $("#add-to-song").textContent = `“${t.title}” by ${t.album.artist}`;
  $("#add-to-list").replaceChildren(frag(html`${playlists.map((p, i) => html`<li class="sh-list-row"><span class="sh-list-lead"><span class="sh-list-thumb" data-thumb="${p.tracks[0]?.album.id ?? ""}"></span></span><button class="sh-list-main" type="submit" value="${i}"><span class="sh-list-title">${p.name}</span><span class="sh-list-meta">${p.tracks.includes(t) ? "Already in this playlist" : songs(p.tracks.length)}</span></button></li>`)}`));
  paintCovers(addEl);
  addDialog.open(from);
}
addEl.addEventListener("close", () => {
  const v = addEl.returnValue;
  if (v === "new") { pendingTrack = adding; newDialog.open(addFrom); return; }
  if (v === "" || v === "cancel") return;
  const p = playlists[+v];
  if (p.tracks.includes(adding)) return toast(`Already in “${p.name}”`);
  p.tracks.push(adding); renderPlaylists();
  toast(`Added to “${p.name}”`);
});

/* ── Settings ─────────────────────────────────────────────────────────────────────────────────────── */
createTabs($(".ag-settings"));
$("#s-tint").addEventListener("change", e => (root.dataset.tint = e.target.checked ? "on" : "off"));
$("#s-remaining").addEventListener("change", e => { state.remaining = e.target.checked; renderTime(); });
$("#s-motion").addEventListener("change", e => e.target.checked ? (root.dataset.motion = "reduce") : delete root.dataset.motion);
$("#s-year").addEventListener("change", e => (root.dataset.years = e.target.checked ? "on" : "off"));

const checks = $("#mood-checks");
checks.append(frag(html`${MOODS.map(m => html`<label class="ag-check"><input class="sh-checkbox" type="checkbox" name="mood" value="${m.value}" checked> ${m.label}</label>`)}`));
const all = $("#mood-all"), boxes = $$("input", checks);
const sync = () => { const n = boxes.filter(b => b.checked).length; all.checked = n === boxes.length; all.indeterminate = n > 0 && n < boxes.length; };
all.addEventListener("change", () => { boxes.forEach(b => (b.checked = all.checked)); });
checks.addEventListener("change", sync);
sync();
const save = createButton($("#moods-form .sh-button"));
$("#moods-form").addEventListener("submit", async e => {
  e.preventDefault();
  if (save.state() !== "rest") return;
  save.pending();
  await wait(700);
  enabledMoods = boxes.filter(b => b.checked).map(b => b.value);
  buildFilter();
  save.success();
});

/* ── Places: Library, Playlists, Settings, from the rail (or the Drawer on a phone) and the address ────── */
const rail = createRail($(".gap-rail"));
createDrawer($("#nav"));
let view = null;
function route({ initial = false } = {}) {
  const link = location.hash.match(/^#album\/([\w-]+)(?:\/(\d+))?$/);
  const next = link ? "library" : ["library", "playlists", "settings"].find(v => `#${v}` === location.hash) ?? "library";
  if (next !== view) {
    $$(".ag-view").forEach(v => (v.hidden = v.id !== next));
    rail.select(`#${next}`);
    $$("#nav a").forEach(a => a.hash === `#${next}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = `${$(`#${next} .ag-title`).textContent} · Afterglow`;
    scrollTo(0, 0);
    if (!initial) { reveal([...$(`#${next}`).children], 0); $(`#${next} .ag-title`).focus({ preventScroll: true }); }
    view = next;
  }
  if (link && $(`#album-${link[1]}`)) {
    const tile = $(`#album-${link[1]}`);
    history.replaceState(null, "", "#library");
    lightbox.open(tile).then(() => { const row = link[2] && $(`.sh-list-row[data-track="${link[1]}/${link[2]}"] .sh-list-main`, sheet); row?.focus(); });
  }
}
$$(".ag-title").forEach(h => (h.tabIndex = -1));
addEventListener("hashchange", () => route());

/* ── Start: the label's newest album is loaded, paused, so the room is already lit ───────────────────── */
state.queue = ALBUMS[0].tracks.slice(); state.from = ALBUMS[0].title; state.pos = 42;
changed();
setPlaying(false);
route({ initial: true });
window.afterglow = { state, island, lightbox, playList, album, ALBUMS };   // for the tests
