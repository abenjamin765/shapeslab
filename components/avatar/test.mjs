// Avatar: CSS only. The name is on the avatar (role="img" and its label) or on the stack as one image; the photo lies over the initials and
// a photo that failed (with the one-line onerror the README gives) leaves the initials drawn exactly as an avatar with no photo is; the sizes
// are 1.5, 2 and 3rem and the initials scale with them; in a stack the first avatar is on top, also in a right-to-left page; forced colours
// keep an edge round the disc; under reduced motion nothing animates (an avatar never does).
export default async function test({ page, collection, assert, wait }) {
  const box = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });

  // names
  assert.deepEqual(await page.$eval("#photo", e => [e.getAttribute("role"), e.getAttribute("aria-label"), e.querySelector("img").getAttribute("alt")]), ["img", "Aaron Benjamin", ""], "an avatar is an image with the person's name, and its photo is decorative");
  assert.deepEqual(await page.$eval("#stack", e => [e.getAttribute("role"), e.getAttribute("aria-label"), [...e.children].every(c => c.getAttribute("aria-hidden") === "true")]), ["img", "In this call: Aaron, Bo, Priya and 3 more", true], "a stack is one image with one name, and its avatars are hidden");

  // size and initials
  const size = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, font: parseFloat(getComputedStyle(e).fontSize) }; });
  const s = await size('.sh-avatar[data-size="s"]'), m = await size("#plain"), l = await size('.sh-avatar[data-size="l"]');
  assert.deepEqual([s.w, m.w, l.w, s.h, m.h, l.h], [24, 32, 48, 24, 32, 48], "small, default and large are 1.5, 2 and 3rem, and round");
  assert.ok(Math.abs(m.font / m.w - .41) < .01 && Math.abs(l.font / l.w - .41) < .01, `the initials are 41% of the disc (${m.font}/${m.w}, ${l.font}/${l.w})`);
  assert.equal(await page.$eval("#plain", e => { const cs = getComputedStyle(e); return cs.userSelect === "none" || cs.webkitUserSelect === "none"; }), true, "initials are not selectable");
  assert.equal(await page.$eval("#plain", e => +getComputedStyle(e).fontWeight >= 600), true, "the initials are heavy");
  assert.equal(await page.$eval("#plain", e => getComputedStyle(e).backgroundColor), "rgb(169, 203, 255)", "the disc is the person's tone (#a9cbff)");
  // --avatar is the size property (a Tally slip sets it on the row)
  await page.evaluate(() => document.querySelector("#plain").parentElement.style.setProperty("--avatar", "1.625rem"));
  assert.equal((await box("#plain")).w, 26, "--avatar sets the size");
  await page.evaluate(() => document.querySelector("#plain").parentElement.style.removeProperty("--avatar"));

  // the photo covers the disc; a failed photo leaves the initials, drawn as an avatar with none is
  const p = await box("#photo"), pi = await box("#photo img");
  assert.deepEqual([pi.x, pi.y, pi.w, pi.h], [p.x, p.y, p.w, p.h], "the photo covers the disc");
  await page.waitForFunction(() => document.querySelector("#failed img").hidden);
  // (compared inside the disc: its antialiased edge blends with whatever differs behind it, glass over art)
  const [a, b] = await Promise.all(["#failed", "#plain"].map(async sel => (await (await page.$(sel)).screenshot()).toString("base64")));
  const same = await page.evaluate(async ([a, b]) => {
    const read = async png => { const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode(); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); return g.getImageData(0, 0, img.width, img.height); };
    const [x, y] = [await read(a), await read(b)], n = x.width, r = n * .4;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(i - n / 2, j - n / 2) < r) for (let k = 0; k < 3; k++) if (Math.abs(x.data[(j * n + i) * 4 + k] - y.data[(j * n + i) * 4 + k]) > 2) return false;
    return x.width === y.width;
  }, [a, b]);
  assert.equal(same, true, "a failed photo is gone and the initials are drawn as on an avatar with no photo");

  // the README says what the CSS does: one figure for the overlap everywhere, and this language's weight for the initials
  const readme = await page.evaluate(() => fetch("README.md").then(r => r.text()));
  const overlap = await page.$eval("#stack", e => Math.round(parseFloat(getComputedStyle(e).getPropertyValue("--overlap")) * 100));
  const said = [...readme.matchAll(/(a quarter|a third|about half|\d+%) of (?:the one before|an avatar|its width)/g)].map(m => m[1]);
  assert.ok(said.length && said.every(w => w === `${overlap}%`), `the README gives the overlap as ${overlap}%, every time (${said})`);
  const weight = await page.$eval("#plain", e => getComputedStyle(e).fontWeight), initials = readme.match(/^\| Initials \| `#111`, weight (\d+) \| `#111`, weight (\d+) \| `#111`, weight (\d+) \|/m);
  assert.equal(initials?.[["lucent", "tactile", "graphic"].indexOf(collection) + 1], weight, `the README's Motion table gives the initials' weight (${weight})`);

  // stack: the first is on top, the next ones cover 28% of the one before and are cut where it sits
  const px = async (sel, fx, fy) => {   // the colour at a fraction of an element, read from a screenshot decoded in the page
    const r = await box(sel);
    const png = (await page.screenshot({ clip: { x: r.x, y: r.y, width: r.w, height: r.h } })).toString("base64");
    return page.evaluate(async ([png, fx, fy]) => {
      const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0);
      return [...g.getImageData(Math.round(img.width * fx), Math.round(img.height * fy), 1, 1).data].slice(0, 3);
    }, [png, fx, fy]);
  };
  const near = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const first = [255, 208, 168], second = [169, 203, 255];
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate(d => (document.documentElement.dir = d), dir);
    await wait(100);
    const st = await box("#stack"), a1 = await page.$eval("#stack > :first-child", e => e.getBoundingClientRect().x), a2 = await page.$eval("#stack > :nth-child(2)", e => e.getBoundingClientRect().x);
    const a = 32;
    assert.ok(Math.abs(Math.abs(a2 - a1) - a * .72) < 1, `${dir}: each avatar covers 28% of the one before (${Math.abs(a2 - a1)})`);
    assert.equal(a2 < a1, dir === "rtl", `${dir}: the stack runs along the writing direction`);
    // a point inside the first disc and the second's box: the first's colour shows, in either direction
    const sign = dir === "rtl" ? -1 : 1;
    const c = await px("#stack", (a1 + a / 2 + sign * a * .3 - st.x) / st.w, .5);
    assert.ok(near(c, first) < near(c, second), `${dir}: the first avatar is on top where two overlap (${c})`);
    // and a point inside the second's own visible part shows the second
    const d = await px("#stack", (a2 + a / 2 + sign * a * .3 - st.x) / st.w, .72);
    assert.ok(near(d, second) < 60, `${dir}: the second shows beside it (${d})`);
  }
  await page.evaluate(() => (document.documentElement.dir = "ltr"));
  assert.equal(await page.$eval("#stack .sh-avatar-more", e => e.textContent), "+3", "the +N avatar is the author's own text");

  // in a List row's lead: round, and on the row's centre line
  const lead = await box("#rowlist .sh-avatar"), row = await box("#rowlist .sh-list-row");
  assert.ok(lead.w === 32 && Math.abs(lead.y + lead.h / 2 - (row.y + row.h / 2)) <= 1, "in a List row the avatar sits on the row's centre line");

  // forced colours: an edge round the disc and the system's text colour
  await page.emulateMedia({ forcedColors: "active" });
  await wait(100);
  const f = await page.$eval("#plain", e => { const cs = getComputedStyle(e); return { width: cs.borderTopWidth, style: cs.borderTopStyle, edge: cs.borderTopColor, ink: cs.color }; });
  assert.deepEqual([f.width, f.style, f.edge === f.ink], ["1px", "solid", true], `forced colours keep an edge round the disc (${JSON.stringify(f)})`);
  await page.emulateMedia({ forcedColors: "none" });

  // reduced motion: nothing animates, here or ever
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(50);
  assert.equal(await page.evaluate(() => document.getAnimations().length + [...document.querySelectorAll(".sh-avatar")].filter(e => parseFloat(getComputedStyle(e).transitionDuration) > 0).length), 0, "an avatar has no animation or transition");
}
