/* Tally · a week planner for a five-person studio. Finishing things is physical: a day is a sheet of paper on its
   own colour field, each task is a paper slip, and pressing a slip finishes it. It goes down, its mark draws,
   and it settles into the done pile. Everything is held in memory. */
import { createTabs } from "../../components/tabs/tabs.js";
import { createFilter } from "../../components/filter/filter.js";
import { createMenu } from "../../components/menu/menu.js";
import { createTooltip } from "../../components/tooltip/tooltip.js";
import { createDialog } from "../../components/dialog/dialog.js";
import { createDrawer } from "../../components/drawer/drawer.js";
import { createField } from "../../components/field/field.js";
import { createButton } from "../../components/button/button.js";
import { createConfetti } from "../../components/confetti/confetti.js";
import { createToaster } from "../../components/toast/toast.js";
import { createBadge } from "../../components/badge/badge.js";
import { reduced, leave, flip } from "../../components/motion.js";
import { DAYS, PEOPLE, PROJECTS, TASKS, TODAY, ME, WEEK, WEEK_SPOKEN } from "./data.js";

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

/* ── State ─────────────────────────────────────────────────────────────────────────────────────────── */
let clock = 0;
const tasks = TASKS.map(t => ({ ...t, steps: t.steps.map(s => ({ ...s })), history: [...t.history], doneAt: t.done ? ++clock : 0 }));
const state = { day: TODAY, who: "all" };
const celebrated = new Set(DAYS.map((_, d) => d).filter(d => tasks.some(t => t.day === d) && tasks.every(t => t.day !== d || t.done)));
let uid = tasks.length;

