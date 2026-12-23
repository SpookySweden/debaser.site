/**
 * THE DOCK, step 1 (SPEC-dock.md, R1202-12; Luke, 2026-12-02). A real Chrome on a mock dev server of its own, 1366 x 900 (a tall screen; short screens tuck the dock away, step 10b).
 *   1. The dock is centred on the bottom edge, in order OS ROOM PLAYER MEDIA FORUM ACCOUNT MODULES, each a real button with
 *      its full word as its name; the page window's foot and the bar stay clear of it.
 *   2. OS puts the site window away and brings it back (wearing the old WINDOW key's hook while it is away).
 *   3. PLAYER folds the bar and opens it again; the dock moves down to the edge and back above the bar.
 *   4. ACCOUNT opens its window (lit) and shuts it again (step 14). FORUM and MEDIA are unlit on the board: each lights only
 *      while its own window is open (steps 12, 13).
 *   5. ROOM with no room of yours goes to /stream.
 *   6. MODULES opens MODULES, whose DOCK part hides ROOM and ticks SEARCH on (after MODULES); a reload keeps both; MODULES'
 *      own tick can't be pressed off; ticking back leaves the first-visit dock.
 *   7. Pointed at, a tile rises (transform only); with reduced motion it doesn't.
 *   8. Pictures at 1366, one per theme family and material, into --shots (default I:\DEBASER\sessions\shots\dock).
 *   9. Phone 390: no sideways scroll.
 *  10. THE WINDOW KEYS (step 2): a window's keys are real buttons carrying pixel-block marks, flat in the title line; pointed at
 *      or tabbed into, their tab takes a plate and rises out above the window's top edge and the pointed key lifts further;
 *      the window, its title line and its title never move; with reduced motion nothing moves. `--keys-only` runs just this
 *      and the pictures (which then show each look's window keys popped out, keys-<look>.png), with 10b.
 *  10b. SHORT SCREENS (Luke, 2026-12-04: "Tuck away (A)"): at 1366 x 768 the dock is a lip that takes no room (the site window
 *      as tall as with no dock), rises over the windows when pointed at or tabbed into, tucks again; at 1366 x 900 step 1's
 *      dock stands. `--short-only` runs just this.
 *  11. SIZE MEMORY (step 3): a pop-up resizes by its corner and drags by its title line, and opens again where and as big as
 *      it was left, after a close and after a reload; no grips below sm. `--popouts-only` runs just this.
 *  12. THE FORUM WINDOW (step 4): FORUM opens a window over the page you are on (lit), small: the newest posts as links
 *      onto the board, no reader; wider: NEW POST and the chosen post read beside the list; filled: the boards and sorts
 *      too, ACTIVITY lists activity; no page id twice with a post open in it over the board; OPEN IN OS goes to the post on
 *      the board and shuts it; `?forum=1` opens it and closing spends the address; FORUM again shuts it. `--forum-only`.
 *  13. THE MEDIA WINDOW (step 5, the medium window since R1205-10): MEDIA opens it over the page you are on (lit), with cards;
 *      filled, its foot above the bar; a search run in the window; OPEN IN OS goes to /media and shuts it; `?mediawin=1` opens
 *      it and closing spends only that; no page id twice over the MEDIA page. `--media-only`. The grid itself, the grow, the
 *      preview and the keys: scripts/drive-media-window.cjs.
 *  14. THE ACCOUNT WINDOW (step 6): ACCOUNT opens a window over the page you are on (lit). A guest, at every size: the LOG IN
 *      card with what an account gives (R1205-17), a picture of each size (account-window-guest-<size>.png). Signed in,
 *      small: your card, NOTIFICATIONS, SIGN OUT; wider: the constitution and theme switches and RESET
 *      LAYOUT; filled: the page's parts, its foot above the bar. At no size, signed in or not, a password field, the Google
 *      link, the danger zone or the lost account in it, nor on the page after EDIT PROFILE; SIGN OUT leaves the guest's card
 *      with nothing of the account, opened again too; OPEN IN OS goes to /account and shuts it; `?accountwin=1` opens it and
 *      closing spends only that. `--account-only`.
 *  15. THE PLAYER OPENS EMPTY (R1205-09; Luke, 2026-12-05: "when opening the site we need a different song to be loaded rather
 *      than "i play computer"", his answer "Nothing at all"): a first visit's bar reads NOTHING PLAYING, no song on it; PLAY
 *      on the empty bar starts one; a reload (a returning visitor) is empty again. `--player-only`.
 *  16. THE DOCK GAP (R1205-16; Luke, 2026-12-05: "Dock-high gap at foot"): FORUM, MEDIA and ACCOUNT filled, each scroll column
 *      at its foot ends above the dock's top, an empty strip the dock's height under it; at its own size no strip. `--gap-only`.
 *
 *   node scripts/drive-dock.cjs            (starts its own mock dev server on 3361)
 *   node scripts/drive-dock.cjs --base http://localhost:3317 [--shots <folder>]
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { findChrome } = require('./browser.cjs');

const ROOT = resolve(__dirname, '..');
const PORT = 3361;
const args = process.argv.slice(2);
const OWN_SERVER = !args.includes('--base');
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : 'I:/DEBASER/sessions/shots/dock';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function mockEnv() {
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS';
  for (const name of switches.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  return env;
}

async function startServer() {
  const server = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(PORT)], { cwd: ROOT, env: mockEnv(), stdio: 'ignore', windowsHide: true });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      if ((await fetch(`${BASE}/forum`)).ok) return server;
    } catch {
      /* not up yet */
    }
    await sleep(2000);
  }
  stopServer(server);
  throw new Error(`its own dev server never answered on ${BASE}`);
}

function stopServer(server) {
  if (server === null || server.pid === undefined) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill();
}

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

