// Compare two folders of PNGs made by shoot.mjs: for each file in both, the share of pixels that differ by
// more than 12/255 in any channel. Lists the files over the limit (default 0.1%).
//   node scripts/pixdiff.mjs <before> <after> [limit%]
import { chromium } from "playwright";
import { readdir, readFile } from "node:fs/promises";
const [a, b, limit = "0.1"] = process.argv.slice(2);
const files = (await readdir(a, { recursive: true })).filter((f) => f.endsWith(".png"));
const browser = await chromium.launch();
const page = await browser.newPage();
let over = 0;
for (const f of files.sort()) {
  const [x, y] = await Promise.all([a, b].map((d) => readFile(`${d}/${f}`).then((buf) => "data:image/png;base64," + buf.toString("base64"), () => null)));
  if (!y) { console.log(`missing  ${f}`); over++; continue; }
  const share = await page.evaluate(async ([x, y]) => {
    const px = async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = new OffscreenCanvas(i.width, i.height); const g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
    const [p, q] = [await px(x), await px(y)];
    if (p.width !== q.width || p.height !== q.height) return 100;
    let n = 0;
    for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) > 12 || Math.abs(p.data[i + 1] - q.data[i + 1]) > 12 || Math.abs(p.data[i + 2] - q.data[i + 2]) > 12) n++;
    return 100 * n / (p.data.length / 4);
  }, [x, y]);
  if (share > +limit) { console.log(`${share.toFixed(2).padStart(6)}%  ${f}`); over++; }
}
await browser.close();
console.log(`${files.length} compared, ${over} over ${limit}%`);
process.exit(over ? 1 : 0);
