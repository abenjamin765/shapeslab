// List: the main control presses the row and names it; trailing controls stay their own; ticking a slip with Space
// marks it done and moves it among the done ones with focus kept; a row that leaves with focus in it hands focus to
// the next row that can take it; a disabled row does not light; aria-current marks the playing row; reduced motion: nothing travels, arrivals only fade.
// The framework form (leave, arrive, reorder, with the rows changed by their owner a task later) moves exactly as add, remove and move do.
export default async function test({ page, assert, wait, dim }) {
  const active = () => page.evaluate(() => { const a = document.activeElement; return (a.closest(".sh-list-row")?.querySelector(".sh-list-title")?.textContent ?? "") + "|" + a.className; });
  const titles = l => page.evaluate(l => [...document.querySelectorAll(`.${l} .sh-list-title`)].map(t => t.textContent), l);

  // ARIA: the main control is a button named by its words; the current row says so
  assert.equal(await page.getAttribute(".quiet > .sh-list-row:nth-child(2)", "aria-current"), "true");
  assert.equal(await page.evaluate(() => document.querySelector(".tonight .sh-list-main").textContent), "Obs for bed 422:00 · Ana");

  // trailing meta that ends a row stands clear of the row's edge, not on it
  const gap = await page.evaluate(() => { const t = document.querySelector(".quiet .sh-list-trail"); return t.closest(".sh-list-row").getBoundingClientRect().right - t.getBoundingClientRect().right; });
  assert.ok(gap >= 10, `trailing meta is ${gap}px from the row's end`);

  // a row whose main control is disabled does not light under the pointer (a row that is not, does: the control)
  const lit = async n => {
    const bg = () => page.evaluate(n => getComputedStyle(document.querySelector(`.quiet > .sh-list-row:nth-child(${n})`)).backgroundColor, n);
    const calm = () => page.evaluate(n => Promise.allSettled(document.querySelector(`.quiet > .sh-list-row:nth-child(${n})`).getAnimations().map(a => a.finished)), n);
    await page.mouse.move(0, 0); await calm();
    const before = await bg();
    await page.hover(`.quiet > .sh-list-row:nth-child(${n}) .sh-list-title`, { force: true }); await calm();
    return before !== await bg();
  };
  assert.equal(await lit(4), true, "a row lights under the pointer");
  await page.evaluate(() => document.querySelector(".quiet > .sh-list-row:nth-child(4) .sh-list-main").setAttribute("aria-disabled", "true"));
  assert.equal(await lit(4), false, "a row whose main control is aria-disabled does not");
  assert.equal(await page.evaluate(() => { const m = document.querySelector(".quiet > .sh-list-row:nth-child(4) .sh-list-main"); return [getComputedStyle(m.firstElementChild).opacity, getComputedStyle(m).cursor].join(); }), `${dim},default`, "its words are dimmed to --sh-disabled and the pointer is the arrow");
  await page.evaluate(() => document.querySelector(".quiet > .sh-list-row:nth-child(4) .sh-list-main").removeAttribute("aria-disabled"));
  await page.mouse.move(0, 0);

  // a disabled row: its meta dims with its words (a lead that holds no control, the trail, an avatar); its controls
  // (the lead's checkbox, an action) are their own and stay as they are; aria-disabled and disabled alike
  const parts = () => page.evaluate(() => {
    const op = el => getComputedStyle(el).opacity, q = document.querySelector(".quiet > .sh-list-row:nth-child(4)"), t = document.querySelector(".tonight > .sh-list-row");
    return { lead: op(q.querySelector(".sh-list-lead")), trail: op(q.querySelector(".sh-list-trail")), avatar: op(t.querySelector(".sh-avatar")),
      checkbox: [t.querySelector(".sh-list-lead"), t.querySelector(".sh-checkbox")].map(op).join(), action: op(t.querySelector(".sh-list-action")) };
  });
  const rest = await parts();
  assert.deepEqual([rest.lead, rest.trail, rest.avatar, rest.checkbox], ["1", "1", "1", "1,1"], "an enabled row dims nothing");
  for (const [name, to] of [["aria-disabled", "true"], ["disabled", ""]]) {
    await page.evaluate(([name, to]) => document.querySelectorAll(".quiet > .sh-list-row:nth-child(4) .sh-list-main, .tonight > .sh-list-row:first-child .sh-list-main").forEach(m => m.setAttribute(name, to)), [name, to]);
    assert.deepEqual(await parts(), { lead: dim, trail: dim, avatar: dim, checkbox: "1,1", action: rest.action }, `${name}: the meta dims, the controls stay their own`);
    await page.evaluate(name => document.querySelectorAll(".sh-list-main").forEach(m => m.removeAttribute(name)), name);
  }

  // the whole row presses the main control, but the trailing button is its own
  await page.evaluate(() => { window.hits = []; document.addEventListener("click", e => e.target.closest("button") && hits.push(e.target.closest("button").className)); });
  const box = await page.locator(".tonight > .sh-list-row").first().boundingBox();
  await page.mouse.click(box.x + box.width * .6, box.y + box.height / 2);
  const act = await page.locator(".tonight .sh-list-action").first().boundingBox();
  await page.mouse.click(act.x + act.width / 2, act.y + act.height / 2);
  assert.deepEqual(await page.evaluate(() => hits), ["sh-list-main", "sh-list-action"], "the row presses its main control; the action stays its own");

  // keyboard: Space ticks the first slip; it is done, moves down among the done ones, and keeps focus
  await page.focus(".tonight .sh-checkbox");
  await page.keyboard.press("Space");
  await wait(700);
  assert.deepEqual(await titles("tonight"), ["Restock the drug trolley before the morning round and log the controlled drugs", "Call pharmacy about bed 9", "Obs for bed 4", "Handover from the day shift"]);
  assert.equal(await page.evaluate(() => document.querySelectorAll(".tonight [data-done]").length), 2);
  assert.equal(await active(), "Obs for bed 4|sh-checkbox", "focus stays on the moved row's checkbox");

  // a row leaving with focus in it hands focus to the next row's main control
  await page.evaluate(() => window.demo.states.leave());
  assert.deepEqual(await titles("quiet"), ["Slow Tide", "Paper Lanterns over the Long Water at Night", "Four in the Morning"]);
  assert.equal(await active(), "Four in the Morning|sh-list-main", "focus goes to the next row");
  // the last row leaving hands focus back to the one before
  await page.evaluate(async () => { const { createList } = await import("./list.js"); const l = createList(document.querySelector(".quiet")); const r = document.querySelector(".quiet > .sh-list-row:last-child"); r.querySelector(".sh-list-main").focus(); await l.remove(r); });
  assert.equal(await active(), "Paper Lanterns over the Long Water at Night|sh-list-main", "the last row hands focus back");

  // reduced motion: a move does not travel, an arrival only fades, a pressed slip does not go down
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
  const kinds = await page.evaluate(async () => {
    const { createList } = await import("./list.js");
    const l = createList(document.querySelector(".tonight")), rows = () => [...document.querySelectorAll(".tonight > .sh-list-row")];
    l.move(rows()[2], rows()[0]);
    const moved = rows().flatMap(r => r.getAnimations()).length;
    const fresh = rows()[0].cloneNode(true); l.add(fresh, rows()[1]);
    const frames = fresh.getAnimations().flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(p => !["offset", "easing", "composite", "computedOffset"].includes(p))));
    rows()[1].dataset.pressed = "";
    return { moved, frames: [...new Set(frames)], pressed: getComputedStyle(rows()[1]).translate };
  });
  assert.equal(kinds.moved, 0, "nothing travels when a row moves");
  assert.deepEqual(kinds.frames, ["opacity"], "an arriving row only fades");
  assert.ok(["none", "0px", "0px 0px"].includes(kinds.pressed), `a pressed slip does not move (${kinds.pressed})`);

  // a control inside a paper slip gets the ink ring, not the one meant for the colour field (Tactile: sun on paper measures 1.31:1)
  const ring = await page.evaluate(() => { const b = document.querySelector(".tonight .sh-list-action"); b.focus(); const s = getComputedStyle(b); return [s.outlineStyle === "solid" ? s.outlineColor : "no ring", getComputedStyle(document.documentElement).getPropertyValue("--focus-field").trim(), document.documentElement.dataset.collection]; });
  if (ring[2] === "tactile") assert.equal(ring[0], "rgb(17, 17, 17)", `the action's focus ring in a slip is ink (${ring[0]})`);

  // rows with no main control, the last two deleted in quick succession: focus lands on a control in a row that is
  // staying, never on the row itself (it cannot take focus) and never on one that is already leaving
  const kept = await page.evaluate(async () => {
    const { createList } = await import("./list.js");
    const ul = document.createElement("ul"); ul.className = "sh-list";
    ul.innerHTML = [1, 2, 3].map(n => `<li class="sh-list-row"><span class="sh-list-title">Fact ${n}</span><button class="sh-list-action" type="button" aria-label="Delete ${n}">×</button></li>`).join("");
    document.querySelector(".tonight").after(ul);
    const l = createList(ul), [a, b, c] = ul.children;
    c.querySelector("button").focus();
    const first = l.remove(c);
    const one = document.activeElement === b.querySelector("button");
    await new Promise(r => setTimeout(r, 40));
    const second = l.remove(b);
    await Promise.all([first, second]);
    const out = [one, document.activeElement === a.querySelector("button"), ul.children.length];
    ul.remove();
    return out;
  });
  assert.deepEqual(kept, [true, true, 1], `focus survives two quick removes from rows without a main control (${kept})`);

  // focus is handed past a row that cannot take it, and past a disabled main control to the row's next control
  const past = await page.evaluate(async () => {
    const { createList } = await import("./list.js");
    const ul = document.createElement("ul"); ul.className = "sh-list";
    ul.innerHTML = [1, 2, 3, 4].map(n => `<li class="sh-list-row"><button class="sh-list-main" type="button"><span class="sh-list-title">Row ${n}</span></button><button class="sh-list-action" type="button" aria-label="More for row ${n}">×</button></li>`).join("");
    document.querySelector(".tonight").after(ul);
    const l = createList(ul), [a, b, c, d] = ul.children, seen = [];
    for (const el of b.querySelectorAll("button")) el.disabled = true;          // nothing in the second row can take focus
    d.querySelector(".sh-list-main").setAttribute("aria-disabled", "true");     // the fourth row's main control is disabled; its action is not
    a.querySelector(".sh-list-main").focus(); await l.remove(a); seen.push(document.activeElement === c.querySelector(".sh-list-main"));
    c.querySelector(".sh-list-main").focus(); await l.remove(c); seen.push(document.activeElement === d.querySelector(".sh-list-action"));
    ul.remove();
    return seen;
  });
  assert.deepEqual(past, [true, true], `a row leaving hands focus past a disabled row, and past a disabled main control to that row's next control (${past})`);

  // a row that left, was hidden and comes back is visible again (its exit does not hold its last frame)
  const back = await page.evaluate(async () => {
    const { leave, arrive } = await import("../motion.js");
    const r = document.querySelector(".tonight > .sh-list-row");
    await leave([r]); r.hidden = true; r.hidden = false; arrive([r]);
    await Promise.allSettled(r.getAnimations().map(a => a.finished));
    return getComputedStyle(r).opacity;
  });
  assert.equal(back, "1", "a row that left and arrives again is visible");

  // the framework form: List only animates and the rows' owner changes them, a task later (as a framework renders).
  // Every animation it makes is the one add(), remove() and move() make, frame for frame; focus is kept and handed on.
  for (const motion of ["full", "reduce"]) {
    const same = await page.evaluate(async motion => {
      document.documentElement.dataset.motion = motion;
      const { createList } = await import("./list.js");
      const make = () => {
        const ul = document.createElement("ul"); ul.className = "sh-list";
        ul.innerHTML = [1, 2, 3, 4].map(n => `<li class="sh-list-row"><button class="sh-list-main" type="button"><span class="sh-list-title">Row ${n}</span></button><button class="sh-list-action" type="button" aria-label="Delete ${n}">×</button></li>`).join("");
        document.querySelector(".tonight").after(ul); return ul;
      };
      const a = make(), b = make(), la = createList(a), lb = createList(b), out = {};
      const own = r => r.getAnimations().filter(x => !(x instanceof CSSTransition || x instanceof CSSAnimation));   // List's, not the skin's
      const anims = ul => [...ul.children].map(r => own(r).map(x => { const t = x.effect.getTiming(); return JSON.stringify([x.effect.getKeyframes(), t.duration, t.easing, t.delay]); }).join("+"));
      const count = ul => [...ul.children].reduce((n, r) => n + own(r).length, 0);
      const render = () => new Promise(r => setTimeout(r));                      // the owner renders in a later task
      const committed = () => Promise.resolve();                                // the MutationObserver's turn comes first
      const calm = () => [a, b].forEach(ul => ul.getAnimations({ subtree: true }).forEach(x => x.cancel()));
      const fresh = ul => { const li = ul.children[1].cloneNode(true); li.querySelector(".sh-list-title").textContent = "New"; return li; };

      la.add(fresh(a), a.children[1]);
      lb.arrive(); await render(); b.insertBefore(fresh(b), b.children[1]); await committed();
      out.arrive = [JSON.stringify(anims(a)) === JSON.stringify(anims(b)), count(b)];
      calm();

      a.children[3].querySelector(".sh-list-main").focus(); la.move(a.children[3], a.children[0]);
      b.children[3].querySelector(".sh-list-main").focus(); lb.reorder(); await render(); b.insertBefore(b.children[3], b.children[0]); await committed();
      out.reorder = [JSON.stringify(anims(a)) === JSON.stringify(anims(b)), count(b), document.activeElement === b.children[0].querySelector(".sh-list-main")];
      calm();

      const ra = a.children[1], rb = b.children[1];
      ra.querySelector(".sh-list-action").focus(); const pa = la.remove(ra); const exitA = anims(a);
      rb.querySelector(".sh-list-action").focus(); const pb = lb.leave(rb); const exitB = anims(b);
      const [toA, toB] = await Promise.all([pa, pb]);
      const stays = rb.isConnected && getComputedStyle(rb).opacity === "0";
      await render(); rb.remove(); await committed();
      // how many rows glide depends on the page's scroll (a shorter page at its end scrolls back), so: some, and as after remove()
      out.leave = [JSON.stringify(exitA) === JSON.stringify(exitB) && JSON.stringify(anims(a)) === JSON.stringify(anims(b)), count(b) > 0, stays,
        toB === b.children[1].querySelector(".sh-list-main") && document.activeElement === toB && toA === a.children[1].querySelector(".sh-list-main")];

      calm(); lb.destroy(); lb.arrive(); b.insertBefore(fresh(b), b.children[0]); await committed();  // destroyed: the observer is gone
      out.destroyed = count(b);
      a.remove(); b.remove();
      return out;
    }, motion);
    const moving = motion === "full";
    assert.deepEqual(same.arrive, [true, moving ? 4 : 1], `${motion} motion: a row arriving from arrive() moves as from add(), the rows after making room (${same.arrive})`);
    assert.deepEqual(same.reorder, [true, moving ? 4 : 0, true], `${motion} motion: reorder() glides the rows as move() does and the moved row keeps focus (${same.reorder})`);
    assert.deepEqual(same.leave, [true, moving, true, true], `${motion} motion: leave() plays remove()'s exit and hands focus on, the row stays unseen until its owner removes it, then the rows close the gap as after remove() (${same.leave})`);
    assert.equal(same.destroyed, 0, "after destroy() a change to the rows does not animate");
  }
  await page.evaluate(() => (document.documentElement.dataset.motion = "reduce"));
}
