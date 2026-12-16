// Every local link, stylesheet, script and image on the site's pages must resolve to a file, and every
// #fragment to an id on the page it points at. External links are listed, not fetched.
//   node scripts/check-links.mjs
import { readFile, readdir, stat } from "node:fs/promises";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const skip = /^(node_modules|shots|trials|\.git|launch)$/;
async function pages(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!skip.test(e.name)) out.push(...await pages(join(dir, e.name))); }
    else if (e.name.endsWith(".html")) out.push(join(dir, e.name));
  }
  return out;
}
const exists = p => stat(p).then(s => s, () => null);
const ids = new Map();
const idsOf = async file => ids.get(file) ?? ids.set(file, new Set([...(await readFile(file, "utf8")).matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))).get(file);

const broken = [], external = new Set();
let checked = 0;
for (const page of await pages(root)) {
  const html = (await readFile(page, "utf8")).replace(/<template[\s\S]*?<\/template>|<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<!--[\s\S]*?-->/g, "");
  for (const [, attr, url] of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
    if (/^(https?:|mailto:|data:|tel:)/.test(url)) { if (url.startsWith("http")) external.add(url); continue; }
    if (url === "" || url === "#") continue;                       // demo placeholders
    checked++;
    const [path, frag] = url.split("#");
    let target = path ? (path.startsWith("/") ? join(root, path) : resolve(dirname(page), path.split("?")[0])) : page;
    const s = await exists(target);
    if (s?.isDirectory()) target = join(target, "index.html");
    if (!s || !(await exists(target))) { broken.push(`${relative(root, page)}: ${attr}="${url}" → no such file`); continue; }
    const scripted = /studio[/\\]index\.html$/.test(target) && /^(lucent|tactile|graphic)$/.test(frag);   // the studio reads its collection from the hash
    const demo = /components[/\\][^/\\]+[/\\]demo\.html$/.test(page) && !path;                 // demo navigation goes nowhere on purpose
    if (frag && !scripted && !demo && target.endsWith(".html") && !(await idsOf(target)).has(decodeURIComponent(frag))) broken.push(`${relative(root, page)}: ${attr}="${url}" → no id "${frag}"`);
  }
}
console.log(`${checked} local links checked, ${external.size} external links not fetched:`);
for (const u of [...external].sort()) console.log(`  ${u}`);
if (broken.length) { console.error(`\n${broken.length} broken:`); for (const b of broken) console.error(`  ${b}`); process.exit(1); }
console.log("no broken local links");