/** A visitor past the first-visit windows. */
function seed() {
  if (window.localStorage.getItem('dock-seeded') !== null) return;
  window.localStorage.setItem('dock-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

const tile = (label) => `[data-dock-key][aria-label^="${label}"]`;

/** What the dock is now: its tiles in order, where it stands, what is lit. */
const dockNow = (page) =>
  page.evaluate(() => {
    const dock = document.querySelector('[data-dock]');
    if (dock === null) return null;
    const box = dock.getBoundingClientRect();
    const root = getComputedStyle(document.documentElement);
    return {
      words: [...dock.querySelectorAll('.dock-slot')].map((slot) => slot.getAttribute('data-dock-slot')),
      names: [...dock.querySelectorAll('[data-dock-key]')].map((button) => button.getAttribute('aria-label')),
      buttons: [...dock.querySelectorAll('[data-dock-key]')].every((button) => button.tagName === 'BUTTON' && button.getAttribute('type') === 'button'),
      lit: [...dock.querySelectorAll('.dock-slot')].filter((slot) => slot.querySelector('[aria-pressed="true"]') !== null).map((slot) => slot.getAttribute('data-dock-slot')),
      centre: box.left + box.width / 2,
      bottom: window.innerHeight - box.bottom,
      top: window.innerHeight - box.top,
      width: window.innerWidth,
      musicTop: parseFloat(root.getPropertyValue('--music-top')) || 0,
      streamBox: parseFloat(root.getPropertyValue('--stream-box')) || 0,
      where: dock.getAttribute('data-corner-shelf'),
      hidden: document.documentElement.getAttribute('data-site-hidden'),
      restore: dock.querySelector('[data-restore-window]') !== null,
      roomShelf: dock.querySelector('[data-room-shelf-key]')?.getAttribute('data-room-shelf-key') ?? null,
      roomWord: dock.querySelector('[data-dock-slot="room"] .dock-word')?.textContent ?? null,
      path: location.pathname,
    };
  });

async function waitFor(page, test, what, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    const now = await dockNow(page);
    if (now !== null && test(now)) return now;
    await sleep(250);
  }
  const now = await dockNow(page);
  check(false, what, JSON.stringify(now));
  return now;
}

async function desktop(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  let now = await waitFor(page, (n) => n.words.length >= 7, 'the dock is drawn');

  // 1. Where it stands and what it holds.
  check(JSON.stringify(now.words) === JSON.stringify(['os', 'room', 'player', 'media', 'forum', 'account', 'modules']), 'a first visit: OS ROOM PLAYER MEDIA FORUM ACCOUNT MODULES, in order', now.words.join(' '));
  check(Math.abs(now.centre - now.width / 2) <= 1.5, 'centred on the screen', `centre ${now.centre} of ${now.width}`);
  check(now.buttons, 'every tile is a real button');
  check(now.names.every((name) => name !== null && name.length > 3), 'each named in full', now.names.join(' | '));
  check(now.streamBox >= now.top - 1, 'the page window\'s foot stands clear of it', `reserve ${now.streamBox}, dock top ${now.top}`);
  const barOpen = now.where === 'bar';
  if (barOpen) check(now.bottom >= now.musicTop, 'just above the open bar', `dock bottom ${now.bottom}, bar top ${now.musicTop}`);
  // FORUM opens its own window now (step 4): on the board page it is unlit until that window is open (step 12).
  check(!now.lit.includes('forum'), 'FORUM unlit on the board while its window is shut', now.lit.join(' '));

  // 2. OS: the old WINDOW key.
  check(now.lit.includes('os') && !now.restore, 'OS lit while the window is there');
  await page.click(tile('OS'));
  now = await waitFor(page, (n) => n.hidden === 'on', 'OS puts the site window away');
  check(now.restore && !now.lit.includes('os'), 'and wears the old WINDOW key\'s hook, unlit');
  await page.click('[data-restore-window] button');
  now = await waitFor(page, (n) => n.hidden === null, 'pressed again, the window comes back');

  // 3. PLAYER folds and opens the bar.
  const before = now.where;
  await page.click(tile('PLAYER'));
  now = await waitFor(page, (n) => n.where !== before, 'PLAYER folds or opens the bar');
  if (now.where === 'edge') check(now.bottom <= 12, 'folded: the dock stands on the bottom edge', `bottom ${now.bottom}`);
  await page.click(tile('PLAYER'));
  now = await waitFor(page, (n) => n.where === before, 'pressed again, back as it was');
  if (now.where === 'bar') check(now.bottom >= now.musicTop && now.lit.includes('player'), 'above the open bar again, PLAYER lit', `bottom ${now.bottom}, bar ${now.musicTop}`);

  // 4. ACCOUNT opens its own window since step 6 (step 14), lit while it shows; pressed again, it shuts.
  await page.click(tile('ACCOUNT'));
  now = await waitFor(page, (n) => n.lit.includes('account'), 'ACCOUNT opens its window, lit');
  await page.click(tile('ACCOUNT'));
  now = await waitFor(page, (n) => !n.lit.includes('account'), 'pressed again, it shuts');

  // 5. ROOM: your room if you have one (the mock visitor does), else the rooms.
  await page.click(tile('ROOM'));
  now = await waitFor(page, (n) => n.path === '/stream' || n.lit.includes('room'), 'ROOM opens your room, or goes to the rooms');
  if (now.lit.includes('room')) {
    check(true, 'ROOM opened your room, lit');
    await page.click(tile('ROOM'));
    now = await waitFor(page, (n) => !n.lit.includes('room') && n.roomShelf !== null, 'pressed again, the room folds onto the button');
    check(now.roomWord !== 'ROOM', 'the folded room\'s word shows on the button', `${now.roomShelf} / ${now.roomWord}`);
    await page.click(tile('ROOM'));
    now = await waitFor(page, (n) => n.lit.includes('room') && n.roomShelf === null, 'pressed again, the room comes back');
  } else check(true, 'ROOM with no room of yours went to the rooms');
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(page, (n) => n.words.length >= 7, 'back on the forum');

  // 6. MODULES and its DOCK part.
  await page.click(tile('MODULES'));
  await page.waitForSelector('[data-dock-ticks]', { timeout: 15000 });
  now = await dockNow(page);
  check(now.lit.includes('modules'), 'MODULES lit while its window is open');
  const tick = (word) => page.locator(`[data-dock-row="${word.toLowerCase()}"] [role="checkbox"]`);
  check((await tick('MODULES').isDisabled()), 'MODULES\' own tick can\'t be pressed off');
  await tick('ROOM').click();
  await tick('SEARCH').click();
  now = await waitFor(page, (n) => !n.words.includes('room') && n.words.includes('search'), 'ROOM hidden, SEARCH on');
  check(now.words.indexOf('search') > now.words.indexOf('modules'), 'SEARCH stands after MODULES', now.words.join(' '));
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  // The server draws the first-visit dock; the browser's saved ticks apply as the page wakes.
  now = await waitFor(page, (n) => !n.words.includes('room') && n.words.includes('search'), 'a reload keeps both');
  check(!now.words.includes('room') && now.words.includes('search'), 'a reload keeps both', now.words.join(' '));
  await page.click(tile('MODULES'));
  await page.waitForSelector('[data-dock-ticks]', { timeout: 15000 });
  await tick('ROOM').click();
  await tick('SEARCH').click();
  now = await waitFor(page, (n) => n.words.length === 7, 'ticked back: the first-visit dock');
  const stored = await page.evaluate(() => window.localStorage.getItem('debaser-modules-v2'));
  check(stored === null || !/"dock":\{[^}]/.test(stored), 'nothing left to remember', String(stored));
  await page.click(tile('MODULES'));

  // 7. The rise, transform only.
  await page.hover(tile('MEDIA'));
  await sleep(400);
  const lifted = await page.$eval(tile('MEDIA'), (button) => getComputedStyle(button).transform);
  check(lifted !== 'none', 'pointed at, the tile rises', lifted);
  await page.mouse.move(5, 5);
  await context.close();

  const calm = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
  await calm.addInitScript(seed);
  const still = await calm.newPage();
  await still.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(still, (n) => n.words.length >= 7, 'drawn with reduced motion');
  await still.hover(tile('MEDIA'));
  await sleep(400);
  const stays = await still.$eval(tile('MEDIA'), (button) => getComputedStyle(button).transform);
  check(stays === 'none', 'with reduced motion it stays put', stays);
  await calm.close();
}

/**
 * Every frame from the first paint until 3 s after the dock is both in view and woken: where each tile stands while it can be seen,
 * and the site window's foot. The slot is measured, not the tile, so nothing here depends on a rise. It waits for the dock rather than
 * for a set time (a development server on a slow machine draws it after 4 s and more, which read as "no dock"); a dock not in
 * view after a minute is one that does not come.
 */
function recordFrames() {
  window.__dockFrames = [];
  window.__dockWatched = false;
  const start = performance.now();
  let first = null;
  // When React has taken the dock over, so the reader's own set is drawn: a dock shown early is watched past that moment too.
  let woken = null;
  const tick = () => {
    const dock = document.querySelector('[data-dock]');
    const site = document.querySelector('[data-site-window="frame"]');
    if (dock !== null) {
      const look = getComputedStyle(dock);
      const seen = look.visibility !== 'hidden' && look.opacity !== '0';
      const tiles = seen
        ? [...dock.querySelectorAll('.dock-slot')]
            .map((slot) => {
              const box = slot.getBoundingClientRect();
              return `${slot.getAttribute('data-dock-slot')}@${Math.round(box.left)},${Math.round(box.top)}`;
            })
            .join(' ')
        : null;
      window.__dockFrames.push({ at: Math.round(performance.now() - start), tiles, site: site === null ? null : Math.round(site.getBoundingClientRect().bottom) });
      if (tiles !== null && first === null) first = performance.now();
      if (woken === null && Object.keys(dock).some((key) => key.startsWith('__react'))) woken = performance.now();
    }
    const stood = first !== null && woken !== null && performance.now() - Math.max(first, woken) >= 3000;
    if (!stood && performance.now() - start < 60000) requestAnimationFrame(tick);
    else window.__dockWatched = true;
  };
  requestAnimationFrame(tick);
}

/** SPEC-dock.md, Fixed: "no layout jump on load". A first visit and a stored set of one's own, each loaded cold. */
async function steadyLoad(browser) {
  const stored = JSON.stringify({ on: {}, colours: {}, dock: { room: false, search: true } });
  for (const [name, set] of [['the first-visit dock', null], ['a dock of your own (ROOM off, SEARCH on)', stored]]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await context.addInitScript(seed);
    if (set !== null) await context.addInitScript((value) => window.localStorage.setItem('debaser-modules-v2', value), set);
    await context.addInitScript(recordFrames);
    const page = await context.newPage();
    await page.goto(`${BASE}/forum`, { waitUntil: 'commit' });
    // Waited for, not timed: past the minute, what was recorded is judged as it stands (a dock never in view fails).
    await page.waitForFunction(() => window.__dockWatched === true, null, { timeout: 70000 }).catch(() => undefined);
    const frames = await page.evaluate(() => window.__dockFrames);
    const seen = frames.filter((frame) => frame.tiles !== null);
    const layouts = [...new Set(seen.map((frame) => frame.tiles))];
    const last = seen.at(-1)?.tiles ?? '';
    check(seen.length > 0 && layouts.length === 1, `${name}: no tile moves from the first frame it shows to settled`, layouts.length === 1 ? `${seen.length} frames, ${last}` : layouts.map((tiles) => `[${tiles}]`).join(' -> '));
    if (set !== null) check(!last.includes('room@') && last.includes('search@'), `${name}: it shows the stored set`, last);
    const feet = [...new Set(frames.filter((frame) => frame.site !== null).map((frame) => frame.site))];
    check(feet.length === 1, `${name}: the site window's foot stays put from the first paint`, feet.join(' -> '));
    await context.close();
  }
}

/**
 * Short screens (Luke, 2026-12-04: "Tuck away (A)"): at 1366 x 768 the dock is a thin lip on the bottom edge that takes no room,
 * so the site window is as tall as with no dock at all; pointed at or tabbed into, it rises over the windows; at 1366 x 900
 * nothing changed from step 1.
 */
async function shortScreen(browser) {
  const measure = (page) =>
    page.evaluate(() => {
      const dock = document.querySelector('[data-dock]');
      const site = document.querySelector('[data-site-window="frame"]');
      const root = document.documentElement;
      const media = dock.querySelector('[data-dock-key="media"]').getBoundingClientRect();
      const hit = document.elementFromPoint(media.left + media.width / 2, media.top + media.height / 2);
      const bar = Number.parseFloat(getComputedStyle(root).getPropertyValue('--music-top')) || 0;
      return {
        reserve: root.style.getPropertyValue('--stream-box'),
        siteHeight: Math.round(site.getBoundingClientRect().height),
        siteBottom: Math.round(site.getBoundingClientRect().bottom),
        dockTop: Math.round(dock.getBoundingClientRect().top),
        barTop: Math.round(window.innerHeight - bar),
        mediaShows: hit !== null && hit.closest('[data-dock-key="media"]') !== null,
        hitWhat: hit === null ? 'nothing' : `${hit.tagName.toLowerCase()}.${String(hit.className).slice(0, 60)}`,
        mediaTop: Math.round(media.top),
      };
    });
  for (const height of [768, 900]) {
    const context = await browser.newContext({ viewport: { width: 1366, height } });
    await context.addInitScript(seed);
    const page = await context.newPage();
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
    await waitFor(page, (n) => n.words.length >= 7, `1366x${height}: the dock is drawn`);
    await page.waitForSelector('[data-dock][data-dock-settled]', { state: 'attached', timeout: 120000 });
    await sleep(1500);
    const rest = await measure(page);
    // The same page with the dock taken out: how tall the site window is with nothing to keep clear of.
    const bare = await page.evaluate(async () => {
      const dock = document.querySelector('[data-dock]');
      const root = document.documentElement;
      const kept = root.style.getPropertyValue('--stream-box');
      dock.style.display = 'none';
      root.style.removeProperty('--stream-box');
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const tall = Math.round(document.querySelector('[data-site-window="frame"]').getBoundingClientRect().height);
      dock.style.display = '';
      if (kept !== '') root.style.setProperty('--stream-box', kept);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return tall;
    });
    if (height === 768) {
      check(rest.reserve === '' && rest.siteHeight === bare, '1366x768: the tucked dock takes no room, the site window is as tall as with no dock', `site ${rest.siteHeight} px, ${bare} px with no dock, reserve "${rest.reserve}"`);
      check(!rest.mediaShows && rest.dockTop >= rest.siteBottom - 2, 'tucked: only a lip shows on the bottom edge, its tiles cut away', `dock top ${rest.dockTop}, site foot ${rest.siteBottom}, MEDIA hit ${rest.mediaShows}`);
      check(rest.dockTop <= rest.barTop && rest.dockTop >= rest.barTop - 14, 'the lip sits just above the bar', `lip ${rest.dockTop}, bar ${rest.barTop}`);
      await page.mouse.move(683, rest.dockTop + 3);
      await sleep(600);
      const up = await measure(page);
      check(up.mediaShows && up.dockTop < rest.siteBottom - 30 && up.mediaTop < up.barTop, 'pointed at, it rises over the windows, its tiles pressable', `dock top ${up.dockTop}, MEDIA hit ${up.mediaShows}`);
      check(up.siteHeight === rest.siteHeight && up.reserve === '', 'and the windows don\'t move', `${rest.siteHeight} -> ${up.siteHeight}`);
      await page.mouse.move(683, up.dockTop + 30);
      await sleep(400);
      check((await measure(page)).mediaShows, 'the pointer moving up over it keeps it up');
      await page.mouse.move(400, 300);
      await sleep(500);
      check(!(await measure(page)).mediaShows, 'pointer gone, it tucks away again');
      // The keyboard reaches it too.
      await page.evaluate(() => document.querySelector('[data-dock-key="os"]').focus({ focusVisible: true }));
      // The dock is one Tab stop (2026-12-23): the next key is an arrow away.
      // Away and back by TAB: the arrows walk only where TAB brought the keyboard.
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowRight');
      await sleep(600);
      const keyed = await measure(page);
      const focus = await page.evaluate(() => document.activeElement?.getAttribute('data-dock-key') ?? null);
      check(focus !== null && keyed.mediaShows, 'tabbed into, it rises', `focus ${focus}, MEDIA hit ${keyed.mediaShows}`);
      await page.screenshot({ path: join(SHOTS, 'dock-short-tucked-and-tabbed.png') });
    } else {
      check(rest.reserve !== '' && rest.mediaShows && rest.siteHeight < bare, '1366x900: a tall screen keeps step 1\'s dock, standing and reserved', `reserve "${rest.reserve}", site ${rest.siteHeight} of ${bare}, MEDIA's middle shows ${rest.hitWhat}`);
    }
    await context.close();
  }
}

/** A window's keys now:the tab's box and how it is drawn, each key's box, the window's title line and frame. */
// The keys are read on your room's window (the mock visitor has a room): it carries fold, fill and close, where the
// ARCADE has only close.
const KEYS_WINDOW = '[data-dock-window="stream"]';
/** Opens your room's window by the dock's ROOM button, by the keyboard (on a short screen the dock is tucked away). */
async function openRoomWindow(page) {
  // Until the page has found your room, ROOM goes to the rooms on /stream instead: then come back and press again.
  for (let attempt = 1; ; attempt += 1) {
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
    await waitFor(page, (n) => n.words.length >= 7, 'the dock drawn');
    await page.waitForSelector('[data-dock][data-dock-settled]', { state: 'attached', timeout: 120000 });
    await sleep(attempt * 2000);
    await page.locator(tile('ROOM')).focus();
    await page.keyboard.press('Enter');
    const opened = await page.waitForSelector(`${KEYS_WINDOW} [data-window-keys]`, { timeout: 8000 }).then(() => true, () => false);
    if (opened) break;
    if (attempt === 4) throw new Error(`ROOM never opened your room's window (now on ${new URL(page.url()).pathname})`);
  }
  await page.locator(tile('ROOM')).blur();
  await page.mouse.move(400, 300);
  await sleep(1500);
}
const keysNow = (page) =>
  page.evaluate((win) => {
    const keys = document.querySelector(`${win} [data-window-keys]`);
    if (keys === null) return null;
    const tab = keys.querySelector('.window-keys-tab');
    const frame = keys.closest('[data-surface="window"]');
    const line = keys.closest('.title-line');
    const box = (element) => {
      const r = element.getBoundingClientRect();
      return { top: Math.round(r.top * 10) / 10, left: Math.round(r.left * 10) / 10, height: Math.round(r.height * 10) / 10, width: Math.round(r.width * 10) / 10 };
    };
    const look = getComputedStyle(tab);
    return {
      tab: box(tab),
      plate: look.backgroundColor !== 'rgba(0, 0, 0, 0)',
      stay: keys.hasAttribute('data-keys-stay'),
      transform: look.transform,
      frame: box(frame),
      line: box(line),
      title: box(line.firstElementChild),
      keys: [...keys.querySelectorAll('[data-window-key]')].map((key) => ({
        mark: key.getAttribute('data-window-key'),
        name: key.getAttribute('aria-label'),
        button: key.tagName === 'BUTTON' && key.getAttribute('type') === 'button',
        pixel: key.querySelector('svg[data-pixel-mark]') !== null,
        words: key.innerText.trim(),
        box: box(key),
      })),
      focused: document.activeElement?.getAttribute('data-window-key') ?? null,
    };
  }, KEYS_WINDOW);

/** THE WINDOW KEYS (SPEC-dock.md step 2): pixel-mark tiles that pop out above the window when pointed at or tabbed into. */
async function windowKeys(browser) {
  for (const motion of ['no-preference', 'reduce']) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: motion });
    await context.addInitScript(seed);
    const page = await context.newPage();
    await openRoomWindow(page);
    const flat = await keysNow(page);
    if (motion === 'no-preference') {
      check(flat.keys.length >= 2 && flat.keys.every((key) => key.button), 'the window keys are real buttons', flat.keys.map((key) => key.mark).join(' '));
      check(flat.keys.every((key) => key.pixel && key.words === ''), 'each carries its pixel-block mark, no bracket words', flat.keys.map((key) => `${key.mark}:${key.words || 'mark'}`).join(' '));
      check(flat.keys.every((key) => /^(Close|Fold|Fill|Detach) |back to its size$/.test(key.name ?? '')), 'each named by its full word', flat.keys.map((key) => key.name).join(' | '));
      check(flat.keys.every((key) => key.box.width >= 18 && key.box.height >= 18), 'each a chunky tile', flat.keys.map((key) => `${key.box.width}x${key.box.height}`).join(' '));
    }
    check(!flat.plate && flat.transform === 'none' && flat.tab.top > flat.frame.top, `${motion}: flat in the title line until pointed at`, `plate ${flat.plate}, ${flat.transform}, tab ${flat.tab.top} frame ${flat.frame.top}`);
    const close = page.locator(`${KEYS_WINDOW} [data-window-key="close"]`).first();
    // Each key's middle (the resize grips stand on the window's top edge) and its top row (the top bar stands over a window
    // pushed up under it): all of a key shows and takes a press.
    const keysWhole = () =>
      page.evaluate((win) => [...document.querySelectorAll(`${win} [data-window-key]`)].map((key) => {
        const r = key.getBoundingClientRect();
        const what = (y) => {
          const hit = document.elementFromPoint(r.left + r.width / 2, y);
          return hit?.closest('[data-window-key]') === key ? 'key' : `${hit?.tagName.toLowerCase() ?? 'nothing'}.${String(hit?.className ?? '').slice(0, 40)}`;
        };
        return `${key.getAttribute('data-window-key')}:${what(r.top + r.height / 2)}/${what(r.top + 1)}@${Math.round(r.top)}`;
      }), KEYS_WINDOW);
    let rest = flat;
    if (motion === 'no-preference') {
      // YOUR ROOM opens pushed up under the top bar, with no room above it: pointed at, its keys stay in the title line.
      await close.hover();
      await sleep(600);
      const stay = await keysNow(page);
      const whole = await keysWhole();
      check(stay.stay && stay.plate && stay.transform === 'none' && whole.every((entry) => /:key\/key@/.test(entry)), 'under the top bar: pointed at, the keys take their plate where they stand, and all of each key shows and takes its press', `stay ${stay.stay}, ${stay.transform}, ${whole.join(' ')}`);
      check(JSON.stringify([stay.frame, stay.line, stay.title]) === JSON.stringify([flat.frame, flat.line, flat.title]), 'and the window, its title line and its title don\'t move');
      // Dragged down by its title line, it has room above, and the keys pop out.
      await page.mouse.move(400, 400);
      await sleep(400);
      const grab = await page.locator(`${KEYS_WINDOW} .title-line`).first().boundingBox();
      await page.mouse.move(grab.x + 30, grab.y + grab.height / 2);
      await page.mouse.down();
      await page.mouse.move(grab.x + 30, grab.y + grab.height / 2 + 160, { steps: 12 });
      await page.mouse.up();
      await page.mouse.move(400, 600);
      await sleep(800);
      rest = await keysNow(page);
      check(rest.frame.top > flat.frame.top + 40 && !rest.plate, 'dragged down by its title line, the window has room above it', `frame ${flat.frame.top} -> ${rest.frame.top}`);
    }
    await close.hover();
    await sleep(600);
    const up = await keysNow(page);
    const closeUp = up.keys.find((key) => key.mark === 'close');
    const other = up.keys.find((key) => key.mark !== 'close');
    const flatOther = rest.keys.find((key) => key.mark === other.mark);
    if (motion === 'no-preference') {
      check(!up.stay && up.plate && up.tab.top < up.frame.top - 4, 'pointed at, the tab takes a plate and rises out above the window\'s top edge', `tab top ${up.tab.top}, frame top ${up.frame.top}`);
      check(closeUp.box.top < other.box.top - 2, 'and the pointed key lifts further', `close ${closeUp.box.top}, ${other.mark} ${other.box.top}`);
      const whole = await keysWhole();
      check(whole.every((entry) => /:key\/key@/.test(entry)), 'risen, all of each key shows and takes its own press, above the window\'s resize grips', whole.join(' '));
    } else {
      check(up.plate && up.transform === 'none' && Math.abs(other.box.top - flatOther.box.top) < 0.5, 'reduced motion: the plate shows where the keys stand, nothing moves', `${up.transform}, ${other.mark} ${flatOther.box.top} -> ${other.box.top}`);
    }
    check(JSON.stringify([up.frame, up.line, up.title]) === JSON.stringify([rest.frame, rest.line, rest.title]), `${motion}: the window, its title line and its title don't move`, `line ${rest.line.height} -> ${up.line.height}, title ${rest.title.left} -> ${up.title.left}`);
    await page.mouse.move(400, 400);
    await sleep(500);
    const back = await keysNow(page);
    check(!back.plate && back.transform === 'none', `${motion}: pointer gone, the tab sits back down`, `${back.plate} ${back.transform}`);
    if (motion === 'no-preference') {
      // The keyboard: Tab into the keys, and the tab pops out as it does for the pointer.
      await page.locator(`${KEYS_WINDOW} .title-line`).first().click({ position: { x: 20, y: 6 } });
      let focus = null;
      for (let i = 0; i < 80 && focus === null; i += 1) {
        await page.keyboard.press('Tab');
        focus = (await keysNow(page)).focused;
      }
      await sleep(600);
      const keyed = await keysNow(page);
      check(focus !== null && keyed.plate && keyed.tab.top < keyed.frame.top - 4, 'tabbed into, it pops out too', `focus ${focus}, tab ${keyed.tab.top} frame ${keyed.frame.top}`);
      // A press still does its job, and starts no drag.
      await page.mouse.move(400, 400);
      await close.click();
      await sleep(800);
      // Your own room's close key folds it away and it plays on (SPEC-rooms-perpetual.md): the window goes, ROOM unlit.
      check((await page.locator(tile('ROOM')).getAttribute('aria-pressed')) === 'false', 'the close key does its job: your room folds away, ROOM unlit', await page.locator(tile('ROOM')).getAttribute('aria-pressed'));
    }
    await context.close();
  }
}

