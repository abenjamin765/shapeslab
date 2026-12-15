// rove.js: one Tab stop and the arrow keys for a group. Every axis (right-to-left and a grid too), Home and End,
// wrap on and off, the three kinds of unavailable member, the Tab stop as members change, typeahead, and the
// lifecycle. The cases are the patterns that use the engine (research/A-foundation.md §4): tabs, a radio group,
// a menu, a calendar grid.
export default async function test({ page, assert, wait }) {
  const group = (words, options, attrs) => page.evaluate(([w, o, a]) => { window.group(w, o, a); }, [words, options, attrs]);
  const from = word => page.evaluate(w => [...document.querySelectorAll(".group > *")].find(b => b.textContent === w).focus(), word);
  const at = () => page.evaluate(() => document.activeElement.textContent);
  const keys = async (...ks) => { const seen = []; for (const k of ks) { await page.keyboard.press(k); seen.push(await at()); } return seen.join(" "); };
  const stops = () => page.evaluate(() => [...document.querySelectorAll(".group > *")].map(b => b.textContent + (b.tabIndex === 0 ? "*" : b.getAttribute("tabindex") === "-1" ? "" : "?")).join(" "));
  const settle = () => page.evaluate(() => new Promise(r => setTimeout(r)));   // let the engine see a change to the group

  // tabs: the inline axis
  await group("a b c d");
  assert.equal(await stops(), "a* b c d", "one Tab stop, on the first member");
  await from("a");
  assert.equal(await keys("ArrowRight", "ArrowRight", "ArrowLeft"), "b c b", "← → step");
  assert.equal(await keys("ArrowDown", "ArrowUp"), "b b", "inline: ↑ ↓ are not taken");
  assert.equal(await keys("End", "ArrowRight", "ArrowLeft", "Home"), "d a d a", "End, wrap both ways, Home");
  assert.equal(await stops(), "a* b c d", "the Tab stop follows");
  assert.deepEqual(await page.evaluate(() => window.moves.slice(0, 2)), ["b:ArrowRight:true", "c:ArrowRight:true"], "onMove gets the member and the event, after focus has moved");
  assert.equal(await keys("Alt+ArrowRight", "Control+ArrowRight", "Control+End"), "a a a", "keys held with Alt or Ctrl are the browser's");

  await group("a b c", {}, { dir: "rtl" });
  await from("a");
  assert.equal(await keys("ArrowLeft", "ArrowLeft", "ArrowRight", "Home", "ArrowRight"), "b c b a c", "right-to-left: ← is next, → is previous");

  // a menu: the block axis
  await group("a b c", { axis: "block" });
  await from("a");
  assert.equal(await keys("ArrowDown", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowUp"), "b b b a c", "block: ↑ ↓ step and wrap, ← → are not taken");

  // a radio group: both
  await group("a b c", { axis: "both" });
  await from("a");
  assert.equal(await keys("ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"), "b c b a", "both: all four step");
  await group("a b c", { axis: "both" }, { dir: "rtl" });
  await from("a");
  assert.equal(await keys("ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"), "b c b a", "both, right-to-left: ← → mirror, ↑ ↓ do not");

  // a calendar: a grid of three columns   a b c / d e- f / g h
  await group("a b c d e- f g h", { axis: { columns: 3 } });
  await from("a");
  assert.equal(await keys("ArrowLeft", "ArrowUp"), "a a", "grid: no wrap at the start");
  assert.equal(await keys("ArrowRight", "ArrowRight", "ArrowRight"), "b c d", "grid: → steps on into the next row");
  assert.equal(await keys("ArrowRight", "ArrowLeft"), "f d", "grid: ← → skip a disabled cell");
  assert.equal(await keys("ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp"), "g g d a", "grid: ↑ ↓ move a row and stop at the edge");
  await from("b");
  assert.equal(await keys("ArrowDown", "ArrowUp"), "h b", "grid: ↑ ↓ pass over a disabled cell in the column");
  await from("c");
  assert.equal(await keys("ArrowDown", "ArrowDown"), "f f", "grid: ↓ stays when the last row has no cell below");
  assert.equal(await keys("Home", "End"), "d f", "grid: Home and End go to the ends of the row");
  assert.equal(await keys("Control+End", "ArrowRight", "Control+Home"), "h h a", "grid: Ctrl+End and Ctrl+Home go to the ends of the grid; no wrap at the end");
  await group("a b c d e f", { axis: { columns: 3 } }, { dir: "rtl" });
  await from("a");
  assert.equal(await keys("ArrowLeft", "ArrowDown", "ArrowRight"), "b e d", "grid, right-to-left: ← is next");

  // wrap off
  await group("a b c", { wrap: false });
  await from("a");
  assert.equal(await keys("ArrowLeft", "End", "ArrowRight"), "a c c", "wrap off: the ends hold");

  // unavailable members: disabled, aria-disabled, hidden
  await group("a- b c- d~ e! f g!");
  assert.equal(await stops(), "a b* c d e f g", "the first available member is the Tab stop");
  await from("b");
  assert.equal(await keys("ArrowRight", "ArrowRight", "ArrowLeft", "ArrowLeft"), "f b f b", "arrows skip all three kinds, both ways");
  assert.equal(await keys("End", "Home"), "f b", "Home and End go to the first and last available");
  await from("d");   // an aria-disabled member can hold focus (a click, or the selected one)
  assert.equal(await keys("ArrowRight"), "f", "from an unavailable member the arrows go to its available neighbour");
  assert.equal(await page.evaluate(() => [...document.querySelectorAll(".group > *")].map(b => +window.unavailable(b)).join("")), "1011000", "unavailable() is disabled or aria-disabled");

  // the Tab stop as members change (a selection group keeps it on the selected member)
  await group("a b c~ d-");
  await page.evaluate(() => window.roving.tabstop(document.querySelector(".group").children[2]));
  assert.equal(await stops(), "a b c* d", "tabstop(item): an aria-disabled member may hold the Tab stop");
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "BODY", "tabstop() does not move focus");
  await page.evaluate(() => window.roving.tabstop(document.querySelector(".group").children[3]));
  assert.equal(await stops(), "a* b c d", "a natively disabled member cannot: the first available holds it");
  await page.evaluate(() => { const g = document.querySelector(".group"); window.roving.tabstop(g.children[1]); g.prepend(window.member("new")); g.append(window.member("last")); });
  await settle();
  assert.equal(await stops(), "new a b* c d last", "members added later are not extra Tab stops");
  await from("b");
  assert.equal(await keys("ArrowLeft", "ArrowLeft", "ArrowLeft"), "a new last", "and the arrows reach them");
  await page.evaluate(() => document.querySelector(".group").lastChild.remove());
  await settle();
  assert.equal(await stops(), "new* a b c d", "when the Tab stop is removed the first available takes it");
  await page.evaluate(() => (document.querySelector(".group").firstChild.hidden = true));
  await settle();
  assert.equal(await stops(), "new a* b c d", "and when it is hidden");
  await group("a b c", { tabstop: false });
  assert.equal(await stops(), "a b c", "tabstop: false leaves no member in the Tab order");
  assert.equal(await page.evaluate(() => window.roving.focus("last").textContent), "c", 'focus("last")');
  assert.equal(await keys("ArrowRight"), "a", "and the arrows still work");
  assert.equal(await stops(), "a b c");
  await group("a- b c d~");
  assert.equal(await page.evaluate(() => [window.roving.focus("first"), window.roving.focus("last")].map(b => b.textContent).join()), "b,c", 'focus("first") and focus("last") skip unavailable members');
  assert.deepEqual(await page.evaluate(() => window.moves), [], "focus() does not call onMove");

  // typeahead
  await group("Open_case_study Copy_link Cut- Copy_as_text Share… Close", { axis: "block", typeahead: true });
  await page.evaluate(() => (document.querySelector(".group").children[4].dataset.text = "Send"));
  await from("Open case study");
  assert.equal(await keys("c"), "Copy link", "a letter moves to the next member that starts with it");
  assert.equal(await keys("c", "c", "c"), "Copy as text Close Copy link", "the same letter again walks through its matches, skipping a disabled one");
  await wait(600);
  assert.equal(await keys("C", "l"), "Copy as text Close", "letters collect into a word, whatever their case");
  await wait(600);
  assert.equal(await keys("o", "p"), "Open case study Open case study", "more letters may stay on the member they already match");
  await wait(600);
  assert.equal(await keys("c", "o", "p", "y", "Space", "a"), "Copy link Copy link Copy link Copy link Copy link Copy as text", "a Space inside a word is part of the word");
  await wait(600);
  assert.deepEqual(await page.evaluate(() => window.clicks), [], "and does not press the member");
  assert.equal(await keys("s", "e"), "Share… Share…", "data-text is the member's words when set");
  await wait(600);
  assert.equal(await keys("x"), "Share…", "no match: focus stays");
  await wait(600);
  await page.keyboard.press("Space");
  assert.deepEqual(await page.evaluate(() => window.clicks), ["Share…"], "Space alone still presses the member, once the word is forgotten (500 ms)");
  assert.equal((await page.evaluate(() => window.moves)).at(-1), "Share…:s:true", "typeahead calls onMove too");
  await group("a b c");
  await from("a");
  assert.equal(await keys("c"), "a", "typeahead is off unless asked for");

  // lifecycle: created twice is once; the owner's signal and destroy() both end it
  await group("a b c d");
  await page.evaluate(() => { const g = document.querySelector(".group"); window.roving = window.rove(g, { items: () => [...g.children], signal: window.owner.signal }); });
  await from("a");
  assert.equal(await keys("ArrowRight"), "b", "created again on the same group, a key moves once");
  await page.evaluate(() => window.owner.abort());
  assert.equal(await keys("ArrowRight"), "b", "nothing after the owner's signal aborts");
  await group("a b c");
  await page.evaluate(() => window.roving.destroy());
  await from("a");
  assert.equal(await keys("ArrowRight"), "a", "nothing after destroy()");
}
