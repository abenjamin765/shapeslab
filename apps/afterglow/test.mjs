// Afterglow · the three flows that matter, from the keyboard. Run: node scripts/test-app.mjs afterglow
// A test is `export default async function ({ page, browser, assert, wait }) {}`; it throws to fail.
export default async function test({ page, assert, wait }) {
  // wait for a condition rather than a fixed time: Firefox can start an animation a few hundred ms late
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 4000 }).catch(() => {});
  const focused = () => page.evaluate(() => { const a = document.activeElement; return a?.getAttribute("aria-label") || a?.textContent.trim().slice(0, 40); });
  const cover = () => page.evaluate(() => document.documentElement.style.getPropertyValue("--ag-cover").length + ":" + document.documentElement.style.getPropertyValue("--ag-cover").slice(-60));

  // 1 · An album opens from its tile, a song plays from the keyboard, and the room takes the album's light.
  const before = await cover();
  await page.focus("#album-sodium .sh-tile-open");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".ag-album[open] .sh-list-row");
  await wait(600);
  assert.equal(await page.textContent("#album-title"), "Sodium");
  await page.focus('.ag-album .sh-list-row[data-track="sodium/3"] .sh-list-main');
  await page.keyboard.press("Enter");
  await wait(200);
  assert.equal(await page.textContent(".ag-np-title"), "Sodium", "the player shows the song");
  assert.notEqual(await cover(), before, "the room changed to the album's light");
  assert.equal(await page.getAttribute('.ag-album .sh-list-row[data-track="sodium/3"]', "aria-current"), "true");
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-playing")), true);
  // its "···" menu: Play next puts a song after this one
  await page.focus('.ag-album .sh-list-row[data-track="sodium/1"] .sh-list-action');
  await page.keyboard.press("Enter");
  await wait(300);
  await page.keyboard.press("Enter");          // first item, Play next
  await wait(300);
  assert.equal(await page.evaluate(() => afterglow.state.queue[afterglow.state.index + 1].id), "sodium/1");
  await until(() => !document.querySelector(".sh-menu:popover-open"));
  await page.keyboard.press("Escape");
  await until(() => !document.querySelector(".ag-album").open);
  assert.equal(await page.evaluate(() => document.querySelector(".ag-album").open), false, "Esc closes the album");
  assert.equal(await focused(), "Sodium", "focus is back on the tile");

  // 2 · The player opens from its bar, plays and skips, and Up Next takes a removal with Undo.
  await page.focus(".ag-np");
  await page.keyboard.press("Enter");
  await wait(600);
  assert.equal(await page.isVisible("#player-card"), true, "the card is open");
  assert.equal(await focused(), "", "focus is on the play button");    // icon button, named by its tooltip
  assert.equal(await page.evaluate(() => document.activeElement.matches("#player-card .ag-toggle")), true);
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-playing")), false, "Enter pauses");
  await page.focus("#player-card .ag-next");
  await page.keyboard.press("Enter");
  assert.equal(await page.textContent("#player-title"), "Orange Hour", "Next plays what was queued");
  await page.focus(".ag-upnext-open");
  await page.keyboard.press("Enter");
  await wait(600);
  assert.equal(await page.evaluate(() => document.getElementById("upnext").open), true, "Up Next opens");
  const n = await page.locator("#q-next .sh-list-row").count();
  const first = await page.textContent("#q-next .sh-list-row .sh-list-title");
  await page.focus("#q-next .sh-list-row [data-remove]");
  await page.keyboard.press("Enter");
  await page.waitForFunction(n => document.querySelectorAll("#q-next .sh-list-row").length === n - 1, n, { timeout: 3000 }).catch(() => {});
  await wait(200);
  assert.equal(await page.locator("#q-next .sh-list-row").count(), n - 1, `the song left the queue (${n} rows before, queue ${await page.evaluate(() => afterglow.state.queue.map(t => t.id).join(",") + " @" + afterglow.state.index)})`);
  assert.match(await focused(), /^Remove /, "focus moved to the next row's remove button");
  assert.equal(await page.isVisible(".sh-toast .sh-toast-action"), true, "the notice offers Undo");
  await page.focus(".sh-toast .sh-toast-action");
  await page.keyboard.press("Enter");
  await page.waitForFunction(n => document.querySelectorAll("#q-next .sh-list-row").length === n, n, { timeout: 3000 }).catch(() => {});
  await wait(200);
  assert.equal(await page.locator("#q-next .sh-list-row").count(), n, "Undo put it back");
  assert.equal(await page.textContent("#q-next .sh-list-row .sh-list-title"), first, "in the same place");
  await page.keyboard.press("Escape");
  await until(() => !document.getElementById("upnext").open);
  assert.equal(await page.evaluate(() => document.getElementById("upnext").open), false, `Esc closes Up Next (focus on ${await page.evaluate(() => document.activeElement.outerHTML.slice(0, 90))})`);
  assert.equal(await page.evaluate(() => document.activeElement.matches(".ag-upnext-open")), true, "focus is back on Up Next");
  assert.equal(await page.isVisible("#player-card"), true, "the player card stayed open behind the drawer");
  // focus came back to Up Next, which shows its tooltip; the kit's first Esc dismisses only the tooltip
  if (await page.evaluate(() => document.getElementById("tip-upnext").matches(":popover-open"))) { await page.keyboard.press("Escape"); await wait(300); }
  await page.keyboard.press("Escape");
  await until(() => document.getElementById("player-card").hidden);
  assert.equal(await page.isVisible("#player-card"), false, "Esc closes the card");
  assert.equal(await page.evaluate(() => document.activeElement.matches(".ag-np")), true, "focus is back on the bar");

  // Esc from an icon button that opens a modal while its tooltip is showing (the Tooltip used to leave its Esc
  // listener behind, and Esc then did nothing anywhere). Pointer this time: hover until the tooltip shows, click.
  await page.click(".ag-np");
  await until(() => !document.getElementById("player-card").hidden);
  await page.hover(".ag-upnext-open");
  await until(() => document.getElementById("tip-upnext").matches(":popover-open"));
  await page.click(".ag-upnext-open");
  await until(() => document.getElementById("upnext").open);
  await page.keyboard.press("Escape");
  await until(() => !document.getElementById("upnext").open);
  assert.equal(await page.evaluate(() => document.getElementById("upnext").open), false, "Esc closes Up Next opened while its tooltip showed");
  await page.mouse.move(5, 5);
  for (let k = 0; k < 2 && await page.evaluate(() => !document.getElementById("player-card").hidden); k++) { await page.keyboard.press("Escape"); await wait(350); }
  assert.equal(await page.isVisible("#player-card"), false, "and Esc still works afterwards: it closes the card");

  // 3 · A new playlist: an empty name is refused, a taken one too, a good one is created and shown.
  await page.evaluate(() => { location.hash = "#playlists"; });
  await wait(500);
  const opener = 'button[commandfor="new-playlist"]';
  await page.focus(opener);
  await page.keyboard.press("Enter");
  await wait(600);
  assert.equal(await page.evaluate(() => document.activeElement.id), "np-name", "focus starts in the name");
  await page.keyboard.press("Enter");                               // submit, empty
  await wait(400);
  assert.equal(await page.getAttribute("#np-name", "aria-invalid"), "true", "an empty name is refused");
  assert.match(await page.textContent("#new-playlist .sh-field-message"), /Give the playlist a name/);
  await page.keyboard.type("Driving north");
  await page.keyboard.press("Enter");
  await wait(400);
  assert.match(await page.textContent("#new-playlist .sh-field-message"), /already have a playlist called/);
  await page.fill("#np-name", "   ");
  await page.keyboard.press("Enter");
  await wait(400);
  assert.match(await page.textContent("#new-playlist .sh-field-message"), /Give the playlist a name/, "a name of spaces is no name");
  await page.fill("#np-name", "Late shift");
  await page.focus("#np-shared");
  await page.keyboard.press("Space");
  await page.focus("#np-name");
  await page.keyboard.press("Enter");
  await wait(150);
  assert.equal(await page.getAttribute("#new-playlist .sh-button", "data-state"), "pending", "the button shows it is working");
  await wait(1000);
  assert.equal(await page.getAttribute("#new-playlist .sh-button", "data-state"), "success", "then that it worked");
  await until(() => !document.getElementById("new-playlist").open);
  assert.equal(await page.evaluate(() => document.getElementById("new-playlist").open), false, "the dialog closed");
  assert.equal(await page.evaluate(sel => document.activeElement.matches(sel), opener), true, "focus is back on New playlist");
  const last = page.locator(".ag-playlist").last();
  assert.equal((await last.locator(".sh-tile-title").textContent()).trim(), "Late shift");
  assert.match(await last.textContent(), /Shared/);

  // and at a phone's width, nothing scrolls sideways
  await page.setViewportSize({ width: 375, height: 812 });
  await wait(300);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no sideways scroll at 375");

  // the phone's menu button (an icon button) opens the places in a Drawer; Esc closes it and focus comes back
  const menu = ".ag-top .sh-icon-button";
  await page.focus(menu);
  await page.keyboard.press("Enter");
  await until(() => document.getElementById("nav").open);
  assert.equal(await page.evaluate(() => document.getElementById("nav").open), true, "the menu button opens the places");
  await page.keyboard.press("Escape");
  await until(() => !document.getElementById("nav").open);
  assert.equal(await page.evaluate(sel => !document.getElementById("nav").open && document.activeElement.matches(sel), menu), true, "Esc closes them and focus is back on the menu button");
}