const LOOKS = [
  ['default', null, null],
  ['dark-original', 'dark', 'original'],
  ['sherbet-pink-plastic', 'sherbet-pink', 'plastic'],
  ['marmalade-kiwi-bevel', 'marmalade-kiwi', 'bevel'],
  ['overdrive-volt-phosphor', 'overdrive-volt', 'phosphor'],
  ['clementine-dithered', 'clementine', 'dithered'],
  ['tigerbread-toasted-blueprint', 'tigerbread-toasted', 'blueprint'],
  ['sherbet-mint-riso', 'sherbet-mint', 'riso'],
  ['sherbet-night-glass', 'sherbet-night', 'glass'],
];

async function pictures(browser) {
  mkdirSync(SHOTS, { recursive: true });
  for (const [name, theme, constitution] of LOOKS) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await context.addInitScript(seed);
    await context.addInitScript(([themeId, material]) => {
      if (themeId !== null) window.localStorage.setItem('debaser.site.theme.v3', themeId);
      if (material !== null) window.localStorage.setItem('debaser.site.constitution.v2', material);
    }, [theme, constitution]);
    const page = await context.newPage();
    await page.goto(`${BASE}/forum?arcade=1`, { waitUntil: 'load', timeout: 120000 });
    await waitFor(page, (n) => n.words.length >= 7, `${name}: drawn`);
    await sleep(1500);
    await page.hover(tile('MEDIA'));
    await sleep(400);
    await page.screenshot({ path: join(SHOTS, `dock-${name}.png`) });
    const dock = await page.$('[data-dock]');
    const box = await dock.boundingBox();
    await page.screenshot({ path: join(SHOTS, `dock-${name}-close.png`), clip: { x: Math.max(0, box.x - 40), y: Math.max(0, box.y - 40), width: Math.min(1366, box.width + 80), height: Math.min(900 - Math.max(0, box.y - 40), box.height + 120) } });
    await page.click(tile('ROOM'));
    await page.waitForSelector(`${KEYS_WINDOW} [data-window-keys]`, { timeout: 30000 });
    await sleep(1000);
    // Down from under the top bar, so its keys have room to pop out.
    const grab = await page.locator(`${KEYS_WINDOW} .title-line`).first().boundingBox();
    await page.mouse.move(grab.x + 30, grab.y + grab.height / 2);
    await page.mouse.down();
    await page.mouse.move(grab.x + 30, grab.y + grab.height / 2 + 160, { steps: 12 });
    await page.mouse.up();
    await sleep(600);
    const close = page.locator(`${KEYS_WINDOW} [data-window-key="close"]`).first();
    await close.hover();
    await sleep(600);
    const keys = await page.locator(`${KEYS_WINDOW} [data-window-keys]`).first().boundingBox();
    const left = Math.max(0, keys.x - 200);
    const top = Math.max(0, keys.y - 50);
    await page.screenshot({ path: join(SHOTS, `keys-${name}.png`), clip: { x: left, y: top, width: Math.min(1366, keys.x + keys.width + 40) - left, height: 120 } });
    if (name === 'default') await page.screenshot({ path: join(SHOTS, 'keys-default-full.png') });
    console.log(`  shot ${name}`);
    await context.close();
  }
}

