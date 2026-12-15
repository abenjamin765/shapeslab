// Adding the kit to an app that has its own layered styles (Tailwind v4 is the common case): the recipe in
// docs/frameworks.md puts the kit in a layer of its own, between the app's base and its components. Checked here:
//   · without the recipe, the kit's reset beats the app's layered rules (the fault a field report found), and
//   · with it, the kit still beats the app's reset (base), and the app's components and utilities beat the kit.
// The app is a slice of Tailwind v4: its layer order (@layer theme, base, components, utilities, from
// packages/tailwindcss/index.css) and the preflight rules that touch the kit. Run by npm test.
import * as pw from "playwright"; import { serve } from "./serve.mjs";

const app = `
  @layer base {
    *, ::before, ::after { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid; }
    button { font: inherit; color: inherit; background-color: transparent; border-radius: 0; }
    a { color: inherit; text-decoration: inherit; }
  }
  @layer components { .note { margin-top: 12px; } .link { text-decoration: underline; } }
  @layer utilities { .p-4 { padding: 16px; } }`;
const markup = `<main class="sh-page"><article class="sh-card"><h3 class="sh-card-title">Card</h3><p class="note">A note.</p>
  <p><a class="link" href="#x">A link</a></p><button class="sh-button" type="button">Save</button><button class="sh-button p-4" type="button">Padded</button></article></main>`;
const pages = {
  alone: `<link rel="stylesheet" href="/dist/lucent.css">`,
  unlayered: `<style>@layer theme, base, components, utilities;${app}</style><link rel="stylesheet" href="/dist/lucent.css">`,
  recipe: `<style>@layer theme, base, shapes, components, utilities;\n@import url("/dist/lucent.css") layer(shapes);${app}</style>`,
};

const { server, url } = await serve();
let bad = 0; const say = (ok, what) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) bad++; };
for (const name of ["chromium", "webkit", "firefox"]) {
  const browser = await pw[name].launch(name === "chromium" ? { channel: "chromium" } : {});
  const read = async head => {
    const page = await browser.newPage();
    await page.route(`${url}/__layers.html`, r => r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="en" data-collection="lucent"><head>${head}</head><body>${markup}</body></html>` }));
    await page.goto(`${url}/__layers.html`, { waitUntil: "load" });
    const out = await page.evaluate(() => {
      const css = s => getComputedStyle(document.querySelector(s));
      const [save, padded] = document.querySelectorAll(".sh-button");
      const b = getComputedStyle(save), p = getComputedStyle(padded);
      return { note: css(".note").marginTop, link: css(".link").textDecorationLine, button: [b.paddingLeft, b.backgroundColor, b.borderTopLeftRadius].join(" "), padded: p.paddingLeft };
    });
    await page.close();
    return out;
  };
  const alone = await read(pages.alone), unlayered = await read(pages.unlayered), recipe = await read(pages.recipe);
  say(unlayered.note === "0px", `${name}: without the recipe the kit's reset wins over the app's component rule (the fault)`);
  say(recipe.note === "12px", `${name}: with it, the app's component rule wins (margin ${recipe.note})`);
  say(recipe.link === "underline", `${name}: and the app's link style wins over the kit's undecorated links`);
  say(recipe.button === alone.button, `${name}: the kit's Button still beats the app's reset (${recipe.button})`);
  say(recipe.padded === "16px", `${name}: and an app utility on a kit Button wins over the kit (${recipe.padded})`);
  await browser.close();
}
server.close();
process.exit(bad ? 1 : 0);
