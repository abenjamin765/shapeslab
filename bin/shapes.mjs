#!/usr/bin/env node
// Shapes installer. Copies the kit and the agent skill into a project. No dependencies.
//   npx shapeslab <lucent|tactile|graphic> [dir=shapes] [--portfolio]
// --portfolio also writes a one-page portfolio site (index.html and portfolio.js) to start from.
import { cp, mkdir, access, readFile, writeFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";

const args = process.argv.slice(2), portfolio = args.includes("--portfolio");
const [collection, dir = "shapes"] = args.filter(a => !a.startsWith("--"));
const from = fileURLToPath(new URL("..", import.meta.url));
if (!["lucent", "tactile", "graphic"].includes(collection)) {
  console.error(`Usage: npx shapeslab <lucent|tactile|graphic> [dir] [--portfolio]\n\n  lucent   interfaces made of light: glass over rich content\n  tactile  interfaces you can press: bevelled paper on a colour field\n  graphic  type on a flat ground: large and light, with square edges\n\n  --portfolio  also write a one-page portfolio site (index.html, portfolio.js) to start from`);
  process.exit(collection ? 1 : 0);
}
const to = resolve(dir);
const has = p => access(p).then(() => true, () => false);
const skip = /(^|[/\\])(demo\.html|demo\.css|demo\.js|test\.mjs)$|\.test\.(mjs|html)$/;

await mkdir(to, { recursive: true });
for (const part of ["shapes.css", "collections", "components", "dist", "LICENSE"])
  await cp(join(from, part), join(to, part), { recursive: true, filter: src => !skip.test(src) });

// The guides and the index, rendered for this collection, so the skill's pointers resolve inside the project.
await cp(join(from, collection, "docs"), join(to, "docs"), { recursive: true, filter: src => !src.endsWith(".html") });
await cp(join(from, collection, "llms-full.txt"), join(to, "llms-full.txt"));
// The component docs are written once for every collection; their examples link Lucent. Make the examples'
// stylesheet link point at this one, and leave prose that names the collections alone.
if (collection !== "lucent")
  for (const name of await readdir(join(to, "components"))) {
    const readme = join(to, "components", name, "README.md");
    if (!(await has(readme))) continue;
    await writeFile(readme, (await readFile(readme, "utf8")).replace(/(<link rel="stylesheet" href="[^"]*collections\/)lucent\.css"/g, `$1${collection}.css"`));
  }

// The skill goes where agents look: .agents/skills (Cursor, Codex and others) and .claude/skills (Claude Code).
const skills = [".agents/skills", ".claude/skills"];
for (const s of skills) await cp(join(from, "skills", collection), join(s, collection), { recursive: true });

// The free site: the page our own studio shows, without the studio's controls, pointed at the installed kit.
let site = "";
if (portfolio) {
  if (await has("index.html") || await has("portfolio.js")) site = "\nThe portfolio was not written: index.html or portfolio.js is already here. Move it and run this again.\n";
  else {
    const kit = `./${dir}/`;
    const page = (await readFile(join(from, "studio", "index.html"), "utf8"))
      .replace(/<!-- studio-only:start -->[\s\S]*?<!-- studio-only:end -->\n?/g, "")
      .replace(/ data-collection-sheet="lucent"/, "").replace(/data-collection="lucent"/, `data-collection="${collection}"`)
      .replace("../collections/lucent.css", `${kit}collections/${collection}.css`)
      .replace("<title>Studio · Shapes</title>", "<title>Mara Lind · Product designer</title>")
      .replace('src="studio.js"', 'src="portfolio.js"');
    await writeFile("index.html", page);
    await writeFile("portfolio.js", (await readFile(join(from, "studio", "portfolio.js"), "utf8")).replaceAll('"../components/', `"${kit}components/`));
    site = "\nYour portfolio is index.html (the page) and portfolio.js (its wiring). Serve this folder and open it.\n";
  }
}

const name = collection[0].toUpperCase() + collection.slice(1);
console.log(`
${name}, one of the three design languages of Shapes UI, is in ${dir}/.
Its skill for coding assistants is in ${skills.join(" and ")}.

1. Link it once, in your <head>:
   <link rel="stylesheet" href="./${dir}/collections/${collection}.css">

2. Start each page from the page layer: copy the starter page in
   ${dir}/components/page/README.md. Or ask your coding assistant:
   "Use the ${collection} skill to build a portfolio page with a grid of projects."

3. Open the page through a local server (npx serve), not by double-clicking it.

The guides are in ${dir}/docs/, starting with getting-started.md.
${site}`);
