// Build the generated parts of the site from the component READMEs and the guides in docs/:
//   <c>/docs/*.html   one page per guide and per component, for each collection
//   <c>/index.html    the catalog between <!-- catalog:start --> and <!-- catalog:end -->
//   skills/<c>/SKILL.md the component list between <!-- components:start --> and <!-- components:end -->
//   <c>/llms.txt, <c>/llms-full.txt, llms.txt
// node scripts/build-site.mjs   (no dependencies; the Markdown subset is the one our READMEs use)
import { readFile, writeFile, readdir, mkdir, access } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = p => readFile(new URL(p, root), "utf8");
const exists = p => access(new URL(p, root)).then(() => true, () => false);
const COLLECTIONS = {
  lucent: { name: "Lucent", line: "Interfaces made of light.", spring: "k340 c26 m1 · 402 ms · 4.4% overshoot", kb: 30, other: "tactile" },
  tactile: { name: "Tactile", line: "Interfaces you can press.", spring: "k440 c26 m1 · 471 ms · 8.4% overshoot", kb: 29, other: "lucent" },
  graphic: { name: "Graphic", line: "Type on a flat ground.", spring: "k700 c53 m1 · 200 ms · no overshoot", kb: 29, other: "lucent" },
};
const GROUPS = ["Page", "Navigation", "Overlays", "Forms"];
const GROUP_OF = { page: "Page", list: "Page", island: "Navigation", filter: "Navigation", accordion: "Navigation", tabs: "Navigation", drawer: "Navigation",
  menu: "Overlays", lightbox: "Overlays", toast: "Overlays", dialog: "Overlays", tooltip: "Overlays",
  button: "Forms", switch: "Forms", checkbox: "Forms", field: "Forms", select: "Forms", setting: "Forms", confetti: "Forms", badge: "Forms", avatar: "Forms", radio: "Forms", progress: "Forms", slider: "Forms" };
const GUIDES = ["getting-started", "tokens", "motion", "icons", "frameworks", "assistants"];   // not "agents": agents.md is read as AGENTS.md where filenames ignore case

/* ── Markdown, the subset our docs use ──────────────────────────────────────────────────────────── */
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = s => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => `<a href="${h.replace(/^(\.\.\/)*components\/(\w+)\/README\.md$/, "$2.html").replace(/^(\w[\w-]*)\.md$/, "$1.html")}">${t}</a>`);

export function markdown(src) {
  const fm = {};
  src = src.replace(/^---\n([\s\S]*?)\n---\n/, (_, b) => { for (const l of b.split("\n")) { const m = l.match(/^(\w+):\s*(.*)$/); if (m) fm[m[1]] = m[2]; } return ""; });
  const lines = src.split("\n"), out = [], toc = [];
  let title = "";
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (l.startsWith("```")) {
      const lang = l.slice(3).trim(), code = [];
      while (++i < lines.length && !lines[i].startsWith("```")) code.push(lines[i]);
      i++;
      out.push(`<div class="code"><button class="code-copy" type="button">Copy</button><pre${lang ? ` data-lang="${lang}"` : ""}><code>${esc(code.join("\n"))}</code></pre></div>`);
    } else if (/^#{1,3} /.test(l)) {
      const n = l.match(/^#+/)[0].length, text = l.slice(n + 1).trim(), id = slug(text);
      if (n === 1) title = text;
      else { out.push(`<h${n} id="${id}">${inline(text)}</h${n}>`); if (n === 2) toc.push({ id, text }); }
      i++;
    } else if (l.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++].replace(/^\||\|$/g, "").split("|").map(c => c.trim()));
      const [head, , ...body] = rows;
      out.push(`<div class="table"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if (/^(- |\d+\. )/.test(l)) {
      const ordered = /^\d/.test(l), items = [];
      while (i < lines.length && /^(- |\d+\. |  \S)/.test(lines[i])) {
        if (/^  \S/.test(lines[i])) items[items.length - 1] += " " + lines[i].trim();
        else items.push(lines[i].replace(/^(- |\d+\. )/, ""));
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map(t => `<li>${inline(t)}</li>`).join("")}</${tag}>`);
    } else if (l.trim() === "") i++;
    else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#|```|\||- |\d+\. )/.test(lines[i])) para.push(lines[i++]);
      out.push(`<p>${inline(para.join(" "))}</p>`);
    }
  }
  return { fm, title, html: out.join("\n"), toc };
}

/* The guides are written once for every language, with {{C}} and the like filled in for each. {{kb}} is dist/<c>.css
   compressed, as scripts/check-dist.mjs measures it: change it here when that check says so. */
