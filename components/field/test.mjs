// Field: no message while typing the first time; the message and aria-invalid arrive on leaving the field;
// a fix clears them at once; a submit judges every field and focuses the first wrong one without the
// browser's bubble; aria-describedby carries the message only while it shows; reduced motion: no travel.
// The contract for every control: a message per failing rule, the hint wired for you, a radio group judged as
// one, a required switch, and a control that does not take part (disabled) never judged.
export default async function test({ page, collection, assert, wait, dim }) {
  const field = s => page.evaluate(s => {
    const c = document.querySelector(s), f = c.closest(".sh-field");
    return { invalid: f.hasAttribute("data-invalid"), aria: c.getAttribute("aria-invalid"), described: c.getAttribute("aria-describedby"),
      msgId: f.querySelector(".sh-field-message").id, visible: getComputedStyle(f.querySelector(".sh-field-message")).visibility };
  }, s);

  await page.focus("#email");
  await page.keyboard.type("ana@");
  let f = await field("#email");
  assert.equal(f.invalid, false, "no message while typing the first time");
  assert.equal(f.aria, null);
  assert.equal(f.described, "email-hint", "only the hint describes it before it is judged");

  await page.keyboard.press("Tab");
  await wait(100);
  f = await field("#email");
  assert.equal(f.invalid, true, "leaving the field judges it");
  assert.equal(f.aria, "true");
  assert.equal(f.described, `email-hint ${f.msgId}`, "the message joins the description");
  assert.equal(f.visible, "visible");
  assert.equal(await page.evaluate(() => document.activeElement.id), "note", "Tab moves on as usual");

  await page.focus("#email");
  await page.keyboard.type("wardsix.org");
  f = await field("#email");
  assert.equal(f.invalid, false, "a fix clears the message at once");
  assert.equal(f.aria, null);
  assert.equal(f.described, "email-hint");

  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("@");
  assert.equal((await field("#email")).invalid, false, "a new mistake waits until the field is left");

  const prevented = page.evaluate(() => new Promise(r => document.querySelector("#name").addEventListener("invalid", e => setTimeout(() => r(e.defaultPrevented)), { once: true })));
  await page.click(".sh-button");
  assert.equal(await prevented, true, "the browser's bubble is replaced by the field's message");
  await wait(100);
  assert.equal((await field("#name")).invalid, true, "submit judges untouched fields");
  assert.equal((await field("#note")).invalid, true);
  assert.equal(await page.evaluate(() => document.activeElement.id), "name", "focus goes to the first wrong field");
  assert.equal(await page.getAttribute(".sh-button", "data-state"), null, "an invalid form is not sent");

  // novalidate turns the browser's check off; the Field still judges on submit, before the page's listener
  await page.evaluate(() => { const f = document.querySelector("form"); f.reset(); f.noValidate = true; window.sent = 0; f.addEventListener("submit", () => window.sent++); });
  await wait(300);
  await page.click(".sh-button");
  await wait(100);
  assert.equal((await field("#name")).invalid, true, "novalidate: a submit still judges the fields");
  assert.equal((await field("#email")).invalid, true);
  assert.equal(await page.evaluate(() => document.activeElement.id), "name", "novalidate: focus goes to the first wrong field");
  assert.equal(await page.evaluate(() => window.sent), 0, "novalidate: the page's submit listener does not run");
  assert.equal(await page.getAttribute(".sh-button", "data-state"), null, "novalidate: an invalid form is not sent");
  await page.evaluate(() => (document.querySelector("form").noValidate = false));

  await wait(700);   // let the arrival settle before switching motion off
  await page.evaluate(() => { document.querySelector("form").reset(); document.documentElement.dataset.motion = "reduce"; });
  await wait(300);
  assert.equal((await field("#name")).invalid, false, "reset clears the messages");
  await page.focus("#name");
  await page.keyboard.type("A");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Tab");
  await wait(40);
  const moved = await page.evaluate(() => {
    const f = document.querySelector("#name").closest(".sh-field"), m = f.querySelector(".sh-field-message > *");
    const s = getComputedStyle(m), i = getComputedStyle(f.querySelector("input"));
    return { translate: s.translate, scale: s.scale, filter: s.filter, x: parseFloat(i.translate) || 0 };
  });
  assert.equal((await field("#name")).invalid, true);
  assert.ok(["none", "0px", "0px 0px"].includes(moved.translate), `the message does not travel (${moved.translate})`);
  assert.ok(["none", "1"].includes(moved.scale), "the message does not scale");
  assert.ok(["none", "blur(0px)"].includes(moved.filter), `the message does not blur (${moved.filter})`);
  assert.equal(moved.x, 0, "the field does not shake");

  // ── A message per rule: a custom error, else data-<flag>, else the authored text, else the browser's ─────
  const restart = async () => { await page.goto(page.url()); await page.waitForFunction(() => window.demo); };   // not reload: Firefox restores a reloaded form's choices
  const said = s => page.evaluate(s => document.querySelector(s).closest(".sh-field").querySelector(".sh-field-message").textContent.trim(), s);
  const leave = async s => { await page.focus(s); await page.focus("#name"); await wait(40); };
  await restart();
  await page.focus("#note");
  await page.keyboard.type("Bed 4");                     // real keystrokes: minlength ignores values set by script
  await page.focus("#name");
  assert.equal(await said("#note"), "Write at least 20 characters", "too short, with no data-too-short: the authored text");
  await page.evaluate(() => (document.querySelector("#note + .sh-field-message").dataset.tooShort = "Keep going: at least 20 characters"));
  await leave("#note");
  assert.equal(await said("#note"), "Keep going: at least 20 characters", "too short: data-too-short");
  await page.focus("#note");
  for (let i = 0; i < 5; i++) await page.keyboard.press("Backspace");
  const up = s => page.evaluate(s => document.querySelector(s).closest(".sh-field").hasAttribute("data-invalid"), s);
  assert.equal(await up("#note"), false, "the mistake it named is gone: the message goes at once; the new one waits until the field is left");
  await page.focus("#name");
  assert.equal(await said("#note"), "Write the note for the next shift", "empty: data-value-missing");
  await page.evaluate(() => document.querySelector("#note").setCustomValidity("Ward Six notes are closed today"));
  await leave("#note");
  assert.equal(await said("#note"), "Ward Six notes are closed today", "a custom error beats every data-<flag>");
  await page.evaluate(() => { document.querySelector("#note").setCustomValidity(""); const m = document.querySelector("#note + .sh-field-message"); delete m.dataset.valueMissing; delete m.dataset.tooShort; });
  await leave("#note");
  assert.equal(await said("#note"), "Write at least 20 characters", "no data-<flag> for the mistake: the authored text");
  const made = await page.evaluate(async () => {   // a field written with an empty message, and its own description
    const { createField } = await import("./field.js");
    const f = Object.assign(document.createElement("div"), { className: "sh-field" });
    f.append(Object.assign(document.createElement("div"), { className: "sh-field-hint", textContent: "Ward number" }));
    const i = Object.assign(document.createElement("input"), { required: true, type: "number" });
    i.setAttribute("aria-describedby", "own");
    f.append(i); document.querySelector("form").prepend(f);
    const field = createField(f), hint = f.querySelector(".sh-field-hint").id, before = i.getAttribute("aria-describedby");
    field.validate();
    const r = { hint, before, after: i.getAttribute("aria-describedby"), msg: f.querySelector(".sh-field-message").id, text: f.querySelector(".sh-field-message").textContent, browser: i.validationMessage };
    f.remove(); return r;
  });
  assert.ok(made.hint, "a hint with no id is given one");
  assert.equal(made.before, `${made.hint} own`, "the hint joins aria-describedby with no wiring, and the author's own ids are kept");
  assert.equal(made.after, `${made.hint} own ${made.msg}`, "the message joins them while it shows");
  assert.equal(made.text, made.browser, "an empty message: the browser's own sentence");
  const sw = await page.evaluate(() => { const c = document.querySelector("#signed"); return { described: c.getAttribute("aria-describedby"), hint: c.closest(".sh-field").querySelector(".sh-field-hint").id }; });
  assert.equal(sw.described, sw.hint, "the switch's hint is wired too");
  // submitted empty, then typed into: the empty-field message must not stay beside the typed words (review, round 3)
  await restart();
  await page.evaluate(() => { window.said = []; document.querySelector("#note").closest(".sh-field").addEventListener("sh-field-validate", e => window.said.push(`${e.detail.shown}:${e.detail.valid}`)); });
  await page.evaluate(() => document.querySelector("#note").closest(".sh-field").querySelector("textarea").form.requestSubmit());
  assert.equal(await said("#note"), "Write the note for the next shift", "submitted empty: data-value-missing");
  await page.focus("#note");
  await page.keyboard.type("Bed 4");
  assert.equal(await up("#note"), false, "typing fixed 'empty': that message goes at once, though the note is still too short");
  assert.deepEqual(await page.evaluate(() => window.said), ["true:false", "false:false"], "the event tells the truth: the message hid, but the note is still not valid (Codex review)");
  await page.focus("#name");
  assert.equal(await said("#note"), "Write at least 20 characters", "left: the mistake that is there now");
  assert.equal(await up("#note"), true, "and it shows");
  // still too short after one more key: the message stays, though the browser's own sentence has changed
  // ("you are currently using 6 characters"; Chromium and Firefox) (composition review)
  await page.evaluate(() => (document.querySelector("#note + .sh-field-message").dataset.message = ""));
  await leave("#note");
  await page.focus("#note");
  await page.keyboard.type("x");
  assert.equal(await up("#note"), true, "browser words: one more key, still too short, the message stays");
  // a page's own rule adds a custom error as they type: the mistake the message named is still there, so it stays
  await page.evaluate(() => document.querySelector("#note").addEventListener("input", e => e.target.setCustomValidity(e.target.value.includes("z") ? "No z in a note" : "")));
  await page.keyboard.type("z");
  assert.equal(await up("#note"), true, "a custom error arriving does not hide a mistake that is still there");

  // ── A radio group in a fieldset.sh-field is one field; a required switch is a field like any other ─────────
  await restart();
  const group = () => page.evaluate(() => {
    const g = document.querySelector("#to"), m = g.querySelector(".sh-field-message");
    return { invalid: g.hasAttribute("data-invalid"), text: m.textContent.trim(), members: [...g.querySelectorAll("input")].map(r => `${r.getAttribute("aria-invalid")}|${r.getAttribute("aria-describedby")}`), msg: m.id };
  });
  await page.focus("#to input[value=late]");
  await page.focus("#name");
  assert.equal((await group()).invalid, false, "passing through the group without choosing does not judge it");
  await page.focus(".sh-button");
  await page.keyboard.press("Enter");
  await wait(100);
  let g = await group();
  assert.equal(g.invalid, true, "a submit judges the group");
  assert.equal(g.text, "Choose the shift that takes over");
  assert.deepEqual(g.members, [`true|${g.msg}`, `true|${g.msg}`], "aria-invalid and the message reach every radio");
  assert.equal((await field("#signed")).invalid, true, "a submit judges a required switch");
  await page.focus("#to input[value=late]");
  await page.keyboard.press("ArrowDown");   // choosing clears it at once
  g = await group();
  assert.equal(g.invalid, false, "choosing a radio clears the group at once");
  assert.deepEqual(g.members, ["null|null", "null|null"], "and from every radio");
  await page.evaluate(() => document.querySelector("#to input[value=night]").setCustomValidity("Night shift has no one free"));
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement.value), "night");
  assert.equal((await group()).invalid, false, "moving between its radios is not leaving the group");
  await page.focus("#note");
  g = await group();
  assert.equal(g.invalid, true, "leaving the group judges it");
  assert.equal(g.text, "Night shift has no one free");
  assert.deepEqual(g.members, [`true|${g.msg}`, `true|${g.msg}`]);
  await page.click("#signed");
  assert.equal((await field("#signed")).invalid, false, "turning the switch on clears it at once");

  // ── A control that does not take part is never judged ───────────────────────────────────────────────────
  await restart();
  await page.evaluate(() => { document.querySelector("#name").disabled = true; document.querySelector("#to").disabled = true; });
  await page.focus(".sh-button");
  await page.keyboard.press("Enter");
  await wait(100);
  assert.equal((await field("#name")).invalid, false, "a disabled control is never judged");
  assert.equal((await group()).invalid, false, "nor a disabled group");
  assert.equal((await field("#email")).invalid, true, "the others still are");
  assert.equal(await page.evaluate(() => document.activeElement.id), "email", "focus goes to the first control that takes part");
  await page.evaluate(() => (document.querySelector("#email").disabled = true));
  await wait(40);
  const off = await field("#email");
  assert.equal(off.invalid, false, "a control disabled while its message shows loses it");
  assert.equal(off.aria, null);

  // ── The author's words survive a Field made again, and a revision of them is kept ───────────────────────
  await restart();
  await page.evaluate(async () => {
    const { createField } = await import("./field.js");
    const el = document.querySelector("#note").closest(".sh-field"), f = createField(el);
    f.validate(); f.reset(); f.destroy();               // its last words were data-value-missing's
    createField(el);
  });
  await page.focus("#note");
  await page.keyboard.type("Bed 4");
  await page.focus("#name");
  assert.equal(await said("#note"), "Write at least 20 characters", "made again: the authored text, not the last message");
  await page.evaluate(() => (document.querySelector("#note + .sh-field-message").dataset.message = "At least 20 characters, please"));
  await leave("#note");
  assert.equal(await said("#note"), "At least 20 characters, please", "the author's revised data-message is kept");

  // ── Made again while its message shows: judged at once, over the controls that take part now ──────────────
  await restart();
  await page.evaluate(async () => {
    const { createField } = await import("./field.js");
    const g = document.querySelector("#to");
    document.querySelector("#to input[value=night]").setCustomValidity("Night shift has no one free");
    createField(g).validate();
    document.querySelector("#to input[value=night]").disabled = true;
    createField(g);                                       // same turn: the old Field's observer never sees it
  });
  g = await group();
  assert.equal(g.text, "Choose the shift that takes over", "made again after Night is disabled: its custom error leaves");
  assert.deepEqual(g.members, [`true|${g.msg}`, "null|null"]);
  await page.evaluate(async () => {
    const { createField } = await import("./field.js");
    const g = document.querySelector("#to");
    g.disabled = true;
    createField(g);
  });
  g = await group();
  assert.equal(g.invalid, false, "made again after the group is disabled: the message goes at once");
  assert.deepEqual(g.members, ["null|null", "null|null"], "and aria-invalid and the message leave every radio");

  // ── Whitespace around authored words is the author's, not a difference ─────────────────────────────────────
  await restart();
  const spaced = await page.evaluate(async () => {
    const { createField } = await import("./field.js");
    const el = document.querySelector("#email").closest(".sh-field"), i = el.querySelector("input"), m = el.querySelector(".sh-field-message");
    m.dataset.valueMissing = "  An email is required  ";
    const f = createField(el), r = [];
    f.validate(); r.push(m.textContent);
    i.value = "bad"; f.validate(); r.push(m.textContent);
    i.setCustomValidity("  Ward Six addresses only  "); f.validate(); r.push(m.textContent.trim());
    i.setCustomValidity(""); f.validate(); r.push(m.textContent);
    return r;
  });
  assert.deepEqual(spaced, ["An email is required", "Enter an email address, like ana@wardsix.org", "Ward Six addresses only", "Enter an email address, like ana@wardsix.org"],
    "a spaced data-<flag> or custom error never stands in for the authored text");

  // ── The author may rewrite a bare message; the next judgement still reaches the visible words and glyph ────
  const rewritten = await page.evaluate(async () => {
    const { createField } = await import("./field.js");
    const el = document.querySelector("#name").closest(".sh-field"), i = el.querySelector("input"), m = el.querySelector(".sh-field-message");
    m.textContent = "Tell us who wrote this";
    const f = createField(el);
    f.validate();
    m.textContent = "Enter your name";                    // the author replaces the words, span and all
    i.setCustomValidity("This name is taken"); i.value = "Ana";
    f.validate();
    const span = m.querySelector(":scope > span");
    return { text: span?.textContent, glyph: span && getComputedStyle(span, "::before").width, all: m.textContent };
  });
  assert.equal(rewritten.text, "This name is taken", "the active rule reaches the visible message");
  assert.equal(rewritten.all, "This name is taken", "and nothing else is left beside it");
  assert.ok(parseFloat(rewritten.glyph) > 0, `the alert glyph still shows (${rewritten.glyph})`);

  // ── A custom error on any member speaks first; a member that stops taking part leaves the group's judgement ─
  await restart();
  const night = "#to input[value=night]";
  await page.evaluate(s => document.querySelector(s).setCustomValidity("Night shift has no one free"), night);
  await page.focus(".sh-button");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector("#to").hasAttribute("data-invalid"));
  g = await group();
  assert.equal(g.text, "Night shift has no one free", "the second radio's custom error beats the first's required");
  await page.evaluate(s => (document.querySelector(s).disabled = true), night);
  await page.waitForFunction(() => document.querySelector("#to input[value=night]").getAttribute("aria-invalid") === null);
  g = await group();
  assert.equal(g.invalid, true, "the group is still wrong without the disabled radio");
  assert.equal(g.text, "Choose the shift that takes over", "its message follows the radios that still take part");
  assert.deepEqual(g.members, [`true|${g.msg}`, "null|null"], "the disabled radio loses aria-invalid and the message");
  await page.evaluate(s => (document.querySelector(s).disabled = false), night);
  await page.waitForFunction(() => document.querySelector("#to input[value=night]").getAttribute("aria-invalid") === "true");
  g = await group();
  assert.equal(g.text, "Night shift has no one free", "enabled again: it takes part again");
  assert.deepEqual(g.members, [`true|${g.msg}`, `true|${g.msg}`]);

  // ── One custom error replaced by another in a group: the new words show at once, and are read out ─────────
  // A page's rule on the form, which runs after the Field's own listener (bubble) or before it (capture).
  await restart();
  const rule = capture => page.evaluate(capture => {
    const form = document.querySelector("form"), [late, night] = document.querySelectorAll("#to input");
    form.removeEventListener("input", window.rule, true); form.removeEventListener("input", window.rule);
    window.rule = e => { if (e.target.name !== "to") return; late.setCustomValidity(late.checked ? "Late shift is full" : ""); night.setCustomValidity(night.checked ? "Night shift has no one free" : ""); };
    form.addEventListener("input", window.rule, capture);
  }, capture);
  const live = () => page.evaluate(() => document.querySelector("#to .sh-field-message").getAttribute("aria-live"));
  await rule(false);
  await page.focus("#to input[value=late]");
  await page.keyboard.press("Space");
  await page.focus("#note");
  g = await group();
  assert.equal(g.text, "Late shift is full", "the page's rule is judged on leaving");
  assert.equal(await live(), null, "the message is not a live region while the user is elsewhere");
  await page.focus("#to input[value=late]");
  assert.equal(await live(), "polite", "back in the group, a change to its words would be read out");
  await page.keyboard.press("ArrowDown");                // the page answers after the Field: Night's error replaces Late's
  await wait(50);
  g = await group();
  assert.deepEqual([g.invalid, g.text], [true, "Night shift has no one free"], "a custom error replaced by another: the new words show");
  assert.deepEqual(g.members, [`true|${g.msg}`, `true|${g.msg}`], "and still describe every radio");
  assert.equal(await live(), "polite", "and are read out");
  await rule(true);
  await page.keyboard.press("ArrowUp");                  // the page answers before the Field
  await wait(50);
  assert.deepEqual([(await group()).invalid, (await group()).text], [true, "Late shift is full"], "whichever listener runs first");
  await page.evaluate(() => document.querySelector("form").removeEventListener("input", window.rule, true));
  await page.evaluate(() => document.querySelectorAll("#to input").forEach(r => r.setCustomValidity("")));
  await page.keyboard.press("ArrowDown");
  await wait(50);
  assert.equal((await group()).invalid, false, "the custom error gone and nothing in its place: the message goes at once");
  await page.focus("#note");
  assert.equal(await live(), null, "leaving the group: no longer live");

  // ── A rule across the form (README, "Rules across the form"): set in a form listener, followed from another field ─
  await restart();
  await page.evaluate(async () => {
    const { createField } = await import("./field.js");
    const form = document.querySelector("form"), start = document.querySelector("#name"), end = document.querySelector("#email");
    const endField = createField(end.closest(".sh-field"));
    form.addEventListener("input", () => {
      end.setCustomValidity(end.value && end.value === `${start.value.toLowerCase()}@wardsix.org` ? "Use your own address, not the shared one" : "");
      if (end.closest(".sh-field").hasAttribute("data-invalid")) endField.validate();
    });
  });
  await page.focus("#name"); await page.keyboard.type("Ward");
  await page.focus("#email"); await page.keyboard.type("ward@wardsix.org");
  await page.focus("#note");
  assert.equal(await said("#email"), "Use your own address, not the shared one", "the form's rule is judged on leaving its field");
  await page.focus("#name"); await page.keyboard.type("s");
  assert.equal(await up("#email"), false, "an edit in the other field clears it at once, through validate()");

  // ── A message written as bare text, or left out, gets the inner element the styles fold and mark ───────────
  await restart();
  const bare = await page.evaluate(async () => {
    const { createField } = await import("./field.js");
    const make = words => {
      const f = Object.assign(document.createElement("div"), { className: "sh-field", id: `made-${words ? "bare" : "none"}` });
      f.append(Object.assign(document.createElement("input"), { required: true }));
      if (words) f.append(Object.assign(document.createElement("div"), { className: "sh-field-message", textContent: words }));
      document.querySelector("form").prepend(f);
      const field = createField(f), m = f.querySelector(".sh-field-message");
      m.dataset.rest = m.clientHeight;
      field.validate();
      const span = m.querySelector(":scope > span");
      return { text: span?.textContent, glyph: span && getComputedStyle(span, "::before").width, rest: m.clientHeight && +m.dataset.rest,
        like: document.querySelector(".sh-field:not([data-invalid]) .sh-field-message").clientHeight };
    };
    return [make("Enter the ward"), make("")];
  });
  for (const [made, words] of [[bare[0], "Enter the ward"], [bare[1], null]]) {
    assert.ok(made.text, "the words are in an inner element");
    if (words) assert.equal(made.text, words, "bare text is kept as the authored message");
    assert.ok(parseFloat(made.glyph) > 0, `the alert glyph shows (${made.glyph})`);
    assert.equal(made.rest, made.like, "at rest it takes the same room as any hidden message");
  }
  await page.evaluate(() => document.querySelectorAll("[id^=made-] input").forEach(i => { i.value = "Six"; i.dispatchEvent(new Event("input", { bubbles: true })); }));
  // fixed: each message folds back to its resting height (it stayed 23px when the words sat straight in the grid)
  await page.waitForFunction(() => [...document.querySelectorAll("[id^=made-] .sh-field-message")].every(m => m.clientHeight === +m.dataset.rest), null, { timeout: 3000 });
  // disabled look: a group (fieldset.sh-field) with one disabled option is not dimmed; a disabled group is, as one
  const dims = () => page.evaluate(() => {
    let g = document.querySelector("#group-probe");
    if (!g) {
      g = document.createElement("fieldset"); g.id = "group-probe"; g.className = "sh-field";
      g.append(document.createElement("legend"), ...["a", "b", "c"].map(v => Object.assign(document.createElement("input"), { type: "checkbox", className: "sh-checkbox", value: v, disabled: v === "b" })));
      document.querySelector(".sh-field").after(g);
    }
    const off = getComputedStyle(g.querySelector(":disabled"));
    return [getComputedStyle(g).opacity, off.outlineStyle === "dashed" ? "dashed" : off.opacity].join();
  });
  // Graphic draws an unavailable checkbox in dashes instead of dimming it
  assert.equal(await dims(), `1,${collection === "graphic" ? "dashed" : dim}`, "one disabled option dims alone and leaves its group as it is");
  await page.evaluate(() => (document.querySelector("#group-probe").disabled = true));
  assert.equal(await dims(), `${dim},${collection === "graphic" ? "dashed" : 1}`, "a disabled group dims as one, its options not a second time");
  const option = await page.evaluate(() => { const r = document.querySelector("#to input[value=night]"); r.disabled = true; const o = [getComputedStyle(r.closest("label")).opacity, getComputedStyle(r).opacity].join(); r.disabled = false; return o; });
  assert.equal(option, `${dim},1`, "a disabled option's words dim with it, and its control is not dimmed a second time");
}