/** A pop-up's box on screen, or null while there is none. */
const popoutBox = (page, title) =>
  page.evaluate((name) => {
    const node = document.querySelector(`[data-popout-window="${name}"]`);
    if (node === null) return null;
    const box = node.getBoundingClientRect();
    return { left: Math.round(box.left), top: Math.round(box.top), w: Math.round(box.width), h: Math.round(box.height), grips: node.querySelectorAll('[data-popout-grip]').length };
  }, title);

const near = (a, b, slack = 3) => Math.abs(a - b) <= slack;
const sameBox = (a, b) => a !== null && b !== null && near(a.left, b.left) && near(a.top, b.top) && near(a.w, b.w) && near(a.h, b.h);

/** + NEW POST, signed out: the small LOG IN FIRST pop-up (a `PopoutWindow` any visitor can open). */
async function openNewPost(page) {
  const key = page.getByRole('button', { name: '+ NEW POST' }).first();
  await key.waitFor({ timeout: 90000 });
  // Right after a load the key is drawn before the page answers presses (hydration): press again until the pop-up shows.
  for (let attempt = 0; attempt < 6 && (await popoutBox(page, 'NEW POST')) === null; attempt += 1) {
    await key.click();
    for (let i = 0; i < 20 && (await popoutBox(page, 'NEW POST')) === null; i += 1) await sleep(150);
  }
  await sleep(300);
  return popoutBox(page, 'NEW POST');
}

/** A filled window's foot against the music bar's top (Luke, 2026-11-20: "fill the whole page ... except the bottom bar"). */
const footAboveBar = (page, id) =>
  page.evaluate((which) => {
    const frame = document.querySelector(`[data-dock-window="${which}"]`);
    if (frame === null) return null;
    const bar = Number.parseFloat(document.documentElement.style.getPropertyValue('--music-top')) || 0;
    const foot = Math.round(frame.getBoundingClientRect().bottom);
    return { foot, barTop: Math.round(window.innerHeight - bar), ok: bar > 0 && foot <= window.innerHeight - bar };
  }, id);

async function pressDrag(page, from, by) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + by.x / 2, from.y + by.y / 2, { steps: 4 });
  await page.mouse.move(from.x + by.x, from.y + by.y, { steps: 4 });
  await page.mouse.up();
  await sleep(200);
}

/**
 * 11. SIZE MEMORY (step 3; Luke, 2026-12-02: "windows remember how they are resized by the user"): a pop-up (`PopoutWindow`)
 * resizes by its corner, drags by its title line, and opens again where and as big as it was left, after a close and after a
 * reload (a guest's memory is in the browser). On a phone it has no grips and fills the width. `--popouts-only` runs just this.
 */
async function popoutMemory(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const first = await openNewPost(page);
  const dialogs = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map((d) => `${d.getAttribute('aria-labelledby') ? document.getElementById(d.getAttribute('aria-labelledby'))?.textContent : '?'}|${d.getAttribute('data-popout-window')}`).join(', '));
  check(first !== null, 'NEW POST opens as a pop-up', `${JSON.stringify(first)}; dialogs: ${dialogs || 'none'}`);
  if (first === null) return context.close();
  check(first.grips === 8, 'it has eight resize grips (four edges, four corners)', String(first.grips));

  await pressDrag(page, { x: first.left + first.w - 1, y: first.top + first.h - 1 }, { x: 120, y: 90 });
  const grown = await popoutBox(page, 'NEW POST');
  check(near(grown.w, first.w + 120) && near(grown.h, first.h + 90), 'the corner grip resizes it by what the pointer moved', `${first.w}x${first.h} -> ${grown.w}x${grown.h}`);
  check(near(grown.left, first.left) && near(grown.top, first.top), 'and its top-left corner stays put', `${first.left},${first.top} -> ${grown.left},${grown.top}`);

  await pressDrag(page, { x: grown.left + 60, y: grown.top + 14 }, { x: -150, y: 60 });
  const moved = await popoutBox(page, 'NEW POST');
  check(near(moved.left, grown.left - 150) && near(moved.top, grown.top + 60) && near(moved.w, grown.w) && near(moved.h, grown.h), 'the title line drags it, the size kept', JSON.stringify(moved));

  await page.keyboard.press('Escape');
  await sleep(300);
  check((await popoutBox(page, 'NEW POST')) === null, 'Esc closes it');
  const again = await openNewPost(page);
  check(sameBox(again, moved), 'opened again, it is where and as big as it was left', `${JSON.stringify(moved)} vs ${JSON.stringify(again)}`);

  await page.keyboard.press('Escape');
  await sleep(1500);
  const stored = await page.evaluate(() => JSON.stringify(window.localStorage).includes('NEW POST'));
  check(stored, 'a guest`s memory is kept in this browser');
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
  const reloaded = await openNewPost(page);
  check(sameBox(reloaded, moved), 'after a reload too', `${JSON.stringify(moved)} vs ${JSON.stringify(reloaded)}`);
  await context.close();

  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phoneContext.addInitScript(seed);
  const phonePage = await phoneContext.newPage();
  await phonePage.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const onPhone = await openNewPost(phonePage);
  const seen = await phonePage.evaluate(() => ({
    view: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    grips: [...document.querySelectorAll('[data-popout-grip]')].filter((grip) => getComputedStyle(grip).display !== 'none').length,
  }));
  // A phone is served the desktop zoomed out (a 1280 viewport, frontend.md) until the phone design: grips only go below sm.
  check(onPhone !== null && (seen.view >= 640 || seen.grips === 0), 'phone 390: it opens, with no grips below sm', JSON.stringify(seen));
  check(seen.scroll <= seen.view, 'phone 390: no sideways scroll with it open', `${seen.scroll} in ${seen.view}`);
  await phoneContext.close();
}

/** The FORUM window as it stands: its box, its size's name, what its parts hold. */
const forumWindowNow = (page) =>
  page.evaluate(() => {
    const frame = document.querySelector('[data-dock-window="forum"]');
    if (frame === null) return null;
    const box = frame.getBoundingClientRect();
    const body = frame.querySelector('[data-forum-window-tier]');
    const preview = frame.querySelector('[data-forum-window-preview]');
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id).filter((id) => id !== '');
    return {
      left: Math.round(box.left),
      top: Math.round(box.top),
      w: Math.round(box.width),
      h: Math.round(box.height),
      tier: body?.getAttribute('data-forum-window-tier') ?? null,
      posts: frame.querySelectorAll('[data-forum-window-post]').length,
      links: frame.querySelectorAll('a[data-forum-window-post]').length,
      newPost: frame.querySelector('[data-forum-window-new-post]') !== null,
      boards: frame.querySelector('[data-forum-window-boards]') !== null,
      parts: [...frame.querySelectorAll('[data-forum-window-part]')].map((part) => part.getAttribute('data-forum-window-part')),
      preview: preview === null ? null : (preview.querySelector('article')?.id ?? ''),
      chosen: frame.querySelector('[data-forum-window-post][aria-pressed="true"]')?.getAttribute('data-forum-window-post') ?? null,
      twice: ids.filter((id, at) => ids.indexOf(id) !== at),
      path: location.pathname,
      hash: location.hash,
      search: location.search,
    };
  });

async function waitForForum(page, test, what, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    const now = await forumWindowNow(page);
    if (test(now)) return now;
    await sleep(250);
  }
  const now = await forumWindowNow(page);
  check(false, what, JSON.stringify(now));
  return now;
}

/**
 * 12. THE FORUM WINDOW (step 4; Luke, 2026-12-02: "have them each open uniquely curated windows suiting to their purpose and
 * contents"): the dock's FORUM key opens a window that shows more as it grows. `--forum-only` runs just this.
 */
