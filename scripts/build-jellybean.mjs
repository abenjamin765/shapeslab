// Build the JellyBean section of the site: jellybean/index.html (landing, install and the gallery) and
// jellybean/docs/*.html. The gallery comes from jellybean/specimens/specimens.json, which the engine writes
// with its films (in the JellyBean repository: npx tsx scripts/specimens.ts <this repo>/jellybean/specimens).
//   node scripts/build-jellybean.mjs [--engine <path to the JellyBean repository>]
// With --engine, the docs' Markdown is copied in from its docs/ first. Without it, the copies here are used.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { esc, inline, markdown } from "./markdown.mjs";

const root = new URL("../", import.meta.url);
const read = p => readFile(new URL(p, root), "utf8");
const write = async (p, s) => { await mkdir(new URL(p.replace(/[^/]+$/, ""), root), { recursive: true }); await writeFile(new URL(p, root), s); };
const REPO = "https://github.com/abenjamin765/jellybean";
const DOCS = [["getting-started", "Getting started"], ["api", "API reference"], ["production-format", "Production format"]];
const page = d => d === "getting-started" ? "./" : `${d}.html`;

/* ── the docs' Markdown, from the engine ─────────────────────────────────────────────────────────── */
const at = process.argv.indexOf("--engine");
if (at > 0) for (const [d] of DOCS) {
  let md = await readFile(`${process.argv[at + 1]}/docs/${d}.md`, "utf8");
  md = md.replaceAll("ui-motion", "JellyBean")
    // a link to another published page stays; any other doc of the engine's goes to GitHub
    .replace(/\]\(((?!https?:)[\w-]+)\.md(#[\w-]+)?\)/g, (m, f, h = "") => DOCS.some(([x]) => x === f) ? `](${page(f) === "./" ? "index" : f}.md${h})` : `](${REPO}/blob/main/docs/${f}.md${h})`)
    // code blocks indented under a list item: our Markdown subset takes them flush left
    .replace(/^ {2}(```[\s\S]*?^ {2}```)/gm, b => b.replace(/^ {2}/gm, ""));
  await write(`jellybean/docs/${d}.md`, md);
}

/* ── shared chrome ───────────────────────────────────────────────────────────────────────────────── */
const ARROW = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg>`;
const head = (title, description, up, sheets) => `<!doctype html>
<html lang="en" data-collection="lucent">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="${up}assets/shapes.svg">
<link rel="stylesheet" href="${up}dist/lucent.css">
${sheets.map(s => `<link rel="stylesheet" href="${up}site/${s}">`).join("\n")}
</head>`;
/** The island: JellyBean's own places, and the way back to Shapes. `here` is the jellybean/ folder relative to the page. */
const island = (here, up, current) => {
  const links = [["Gallery", `${here}#gallery`], ["Docs", `${here}docs/`], ["GitHub", REPO]];
  const a = ([t, h]) => `<a href="${h}"${t === current ? ' aria-current="page"' : ""}>${t}</a>`;
  return `<nav class="sh-island" aria-label="JellyBean">
  <div class="sh-island-bar">
    <a class="sh-island-brand" href="${here}"><span class="sh-island-mark" aria-hidden="true"></span>JellyBean</a>
    ${links.map(a).join("\n    ")}
    <button class="sh-island-action sh-button" type="button" aria-expanded="false" aria-controls="get">Install</button>
    <button class="sh-island-menu" type="button" commandfor="site-menu" command="show-modal" aria-label="Menu"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7h13M3.5 13h13"/></svg></button>
  </div>
  <section class="sh-island-panel" id="get" aria-labelledby="get-title" hidden>
    <div class="sh-island-head">
      <h2 id="get-title">Start from the repository</h2>
      <button class="sh-island-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
    </div>
    <p class="sh-island-note">Clone it, then run <code>pnpm install</code>. You need Node 20 or later, and ffmpeg for MP4.</p>
    <div class="sh-island-email">
      <code class="sh-island-address">git clone ${REPO}.git</code>
      <button class="sh-island-copy sh-button" type="button" data-autofocus><span class="sh-island-copy-label">Copy</span></button>
    </div>
    <ul class="sh-island-links">
      <li><a href="${here}#install">Install</a></li>
      <li><a href="${here}docs/">Docs</a></li>
      <li><a href="${up}">Shapes UI</a></li>
    </ul>
  </section>
  <p class="sh-sr-only" role="status" aria-live="polite" data-copied="Command copied"></p>
</nav>
<!-- the mobile menu: the island's links, opened by .sh-island-menu below 40rem -->
<dialog class="sh-drawer" id="site-menu" closedby="any" aria-labelledby="site-menu-title">
  <div class="sh-drawer-handle" aria-hidden="true"></div>
  <div class="sh-drawer-header">
    <h2 id="site-menu-title">Menu</h2>
    <button class="sh-drawer-close" type="button" commandfor="site-menu" command="close" aria-label="Close menu"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
  </div>
  <div class="sh-drawer-body">
    <nav aria-label="Main">
      <ul>
${[...links, ["Install", `${here}#install`], ["Shapes UI", up]].map(([t, h]) => `        <li><a href="${h}">${t} ${ARROW}</a></li>`).join("\n")}
      </ul>
    </nav>
  </div>
</dialog>`;
};
const code = (s, lang) => `<div class="code"><button class="code-copy" type="button">Copy</button><pre${lang ? ` data-lang="${lang}"` : ""}><code>${esc(s)}</code></pre></div>`;

/* ── the landing page ────────────────────────────────────────────────────────────────────────────── */
const specimens = JSON.parse(await read("jellybean/specimens/specimens.json"));
const hello = `import { camera, column, cursor, production, reveal, sequence, state, type, wait } from './src/author'
import { Headline, INTER, SearchBar, theme } from './src/props'

const title = Headline({ id: 'title', text: 'Find anything.' })
const search = SearchBar({ id: 'search', placeholder: 'Search your files' })

export default production({
  size: [1280, 720],
  fonts: INTER,
  background: theme.canvas,
  stage: column({ align: 'center', justify: 'center', gap: 32 }, title, search),
  script: sequence(
    reveal(title, { by: 'word' }),
    reveal(search, { from: 'below' }),
    cursor.click(search.field),
    state(search, 'focused'),
    type(search.query, 'quarterly report'),
    camera.fit(search, { maxZoom: 1.6 }),
    wait(600),
    camera.reset(),
  ),
})`;
/** A film, sized by its own frame: in a row of several, each grows by its aspect ratio, so they share one height. */
const film = (f, label) => `<figure class="jb-film" style="--ar: ${f.size[0] / f.size[1]}">
        <ui-production src="specimens/${f.file}" assets="specimens/" loop aria-label="${esc(label)}"></ui-production>
        ${f.label ? `<figcaption>${esc(f.label)}</figcaption>` : ""}
      </figure>`;
const tile = s => `  <article class="jb-spec${s.films.length > 1 ? " is-wide" : ""}" id="${s.name}">
    <div class="jb-films">
      ${s.films.map(f => film(f, `${s.title}${f.label ? `, ${f.label}` : ""}: ${s.line}`)).join("\n      ")}
    </div>
    <h3>${esc(s.title)}</h3>
    <p>${inline(s.line)}</p>
    <p class="jb-cue"><code>${esc(s.cue)}</code></p>
  </article>`;

const landing = `${head("JellyBean · Interface films from a description", "JellyBean turns a short description of an interface, and what happens to it, into a deterministic film that plays in the browser and exports to MP4, WebP, GIF, PNG, SVG and a web page.", "../", ["landing.css", "jellybean.css"])}
<body class="sh-page">
${island("./", "../")}
<main class="sh-main">
  <header class="sh-hero jb-hero">
    <div>
      <p class="sh-kicker">JellyBean · by Shapes · open source, MIT</p>
      <h1 class="sh-display">Describe the interface. <em>Direct</em> the film.</h1>
      <p class="sh-lede">JellyBean turns a short TypeScript description of an interface, and what happens to it, into a film. You name the parts and say what they do: reveal, click, type, morph, frame. It works out where everything is and how it moves. The same source plays in the browser and exports to MP4, WebP, GIF, PNG, SVG and a web page, frame for frame the same.</p>
      <p class="sh-actions"><a class="sh-button" href="#install">Install</a><a class="sh-button" data-variant="secondary" href="#gallery">See everything it does</a></p>
    </div>
    ${film({ file: "hero.json", size: [1280, 720] }, "A headline appears word by word, a search box rises, the cursor clicks it, types quarterly report, and the camera moves in")}
  </header>

  <section class="sh-section" aria-labelledby="how-title">
    <h2 class="sh-title" id="how-title">No keyframes, no positions</h2>
    <p class="sh-lede">The film above is the whole source on the right. Nothing in it says where the search box is, how far the cursor travels or how long the camera takes. JellyBean lays the scene out, aims every cue at what it names and times it.</p>
    <div class="split jb-how">
      <div class="principles">
        <div><h3>A stage</h3><p>A tree of rows, columns and props, laid out like a page. Props are functions that return named parts and named states.</p></div>
        <div><h3>A script</h3><p>Cues that say what happens, in order or together: <code>reveal</code>, <code>cursor.click</code>, <code>type</code>, <code>state</code>, <code>morph</code>, <code>camera.fit</code>.</p></div>
        <div><h3>A production</h3><p>Size, fonts, theme and pacing. Compiled once to a timeline you can seek to any moment, and render anywhere.</p></div>
      </div>
      ${code(hello, "ts")}
    </div>
  </section>

  <section id="install" class="sh-section" aria-labelledby="install-title">
    <h2 class="sh-title" id="install-title">Install</h2>
    <p class="sh-lede">JellyBean is not on npm yet. You run it from its repository, where the examples live too.</p>
    <ol class="jb-steps">
      <li>
        <h3>Get the repository</h3>
        <p>You need Node 20 or later and pnpm. For MP4 you also need ffmpeg on your PATH.</p>
        ${code(`git clone ${REPO}.git\ncd jellybean\npnpm install`, "bash")}
      </li>
      <li>
        <h3>Export your first film</h3>
        <p>This writes the compiled timeline, a poster and an MP4 to <code>out/hello</code>, and prints a report of what it did.</p>
        ${code("pnpm export examples/hello.ts --mp4 --out out/hello", "bash")}
      </li>
      <li>
        <h3>Rehearse it</h3>
        <p>The inspector scrubs the film, marks every cue on the timeline, and draws the bounds, anchors and camera frame over it.</p>
        ${code("pnpm rehearse", "bash")}
      </li>
      <li>
        <h3>Put it on a page</h3>
        <p><code>--publish</code> writes a page with the player, the fonts and downloads. Or embed the player yourself: it is one element and one script.</p>
        ${code(`<ui-production src="production.json" assets="./" autoplay loop\n  aria-label="Searching for a report"></ui-production>\n<script src="player.js"></script>`, "html")}
      </li>
    </ol>
  </section>

  <section id="gallery" class="sh-section" aria-labelledby="gallery-title">
    <h2 class="sh-title" id="gallery-title">Everything it does, one film each</h2>
    <p class="sh-lede">${specimens.length} small films, each made to show one thing. Every one is compiled by JellyBean and played live by its own player. Click one to pause or play it. Their sources are in <a href="${REPO}/tree/main/examples/specimens"><code>examples/specimens</code></a>.</p>
    <div class="jb-gallery">
${specimens.map(tile).join("\n")}
    </div>
  </section>

  <section class="sh-section" aria-labelledby="formats-title">
    <h2 class="sh-title" id="formats-title">One source, every format</h2>
    <div class="split">
      <ul class="points">
        <li><strong>MP4, animated WebP and GIF</strong>, rendered in parallel and byte for byte the same at any worker count.</li>
        <li><strong>PNG and SVG stills</strong> of any moment, and a contact sheet with one frame per cue.</li>
        <li><strong>A web page</strong> with the player, the fonts and the downloads, ready to host.</li>
        <li><strong>Parameters, themes and directions</strong> change the words, the colours and the pacing without touching the script.</li>
      </ul>
      ${code("pnpm export film.ts --mp4 --webp --gif \\\n  --png 1200,4500 --sheet cues --publish", "bash")}
    </div>
    <p class="sh-actions"><a class="sh-button" href="docs/">Read the docs</a><a class="sh-button" data-variant="secondary" href="${REPO}">JellyBean on GitHub</a></p>
  </section>
</main>
<script type="module" src="../site/jellybean.js"></script>
<script src="specimens/player.js"></script>
</body>
</html>
`;
await write("jellybean/index.html", landing);

/* ── the docs ────────────────────────────────────────────────────────────────────────────────────── */
const LEDES = {
  "getting-started": "Install JellyBean, make your first film, and export it to every format.",
  api: "Every node, cue, prop, CLI flag and player member, and what each diagnostic means.",
  "production-format": "The JSON a production compiles from and to, for writing or generating films without TypeScript.",
};
for (const [d, name] of DOCS) {
  const md = markdown(await read(`jellybean/docs/${d}.md`));
  const nav = `<p class="docs-nav-head">JellyBean</p><ul>${DOCS.map(([x, t]) => `<li><a href="${page(x)}"${x === d ? ' aria-current="page"' : ""}>${t}</a></li>`).join("")}<li><a href="../#gallery">Gallery</a></li></ul>`;
  await write(`jellybean/docs/${d === "getting-started" ? "index" : d}.html`, `${head(`${md.title || name} · JellyBean`, LEDES[d], "../../", ["docs.css", "jellybean.css"])}
<body class="sh-page docs-page">
${island("../", "../../", "Docs")}
<div class="docs">
  <aside class="docs-nav" aria-label="Docs">${nav}</aside>
  <main class="docs-main">
    <header class="docs-head">
      <p class="sh-kicker">JellyBean</p>
      <h1 class="sh-display">${inline(md.title || name)}</h1>
      <p class="sh-lede">${inline(LEDES[d])}</p>
      <p class="docs-md"><a href="${d}.md">Markdown</a></p>
    </header>
    <article class="prose">
${md.html}
    </article>
  </main>
  <aside class="docs-toc" aria-label="On this page"><p class="docs-nav-head">On this page</p><ul>${md.toc.map(t => `<li><a href="#${t.id}">${inline(t.text)}</a></li>`).join("")}</ul></aside>
</div>
<script type="module" src="../../site/docs.js"></script>
</body>
</html>
`);
}
console.log(`built jellybean/: landing with ${specimens.length} specimens, ${DOCS.length} docs pages`);