const byId = id => tasks.find(t => t.id === id);
const visible = d => tasks.filter(t => t.day === d && (state.who === "all" || t.who === state.who));
const hours = min => !min ? "" : min < 60 ? `${min}m` : `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`;
const now = () => `Today, ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
const log = (t, text) => t.history.push({ when: now(), text });
const owner = () => (state.who === "all" ? "" : ` for ${PEOPLE[state.who].first}`);
const status = $("#status");
function say(text) { status.textContent = ""; requestAnimationFrame(() => (status.textContent = text)); }

/* ── The room: each day has its own field ─────────────────────────────────────────────────────────── */
function setRoom(d) {
  document.documentElement.style.setProperty("--field", DAYS[d].field);
  document.documentElement.style.setProperty("--deep", DAYS[d].deep);
  $("#new-task-day").textContent = `For ${DAYS[d].long}`;
}

/* ── The week: a tab and a sheet per day ──────────────────────────────────────────────────────────── */
const sheet = $(".sheet"), tablist = $('[role="tablist"]', sheet);
const panels = DAYS.map((day, d) => {
  const tab = el("button", { type: "button" }, el("span", { className: "tab-day", textContent: day.short }), el("span", { className: "tab-date", textContent: day.date }));
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-selected", String(d === state.day));
  tab.setAttribute("aria-controls", `day-${d}`);
  tab.setAttribute("aria-label", `${day.name} ${day.date}`);
  if (d === TODAY) tab.setAttribute("aria-current", "date");
  tablist.append(tab);

  const panel = el("section", { id: `day-${d}`, className: "day" });
  panel.setAttribute("role", "tabpanel");
  panel.innerHTML = `
    <header class="day-head">
      <div><h2 class="day-name" tabindex="-1"></h2><p class="day-date"></p><p class="day-sum"></p></div>
      <div class="marks"><svg aria-hidden="true"></svg><span class="marks-count"></span></div>
    </header>
    <ul class="sh-list slips open" aria-label="Open"></ul>
    <p class="day-empty" hidden></p>
    <h3 class="pile-head">Done <span></span></h3>
    <ul class="sh-list slips pile" aria-label="Done"></ul>`;   // static markup; every word from the data goes in through textContent
  $(".day-name", panel).textContent = day.name;
  sheet.append(panel);
  return { panel, open: $(".open", panel), pile: $(".pile", panel), marks: $(".marks svg", panel), shown: 0 };
});

/* the tally: a stroke for every slip on the day, gathered in fives; finished ones are inked in the day's colour,
   a little uneven, as a hand draws them. The new stroke draws itself. */
const SVG = "http://www.w3.org/2000/svg";
function stroke(i) {
  const g = Math.floor(i / 5), k = i % 5, x = g * 40 + k * 8 + 3, wob = ((i * 37) % 7 - 3) * .4;
  const p = document.createElementNS(SVG, "path");
  p.setAttribute("d", k < 4 ? `M${x + wob} 4 L${x - wob} 32` : `M${g * 40 - 3} 26 L${g * 40 + 33} 9`);
  p.setAttribute("pathLength", "1");
  return p;
}
function strokes(svg, done, total, animate) {
  if (!svg.firstChild) svg.append(document.createElementNS(SVG, "g"), document.createElementNS(SVG, "g"));
  const [ghost, ink] = svg.children;
  ghost.setAttribute("class", "ghost");
  ink.setAttribute("class", "ink");
  ghost.replaceChildren(...Array.from({ length: total }, (_, i) => stroke(i)));
  const had = ink.children.length;
  while (ink.children.length > done) ink.lastChild.remove();
  for (let i = ink.children.length; i < done; i++) {
    const p = ink.appendChild(stroke(i));
    if (!animate || i < had) continue;
    if (reduced()) p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    else p.animate([{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }], { duration: 320, delay: 140, easing: "cubic-bezier(.3, .7, .3, 1)", fill: "backwards" });
  }
  const w = Math.max(1, Math.ceil(total / 5)) * 40 - 4;
  svg.setAttribute("viewBox", `-4 0 ${w} 36`);
  svg.style.width = `${w}px`;
}

/* ── A slip ───────────────────────────────────────────────────────────────────────────────────────── */
const slips = new Map();
const tpl = $("#slip");

function slipFor(t) {
  if (slips.has(t.id)) return slips.get(t.id);
  const li = tpl.content.firstElementChild.cloneNode(true);
  li.dataset.id = t.id;
  const check = $(".slip-check", li), title = $(".slip-title", li), more = $(".slip-more", li), who = $(".slip-who", li), tip = $(".slip-who-tip", li);
  title.id = `${t.id}-title`;
  check.id = `${t.id}-check`;
  $(".sh-list-main", li).htmlFor = check.id;   // the whole slip is the checkbox's label: pressing it anywhere finishes it
  check.setAttribute("aria-labelledby", title.id);
  tip.id = `${t.id}-who`;
  who.setAttribute("aria-labelledby", tip.id);
  createTooltip(who, tip);
  createMenu(more, $(".sh-menu", li));

  check.addEventListener("change", () => (check.checked ? finish : reopen)(byId(li.dataset.id), li));
  li.addEventListener("sh-menu-select", e => act(e.detail.item.dataset.action, byId(li.dataset.id), li));
  // the slip goes down as it is pressed, anywhere but its own trailing controls
  const bare = e => !e.target.closest(".slip-more, .sh-menu, .sh-tooltip, .slip-who");
  li.addEventListener("pointerdown", e => { if (e.button === 0 && bare(e)) li.dataset.pressed = ""; });
  const lift = () => { if (!pending.has(li.dataset.id)) delete li.dataset.pressed; };
  li.addEventListener("pointerup", lift);
  li.addEventListener("pointerleave", lift);
  li.addEventListener("pointercancel", lift);
  slips.set(t.id, li);
  return li;
}

function fill(li, t) {
  const p = PROJECTS[t.project], person = PEOPLE[t.who];
  $(".slip-title", li).textContent = t.title;
  const tag = $(".sh-tag", li);
  tag.textContent = p.name;
  tag.style.setProperty("--tone", p.tone);
  $(".slip-est", li).textContent = hours(t.est);
  const who = $(".slip-who", li);
  who.textContent = person.initials;
  who.style.setProperty("--tone", person.tone);
  $(".slip-who-tip", li).textContent = person.name;
  $(".slip-more", li).setAttribute("aria-label", `More for ${t.title}`);
  $('[data-action="tomorrow"]', li).disabled = t.day === DAYS.length - 1;
  $(".slip-check", li).checked = t.done;
  li.toggleAttribute("data-done", t.done && !pending.has(t.id));
}

/* ── Rendering: every sheet is kept up to date; the one in view moves ─────────────────────────────── */
function place(d) {
  const { panel, open, pile, marks } = panels[d];
  const list = visible(d);
  const opened = list.filter(t => !t.done || pending.has(t.id));
  const done = list.filter(t => t.done && !pending.has(t.id)).sort((a, b) => b.doneAt - a.doneAt);
  const ids = new Set(list.map(t => t.id));
  for (const li of panel.querySelectorAll(".slip")) if (!ids.has(li.dataset.id)) li.remove();
  for (const [ul, items] of [[open, opened], [pile, done]]) items.forEach((t, i) => {
    const li = slipFor(t);
    fill(li, t);
    if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] ?? null);
  });

  const all = tasks.filter(t => t.day === d), finished = all.filter(t => t.done).length;
  const left = opened.reduce((s, t) => s + (t.est || 0), 0);
  const date = $(".day-date", panel);
  date.textContent = "";
  date.append(...(d === TODAY ? [el("b", { textContent: "Today" }), " · "] : []), DAYS[d].dm);
  $(".day-sum", panel).textContent = opened.length ? `${opened.length} open${owner(d)}${left ? ` · about ${hours(left)}` : ""}` : "";
  strokes(marks, finished, all.length, panels[d].shown < finished && d === state.day);
  panels[d].shown = finished;
  $(".marks-count", panel).textContent = `${finished} of ${all.length} done`;

  const empty = $(".day-empty", panel);
  empty.hidden = opened.length > 0;
  empty.textContent = "";
  if (!opened.length) {
    empty.append(el("strong", { textContent: list.length ? `${DAYS[d].name} is done.` : `Nothing here${owner(d)}.` }),
      list.length ? (state.who === "all" ? "Every slip on the sheet is in the pile." : `Every one of ${PEOPLE[state.who].first}’s slips is in the pile.`) : `${DAYS[d].name}’s sheet is clear${owner(d)}.`);
  }
  const head = $(".pile-head", panel);
  head.hidden = !done.length;
  head.lastChild.textContent = `${done.length} · ${hours(done.reduce((s, t) => s + (t.est || 0), 0)) || "0m"}`;
}

let run = 0;
async function render({ settle = true } = {}) {
  const id = ++run, { panel } = panels[state.day];
  const want = new Set(visible(state.day).map(t => t.id));
  const leaving = [...panel.querySelectorAll(".slip")].filter(li => !want.has(li.dataset.id));
  if (settle && leaving.length) await leave(leaving);
  if (id !== run) return;
  flip(() => [...panel.querySelectorAll(".slip, .pile-head:not([hidden]), .day-empty:not([hidden])")], () => DAYS.forEach((_, d) => place(d)));
  counts();
}

/* ── Finishing: the slip goes down, its mark draws, and it settles into the pile ───────────────────── */
const pending = new Map();
const SETTLE = 560;   // long enough to see the tick drawn before the slip moves

function finish(t, li) {
  const keyboard = document.activeElement === $(".slip-check", li) && !li.hasAttribute("data-pressed");
  t.done = true; t.doneAt = ++clock;
  log(t, "You finished it");
  li.dataset.pressed = "";
  clearTimeout(pending.get(t.id));
  const lastOfDay = tasks.every(x => x.day !== t.day || x.done);
  if (lastOfDay && !celebrated.has(t.day)) { celebrated.add(t.day); createConfetti($(".slip-check", li)).fire(); }
  pending.set(t.id, 0);
  place(t.day);   // the tally gets its stroke now; the slip waits where it is
  pending.set(t.id, setTimeout(() => {
    pending.delete(t.id);
    if (!t.done) return;
    const next = keyboard && neighbour(li);
    delete li.dataset.pressed;
    render();
    if (keyboard) (next ? $(".slip-check", next) : $(".slip-check", li)).focus({ preventScroll: false });
  }, reduced() ? 300 : SETTLE));
  const left = tasks.filter(x => x.day === t.day && !x.done).length;
  say(left ? `Finished ${t.title}. ${left} left on ${DAYS[t.day].name}.` : `Finished ${t.title}. ${DAYS[t.day].name} is done.`);
}

function reopen(t, li) {
  clearTimeout(pending.get(t.id));
  pending.delete(t.id);
  t.done = false; t.doneAt = 0;
  log(t, "You opened it again");
  delete li.dataset.pressed;
  const focused = document.activeElement;
  render();
  if (focused?.isConnected) focused.focus({ preventScroll: true });
  say(`${t.title} is open again.`);
}

/* the slip a keyboard user lands on when this one leaves: the next one in its list, or the one before */
function neighbour(li) {
  let n = li.nextElementSibling;
  while (n && !n.matches(".slip")) n = n.nextElementSibling;
  return n ?? li.previousElementSibling;
}

/* ── A slip's menu ────────────────────────────────────────────────────────────────────────────────── */
const toast = createToaster();
const deleteEl = $("#delete"), deleteDialog = createDialog(deleteEl);
const assignEl = $("#assign"), assignDialog = createDialog(assignEl);
let target = null;   // the task a dialog is about

function act(action, t, li) {
  const more = $(".slip-more", li);
  if (action === "open") {
    openDetail(t, more);
  } else if (action === "tomorrow") {
    const from = t.day, near = neighbour(li);
    t.day = from + 1;
    log(t, `You moved it to ${DAYS[t.day].name}`);
    render();
    land(near);
    say(`Moved ${t.title} to ${DAYS[t.day].name}.`);
    toast(`Moved to ${DAYS[t.day].name}`, { action: "Undo", onAction() {
      t.day = from; t.history.pop(); render(); land(slips.get(t.id), true);
      say(`${t.title} is back on ${DAYS[from].name}.`);
    } });
  } else if (action === "duplicate") {
    const copy = { ...t, id: `t${++uid}`, done: false, doneAt: 0, steps: t.steps.map(s => ({ ...s, done: false })), history: [{ when: now(), text: `You made it from “${t.title}”` }] };
    tasks.splice(tasks.indexOf(t) + 1, 0, copy);
    render();
    more.focus();
    toast("Duplicated");
  } else if (action === "assign") {
    target = t;
    $("#assign-title").textContent = `Assign “${t.title}”`;
    for (const r of assignEl.querySelectorAll("input")) r.autofocus = r.checked = r.value === t.who;
    assignDialog.open(more);
  } else if (action === "delete") {
    target = t;
    $("#delete-title").textContent = `Delete “${t.title}”?`;
    $("#delete-desc").textContent = `It comes off ${DAYS[t.day].name} and off ${PEOPLE[t.who].first}’s list. You can undo it straight after.`;
    deleteDialog.open(more);
  }
}

/* after a slip leaves, focus lands on its neighbour's menu button, or the day's name when the list is empty */
function land(li, self = false) {
  if (li?.isConnected) return $(self ? ".slip-more" : ".slip-check", li).focus({ preventScroll: true });
  $(".day-name", panels[state.day].panel).focus({ preventScroll: true });
}

deleteEl.addEventListener("close", () => {
  if (deleteEl.returnValue !== "delete" || !target) return;
  const t = target, i = tasks.indexOf(t), li = slips.get(t.id), near = neighbour(li);
  tasks.splice(i, 1);
  render();
  land(near);
  say(`Deleted ${t.title}.`);
  toast(`Deleted “${t.title}”`, { action: "Undo", onAction() {
    tasks.splice(i, 0, t); render(); land(slips.get(t.id), true);
    say(`${t.title} is back.`);
  } });
});

for (const [key, p] of Object.entries(PEOPLE)) {
  const av = el("span", { className: "sh-avatar", textContent: p.initials });
  av.style.setProperty("--tone", p.tone);
  av.setAttribute("aria-hidden", "true");
  $(".sh-radio-group", assignEl).append(el("label", { className: "sh-radio-option" },
    el("span", { className: "sh-radio-lead" }, av), el("span", { className: "sh-radio-text" }, p.name, el("small", { className: "sh-radio-hint", textContent: p.role })),
    el("input", { className: "sh-radio", type: "radio", name: "person", value: key })));
}
assignEl.addEventListener("close", () => {
  const pick = $("input:checked", assignEl)?.value;
  if (assignEl.returnValue !== "assign" || !target || pick === target.who) return;
  const t = target, li = slips.get(t.id), near = neighbour(li);
  t.who = pick;
  log(t, `You gave it to ${PEOPLE[pick].first}`);
  render();
  if (!li.isConnected) land(near);
  toast(`Assigned to ${PEOPLE[pick].first}`);
});

/* ── Who ──────────────────────────────────────────────────────────────────────────────────────────── */
const whoGroup = $("#who"), whoTips = el("div");
for (const [key, p] of Object.entries(PEOPLE)) {
  const tip = el("div", { className: "sh-tooltip", id: `tip-who-${key}`, textContent: p.name });
  const b = el("button", { type: "button", textContent: p.initials });
  b.setAttribute("role", "radio");
  b.setAttribute("aria-checked", "false");
  b.dataset.value = key;
  b.setAttribute("aria-labelledby", tip.id);
  whoGroup.append(b);
  whoTips.append(tip);
  createTooltip(b, tip);
}
document.body.append(whoTips);
const who = createFilter(whoGroup, [], { onChange(v) {
  state.who = v;
  render();
  say(v === "all" ? "Showing everyone’s tasks." : `Showing ${PEOPLE[v].first}’s tasks.`);
} });
createTooltip($(".sh-island-menu"), $("#tip-projects"));

/* ── Projects: a quiet list of facts beside the sheet (in the Drawer on a phone) ─────────────────────── */
const projectList = $("#project-list"), badges = new Map();
for (const [key, p] of Object.entries(PROJECTS)) {
  const li = el("li", { className: "sh-list-row" });
  li.dataset.project = key;
  li.innerHTML = `<span class="sh-list-lead"><span class="sh-tag-key" aria-hidden="true"></span></span><div class="proj-text"><span class="sh-list-title"></span><span class="sh-list-meta"></span></div><span class="sh-badge"></span>`;
  $(".sh-tag-key", li).style.setProperty("--tone", p.tone);
  $(".sh-list-title", li).textContent = p.name;
  const open = tasks.filter(t => t.project === key && !t.done).length;   // the first count is written, not animated in
  $(".sh-badge", li).append(String(open), el("span", { className: "sh-sr-only", textContent: " open" }));
  badges.set(key, createBadge($(".sh-badge", li)));
  projectList.append(li);
}

function counts() {
  for (const li of projectList.children) {
    const key = li.dataset.project, p = PROJECTS[key], mine = tasks.filter(t => t.project === key);
    const open = mine.filter(t => !t.done), left = open.reduce((s, t) => s + (t.est || 0), 0);
    $(".sh-list-meta", li).textContent = `${p.client} · ${open.length ? `${hours(left)} left` : "all done"}`;
    badges.get(key).set(open.length, { done: !open.length });
  }
}

/* on a phone the projects move into a Drawer, opened from the island */
const projectsDrawer = createDrawer($("#projects-drawer"));
const phone = matchMedia("(max-width: 40rem)");
const home = () => (phone.matches ? $(".projects-away") : $(".projects-home")).append(projectList);
phone.addEventListener("change", () => { if (!phone.matches && projectsDrawer.isOpen()) projectsDrawer.close(); home(); });
home();

/* ── A slip's detail ──────────────────────────────────────────────────────────────────────────────── */
const detailEl = $("#detail"), detail = createDrawer(detailEl);
const notes = $("#detail-notes");
createField($(".detail-notes"));
let shown = null;

function openDetail(t, from) {
  shown = t;
  $("#detail-title").textContent = t.title;
  const facts = $(".detail-facts", detailEl), p = PROJECTS[t.project], who = PEOPLE[t.who];
  facts.textContent = "";
  const row = (k, ...v) => facts.append(el("dt", { textContent: k }), el("dd", {}, ...v));
  const tag = el("span", { className: "sh-tag", textContent: p.name });
  tag.style.setProperty("--tone", p.tone);
  const av = el("span", { className: "sh-avatar", textContent: who.initials });
  av.style.setProperty("--tone", who.tone);
  av.setAttribute("aria-hidden", "true");
  row("Project", tag);
  row("Who", av, who.name);
  row("When", DAYS[t.day].long);
  if (t.est) row("Estimate", hours(t.est));
  row("State", t.done ? "Finished" : "Open");
  if (t.remind) row("Reminder", `${DAYS[Math.max(0, t.day - 1)].name}, 9:00`);
  notes.value = t.notes;
  const ul = $(".detail-steps ul", detailEl);
  ul.textContent = "";
  t.steps.forEach((s, i) => {
    const box = el("input", { type: "checkbox", className: "sh-checkbox", checked: s.done });
    box.addEventListener("change", () => { s.done = box.checked; stepCount(t); });
    ul.append(el("li", {}, el("label", {}, box, el("span", { textContent: s.text }))));
  });
  $(".detail-steps", detailEl).hidden = !t.steps.length;
  stepCount(t);
  const ol = $(".detail-history ol", detailEl);
  ol.textContent = "";
  for (const h of [...t.history].reverse()) ol.append(el("li", {}, el("time", { textContent: h.when }), h.text));
  detail.open(from);
}
function stepCount(t) { $(".detail-steps-count", detailEl).textContent = `${t.steps.filter(s => s.done).length} of ${t.steps.length}`; }
notes.addEventListener("input", () => { if (shown) shown.notes = notes.value; });

/* ── New task ─────────────────────────────────────────────────────────────────────────────────────── */
const newEl = $("#new-task"), newDialog = createDialog(newEl), form = $("form", newEl);
const fields = [...form.querySelectorAll(".sh-field")].filter(f => f.querySelector("input")).map(createField);
const submit = createButton($(".sh-button", form), { hold: 0 });
for (const [k, p] of Object.entries(PROJECTS)) $("#nt-project").append(el("option", { value: k, textContent: p.name }));
for (const [k, p] of Object.entries(PEOPLE)) $("#nt-who").append(el("option", { value: k, textContent: p.name }));
$("#new-task-button").addEventListener("click", () => { $("#nt-who").value = state.who === "all" ? ME : state.who; });

function minutes(text) {
  const s = text.trim().toLowerCase();
  if (!s) return 0;
  const h = s.match(/(\d+(?:\.\d+)?)\s*h/), m = s.match(/(\d+)\s*m/);
  return Math.round((h ? parseFloat(h[1]) * 60 : 0) + (m ? parseInt(m[1], 10) : 0));
}
let made = null;
form.addEventListener("submit", e => {
  e.preventDefault();
  if (submit.state() !== "rest") return;
  const data = new FormData(form);
  submit.pending();
  setTimeout(() => {                                  // stands in for saving it somewhere
    made = { title: data.get("what").trim(), est: minutes(data.get("est")), project: data.get("project"), who: data.get("who"), remind: data.get("remind") === "on" };
    submit.success();
    setTimeout(() => newDialog.close("add"), 800);
  }, 700);
});
newEl.addEventListener("close", () => {
  form.reset();
  fields.forEach(f => f.reset());
  submit.reset();
  if (!made) return;
  const t = { id: `t${++uid}`, day: state.day, ...made, done: false, doneAt: 0, notes: "", steps: [], history: [{ when: now(), text: "You added it" }] };
  made = null;
  tasks.push(t);
  if (state.who !== "all" && state.who !== t.who) who.select("all");
  render();
  toast(`Added to ${DAYS[t.day].name}`);
});

/* ── Start ────────────────────────────────────────────────────────────────────────────────────────── */
document.title = `Tally · Oxbow · ${WEEK}`;
$(".island-week").textContent = WEEK;
$("h1").textContent = `Oxbow’s week, ${WEEK_SPOKEN}`;
setRoom(state.day);
DAYS.forEach((_, d) => place(d));
panels.forEach((p, d) => (p.shown = tasks.filter(t => t.day === d && t.done).length));
counts();
createTabs(sheet);
sheet.addEventListener("sh-tabs-change", e => {
  state.day = panels.findIndex(p => p.panel === e.detail.panel);
  setRoom(state.day);
});
document.documentElement.dataset.ready = "";