async function forumWindow(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  // The mock board ships empty: three posts of its own, in the mock forum's store (drive-desk-search's way).
  await context.addInitScript(() => {
    const now = Date.now();
    const post = (id, title, minutes) => ({
      id, title, body: `Words of ${title}.`, author: { id: 'drive-other', displayName: 'MARMALADE' },
      createdAt: new Date(now - minutes * 60000).toISOString(),
      anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, tags: [], comments: [], origin: 'user',
    });
    window.localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, pins: [], threads: [
      post('dock-one', 'Panel thumbnails', 60), post('dock-two', 'Marmalade sketches', 30), post('dock-three', 'Corridor theory', 10),
    ] }));
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/media`, { waitUntil: 'load', timeout: 120000 });
  let dock = await waitFor(page, (n) => n.words.length >= 7, 'the dock is drawn');
  check(!dock.lit.includes('forum'), 'FORUM unlit with its window shut', dock.lit.join(' '));

  // Small: the newest posts, each a link onto the board; no reader, no NEW POST.
  for (let attempt = 0; attempt < 6 && (await forumWindowNow(page)) === null; attempt += 1) {
    await page.click(tile('FORUM'));
    for (let i = 0; i < 12 && (await forumWindowNow(page)) === null; i += 1) await sleep(250);
  }
  let now = await waitForForum(page, (n) => n !== null && n.posts > 0, 'FORUM opens its window, with posts in it');
  if (now === null) return context.close();
  dock = await dockNow(page);
  check(dock.lit.includes('forum') && now.path === '/media', 'over the page you were on, FORUM lit', `${now.path}; lit ${dock.lit.join(' ')}`);
  check(now.tier === 'small' && now.preview === null && !now.newPost && !now.boards, 'small: the list alone', JSON.stringify(now));
  check(now.links === now.posts && now.parts.includes('NEWEST') && now.posts <= 12, 'small: the newest posts, each a link onto the board', `${now.links}/${now.posts}, ${now.parts.join(' ')}`);

  // Wider: drag its left edge out (it opens against the right side of the screen).
  await pressDrag(page, { x: now.left + 1, y: now.top + Math.round(now.h / 2) }, { x: -320, y: 0 });
  now = await waitForForum(page, (n) => n !== null && n.tier === 'wider', 'pulled wider, it shows more');
  check(now.newPost && now.preview !== null && !now.boards, 'wider: NEW POST and a post read beside the list', JSON.stringify(now));
  check(now.links === 0, 'wider: the posts are presses that read them here', String(now.links));
  const second = await page.evaluate(() => document.querySelectorAll('[data-dock-window="forum"] [data-forum-window-post]')[1]?.getAttribute('data-forum-window-post') ?? null);
  if (second !== null) {
    await page.click(`[data-dock-window="forum"] [data-forum-window-post="${second}"]`);
    now = await waitForForum(page, (n) => n !== null && n.chosen === second, 'a press on a post chooses it');
    check(now.preview === `forum-window-thread-${second}`, 'the chosen post is read beside the list, wearing the window\'s own ids', `${now.preview} for ${second}`);
  } else check(false, 'two posts to choose between', String(now.posts));

  // Filled: the boards and the sorts.
  await page.click('[data-dock-window="forum"] [data-window-maximise]');
  now = await waitForForum(page, (n) => n !== null && n.tier === 'big', 'filled, it is nearly the whole forum');
  check(now.boards && now.newPost && now.preview !== null, 'big: the boards and sorts, the list, the reader', JSON.stringify(now));
  const forumFoot = await footAboveBar(page, 'forum');
  check(forumFoot?.ok === true, 'filled: its foot stays above the music bar', JSON.stringify(forumFoot));
  await page.click('[data-forum-window-boards] button:has-text("ACTIVITY")');
  now = await waitForForum(page, (n) => n !== null && n.parts.includes('ACTIVITY'), 'ACTIVITY lists the activity board');
  await page.click('[data-forum-window-boards] button:has-text("FEED")');
  await waitForForum(page, (n) => n !== null && n.parts.includes('FEED'), 'FEED again');

  // Over the board page with a post open in it: no page id twice.
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(page, (n) => n.words.length >= 7, 'on the board');
  for (let attempt = 0; attempt < 6 && (await forumWindowNow(page)) === null; attempt += 1) {
    await page.click(tile('FORUM'));
    for (let i = 0; i < 12 && (await forumWindowNow(page)) === null; i += 1) await sleep(250);
  }
  now = await waitForForum(page, (n) => n !== null && n.tier !== null, 'opened over the board');
  if (now !== null && now.tier === 'small') await page.click('[data-dock-window="forum"] [data-window-maximise]');
  now = await waitForForum(page, (n) => n !== null && n.preview !== null && n.preview !== '', 'a post read in it, over the board');
  check(now !== null && now.twice.length === 0, 'no page id twice: the window\'s copy wears its own', JSON.stringify(now?.twice ?? null));

  // OPEN IN OS: onto the post on the board, which stands open there; the window shuts. Once with the board already up (the
  // board hears the link press), once from another page (the board reads the address as it opens).
  const openOnBoard = async (reading, what) => {
    await page.click('[data-forum-window-open-in-os]');
    await waitForForum(page, (n) => n === null, 'OPEN IN OS shuts the window');
    let where = null;
    for (let i = 0; i < 40; i += 1) {
      where = await page.evaluate((id) => ({
        path: location.pathname,
        open: document.querySelector(`#${CSS.escape(id)} details`)?.open ?? null,
        hidden: document.documentElement.getAttribute('data-site-hidden'),
      }), reading);
      if (where.path === '/forum' && where.open === true) break;
      await sleep(250);
    }
    check(where.path === '/forum' && where.open === true && where.hidden === null, what, `${reading}: ${JSON.stringify(where)}`);
  };
  await openOnBoard(now?.preview?.replace('forum-window-', '') ?? '', 'OPEN IN OS over the board: the post it was reading opens on the board, in the site window');
  dock = await dockNow(page);
  check(!dock.lit.includes('forum'), 'FORUM unlit again', dock.lit.join(' '));
  await page.goto(`${BASE}/media`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(page, (n) => n.words.length >= 7, 'back on MEDIA');
  for (let attempt = 0; attempt < 6 && (await forumWindowNow(page)) === null; attempt += 1) {
    await page.click(tile('FORUM'));
    for (let i = 0; i < 12 && (await forumWindowNow(page)) === null; i += 1) await sleep(250);
  }
  now = await waitForForum(page, (n) => n !== null && n.tier !== null, 'opened over MEDIA');
  if (now !== null && now.tier === 'small') await page.click('[data-dock-window="forum"] [data-window-maximise]');
  await page.click('[data-dock-window="forum"] [data-forum-window-post="dock-one"]');
  now = await waitForForum(page, (n) => n !== null && n.chosen === 'dock-one', 'the oldest post chosen, over MEDIA');
  await openOnBoard('thread-dock-one', 'OPEN IN OS from MEDIA: the board opens onto the post it was reading');

  // Opened by its address on another page: OPEN IN OS still lands on the post (the window spending `?forum=1` as it shuts
  // must not undo the link's move; step 4 review point 1).
  await page.goto(`${BASE}/media?forum=1`, { waitUntil: 'load', timeout: 120000 });
  now = await waitForForum(page, (n) => n !== null && n.tier !== null, '?forum=1 opens it over MEDIA');
  if (now !== null && now.tier === 'small') await page.click('[data-dock-window="forum"] [data-window-maximise]');
  await page.click('[data-dock-window="forum"] [data-forum-window-post="dock-two"]');
  now = await waitForForum(page, (n) => n !== null && n.chosen === 'dock-two', 'a post chosen, opened by ?forum=1');
  await openOnBoard('thread-dock-two', 'OPEN IN OS after ?forum=1 opened it: the board opens onto the post, the address move kept');

  // The same over the board itself (the coordinator, step 5: the case step 4 left unchecked): opened by `/forum?forum=1`,
  // OPEN IN OS opens the post on the board, `?forum=1` is gone and the window stays shut.
  await page.goto(`${BASE}/forum?forum=1`, { waitUntil: 'load', timeout: 120000 });
  now = await waitForForum(page, (n) => n !== null && n.tier !== null, '?forum=1 opens it over the board');
  if (now !== null && now.tier === 'small') await page.click('[data-dock-window="forum"] [data-window-maximise]');
  await page.click('[data-dock-window="forum"] [data-forum-window-post="dock-one"]');
  now = await waitForForum(page, (n) => n !== null && n.chosen === 'dock-one', 'a post chosen, opened by /forum?forum=1');
  await openOnBoard('thread-dock-one', 'OPEN IN OS after /forum?forum=1 opened it: the board opens onto the post');
  let spent = null;
  for (let i = 0; i < 40; i += 1) {
    spent = await page.evaluate(() => ({ search: location.search, open: document.querySelector('[data-dock-window="forum"]') !== null }));
    if (!/forum=1/.test(spent.search)) break;
    await sleep(250);
  }
  await sleep(1000);
  spent = await page.evaluate(() => ({ search: location.search, open: document.querySelector('[data-dock-window="forum"]') !== null }));
  check(!/forum=1/.test(spent.search) && !spent.open, 'and ?forum=1 is gone, the window stays shut', JSON.stringify(spent));

  // The address opens it; shutting it spends the address and keeps the rest.
  await page.goto(`${BASE}/forum?sort=new&forum=1`, { waitUntil: 'load', timeout: 120000 });
  now = await waitForForum(page, (n) => n !== null, '?forum=1 opens it');
  await page.click(tile('FORUM'));
  now = await waitForForum(page, (n) => n === null, 'FORUM again shuts it');
  // The window spends its address as it shuts: a router move, slower on a first compile, so waited for (up to 10 s).
  let left = '';
  for (let i = 0; i < 40; i += 1) {
    left = await page.evaluate(() => location.search);
    if (left === '?sort=new') break;
    await sleep(250);
  }
  check(left === '?sort=new', 'shut, the address is spent and the board\'s own part kept', left);
  await context.close();

  // Signed in (a mock account): the board's own NEW POST form and the window's open at once share no page id (step 4
  // review point 3: the form's title, words, filing and picture ids wear the window's prefix inside it).
  const signed = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await signed.addInitScript(seed);
  await signed.addInitScript(() => {
    const at = new Date().toISOString();
    localStorage.setItem(
      'debaser.auth.mock.v1',
      JSON.stringify({ users: [{ id: 'drive-dock-a', email: 'drive-dock-a@debaser.site', displayName: 'DRIVE DOCK', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-dock-a' }),
    );
  });
  const me = await signed.newPage();
  await me.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  const boardKey = me.locator('button:has-text("+ NEW POST"):not([data-forum-window-new-post])').first();
  await boardKey.waitFor({ timeout: 90000 });
  // A signed-in account's first visit shows the PRIVACY first look over the board: shut it (other drives' way).
  const privacy = me.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  for (let i = 0; i < 20 && (await privacy.count()) === 0; i += 1) await sleep(250);
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
  // The window's form first: the board's NEW POST is a pop-up whose backdrop covers the dock, so FORUM can't be pressed
  // after it. Then the board's key, pressed through the page (the big window stands over it), as a keyboard would.
  for (let attempt = 0; attempt < 6 && (await forumWindowNow(me)) === null; attempt += 1) {
    await me.click(tile('FORUM'));
    for (let i = 0; i < 12 && (await forumWindowNow(me)) === null; i += 1) await sleep(250);
  }
  now = await waitForForum(me, (n) => n !== null && n.tier !== null, 'opened, signed in');
  if (now !== null && now.tier === 'small') await me.click('[data-dock-window="forum"] [data-window-maximise]');
  await me.locator('[data-forum-window-new-post]').click();
  for (let i = 0; i < 20 && (await me.locator('#forum-window-new-post-title').count()) === 0; i += 1) await sleep(250);
  for (let attempt = 0; attempt < 6 && (await me.locator('#new-post-title').count()) === 0; attempt += 1) {
    await boardKey.evaluate((key) => key.click());
    for (let i = 0; i < 12 && (await me.locator('#new-post-title').count()) === 0; i += 1) await sleep(250);
  }
  const forms = await me.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id).filter((id) => id !== '');
    return {
      board: document.querySelector('#new-post-title') !== null,
      window: document.querySelector('#forum-window-new-post-title') !== null,
      twice: ids.filter((id, at) => ids.indexOf(id) !== at),
    };
  });
  check(forms.board && forms.window && forms.twice.length === 0, 'both NEW POST forms open, signed in: no page id twice', JSON.stringify(forms));
  await signed.close();
}

/** The MEDIA window as it stands: its box, its size's name, what its parts hold. */
const mediaWindowNow = (page) =>
  page.evaluate(() => {
    const frame = document.querySelector('[data-dock-window="media-medium"]');
    if (frame === null) return null;
    const box = frame.getBoundingClientRect();
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id).filter((id) => id !== '');
    return {
      left: Math.round(box.left),
      w: Math.round(box.width),
      cards: frame.querySelectorAll('[data-media-card]').length,
      heading: frame.querySelector('[data-media-window-heading]')?.textContent ?? '',
      twice: ids.filter((id, at) => ids.indexOf(id) !== at),
      path: location.pathname,
      search: location.search,
    };
  });

