/**
 * THE DOCK, step 1 (SPEC-dock.md, R1202-12; Luke, 2026-12-02). A real Chrome on a mock dev server of its own, 1366 x 768.
 *   1. The dock is centred on the bottom edge, in order OS ROOM PLAYER MEDIA FORUM ACCOUNT MODULES, each a real button with
 *      its full word as its name; the page window's foot and the bar stay clear of it.
 *   2. OS puts the site window away and brings it back (wearing the old WINDOW key's hook while it is away).
 *   3. PLAYER folds the bar and opens it again; the dock moves down to the edge and back above the bar.
 *   4. MEDIA, FORUM, ACCOUNT go to their pages; the tile of the page you are on is lit.
 *   5. ROOM with no room of yours goes to /stream.
 *   6. MODULES opens MODULES, whose DOCK part hides ROOM and ticks SEARCH on (after MODULES); a reload keeps both; MODULES'
 *      own tick can't be pressed off; ticking back leaves the first-visit dock.
 *   7. Pointed at, a tile rises (transform only); with reduced motion it doesn't.
 *   8. Pictures at 1366, one per theme family and material, into --shots (default I:\DEBASER\sessions\shots\dock).
 *   9. Phone 390: no sideways scroll.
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
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
  let now = await waitFor(page, (n) => n.words.length >= 7, 'the dock is drawn');

  // 1. Where it stands and what it holds.
  check(JSON.stringify(now.words) === JSON.stringify(['os', 'room', 'player', 'media', 'forum', 'account', 'modules']), 'a first visit: OS ROOM PLAYER MEDIA FORUM ACCOUNT MODULES, in order', now.words.join(' '));
  check(Math.abs(now.centre - now.width / 2) <= 1.5, 'centred on the screen', `centre ${now.centre} of ${now.width}`);
  check(now.buttons, 'every tile is a real button');
  check(now.names.every((name) => name !== null && name.length > 3), 'each named in full', now.names.join(' | '));
  check(now.streamBox >= now.top - 1, 'the page window\'s foot stands clear of it', `reserve ${now.streamBox}, dock top ${now.top}`);
  const barOpen = now.where === 'bar';
  if (barOpen) check(now.bottom >= now.musicTop, 'just above the open bar', `dock bottom ${now.bottom}, bar top ${now.musicTop}`);
  check(now.lit.includes('forum'), 'FORUM lit on the forum', now.lit.join(' '));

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

  // 4. The page buttons.
  for (const [label, path] of [['MEDIA', '/media'], ['ACCOUNT', '/account'], ['FORUM', '/forum']]) {
    await page.click(tile(label));
    now = await waitFor(page, (n) => n.path === path, `${label} goes to ${path}`);
    check(now.lit.includes(label.toLowerCase()), `${label} lit there`, now.lit.join(' '));
  }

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
  await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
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
  await page.reload({ waitUntil: 'load' });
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

  const calm = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  await calm.addInitScript(seed);
  const still = await calm.newPage();
  await still.goto(`${BASE}/forum`, { waitUntil: 'load' });
  await waitFor(still, (n) => n.words.length >= 7, 'drawn with reduced motion');
  await still.hover(tile('MEDIA'));
  await sleep(400);
  const stays = await still.$eval(tile('MEDIA'), (button) => getComputedStyle(button).transform);
  check(stays === 'none', 'with reduced motion it stays put', stays);
  await calm.close();
}

/**
 * Every frame from the first paint for 4 s: where each tile stands while the dock can be seen, and the site window's foot.
 * The slot is measured, not the tile, so nothing here depends on a rise.
 */
function recordFrames() {
  window.__dockFrames = [];
  const start = performance.now();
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
    }
    if (performance.now() - start < 4000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** SPEC-dock.md, Fixed: "no layout jump on load". A first visit and a stored set of one's own, each loaded cold. */
async function steadyLoad(browser) {
  const stored = JSON.stringify({ on: {}, colours: {}, dock: { room: false, search: true } });
  for (const [name, set] of [['the first-visit dock', null], ['a dock of your own (ROOM off, SEARCH on)', stored]]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addInitScript(seed);
    if (set !== null) await context.addInitScript((value) => window.localStorage.setItem('debaser-modules-v2', value), set);
    await context.addInitScript(recordFrames);
    const page = await context.newPage();
    await page.goto(`${BASE}/forum`, { waitUntil: 'commit' });
    await sleep(5000);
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

const LOOKS = [
  ['default', null, null],
  ['dark-original', 'dark', 'original'],
  ['sherbet-pink-plastic', 'sherbet-pink', 'plastic'],
  ['marmalade-kiwi-bevel', 'marmalade-kiwi', 'bevel'],
  ['overdrive-volt-phosphor', 'overdrive-volt', 'phosphor'],
  ['clementine-dithered', 'clementine', 'dithered'],
];

async function pictures(browser) {
  mkdirSync(SHOTS, { recursive: true });
  for (const [name, theme, constitution] of LOOKS) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addInitScript(seed);
    await context.addInitScript(([themeId, material]) => {
      if (themeId !== null) window.localStorage.setItem('debaser.site.theme.v3', themeId);
      if (material !== null) window.localStorage.setItem('debaser.site.constitution.v2', material);
    }, [theme, constitution]);
    const page = await context.newPage();
    await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
    await waitFor(page, (n) => n.words.length >= 7, `${name}: drawn`);
    await sleep(1500);
    await page.hover(tile('MEDIA'));
    await sleep(400);
    await page.screenshot({ path: join(SHOTS, `dock-${name}.png`) });
    const dock = await page.$('[data-dock]');
    const box = await dock.boundingBox();
    await page.screenshot({ path: join(SHOTS, `dock-${name}-close.png`), clip: { x: Math.max(0, box.x - 40), y: Math.max(0, box.y - 40), width: Math.min(1366, box.width + 80), height: Math.min(768 - Math.max(0, box.y - 40), box.height + 120) } });
    console.log(`  shot ${name}`);
    await context.close();
  }
}

async function phone(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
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
    console.log('load');
    await steadyLoad(browser);
    if (!args.includes('--load-only')) {
      console.log('desktop 1366');
      await desktop(browser);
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
