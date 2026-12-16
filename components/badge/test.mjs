// Badge: a count changed from the keyboard updates its value, its data-count and its done state; the number that
// leaves is hidden from screen readers while it goes, and the words after the number stay; a count crossing from
// one digit to two does not move its neighbours; under reduced motion the new value fades in place.
export default async function test({ page, collection, assert, wait }) {
  const x = sel => page.$eval(sel, e => Math.round(e.getBoundingClientRect().left * 10) / 10);
  const text = sel => page.$eval(sel, e => [...e.childNodes].filter(n => n.nodeType === 3 || !n.hasAttribute?.("aria-hidden")).map(n => n.textContent).join("").trim());

  const minus = '[data-for="harbour"][data-step="-1"]', plus = '[data-for="harbour"][data-step="1"]';
  const x0 = await x(minus);
  await page.focus(plus);   // (WebKit does not Tab to buttons by default, so focus it directly)
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await wait(40);
  assert.equal(await page.$eval("#harbour", e => e.querySelectorAll('[data-leaving][aria-hidden="true"]').length > 0), true, "the leaving number is hidden from screen readers");
  await page.keyboard.press("Enter");
  await wait(700);
  assert.equal(await page.getAttribute("#harbour", "data-count"), "10");
  assert.equal(await text("#harbour"), "10 open", "the badge reads its value and keeps the words after it");
  assert.equal(await page.$eval("#harbour", e => e.querySelectorAll(".sh-badge-value").length), 1, "the old values are gone");
  assert.equal(await x(minus), x0, "going from 7 to 10 did not move the buttons beside it");
  assert.equal(await page.$eval("#harbour", e => getComputedStyle(e).fontVariantNumeric), "tabular-nums");

  // done at zero (the demo's projects), and back
  await page.focus('[data-for="sampler"][data-step="-1"]');
  await page.keyboard.press("Enter");
  await wait(600);
  assert.equal(await page.$eval("#sampler", e => e.hasAttribute("data-done")), true, "a project with nothing open is done");
  await page.focus('[data-for="sampler"][data-step="1"]');
  await page.keyboard.press("Enter");
  await wait(600);
  assert.equal(await page.$eval("#sampler", e => e.hasAttribute("data-done")), false);

  // a dot draws no words but keeps them
  assert.equal(await page.$eval(".sh-badge[data-dot]", e => [e.textContent, getComputedStyle(e).fontSize, Math.round(e.getBoundingClientRect().width)].join("|")).then(s => /^New\|0px\|(8|10)$/.test(s)), true, "a dot is 8–10px and keeps its words for screen readers");

  // reduced motion: the arriving value neither travels nor scales
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  await wait(50);
  await page.focus('[data-for="inbox"][data-step="1"]');
  await page.keyboard.press("Enter");
  await wait(40);
  const m = await page.$eval("#inbox [data-arriving]", e => { const s = getComputedStyle(e); return [s.translate, s.scale, s.filter]; });
  assert.ok(/^(none|0px( 0px)?)$/.test(m[0]) && /^(none|1)$/.test(m[1]) && /^(none|blur\(0px\))$/.test(m[2]), `under reduced motion it fades in place (${m})`);

  // ── Tag ──
  await page.evaluate(() => window.demo.states.tags());
  await wait(100);
  const tag = await page.evaluate(() => {
    const t = document.querySelector("#tags .sh-tag"), cs = getComputedStyle(t), k = getComputedStyle(t, "::before"), key = document.querySelector("#tag-list .sh-tag-key");
    return { text: t.textContent, ws: cs.whiteSpace, w: k.width, h: k.height, content: k.content, bg: k.backgroundColor, radius: k.borderTopLeftRadius,
      transition: k.transitionDuration, keyHidden: key.getAttribute("aria-hidden"), keyW: getComputedStyle(key).width, keyBg: getComputedStyle(key).backgroundColor };
  });
  assert.equal(tag.text, "Northlight", "a tag's text is its name alone");
  assert.equal(tag.ws, "nowrap", "a tag does not wrap");
  assert.equal(tag.w, tag.h, "the key is a square");
  assert.equal(tag.w, "10px", "the key in a tag is .625rem");
  assert.equal(tag.bg, "rgb(224, 164, 0)", "the key is the tone");
  if (collection === "graphic") assert.equal(parseFloat(tag.radius), 0, "and in Graphic a square, as everything there is");
  else assert.ok(parseFloat(tag.radius) > 0 && parseFloat(tag.radius) < 5, `and a rounded square (${tag.radius})`);
  assert.ok(/^(0s)(, 0s)*$/.test(tag.transition), `the key does not move (${tag.transition})`);
  assert.equal(tag.keyHidden, "true", "a standalone key is aria-hidden");
  assert.equal(tag.keyW, "16px", "a standalone key is 1rem");
  assert.equal(tag.keyBg, "rgb(224, 164, 0)");
  const tree = await page.locator("#tag-panel").ariaSnapshot();
  assert.ok(!/img|presentation|key/i.test(tree), `the keys are not in the accessibility tree:\n${tree}`);
  assert.ok(/Northlight/.test(tree) && /Lune Ferries/.test(tree), "the names are");
  // RTL: the key stays before the name, so it moves to the right
  const side = dir => page.evaluate(d => {
    document.documentElement.dir = d;
    const t = document.querySelector("#tags .sh-tag"), r = document.createRange(); r.selectNodeContents(t);
    const text = r.getBoundingClientRect(), box = t.getBoundingClientRect();
    return d === "rtl" ? Math.round(box.right - text.right) : Math.round(text.left - box.left);
  }, dir);
  assert.ok(await side("ltr") >= 10, "in a left-to-right page the key is before the name, on the left");
  assert.ok(await side("rtl") >= 10, "and in a right-to-left page on the right");
  await page.evaluate(() => (document.documentElement.dir = "ltr"));

  // a long tag in a narrow List's meta ends in an ellipsis, as the same words as plain text do
  const cut = await page.evaluate(() => {
    const ul = document.createElement("ul"); ul.className = "sh-list"; ul.style.cssText = "position:fixed;top:0;left:0;width:222px;z-index:9";
    const words = "Northlight Creative Production Department";
    ul.innerHTML = `<li class="sh-list-row"><button class="sh-list-main"><span class="sh-list-title">Project</span><span class="sh-list-meta"><span class="sh-tag" style="--tone:orange">${words}</span></span></button></li>`;
    document.body.append(ul);
    const meta = ul.querySelector(".sh-list-meta"), tag = ul.querySelector(".sh-tag");
    const out = { cs: getComputedStyle(meta).textOverflow, overflows: meta.scrollWidth > meta.clientWidth, tagRight: tag.getBoundingClientRect().right, metaRight: meta.getBoundingClientRect().right, tagBlockLike: /flex|grid/.test(getComputedStyle(tag).display) };
    ul.remove(); return out;
  });
  assert.equal(cut.overflows, true, "the words are longer than the row (the test is meaningful)");
  assert.equal(cut.tagBlockLike, false, "a tag is inline text, so the row's text-overflow reaches its words");
  assert.equal(cut.cs, "ellipsis", "the meta ends a long line in an ellipsis");
  assert.ok(cut.tagRight > cut.metaRight, "and the tag's words run past the meta, so the ellipsis is what shows");

  // the key is centred on the capitals at any text size and key size (the key sits on the baseline, raised by vertical-align)
  const centre = await page.evaluate(() => {
    const out = [];
    for (const [size, key] of [["16px", ""], ["13px", ""], ["20px", ""], ["16px", "1rem"]]) {
      const p = document.createElement("p"); p.style.cssText = `position:fixed;top:0;left:0;margin:0;font-size:${size};line-height:1.5;z-index:9;${key ? "--tag-key:" + key : ""}`;
      p.innerHTML = '<span class="sh-tag">Hxg</span><span class="m" style="display:inline-block;width:0;height:0"></span><span class="c" style="display:inline-block;width:0;height:1cap"></span>';
      document.body.append(p);
      const t = p.querySelector(".sh-tag"), k = getComputedStyle(t, "::before");
      const base = p.querySelector(".m").getBoundingClientRect().top, cap = p.querySelector(".c").getBoundingClientRect().height;
      const raise = parseFloat(k.verticalAlign) || 0, h = parseFloat(k.height);
      out.push({ size, key, off: (base - raise - h / 2) - (base - cap / 2) });   // key centre minus cap centre, in CSS px
      p.remove();
    }
    return out;
  });
  for (const c of centre) assert.ok(Math.abs(c.off) < 1, `the key is centred on the capitals at ${c.size}${c.key ? " with --tag-key " + c.key : ""} (off by ${c.off.toFixed(2)}px)`);

}