async function waitForMedia(page, test, what, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    const now = await mediaWindowNow(page);
    if (test(now)) return now;
    await sleep(250);
  }
  const now = await mediaWindowNow(page);
  check(false, what, JSON.stringify(now));
  return now;
}

/**
 * 13. THE MEDIA WINDOW (step 5; Luke, 2026-12-02: "add a few more like media, forum, account, etc and have them each open
 * uniquely curated windows suiting to their purpose and contents"). `--media-only` runs just this.
 */
async function mediaWindow(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(page, (n) => n.words.length >= 7, 'the dock is up');
  const openIt = async () => {
    for (let attempt = 0; attempt < 6 && (await mediaWindowNow(page)) === null; attempt += 1) {
      await page.click(tile('MEDIA'));
      for (let i = 0; i < 12 && (await mediaWindowNow(page)) === null; i += 1) await sleep(250);
    }
  };
  let dock = await dockNow(page);
  check(!dock.lit.includes('media'), 'MEDIA unlit on the board (its window is shut)', dock.lit.join(' '));
  await openIt();
  let now = await waitForMedia(page, (n) => n !== null && n.cards > 0, 'MEDIA opens its window, with cards');
  dock = await dockNow(page);
  check(now !== null && now.path === '/forum' && dock.lit.includes('media'), 'over the page you were on, MEDIA lit', `${now?.path}; lit ${dock.lit.join(' ')}`);

  // Filled: its foot above the bar, and a search run in the window.
  await page.click('[data-dock-window="media-medium"] [data-window-maximise]');
  await sleep(400);
  const mediaFoot = await footAboveBar(page, 'media-medium');
  check(mediaFoot?.ok === true, 'filled: its foot stays above the music bar', JSON.stringify(mediaFoot));
  await page.fill('[data-dock-window="media-medium"] [data-media-window-search] input', 'podcast');
  await page.click('[data-dock-window="media-medium"] [data-media-window-search] button[type="submit"]');
  now = await waitForMedia(page, (n) => n !== null && n.heading.includes('PODCAST') && n.cards > 0, 'filled: the search runs in the window');
  check(now !== null && now.path === '/forum' && now.cards > 0, 'filled: found in the window, the page left where it was', JSON.stringify(now));
  check(now !== null && now.twice.length === 0, 'no page id twice with it open', JSON.stringify(now?.twice ?? null));

  // Ctrl-pressed, OPEN IN OS opens a new tab: this page and the window stay as they are (step 5 review point 4).
  const tabs = page.context().pages().length;
  await page.click('[data-media-window-open-in-os]', { modifiers: ['Control'] });
  await sleep(1200);
  for (const extra of page.context().pages().slice(tabs)) await extra.close().catch(() => undefined);
  now = await mediaWindowNow(page);
  check(now !== null && now.path === '/forum', 'Ctrl + OPEN IN OS: a new tab, the window still open over the page you were on', JSON.stringify(now));

  // OPEN IN OS: MEDIA's page in the site window, onto the same search; the window shuts.
  await page.click('[data-media-window-open-in-os]');
  now = await waitForMedia(page, (n) => n === null, 'OPEN IN OS shuts the window');
  let where = null;
  for (let i = 0; i < 40; i += 1) {
    where = await page.evaluate(() => ({ path: location.pathname, search: location.search, hidden: document.documentElement.getAttribute('data-site-hidden') }));
    if (where.path === '/media') break;
    await sleep(250);
  }
  check(where.path === '/media' && /podcast/i.test(decodeURIComponent(where.search)) && where.hidden === null, 'OPEN IN OS: the MEDIA page, with the search it ran, in the site window', JSON.stringify(where));
  dock = await dockNow(page);
  check(!dock.lit.includes('media'), 'on the MEDIA page with the window shut, MEDIA unlit (it lights for its window)', dock.lit.join(' '));

  // Over the MEDIA page itself: no page id twice.
  await openIt();
  now = await waitForMedia(page, (n) => n !== null && n.cards > 0, 'opened over the MEDIA page');
  check(now !== null && now.twice.length === 0, 'over the MEDIA page: no page id twice', JSON.stringify(now?.twice ?? null));

  // OPEN IN OS on the MEDIA page itself (the coordinator, step 5): the key names the page already up; the window shuts and
  // the page stays, in the site window. Then opened by `/media?mediawin=1`: the same, with `?mediawin=1` gone for good.
  const mediaStays = async (what) => {
    await page.click('[data-media-window-open-in-os]');
    now = await waitForMedia(page, (n) => n === null, 'OPEN IN OS on MEDIA shuts the window');
    let here = null;
    for (let i = 0; i < 40; i += 1) {
      here = await page.evaluate(() => ({ path: location.pathname, search: location.search, hidden: document.documentElement.getAttribute('data-site-hidden') }));
      if (here.path === '/media' && !/mediawin/.test(here.search)) break;
      await sleep(250);
    }
    await sleep(1000);
    const open = (await mediaWindowNow(page)) !== null;
    check(here.path === '/media' && !/mediawin/.test(here.search) && here.hidden === null && !open, what, JSON.stringify({ ...here, open }));
  };
  await mediaStays('OPEN IN OS on the MEDIA page itself: the window shuts, the page stays, in the site window');
  await page.goto(`${BASE}/media?mediawin=1`, { waitUntil: 'load', timeout: 120000 });
  now = await waitForMedia(page, (n) => n !== null, '/media?mediawin=1 opens it');
  await mediaStays('OPEN IN OS after /media?mediawin=1 opened it: the page, ?mediawin=1 gone, the window stays shut');

  // The address opens it; shutting it spends only its own part.
  await page.goto(`${BASE}/forum?sort=new&mediawin=1`, { waitUntil: 'load', timeout: 120000 });
  now = await waitForMedia(page, (n) => n !== null, '?mediawin=1 opens it');
  await page.click(tile('MEDIA'));
  now = await waitForMedia(page, (n) => n === null, 'MEDIA again shuts it');
  // The window spends its address as it shuts: a router move, slower on a first compile, so waited for (up to 10 s).
  let left = '';
  for (let i = 0; i < 40; i += 1) {
    left = await page.evaluate(() => location.search);
    if (left === '?sort=new') break;
    await sleep(250);
  }
  check(left === '?sort=new', 'shut, its address is spent and the board\'s own part kept', left);
  await page.screenshot({ path: join(SHOTS, 'media-window-after.png') });
  await context.close();
}

/** The ACCOUNT window as it stands: its box, its size, who it is for, and any of the account page's own parts in it. */
const accountWindowNow = (page) =>
  page.evaluate(() => {
    const frame = document.querySelector('[data-dock-window="account-window"]');
    if (frame === null) return null;
    const box = frame.getBoundingClientRect();
    const text = frame.innerText;
    return {
      left: Math.round(box.left),
      top: Math.round(box.top),
      w: Math.round(box.width),
      h: Math.round(box.height),
      tier: frame.querySelector('[data-account-window-tier]')?.getAttribute('data-account-window-tier') ?? null,
      who: frame.querySelector('[data-account-window-who]')?.getAttribute('data-account-window-who') ?? null,
      parts: [...frame.querySelectorAll('[data-account-window-part]')].map((part) => part.getAttribute('data-account-window-part')),
      card: frame.querySelector('[data-account-window-card]')?.getAttribute('data-account-window-card') ?? null,
      signOut: frame.querySelector('[data-account-window-sign-out]') !== null,
      logIn: frame.querySelector('[data-account-window-log-in]') !== null,
      reset: frame.querySelector('[data-account-window-reset]') !== null,
      page: frame.querySelector('[data-account-window-column="page"]') !== null,
      text,
      path: location.pathname,
      search: location.search,
    };
  });

async function waitForAccount(page, test, what, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    const now = await accountWindowNow(page);
    if (test(now)) return now;
    await sleep(250);
  }
  const now = await accountWindowNow(page);
  check(false, what, JSON.stringify(now && { ...now, text: now.text.slice(0, 200) }));
  return now;
}

/**
 * The account page's own parts (the coordinator, 2026-12-04: "password, the Google link, delete account and the lost-account
 * window stay on /account, reached by OPEN IN OS, never in the floating window"), looked for in `scope` (the window, or the
 * whole page over a page that holds none of them): by their marks and by the words on their keys.
 */
const pageOnlyParts = (page, scope) =>
  page.evaluate((where) => {
    const root = where === 'window' ? document.querySelector('[data-dock-window="account-window"]') : document.body;
    if (root === null) return ['no window'];
    const found = [];
    if (root.querySelector('input[type="password"]') !== null) found.push('a password field');
    if (/PASSWORD/.test(root.innerText)) found.push('PASSWORD');
    if (root.querySelector('[data-account-google]') !== null || /LINK GOOGLE|UNLINK GOOGLE/.test(root.innerText)) found.push('the Google link');
    if (root.querySelector('#danger-zone') !== null || /DELETE ACCOUNT|CLEAR LOCAL ACCOUNTS|DANGER ZONE/.test(root.innerText)) found.push('the danger zone');
    if (root.querySelector('[data-lost-account]') !== null || /GET IT BACK|OLD ACCOUNT IS WAITING/.test(root.innerText)) found.push('the lost account');
    return found;
  }, scope);

async function openAccount(page) {
  for (let attempt = 0; attempt < 6 && (await accountWindowNow(page)) === null; attempt += 1) {
    await page.click(tile('ACCOUNT'));
    for (let i = 0; i < 12 && (await accountWindowNow(page)) === null; i += 1) await sleep(250);
  }
}

/** Small, then pulled wider by its left edge, then filled: `at(tier, now)` runs at each. */
async function accountSizes(page, at) {
  let now = await waitForAccount(page, (n) => n !== null && n.tier === 'small' && n.who !== null, 'small on its first opening');
  if (now === null) return null;
  await at('small', now);
  await pressDrag(page, { x: now.left + 1, y: now.top + Math.round(now.h / 2) }, { x: -320, y: 0 });
  now = await waitForAccount(page, (n) => n !== null && n.tier === 'wider', 'pulled wider, it shows more');
  if (now !== null) await at('wider', now);
  await page.click('[data-dock-window="account-window"] [data-window-maximise]');
  now = await waitForAccount(page, (n) => n !== null && n.tier === 'big', 'filled, it is nearly the whole account page');
  if (now !== null) await at('big', now);
  return now;
}

/**
 * 14. THE ACCOUNT WINDOW (step 6; Luke, 2026-12-02: "have them each open uniquely curated windows suiting to their purpose and
 * contents"): the dock's ACCOUNT key opens a window that shows more as it grows; the keys that change how you get in or end
 * the account stay on the page at every size; SIGN OUT in it leaves nothing of the account. `--account-only` runs just this.
 */
