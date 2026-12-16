// The React examples in docs/frameworks.md, run as written. Each ```jsx block of its React section is compiled
// with esbuild against React 19 (development dependencies only; the kit itself has none) and mounted under
// StrictMode, in development (every effect runs twice) and in a production build, in three engines. Then used:
// the menu opens on one click and a choice reaches React; the dialog opens and closes by keyboard with focus
// back on its button, and a saved name reaches React with one toast; a List whose rows are React state takes a row
// that arrives, rows that reorder and a row that leaves with List's motion and focus kept; unmounted and mounted again, the same.
// Fails on any console error or warning, and on a component listener left behind or stacked.
// Run by npm test.  node scripts/check-react.mjs
import * as pw from "playwright"; import { build } from "esbuild";
import { readFile } from "node:fs/promises"; import { fileURLToPath } from "node:url"; import { join } from "node:path";
import { serve } from "./serve.mjs";
const root = fileURLToPath(new URL("..", import.meta.url));
const md = await readFile(join(root, "docs/frameworks.md"), "utf8");
const blocks = [...md.split("\n## React\n")[1].split("\n## ")[0].matchAll(/```jsx\n([\s\S]*?)\n```/g)].map(m => m[1].replaceAll("{{c}}", "lucent"));
if (blocks.length !== 3) throw new Error(`expected the menu, the dialog and the list examples in the React section, found ${blocks.length} jsx blocks`);