const guide = g => read(`docs/${g}.md`);
const sub = (c, s) => { const C = COLLECTIONS[c]; return s.replaceAll("{{c}}", c).replaceAll("{{C}}", C.name).replaceAll("{{spring}}", C.spring).replaceAll("{{kb}}", C.kb).replaceAll("{{other}}", C.other).replaceAll("{{Other}}", COLLECTIONS[C.other].name); };

/* ── the components ─────────────────────────────────────────────────────────────────────────────── */
const names = (await readdir(new URL("components/", root), { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name).sort();
const components = [];
for (const name of names) {
  if (!(await exists(`components/${name}/README.md`))) continue;
  const src = await read(`components/${name}/README.md`);
  const md = markdown(src);
  const intro = src.replace(/^---[\s\S]*?---\n/, "").split(/\n## /)[0].replace(/^# .*\n/m, "").trim();
  components.push({ name, src, md, intro, title: md.fm.name || md.title, summary: md.fm.summary || "", status: md.fm.status || "stable", group: md.fm.group || GROUP_OF[name] || "Navigation" });
}
const order = c => GROUPS.indexOf(c.group) * 100 + (c.name === "page" ? -1 : names.indexOf(c.name));   // the page layer leads: everything starts from it
components.sort((a, b) => order(a) - order(b));

/* ── page chrome: the island is the navigation on every page ─────────────────────────────────────── */
const island = (c, base) => `<nav class="sh-island" aria-label="${COLLECTIONS[c].name}">
  <div class="sh-island-bar">
    <a class="sh-island-brand" href="${base}../"><span class="sh-island-mark" aria-hidden="true"></span>Shapes UI</a>
    <a href="${base}#components">Components</a>
    <a href="${base}docs/">Docs</a>
    <a href="${base}../lab/">Lab</a>
    <button class="sh-island-action sh-button" type="button" aria-expanded="false" aria-controls="get">Get ${COLLECTIONS[c].name}</button>
    <button class="sh-island-menu" type="button" commandfor="site-menu" command="show-modal" aria-label="Menu"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7h13M3.5 13h13"/></svg></button>
  </div>
  <section class="sh-island-panel" id="get" aria-labelledby="get-title" hidden>
    <div class="sh-island-head">
      <h2 id="get-title">Start with one line</h2>
      <button class="sh-island-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
    </div>
    <p class="sh-island-note">Run this in your project. It adds the kit and the agent skill.</p>
    <div class="sh-island-email">
      <code class="sh-island-address">npx shapeslab ${c}</code>
      <button class="sh-island-copy sh-button" type="button" data-autofocus><span class="sh-island-copy-label">Copy</span></button>
    </div>
    <ul class="sh-island-links">
      <li><a href="${base}#components">Components</a></li>
      <li><a href="${base}docs/">Docs</a></li>
      <li><a href="${base}../lab/">Lab</a></li>
      <li><a href="${base}llms.txt">llms.txt</a></li>
      <li><a href="${base}../">Shapes</a></li>
    </ul>
  </section>
  <p class="sh-sr-only" role="status" aria-live="polite"></p>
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
        <li><a href="${base}#components">Components <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
        <li><a href="${base}docs/">Docs <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
        <li><a href="${base}../lab/">Lab <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg></a></li>
      </ul>
    </nav>
  </div>
</dialog>`;

const head = (c, title, css, depth) => `<!doctype html>
<html lang="en" data-collection="${c}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="${depth}dist/${c}.css">
${[...css, ...(c === "graphic" ? ["graphic.css"] : [])].map(h => `<link rel="stylesheet" href="${depth}site/${h}">`).join("\n")}
<link rel="alternate" type="text/plain" href="${depth}${c}/llms.txt" title="llms.txt">
<link rel="icon" href="${depth}assets/${c}.svg">
</head>`;

/* ── docs pages ─────────────────────────────────────────────────────────────────────────────────── */
async function docsPage(c, page) {
  const C = COLLECTIONS[c], comp = components.find(x => x.name === page);
  let md, body = "", lede = "";
  if (comp) {
    md = { ...comp.md, toc: [...comp.md.toc] };
    const files = [`${page}.js`, `${page}.css`, `${c}.css`];
    const sources = [];
    for (const f of files) if (await exists(`components/${page}/${f}`)) sources.push({ f, code: await read(`components/${page}/${f}`) });
    body = `<figure class="docs-demo">
  <iframe src="../../components/${page}/demo.html?collection=${c}" title="${comp.title} demo" loading="lazy"></iframe>
  <figcaption>
    <button type="button" class="demo-play">Play</button>
    <button type="button" class="demo-motion" aria-pressed="false">Reduce motion</button>
    <a href="../../components/${page}/demo.html?collection=${c}" target="_blank">Open the demo</a>
  </figcaption>
</figure>
${md.html}
<h2 id="source">Source</h2>
${sources.some(x => x.f.endsWith(".js")) ? `<p>Copy these files into your project, or link <code>${c}.css</code> and import from <code>components/${page}/${page}.js</code>. Each depends only on ${[...new Set(sources.flatMap(s => [...s.code.matchAll(/from "\.\.\/(\w+\.js)"/g)].map(m => m[1])))].map(f => `<code>components/${f}</code>`).join(", ")} and the collection’s tokens.</p>` : `<p>CSS only: linking <code>${c}.css</code> brings it in. It depends only on the collection’s tokens.</p>`}
<div class="sh-accordion docs-source">${sources.map(s => `
  <details>
    <summary><span><code>components/<wbr>${page}/<wbr>${s.f}</code></span><svg class="sh-accordion-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></summary>
    <div class="sh-accordion-body"><div class="code"><button class="code-copy" type="button">Copy</button><pre><code>${esc(s.code)}</code></pre></div></div>
  </details>`).join("")}
</div>`;
    md.toc.push({ id: "source", text: "Source" });
    lede = comp.summary;
  } else {
    md = markdown(sub(c, await guide(page)));
    body = md.html;
    lede = md.fm.summary || "";
  }
  const title = comp ? comp.title : md.title;
  const link = (href, text, on) => `<li><a href="${href}"${on ? ' aria-current="page"' : ""}>${text}</a></li>`;
  const nav = `<p class="docs-nav-head">Start</p><ul>${GUIDES.map(g => link(g === "getting-started" ? "./" : `${g}.html`, g === "getting-started" ? "Getting started" : g[0].toUpperCase() + g.slice(1), g === page)).join("")}</ul>
${GROUPS.map(g => { const list = components.filter(x => x.group === g); return list.length ? `<p class="docs-nav-head">${g}</p><ul>${list.map(x => link(`${x.name}.html`, x.title, x.name === page)).join("")}</ul>` : ""; }).join("\n")}`;
  return `${head(c, `${title} · ${C.name} · Shapes UI`, ["docs.css"], "../../")}
<body class="sh-page docs-page">
${island(c, "../")}
<div class="docs">
  <aside class="docs-nav" aria-label="Docs">${nav}</aside>
  <main class="docs-main">
    <header class="docs-head">
      <p class="sh-kicker">${comp ? `${comp.group}${comp.status !== "stable" ? ` · ${comp.status}` : ""}` : "Guide"}</p>
      <h1 class="sh-display">${inline(title)}</h1>
      ${lede ? `<p class="sh-lede">${inline(lede)}</p>` : ""}
      <p class="docs-md"><a href="${comp ? `../../components/${page}/README.md` : `${page}.md`}">Markdown</a></p>
    </header>
    <article class="prose">
${body}
    </article>
  </main>
  <aside class="docs-toc" aria-label="On this page"><p class="docs-nav-head">On this page</p><ul>${md.toc.map(t => `<li><a href="#${t.id}">${inline(t.text)}</a></li>`).join("")}</ul></aside>
</div>
<script type="module" src="../../site/docs.js"></script>
</body>
</html>
`;
}

/* The opened tile already shows the summary under the title, so its text starts after any opening paragraph that says the same thing. */
const caseText = x => { const [first, ...rest] = x.intro.split(/\n\n+/), plain = s => s.replace(/[`*]/g, "").toLowerCase(); return rest.length && plain(first).startsWith(plain(x.summary).slice(0, 40)) ? rest.join("\n\n") : x.intro; };
/* Every component's tile shows a hand-made specimen: site/specimens/<name>.html, staged by site/specimens.css and
   performed by site/specimens.js. A component without one fails the build, so a new piece arrives with its picture. */
const SPECIMENS = {};
for (const f of await readdir(new URL("site/specimens/", root)).catch(() => [])) if (f.endsWith(".html")) SPECIMENS[f.slice(0, -5)] = (await readFile(new URL(`site/specimens/${f}`, root), "utf8")).trim();
/* ── the catalog on each landing page ───────────────────────────────────────────────────────────── */
for (const x of components) if (!SPECIMENS[x.name]) throw new Error(`${x.name} has no catalog specimen: add site/specimens/${x.name}.html`);
/* An experiment is not in the language's stylesheet, so the catalog brings its two files itself. The home page
   holds every language and switches between them, so there it brings every skin, marked like the page's own. */
const experimentSheets = (name, c) => { const at = `${COLLECTIONS[c] ? "../" : ""}components/${name}/`; return `<link rel="stylesheet" href="${at}${name}.css">` + (COLLECTIONS[c] ? `<link rel="stylesheet" href="${at}${c}.css">` : Object.keys(COLLECTIONS).map((k, i) => `<link rel="stylesheet" href="${at}${k}.css" data-collection-sheet="${k}"${i ? " disabled" : ""}>`).join("")); };
const catalog = c => `<!-- catalog:start (generated by scripts/build-site.mjs) -->
<div class="sh-section-head">
  <h2 class="sh-title" id="components-title">The page and ${components.length - 1} components</h2>
  <div class="sh-segmented" role="radiogroup" aria-label="Show">
    <span class="sh-segmented-thumb" aria-hidden="true"></span>
    <button type="button" role="radio" aria-checked="true" data-value="all">All</button>
${GROUPS.filter(g => components.some(x => x.group === g)).map(g => `    <button type="button" role="radio" aria-checked="false" data-value="${g.toLowerCase()}">${g}</button>`).join("\n")}
  </div>
</div>
${components.filter(x => x.status === "experiment").map(x => experimentSheets(x.name, c)).join("\n")}
<div class="sh-grid catalog">
${components.map((x, i) => `  <article class="sh-tile" data-tags="${x.group.toLowerCase()}" data-name="${x.name}">
    <div class="sh-art spec-art"><div class="spec spec-${x.name}" data-spec="${x.name}" data-demo="${COLLECTIONS[c] ? "../" : ""}components/${x.name}/demo.html" inert aria-hidden="true">\n${SPECIMENS[x.name]}</div></div>
    <h3 class="sh-tile-title"><button class="sh-tile-open" type="button">${x.title}</button></h3>
    <p class="sh-tile-text">${inline(x.summary)}</p>
    <template class="sh-tile-case">
      ${markdown(caseText(x)).html}
      <dl class="sh-facts"><div><dt>Group</dt><dd>${x.group}</dd></div>${COLLECTIONS[c] ? `<div><dt>Spring</dt><dd>${COLLECTIONS[c].spring}</dd></div>` : `<div><dt>Collections</dt><dd>${Object.values(COLLECTIONS).map(C => C.name).join(", ")}</dd></div>`}<div><dt>Status</dt><dd>${x.status === "stable" ? "Ready" : "Preview"}</dd></div></dl>
      <p><a class="docs-link" href="${COLLECTIONS[c] ? "" : "lucent/"}docs/${x.name}.html">Read the ${x.title} docs</a></p>
    </template>
  </article>`).join("\n")}
</div>
<!-- catalog:end -->`;

const between = (src, tag, text) => src.replace(new RegExp(`<!-- ${tag}:start[\\s\\S]*?<!-- ${tag}:end -->`), text);

/* ── llms.txt ───────────────────────────────────────────────────────────────────────────────────── */
const llms = c => { const C = COLLECTIONS[c]; return `# Shapes UI · ${C.name}

> ${C.line} ${{ lucent: "Animated interface components made of glass: controls float above rich content, condense out of a blur and settle on one spring", tactile: "Animated interface components made of bevelled paper on a colour field: they are pressed rather than hovered and land with a confident bounce", graphic: "Animated interface components set straight on a near-black page: large light type, square edges, a plate only for what floats, and one accent for what you act on; things arrive quickly and never overshoot" }[c]} (${C.spring}). Plain HTML, CSS and ES modules; no build, no framework, no dependencies.

Use one stylesheet (\`collections/${c}.css\`, which includes \`shapes.css\`) and import each component's \`create…\` function from \`components/<name>/<name>.js\`. Every motion honours \`prefers-reduced-motion\` and \`html[data-motion="reduce"]\`. Read a component's README before using it: it has the exact markup, the API, the keys and the tokens.

## Start

1. \`npx shapeslab ${c}\` copies the kit into \`./shapes/\`.
2. In the page's \`<head>\`: \`<link rel="stylesheet" href="./shapes/collections/${c}.css">\`; on \`<body>\`: \`class="sh-page"\`; the content goes in \`<main class="sh-main">\`, the column with the page margins.
3. Components are modules: \`import { createButton } from "./shapes/components/button/button.js";\` (each README has its markup).
4. Serve the folder (\`npx serve\`); module scripts do not run from \`file://\`.

## Guides

${GUIDES.map(g => `- [${g === "getting-started" ? "Getting started" : g[0].toUpperCase() + g.slice(1)}](docs/${g}.md)`).join("\n")}
- [Agent skill](../skills/${c}/SKILL.md): rules for building with ${C.name}

## Components

${components.map(x => `- [${x.title}](../components/${x.name}/README.md): ${x.summary}`).join("\n")}

## Optional

- [Authoring contract](../COMPONENTS.md): how a component is made, for contributors
- [Everything in one file](llms-full.txt)
`; };

/* ── write ──────────────────────────────────────────────────────────────────────────────────────── */
for (const c of Object.keys(COLLECTIONS)) {
  await mkdir(new URL(`${c}/docs/`, root), { recursive: true });
  for (const g of GUIDES) await writeFile(new URL(`${c}/docs/${g === "getting-started" ? "index" : g}.html`, root), await docsPage(c, g));
  for (const x of components) await writeFile(new URL(`${c}/docs/${x.name}.html`, root), await docsPage(c, x.name));
  if (await exists(`${c}/index.html`)) await writeFile(new URL(`${c}/index.html`, root), between(await read(`${c}/index.html`), "catalog", catalog(c)));
  await writeFile(new URL(`${c}/llms.txt`, root), llms(c));
  const guides = await Promise.all(GUIDES.map(async g => sub(c, await guide(g))));
  for (const [i, g] of GUIDES.entries()) await writeFile(new URL(`${c}/docs/${g}.md`, root), guides[i]);
  const full = [llms(c), ...guides, ...components.map(x => x.src)];
  await writeFile(new URL(`${c}/llms-full.txt`, root), full.join("\n\n---\n\n"));
  const skill = `skills/${c}/SKILL.md`;
  if (await exists(skill)) await writeFile(new URL(`skills/${c}/SKILL.md`, root), between(await read(skill), "components",
    `<!-- components:start (generated by scripts/build-site.mjs) -->\n| Component | Use it for | Docs |\n|---|---|---|\n${components.map(x => `| ${x.title} | ${x.summary} | \`components/${x.name}/README.md\` |`).join("\n")}\n<!-- components:end -->`));
}
// One request instead of 35: each collection flattened into dist/<c>.css, for a CDN link or anyone who wants a single file.
// The sources stay the editable truth. Relative url()s (the fallback font) are re-pointed from dist/.
await mkdir(new URL("dist/", root), { recursive: true });
for (const c of Object.keys(COLLECTIONS)) {
  let css = `/* Shapes UI · ${COLLECTIONS[c].name}, flattened from collections/${c}.css by scripts/build-site.mjs. Edit the sources, not this. */\n`;
  for (const [, rel] of (await read(`collections/${c}.css`)).matchAll(/@import "([^"]+)";/g)) {
    const path = new URL(rel, new URL(`collections/${c}.css`, root)).pathname.slice(root.pathname.length), dir = path.slice(0, path.lastIndexOf("/") + 1);
    css += (await read(path)).replace(/url\("(?!data:)([^"]+)"\)/g, (_, u) => `url("../${dir}${u}")`) + "\n";
  }
  if (/@import/.test(css)) throw new Error(`dist/${c}.css still has an @import: a component stylesheet imports another`);
  await writeFile(new URL(`dist/${c}.css`, root), css);
}
await writeFile(new URL("index.html", root), between(await read("index.html"), "catalog", catalog("home")));
await writeFile(new URL("llms.txt", root), `# Shapes UI

> A UI kit in three design languages, Lucent, Tactile and Graphic: animated interface components for sites and applications. Plain HTML, CSS and ES modules, with no build step and no dependencies.

- [Lucent](lucent/llms.txt): ${COLLECTIONS.lucent.line} Glass controls above rich content.
- [Tactile](tactile/llms.txt): ${COLLECTIONS.tactile.line} Bevelled paper on a colour field.
- [Graphic](graphic/llms.txt): ${COLLECTIONS.graphic.line} Large, light type with square edges.

## Start

1. \`npx shapeslab lucent\` (or \`tactile\`, or \`graphic\`) copies the kit into \`./shapes/\`.
2. In the page's \`<head>\`: \`<link rel="stylesheet" href="./shapes/collections/lucent.css">\`; on \`<body>\`: \`class="sh-page"\`; the content goes in \`<main class="sh-main">\`, the column with the page margins.
3. Components are modules: \`import { createButton } from "./shapes/components/button/button.js";\` (each README has its markup).
4. Serve the folder (\`npx serve\`); module scripts do not run from \`file://\`.

Each language's llms.txt lists its guides and every component's README.
`);
console.log(`built ${components.length} components × ${Object.keys(COLLECTIONS).length} collections`);