async function accountWindow(browser) {
  // A guest: one card that goes to the page, at every size.
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  let dock = await waitFor(page, (n) => n.words.length >= 7, 'the dock is up');
  check(!dock.lit.includes('account'), 'ACCOUNT unlit with its window shut', dock.lit.join(' '));
  await openAccount(page);
  let now = await waitForAccount(page, (n) => n !== null && n.who === 'guest', 'ACCOUNT opens its window, a guest\'s');
  if (now === null) return context.close();
  dock = await dockNow(page);
  check(dock.lit.includes('account') && now.path === '/forum', 'over the page you were on, ACCOUNT lit', `${now.path}; lit ${dock.lit.join(' ')}`);
  await accountSizes(page, async (tier, n) => {
    check(n.who === 'guest' && n.logIn && n.card === null && !n.signOut && !n.parts.includes('NOTIFICATIONS'), `a guest, ${tier}: the LOG IN card, nothing of an account`, JSON.stringify(n.parts));
    const gives = await page.locator('[data-dock-window="account-window"] [data-account-window-give]').count();
    check(gives === 5, `a guest, ${tier}: what an account gives, five parts`, String(gives));
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, `account-window-guest-${tier}.png`) });
    const found = await pageOnlyParts(page, 'window');
    check(found.length === 0, `a guest, ${tier}: no password field, Google link, danger zone or lost account in the window`, found.join(', '));
  });
  const guestFoot = await footAboveBar(page, 'account-window');
  check(guestFoot?.ok === true, 'filled: its foot stays above the music bar', JSON.stringify(guestFoot));

  // OPEN IN OS: the account page, in the site window; the window shuts and stays shut.
  await page.click('[data-account-window-open-in-os]');
  now = await waitForAccount(page, (n) => n === null, 'OPEN IN OS shuts the window');
  let here = null;
  for (let i = 0; i < 40; i += 1) {
    here = await page.evaluate(() => ({ path: location.pathname, search: location.search, hidden: document.documentElement.getAttribute('data-site-hidden') }));
    if (here.path === '/account') break;
    await sleep(250);
  }
  await sleep(1000);
  check(here.path === '/account' && here.hidden === null && (await accountWindowNow(page)) === null, 'OPEN IN OS: the account page in the site window, the window shut', JSON.stringify(here));

  // The address opens it; ACCOUNT shuts it and spends only its own part.
  await page.goto(`${BASE}/forum?sort=new&accountwin=1`, { waitUntil: 'load', timeout: 120000 });
  now = await waitForAccount(page, (n) => n !== null, '?accountwin=1 opens it');
  await page.click(tile('ACCOUNT'));
  now = await waitForAccount(page, (n) => n === null, 'ACCOUNT again shuts it');
  let left = '';
  for (let i = 0; i < 40; i += 1) {
    left = await page.evaluate(() => location.search);
    if (left === '?sort=new') break;
    await sleep(250);
  }
  check(left === '?sort=new', 'shut, its address is spent and the board\'s own part kept', left);
  await context.close();

  // Signed in (a mock account): the card, notifications, SIGN OUT; wider: the switches; filled: the page's parts. Then SIGN OUT.
  const signed = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await signed.addInitScript(seed);
  await signed.addInitScript(() => {
    if (sessionStorage.getItem('dock-account-seeded') !== null) return;
    sessionStorage.setItem('dock-account-seeded', '1');
    const at = new Date().toISOString();
    localStorage.setItem(
      'debaser.auth.mock.v1',
      JSON.stringify({ users: [{ id: 'drive-dock-a', email: 'drive-dock-a@debaser.site', displayName: 'DRIVE DOCK', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-dock-a' }),
    );
  });
  const me = await signed.newPage();
  await me.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(me, (n) => n.words.length >= 7, 'the dock is up, signed in');
  const privacy = me.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  for (let i = 0; i < 20 && (await privacy.count()) === 0; i += 1) await sleep(250);
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
  await openAccount(me);
  now = await waitForAccount(me, (n) => n !== null && n.who === 'account', 'ACCOUNT opens its window, signed in');
  if (now === null) return signed.close();
  await accountSizes(me, async (tier, n) => {
    check(n.card === 'drive-dock-a' && /DRIVE DOCK/.test(n.text) && n.parts.includes('NOTIFICATIONS') && n.signOut, `signed in, ${tier}: your card, NOTIFICATIONS and SIGN OUT`, JSON.stringify(n.parts));
    if (tier === 'small') check(!n.reset && !n.parts.includes('THEME') && !n.page, 'small: no switches, no page parts', JSON.stringify(n.parts));
    if (tier !== 'small') check(n.reset && n.parts.includes('CONSTITUTION') && n.parts.includes('THEME'), `${tier}: the constitution and theme switches and RESET LAYOUT`, JSON.stringify(n.parts));
    if (tier === 'wider') check(!n.page, 'wider: not the page parts yet', JSON.stringify(n.parts));
    if (tier === 'big')
      check(n.page && ['PUBLIC PROFILE', 'ACCOUNT DETAILS', 'PRIVACY'].every((part) => n.parts.includes(part)) && /drive-dock-a@debaser\.site/.test(n.text), 'big: your profile\'s keys, the details, your activity, PRIVACY', JSON.stringify(n.parts));
    const found = await pageOnlyParts(me, 'window');
    check(found.length === 0, `signed in, ${tier}: no password field, Google link, danger zone or lost account in the window`, found.join(', '));
  });
  const signedFoot = await footAboveBar(me, 'account-window');
  check(signedFoot?.ok === true, 'signed in, filled: its foot stays above the music bar', JSON.stringify(signedFoot));

  // Nor one press away: EDIT PROFILE opens the profile editor, and nothing on the page then is one of the four (over the board,
  // which holds none of them).
  await me.click('[data-account-window-edit-profile]');
  for (let i = 0; i < 40 && (await me.locator('[role="dialog"]').count()) === 0; i += 1) await sleep(250);
  const opened = await me.locator('[role="dialog"]').count();
  const reached = await pageOnlyParts(me, 'page');
  check(opened > 0 && reached.length === 0, 'EDIT PROFILE from the window: the editor opens, and none of the four is on the page', `${opened} dialog(s); ${reached.join(', ')}`);
  // The window changing size under the editor (the screen narrower, so it is no longer big) leaves the editor, and what is
  // typed in it, where it was: it belongs to the window's account half, not to the big column.
  const field = me.locator('[role="dialog"] textarea:visible, [role="dialog"] input[type="text"]:visible').first();
  const hadField = (await field.count()) > 0;
  const before = hadField ? await field.inputValue() : '';
  if (hadField) await field.fill(`${before} KEPT`);
  await me.setViewportSize({ width: 800, height: 900 });
  let shrunk = null;
  for (let i = 0; i < 20; i += 1) {
    shrunk = await accountWindowNow(me);
    if (shrunk !== null && shrunk.tier !== 'big') break;
    await sleep(250);
  }
  await sleep(500);
  const kept = await me.locator('[role="dialog"]').count();
  const typed = kept > 0 && hadField ? await field.inputValue().catch(() => '') : '';
  check(shrunk !== null && shrunk.tier !== 'big' && kept > 0 && hadField && typed === `${before} KEPT`, 'EDIT PROFILE: the editor stays open, with what was typed in it, when the window drops below big', `${shrunk?.tier} :: ${kept} dialog(s) :: field ${hadField} :: ${JSON.stringify(typed.slice(-12))}`);
  if (hadField && kept > 0) await field.fill(before).catch(() => undefined);
  await me.setViewportSize({ width: 1366, height: 900 });
  await sleep(500);
  await me.keyboard.press('Escape');
  for (let i = 0; i < 20 && (await me.locator('[role="dialog"]').count()) > 0; i += 1) await sleep(250);
  const editorClose = me.locator('[role="dialog"]').getByRole('button', { name: /^Close/ });
  if ((await editorClose.count()) > 0) await editorClose.first().click().catch(() => undefined);
  for (let i = 0; i < 20 && (await me.locator('[role="dialog"]').count()) > 0; i += 1) await sleep(250);

  // SIGN OUT in the window: signed out, and the window shows the guest's card with nothing of the account left in it.
  await me.click('[data-account-window-sign-out]');
  now = await waitForAccount(me, (n) => n !== null && n.who === 'guest', 'SIGN OUT: the window turns to the guest\'s card');
  const session = await me.evaluate(() => JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{}').sessionUserId ?? null);
  check(session === null, 'SIGN OUT signed the account out', String(session));
  if (now !== null) {
    const leftOver = ['DRIVE DOCK', 'drive-dock-a@', '[ SIGN OUT ]', 'PUBLIC PROFILE', 'ACCOUNT DETAILS', 'PRIVACY'].filter((word) => now.text.includes(word));
    check(now.logIn && now.card === null && !now.signOut && !now.parts.includes('NOTIFICATIONS') && leftOver.length === 0, 'signed out: the LOG IN card, nothing of the old account in the window', `${leftOver.join(', ')} :: ${JSON.stringify(now.parts)}`);
    const found = await pageOnlyParts(me, 'window');
    check(found.length === 0, 'signed out: no page-only part either', found.join(', '));
  }
  // Shut and opened again, still nobody's.
  await me.click(tile('ACCOUNT'));
  await waitForAccount(me, (n) => n === null, 'ACCOUNT shuts it');
  await openAccount(me);
  now = await waitForAccount(me, (n) => n !== null && n.who === 'guest', 'opened again: the guest\'s card');
  check(now !== null && !/DRIVE DOCK|drive-dock-a@/.test(now.text), 'opened again after SIGN OUT: nothing of the old account', now?.text.slice(0, 120));
  await signed.close();
}

/** The bar now: its title line, the transport's state word, and whether MEDIA's window says nothing is on. */
const barNow = (page) =>
  page.evaluate(() => {
    const cycle = document.querySelector('button[title="Paused"], button[title="Playing"], button[title="Looping"]');
    const text = document.body.textContent ?? '';
    return {
      empty: text.includes('NOTHING PLAYING'),
      song: text.includes('DRIVE DOCK SONG'),
      noShelf: text.includes('NO TRACKS ON THE SHELF'),
      reading: text.includes('READING THE SHELF'),
      state: cycle?.getAttribute('title') ?? null,
      cycleShows: cycle !== null && cycle.getBoundingClientRect().width > 0,
      settings: window.localStorage.getItem('debaser.audio.player.v1'),
    };
  });

async function waitForBar(page, test, what, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    const now = await barNow(page);
    if (test(now)) return now;
    await sleep(250);
  }
  const now = await barNow(page);
  check(false, what, JSON.stringify(now));
  return null;
}

/**
 * Each scroll column of a window, scrolled to its foot: where its last line ends against the dock's top, what is drawn just
 * above that line where the dock stands, and the empty strip under it (R1205-16).
 */
const columnsAtFoot = (page, id) =>
  page.evaluate((which) => {
    const frame = document.querySelector(`[data-dock-window="${which}"]`);
    const dock = document.querySelector('[data-dock]');
    if (frame === null || dock === null) return null;
    const plate = (dock.querySelector('.dock-plate') ?? dock).getBoundingClientRect();
    const root = getComputedStyle(document.documentElement);
    const scrollers = [...frame.querySelectorAll('*')].filter((element) => {
      const style = getComputedStyle(element);
      return (style.overflowY === 'auto' || style.overflowY === 'scroll') && element.clientHeight > 40 && !element.closest('[role="dialog"]');
    });
    // The innermost: the window's own body holds the columns and doesn't scroll itself.
    const columns = scrollers.filter((element) => !scrollers.some((other) => other !== element && element.contains(other)));
    return {
      dockTop: Math.round(plate.top),
      dockLeft: Math.round(plate.left),
      dockRight: Math.round(plate.right),
      gapWanted: Math.max(0, (parseFloat(root.getPropertyValue('--stream-box')) || 0) - (parseFloat(root.getPropertyValue('--music-top')) || 0)),
      columns: columns.map((column) => {
        column.scrollTop = column.scrollHeight;
        const box = column.getBoundingClientRect();
        let last = -Infinity;
        for (const inner of column.querySelectorAll('*')) {
          const rect = inner.getBoundingClientRect();
          if (rect.height > 0 && rect.width > 0 && getComputedStyle(inner).visibility !== 'hidden') last = Math.max(last, rect.bottom);
        }
        const x = Math.max(box.left + 4, Math.min(box.right - 4, (plate.left + plate.right) / 2));
        const over = x > plate.left && x < plate.right;
        const hit = over && Number.isFinite(last) ? document.elementFromPoint(x, last - 3) : null;
        return {
          name: [...column.attributes].map((a) => a.name).find((n) => n.startsWith('data-') && n !== 'data-surface') ?? column.className.slice(0, 40),
          scrolls: column.scrollHeight > column.clientHeight + 1,
          scrollHeight: column.scrollHeight,
          left: Math.round(box.left),
          right: Math.round(box.right),
          last: Math.round(last),
          over,
          hitWindow: hit === null ? null : frame.contains(hit) && dock.contains(hit) === false,
          strip: Math.round(parseFloat(getComputedStyle(column, '::after').height) || 0),
        };
      }),
    };
  }, id);

/**
 * 16. THE DOCK GAP (R1205-16; Luke, 2026-12-05: "Dock-high gap at foot (Recommended)": "The window's scroll gets an empty strip
 * the height of the dock at the bottom, so you can scroll the last lines up clear of it. The dock stays where you put it.").
 * FORUM, MEDIA and ACCOUNT filled, one at a time, each scroll column at its foot: the last line ends above the dock's top and
 * the window, not the dock, is what shows there; the strip is the dock's height above the bar; back at its own size there is
 * no strip (its scroll as long as before it was filled). A picture of the filled ACCOUNT window's foot. `--gap-only`.
 */
async function dockGap(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  await context.addInitScript(() => {
    if (sessionStorage.getItem('dock-gap-seeded') !== null) return;
    sessionStorage.setItem('dock-gap-seeded', '1');
    const at = new Date().toISOString();
    localStorage.setItem(
      'debaser.auth.mock.v1',
      JSON.stringify({ users: [{ id: 'drive-dock-a', email: 'drive-dock-a@debaser.site', displayName: 'DRIVE DOCK', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-dock-a' }),
    );
    // Enough posts for the list to scroll, and a long one to read beside it.
    const now = Date.now();
    const post = (id, title, minutes, body) => ({
      id, title, body, author: { id: 'drive-other', displayName: 'MARMALADE' },
      createdAt: new Date(now - minutes * 60000).toISOString(),
      anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, tags: [], comments: [], origin: 'user',
    });
    const long = Array.from({ length: 60 }, (_, i) => `Line ${i + 1} of the long post, said plainly.`).join('\n\n');
    const threads = [post('gap-long', 'The long post', 1, long)];
    for (let i = 0; i < 40; i += 1) threads.push(post(`gap-${i}`, `Post number ${i + 1}`, 10 + i, `Words of post ${i + 1}.`));
    localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, pins: [], threads }));
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error.message).slice(0, 160)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(page, (n) => n.words.length >= 7, 'the dock is up, signed in');
  const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  for (let i = 0; i < 20 && (await privacy.count()) === 0; i += 1) await sleep(250);
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);

  const windows = [
    { word: 'FORUM', id: 'forum' },
    { word: 'MEDIA', id: 'media-medium' },
    { word: 'ACCOUNT', id: 'account-window' },
  ];
  for (const { word, id } of windows) {
    const there = () => page.locator(`[data-dock-window="${id}"]`).count();
    for (let attempt = 0; attempt < 6 && (await there()) === 0; attempt += 1) {
      await page.click(tile(word));
      for (let i = 0; i < 12 && (await there()) === 0; i += 1) await sleep(250);
    }
    if ((await there()) === 0) {
      check(false, `${word} opens its window`);
      continue;
    }
    await sleep(2500);
    const own = await columnsAtFoot(page, id);
    await page.click(`[data-dock-window="${id}"] [data-window-maximise]`);
    await sleep(2500);
    // The forum's long post, chosen, so the reader beside the list scrolls too.
    if (id === 'forum') {
      await page.click('[data-dock-window="forum"] [data-forum-window-post="gap-long"]').catch(() => undefined);
      await sleep(1500);
    }
    const filled = await columnsAtFoot(page, id);
    if (filled === null) {
      check(false, `${word} filled: measured`, 'no window or no dock');
      continue;
    }
    const scrolling = filled.columns.filter((column) => column.scrolls);
    check(scrolling.length > 0 && scrolling.some((column) => column.over), `${word} filled: a column scrolls where the dock stands (the check means something)`, JSON.stringify(filled.columns));
    for (const column of filled.columns) {
      check(column.last <= filled.dockTop, `${word} filled, ${column.name} at its foot: the last line ends above the dock's top`, `last ${column.last}, dock top ${filled.dockTop}`);
      if (column.over && column.scrolls) check(column.hitWindow === true, `${word} filled, ${column.name}: the window shows just above that line, not the dock`, String(column.hitWindow));
      check(Math.abs(column.strip - filled.gapWanted) <= 1, `${word} filled, ${column.name}: the strip is the dock's height above the bar`, `${column.strip} for ${filled.gapWanted}`);
    }
    if (id === 'account-window') await page.screenshot({ path: join(SHOTS, 'dock-gap-account-foot.png'), clip: { x: 0, y: 900 - 320, width: 1366, height: 320 } });
    await page.click(`[data-dock-window="${id}"] [data-window-maximise]`);
    await sleep(2000);
    const back = await columnsAtFoot(page, id);
    if (own !== null && back !== null) {
      const same = own.columns.length === back.columns.length && own.columns.every((column, i) => column.scrollHeight === back.columns[i].scrollHeight);
      check(same && back.columns.every((column) => column.strip === 0), `${word} at its own size again: no strip, its scroll as long as before it was filled`, `${own.columns.map((c) => c.scrollHeight)} -> ${back.columns.map((c) => `${c.scrollHeight}/${c.strip}`)}`);
    }
    await page.click(tile(word));
    for (let i = 0; i < 12 && (await there()) > 0; i += 1) await sleep(250);
  }
  check(errors.length === 0, 'no page errors', errors.join(' | '));
  await context.close();
}

/**
 * 15. The player opens empty (R1205-09): nothing is put on the bar for a first visit or a returning one, until a press.
 * `--player-only` runs just this.
 */
/** One song on the mock shelf (it holds none of its own), the way the live bucket holds uploads: put on by itself before R1205-09. */
function seedShelf() {
  if (window.localStorage.getItem('debaser.audio.mock.v1') !== null) return;
  const song = { id: 'drive-song', title: 'DRIVE DOCK SONG', credit: 'DRIVE DOCK', kind: 'A DRIVE', src: '/assets/audio/drive-dock-song.mp3', length: '0:07', tags: [], shelf: 'bucket' };
  window.localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [song] }));
}

async function playerOpensEmpty(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  await context.addInitScript(seedShelf);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await waitFor(page, (n) => n.words.length >= 7, 'the dock is drawn');
  const first = await waitForBar(page, (b) => !b.reading && b.cycleShows, 'the shelf is read and the bar drawn');
  if (first === null) {
    await context.close();
    return;
  }
  // The shelf takes a moment past its first answer; a song put on by itself would be there by now.
  await sleep(1500);
  const opened = await barNow(page);
  check(opened.empty && !opened.noShelf && !opened.song, 'a first visit: the bar reads NOTHING PLAYING, the song on the shelf not on it', JSON.stringify(opened));
  check(opened.state === 'Paused', 'and it is silent', String(opened.state));

  // The empty bar's PLAY is a choice: a song goes on.
  await page.click('button[title="Paused"]');
  const played = await waitForBar(page, (b) => !b.empty && b.song, 'PLAY on the empty bar puts the song on the shelf on');
  if (played !== null) check(true, 'PLAY on the empty bar puts the song on the shelf on');
  const remembered = await barNow(page);
  check(/"src":"[^"]+"/.test(remembered.settings ?? ''), 'the song played is remembered for the next PLAY', remembered.settings ?? 'none');

  // A returning visitor (the same browser, reloaded): empty again, until a press.
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  const again = await waitForBar(page, (b) => !b.reading && b.cycleShows, 'reloaded: the bar drawn again');
  if (again !== null) {
    await sleep(1500);
    const back = await barNow(page);
    check(back.empty && !back.song && back.state === 'Paused', 'a returning visitor: NOTHING PLAYING again, silent', JSON.stringify(back));
  }
  await context.close();
}

async function phone(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await sleep(2500);
  const wide = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, view: window.innerWidth }));
  check(wide.scroll <= wide.view, 'phone 390: no sideways scroll', `${wide.scroll} in ${wide.view}`);
  await page.screenshot({ path: join(SHOTS, 'dock-phone-390.png') });
  await context.close();
}

