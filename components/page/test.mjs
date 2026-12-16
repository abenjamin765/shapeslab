// Page: the ground is on <body>, the hero clears the island, the whole tile opens the lightbox while its "···"
// opens only the menu, an <img> picture reaches the lightbox, hidden tiles stay hidden, the tile shows the keyboard
// focus, the grid is one column at 375px, and smooth scrolling stops under reduced motion.
export default async function test({ page, collection, assert, wait }) {
  const ground = await page.evaluate(() => { const s = getComputedStyle(document.body), l = getComputedStyle(document.body, "::before"); return { image: s.backgroundImage + l.backgroundImage, color: s.backgroundColor }; });
  if (collection === "lucent") assert.match(ground.image, /radial-gradient/, "Lucent: the aurora is on the body's fixed layer");
  else if (collection === "tactile") assert.equal(ground.color, "rgb(36, 51, 230)", "Tactile: the field is on the body");
  else assert.equal(ground.color, "rgb(16, 16, 16)", "Graphic: the ground is on the body");

  const clear = await page.evaluate(() => document.querySelector(".sh-hero").getBoundingClientRect().top - document.querySelector(".sh-island").getBoundingClientRect().bottom);
  assert.ok(clear >= 32, `the hero starts below the island (${clear}px)`);

  // the tile draws the focus ring when its title button has keyboard focus
  await page.keyboard.press("Shift");   // the last input was a key, so focus is shown (WebKit does not Tab to buttons by default)
  await page.focus(".sh-tile:nth-child(1) .sh-tile-open");
  assert.equal(await page.evaluate(t => getComputedStyle(document.querySelector(t)).outlineStyle, ".sh-tile:nth-child(1)"), "solid", "the tile shows keyboard focus");

  const isOpen = () => page.evaluate(() => document.querySelector(".sh-lightbox").open);
  const tile = n => `.sh-tile:nth-child(${n})`;
  await page.evaluate(() => document.getElementById("work").scrollIntoView({ behavior: "instant" }));

  // a click anywhere on the picture opens the tile
  const art = await page.locator(`${tile(1)} .sh-art`).boundingBox();
  await page.mouse.click(art.x + art.width / 2, art.y + art.height / 2);
  await wait(900);
  assert.equal(await isOpen(), true, "a click on the picture opens the lightbox");
  assert.equal(await page.textContent(".sh-lightbox-title"), "Salt Season");
  await page.keyboard.press("Escape");
  await wait(900);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Salt Season", "focus returns to the tile's title button");

  // the "···" button opens its menu and not the lightbox, and choosing an item does not open it either
  await page.click(`${tile(2)} .sh-tile-more`);
  await wait(500);
  assert.equal(await page.evaluate(n => document.querySelector(n).matches(":popover-open"), `${tile(2)} .sh-menu`), true, "the menu opens");
  assert.equal(await isOpen(), false, "the lightbox stays closed");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await wait(400);
  assert.equal(await isOpen(), false, "choosing Copy link does not open the lightbox");

  // a real <img> reaches the sheet
  await page.click(`${tile(3)} .sh-tile-open`);
  await wait(900);
  assert.match(await page.evaluate(() => document.querySelector(".sh-lightbox-art").style.backgroundImage), /data:image\/svg\+xml/, "the sheet shows the tile's <img>");
  await page.keyboard.press("Escape");
  await wait(900);

  // hidden wins over the tile's own display: flex
  await page.click('[data-value="landscape"]');
  await wait(1000);
  const shown = await page.evaluate(() => [...document.querySelectorAll(".sh-tile")].map(t => getComputedStyle(t).display));
  assert.deepEqual(shown, ["none", "none", "flex", "flex", "flex", "none"], "filtered-out tiles are display: none");
  await page.click('[data-value="all"]');
  await wait(1000);

  // the card is a surface of the collection's material, and the plans' monthly/yearly choice changes the prices
  const card = await page.evaluate(() => { const s = getComputedStyle(document.querySelector(".sh-card")); return { bg: s.backgroundColor, filter: s.backdropFilter || s.webkitBackdropFilter, pad: parseFloat(s.paddingLeft) }; });
  if (collection === "lucent") assert.match(card.filter, /blur/, "Lucent: the card is glass");
  else if (collection === "tactile") assert.equal(card.bg, "rgb(244, 244, 241)", "Tactile: the card is paper");
  else assert.equal(card.bg, "rgba(0, 0, 0, 0)", "Graphic: the card has no plate, it is set on the ground");
  assert.ok(card.pad >= 24, "the card has its padding");
  const price = () => page.evaluate(() => document.querySelector("#plans .sh-price").textContent.replace(/\s+/g, " ").trim());
  assert.equal(await price(), "€8 a month");
  await page.click('#billing [data-value="yearly"]');
  assert.equal(await price(), "€80 a year, two months free", "Yearly writes the yearly prices");
  assert.equal(await page.getAttribute('#billing [data-value="yearly"]', "aria-checked"), "true", "the choice is a radio group");
  const feet = await page.evaluate(() => [...document.querySelectorAll("#plans .sh-card > .sh-actions")].map(a => Math.round(a.getBoundingClientRect().bottom)));
  assert.equal(new Set(feet).size, 1, "the cards' buttons line up");
  await page.click('#billing [data-value="monthly"]');

  // one column on a phone
  await page.setViewportSize({ width: 375, height: 760 });
  await wait(200);
  const lefts = await page.evaluate(() => [...document.querySelectorAll(".sh-tile")].map(t => Math.round(t.getBoundingClientRect().left)));
  assert.equal(new Set(lefts).size, 1, "one column at 375px");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 375), "nothing overflows at 375px");
  const cardLefts = await page.evaluate(() => [...document.querySelectorAll(".sh-card")].map(t => Math.round(t.getBoundingClientRect().left)));
  assert.equal(new Set(cardLefts).size, 1, "the cards stack at 375px");
  await page.evaluate(() => scrollTo(0, 0));
  await page.click(".sh-island-menu");
  await wait(700);
  assert.equal(await page.evaluate(() => document.getElementById("site-menu").open), true, "on a phone the island's menu button opens the Drawer");
  await page.keyboard.press("Escape");
  await wait(500);
  await page.setViewportSize({ width: 1100, height: 760 });

  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "smooth", "anchor links scroll smoothly");
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto", "no smooth scrolling under reduced motion");
}
