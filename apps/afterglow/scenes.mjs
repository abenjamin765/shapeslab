// Afterglow's scenes for scripts/app-shots.mjs and scripts/focus-sweep.mjs. Each leaves the app in one state worth looking at.
const go = hash => async ({ page, wait }) => { await page.evaluate(h => { location.hash = h; }, hash); await wait(500); };
const enter = async ({ page, wait }, selector, ms = 700) => { await page.focus(selector); await page.keyboard.press("Enter"); await wait(ms); };
const album = async c => { await enter(c, "#album-sodium .sh-tile-open", 0); await c.page.waitForSelector(".ag-album[open] .sh-list-row"); await c.wait(700); };
const player = c => enter(c, ".ag-np");
export default {
  main: async () => {},
  album,
  playing: async c => { await album(c); await enter(c, '.ag-album .sh-list-row[data-track="sodium/3"] .sh-list-main', 500); },
  menu: async c => { await album(c); await enter(c, '.ag-album .sh-list-row[data-track="sodium/1"] .sh-list-action', 500); },
  player,
  upnext: async c => { await player(c); await enter(c, ".ag-upnext-open"); },
  playlists: go("#playlists"),
  // submitted empty: the name is refused
  "new-playlist": async c => { await go("#playlists")(c); await enter(c, 'button[commandfor="new-playlist"]', 600); await c.page.keyboard.press("Enter"); await c.wait(500); },
  settings: go("#settings"),
  // the phone's menu button; wider windows show the places in a sidebar
  nav: async c => { if (c.width < 600) await enter(c, ".ag-top .sh-icon-button"); },
};