(async () => {
  const server = OWN_SERVER ? await startServer() : null;
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader'] });
  try {
    const only = ['--keys-only', '--short-only', '--keys-alone', '--popouts-only', '--forum-only', '--media-only', '--account-only', '--player-only', '--gap-only'].some((flag) => args.includes(flag));
    if (!only) {
      console.log('load');
      await steadyLoad(browser);
    }
    if (args.includes('--gap-only')) {
      console.log('dock gap');
      await dockGap(browser);
    } else if (args.includes('--player-only')) {
      console.log('player opens empty');
      await playerOpensEmpty(browser);
    } else if (args.includes('--account-only')) {
      console.log('account window');
      await accountWindow(browser);
    } else if (args.includes('--media-only')) {
      console.log('media window');
      await mediaWindow(browser);
    } else if (args.includes('--forum-only')) {
      console.log('forum window');
      await forumWindow(browser);
    } else if (args.includes('--popouts-only')) {
      console.log('size memory');
      await popoutMemory(browser);
    } else if (args.includes('--keys-alone')) {
      // The window keys' asserts alone, no pictures: for a red-first run.
      console.log('window keys');
      await windowKeys(browser);
    } else if (args.includes('--short-only')) {
      console.log('short screens');
      await shortScreen(browser);
    } else if (args.includes('--keys-only')) {
      console.log('short screens');
      await shortScreen(browser);
      console.log('window keys');
      await windowKeys(browser);
      console.log('pictures');
      await pictures(browser);
    } else if (!args.includes('--load-only')) {
      console.log('desktop 1366');
      await desktop(browser);
      console.log('short screens');
      await shortScreen(browser);
      console.log('window keys');
      await windowKeys(browser);
      console.log('size memory');
      await popoutMemory(browser);
      console.log('forum window');
      await forumWindow(browser);
      console.log('media window');
      await mediaWindow(browser);
      console.log('account window');
      await accountWindow(browser);
      console.log('player opens empty');
      await playerOpensEmpty(browser);
      console.log('dock gap');
      await dockGap(browser);
      console.log('pictures');
      await pictures(browser);
      console.log('phone');
      await phone(browser);
    }
  } finally {
    await browser.close();
    stopServer(server);
  }
  console.log(`\ndrive-dock: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