// The page that uses them: a toggle to unmount and mount them, and React state the menu reports into.
const harness = `
import { StrictMode, useState } from "react"; import { createRoot } from "react-dom/client";
import { MoreMenu } from "doc:0"; import { Project } from "doc:1"; import { Tasks } from "doc:2";
function App() {
  const [shown, setShown] = useState(true), [picked, setPicked] = useState("");
  return <>
    <button id="toggle" type="button" onClick={() => setShown(s => !s)}>Toggle</button><output id="picked">{picked}</output>
    {shown && <><MoreMenu label="More" onSelect={setPicked} /><Project /><Tasks /></>}
  </>;
}
createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);`;
const docs = { name: "docs", setup(b) {
  b.onResolve({ filter: /^doc:\d$/ }, a => ({ path: a.path, namespace: "doc" }));
  b.onLoad({ filter: /.*/, namespace: "doc" }, a => ({ contents: blocks[+a.path.slice(4)], loader: "jsx", resolveDir: root }));
  b.onResolve({ filter: /^\.\.\/shapes\// }, a => ({ path: join(root, a.path.slice("../shapes/".length)) }));   // shapes/ is this repo
} };
const bundle = async dev => (await build({
  stdin: { contents: harness, loader: "jsx", resolveDir: root }, bundle: true, format: "esm", write: false, plugins: [docs],
  jsx: "automatic", minify: !dev, define: { "process.env.NODE_ENV": JSON.stringify(dev ? "development" : "production") }, logLevel: "silent",
})).outputFiles[0].text;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>React</title><link rel="stylesheet" href="/collections/lucent.css"></head><body class="sh-page"><div id="root"></div><script type="module" src="app.js"></script></body></html>`;

// Every listener a component adds goes through motion.js instance(), with an AbortSignal; React's never do.
const track = () => {
  const add = EventTarget.prototype.addEventListener, live = [];
  const name = t => t === window ? "window" : t === document ? "document" : t.nodeType !== 1 ? t.constructor.name
    : `${t.isConnected ? "" : "detached "}${t.localName}${t.id ? "#" + t.id.replace(/\d+$/, "n") : "." + t.className}`;   // a menu numbers its id
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    add.call(this, type, fn, o);
    const sig = typeof o === "object" ? o?.signal : null;
    if (!sig || sig.aborted || o.once || live.some(r => r.t === this && r.type === type && r.fn === fn && r.capture === !!o.capture)) return;
    const r = { t: this, type, fn, capture: !!o.capture }; live.push(r);
    add.call(sig, "abort", () => live.splice(live.indexOf(r), 1));
  };
  window.listeners = () => live.map(r => `${name(r.t)} ${r.type}`).sort();
  // and every animation List starts on a row: "<title> arrive|glide|exit"
  const animate = Element.prototype.animate; window.played = [];
  Element.prototype.animate = function (frames, o) {
    if (this.classList?.contains("sh-list-row")) window.played.push(`${this.textContent.trim()} ${frames.some(f => "translate" in f) ? "glide" : frames.at(-1).opacity === 0 ? "exit" : "arrive"}`);
    return animate.call(this, frames, o);
  };
};

const { server, url } = await serve();
let bad = 0; const say = (ok, what) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) bad++; };
for (const dev of [true, false]) {
  const js = await bundle(dev);
  for (const engine of ["chromium", "webkit", "firefox"]) {
    const b = await pw[engine].launch(), p = await b.newPage(), problems = [], tag = `${engine}, ${dev ? "development, Strict Mode" : "production"}:`;
    p.on("console", m => ["error", "warning"].includes(m.type()) && problems.push(m.text()));
    p.on("pageerror", e => problems.push(String(e)));
    await p.addInitScript(track);
    await p.route(`${url}/__react/*`, r => r.fulfill({ contentType: r.request().url().endsWith(".js") ? "text/javascript" : "text/html", body: r.request().url().endsWith(".js") ? js : html }));
    await p.goto(`${url}/__react/index.html`); await p.waitForSelector("#rename", { state: "attached" });
    const opened = () => p.evaluate(() => { const d = document.getElementById("rename"); return d.open && !d.hasAttribute("data-closing"); });
    const shut = () => p.waitForFunction(() => !document.getElementById("rename").open, null, { timeout: 3000 });
    const onRename = () => p.evaluate(() => document.activeElement?.textContent === "Rename…");
    const use = async (item, name) => {
      await p.getByRole("button", { name: "More" }).click(); await p.waitForTimeout(200);
      const open = await p.getByRole("button", { name: "More" }).getAttribute("aria-expanded") === "true";
      await p.getByRole("menuitem", { name: item }).click(); await p.waitForTimeout(200);
      say(open && await p.locator("#picked").textContent() === item.split(" ")[0].toLowerCase(), `${tag} one click opens the menu, and choosing "${item}" reaches React state`);
      await p.getByRole("button", { name: "Rename…" }).focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
      const inside = await p.evaluate(() => document.getElementById("rename").contains(document.activeElement));
      await p.keyboard.press("Escape"); await shut();
      say(inside && await onRename(), `${tag} Enter opens the dialog with focus in it; Esc closes it, focus back on its button`);
      await p.keyboard.press("Enter"); await p.waitForTimeout(200);
      await p.getByRole("textbox", { name: "Name" }).fill(name); await p.keyboard.press("Enter"); await shut(); await p.waitForTimeout(100);
      say(await p.locator("h2").first().textContent() === name && await onRename() && await p.locator(".sh-toast:popover-open").count() === 1 && await p.locator(".sh-toast").count() === 1 && await p.locator(".sh-toast span").textContent() === `Renamed to ${name}`,
        `${tag} Enter in the dialog saves "${name}" to React state, focus back on its button, and one toast says so`);
    };
    const tasks = async () => {
      const titles = () => p.locator("ul.sh-list .sh-list-title").allTextContents();
      const played = () => p.evaluate(() => window.played.splice(0).sort().join(", "));
      const on = () => p.evaluate(() => document.activeElement?.textContent || document.activeElement?.getAttribute("aria-label"));
      await p.evaluate(() => (window.played.length = 0));
      await p.getByRole("button", { name: "Add a task" }).click(); await p.waitForTimeout(500);
      say(String(await titles()) === "Task 4,Obs for bed 4,Call pharmacy about bed 9,Restock the drug trolley"
        && await played() === "Call pharmacy about bed 9 glide, Obs for bed 4 glide, Restock the drug trolley glide, Task 4 arrive",
        `${tag} a row added to React state arrives, and the rows after it glide to make room`);
      await p.getByRole("button", { name: "Restock the drug trolley", exact: true }).focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
      say(String(await titles()) === "Restock the drug trolley,Task 4,Obs for bed 4,Call pharmacy about bed 9"
        && await played() === "Call pharmacy about bed 9 glide, Obs for bed 4 glide, Restock the drug trolley glide, Task 4 glide" && await on() === "Restock the drug trolley",
        `${tag} rows reordered in React state glide to their places, and the moved row keeps focus`);
      await p.getByRole("button", { name: "Done: Task 4" }).focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(700);
      say(String(await titles()) === "Restock the drug trolley,Obs for bed 4,Call pharmacy about bed 9" && await p.locator("ul.sh-list > li").count() === 3
        && await played() === "Call pharmacy about bed 9 glide, Obs for bed 4 glide, Task 4 exit" && await on() === "Obs for bed 4",
        `${tag} a row leaves, focus goes to the next row, React takes it out of state, and the rows after close the gap`);
    };
    await use("Copy link", "Ward Seven"); await tasks();
    const first = await p.evaluate(() => listeners());
    await p.locator("#toggle").click(); await p.waitForTimeout(100);
    const left = await p.evaluate(() => listeners());
    say(left.length === 0 && await p.locator(".sh-toast").count() === 0, `${tag} unmounted, no component listener is left${left.length ? ": " + left.join(", ") : ""}, nor the toast`);
    await p.locator("#toggle").click(); await p.waitForSelector("#rename", { state: "attached" });
    await use("Remove", "Ward Eight"); await tasks();
    const again = await p.evaluate(() => listeners());
    say(JSON.stringify(again) === JSON.stringify(first), `${tag} mounted again, the same ${first.length} component listeners as the first time`);
    say(problems.length === 0, `${tag} no console errors or warnings${problems.length ? ": " + problems.join(" | ") : ""}`);
    await b.close();
  }
}
server.close(); process.exit(bad ? 1 : 0);
