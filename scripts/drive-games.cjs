#!/usr/bin/env node
/**
 * GAMES: a game as the site's background (`?games=1`, app/lib/games/background-game.ts), in a real browser on practice data. In parts,
 * each with a server of its own, so that they run side by side:
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-games.cjs --part whole     the table, once through, with OMEGA as the background already
 *                                                  --part other     another background chosen: it comes back, and is never written over
 *                                                  --part states-window | states-film | states-writing
 *                                                                   every state (site up or away, settings, full screen) and every way out of it
 *                                                  --part small     what is small and open has ESC first; no window is ever shut by it
 *                                                  --part foot      the bar at the bottom edge, and what is pressed there
 *                                                  --part rounds    ROUNDS in its frame
 *                                                  --part rounds-not   ROUNDS can't start: the site is back by itself, and says so
 *                                                  --part bar-list  a small list of the bar's own, in a game
 *                                                  --part swap      from one game straight into the other
 *                                                  --part no-lock   a browser that keeps ESC for itself in full screen (Firefox)
 *                                                  --part deaf      the site's own keys do nothing while it is out of sight
 *                                                  --part pictures  no proof: what it looks like at 1920 x 1080, at minute 27 of a cycle
 *                                                  --part nobody    without the address nothing of it is there
 * ESC in a browser's own full screen can't be pressed by a script: that is Temp/games/esc-proof.cjs, in a real Edge.
 * `Temp/games/plants.cjs` plants a fault for each claim and wants it caught here.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const arg = (name, otherwise = null) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : otherwise);
const BASE = arg('--base');
const PART = arg('--part', 'whole');
if (BASE === null) {
  console.error('drive-games: run it as `node Temp/run-mock-drive.cjs scripts/drive-games.cjs --part whole`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-games: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();
const SHOTS = join('Temp', 'shots', 'games');
mkdirSync(SHOTS, { recursive: true });
const WIDTH = 1600;
const HEIGHT = 900;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text, more = '') => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}${right || more === '' ? '' : `  (${typeof more === 'string' ? more : JSON.stringify(more)})`}`);
  return right;
};
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
const BACKDROP = 'debaser.site.backdrop.v3';
const SOUND = 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';
/** Two silent minutes (8 kHz, 8 bit, mono): a song that is still playing when it is looked at. */
function silence(seconds = 120) {
  const n = 8000 * seconds, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}

async function open(browser, { path = '/forum?games=1', backdrop = 'cyclical', before = null, made = null, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, ...options });
  await context.addInitScript(
    ([key, backdrop, video, sound]) => {
      if (window !== top) return;
      localStorage.setItem(key, localStorage.getItem(key) ?? backdrop);
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'low', cell: 6 }));
      localStorage.setItem('debaser-companion', JSON.stringify({ computer: false, phone: false }));
      const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
      if (!kept.sessionUserId) {
        const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
        localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []), user], sessionUserId: user.id }));
      }
      const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]').filter((held) => !/^drive-/.test(held.id));
      items.push({ id: 'drive-video', kind: 'video', bucket: '', path: '', src: video, sha256: 'drive-video', bytes: 1, mime: 'video/webm', length: '0:05', title: 'DRIVE VIDEO', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
      items.push({ id: 'drive-sound', kind: 'audio', bucket: '', path: '', src: sound, sha256: 'drive-sound', bytes: 1, mime: 'audio/mpeg', length: '2:00', title: 'DRIVE SONG', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
      localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
    },
    [BACKDROP, backdrop, VIDEO, SOUND],
  );
  await context.route(/supabase\.(co|in)|api\.debaser\.site/, (route) => route.abort());
  await context.route(`${SOUND}*`, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: silence() }));
  if (before !== null) await before(context);
  const page = await context.newPage();
  if (made !== null) made(page);
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 180_000 });
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important }' });
  await page.waitForSelector('[data-dock][data-dock-settled]', { state: 'attached', timeout: 120_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => page.keyboard.press('Enter'));
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]', '[ SKIP ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click({ timeout: 2000 }).catch(() => undefined);
  }
  await sleep(1200);
  return { context, page, errors };
}

/** Everything of the site a reader could miss afterwards, and how the game stands. */
const look = (page) =>
  page.evaluate((key) => {
    const root = document.documentElement;
    const seen = (el) => el !== null && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).opacity !== '0';
    const box = (el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return [x, y, width, height].map(Math.round).join(',');
    };
    const own = (el) => el.closest('[data-game-keep], [data-dock], [data-dock-window="aquarium"], [data-dock-window="game"]') !== null;
    const at = document.activeElement;
    const video = [...document.querySelectorAll('video')].find((one) => one.src.includes('flower'));
    return {
      game: root.getAttribute('data-game'),
      away: root.hasAttribute('data-game-away'),
      full: document.fullscreenElement === root,
      settings: seen(document.querySelector('[data-game-keys]')),
      line: seen(document.querySelector('[data-game-line]')),
      windows: Object.fromEntries([...document.querySelectorAll('[data-dock-window]')].filter((w) => !own(w)).map((w) => [w.dataset.dockWindow, box(w)])),
      windowsSeen: [...document.querySelectorAll('[data-dock-window]')].filter((w) => !own(w) && seen(w)).map((w) => w.dataset.dockWindow),
      frame: box(document.querySelector('[data-site-window="frame"]') ?? root),
      frameSeen: seen(document.querySelector('[data-site-window="frame"]')),
      scrolled: [...document.querySelectorAll('*')].filter((el) => el.scrollTop > 0 && !own(el)).map((el) => `${el.tagName}.${String(el.className).slice(0, 24)}:${Math.round(el.scrollTop)}`),
      focus: at === null || at === document.body ? 'page' : `${at.tagName} ${at.getAttribute('data-play-key') ?? at.getAttribute('aria-label') ?? at.getAttribute('placeholder') ?? at.textContent?.trim().slice(0, 20)}`,
      words: at instanceof HTMLInputElement ? at.value : '',
      film: video === undefined ? null : { at: video.currentTime, on: !video.paused },
      chosen: localStorage.getItem(key),
      scene: [...document.querySelectorAll('[data-backdrop-scene]')].map((el) => el.dataset.backdropScene).join(),
      sameSky: document.querySelector('[data-backdrop-scene] canvas')?.__mine === 1,
      dock: { opacity: getComputedStyle(document.querySelector('[data-dock]')).opacity, up: root.hasAttribute('data-foot-up'), hides: root.hasAttribute('data-foot-hide') },
      lists: document.querySelectorAll('[role="listbox"], [aria-expanded="true"]').length,
      address: location.pathname,
    };
  }, BACKDROP);
/** The site alone, for "exactly as it was". */
const site = ({ windows, windowsSeen, frame, frameSeen, scrolled, focus, words, chosen, address }) => JSON.stringify({ windows, windowsSeen, frame, frameSeen, scrolled, focus, words, chosen, address });
const until = (page, what, want = true) =>
  page
    .waitForFunction(
      ([what, want]) => {
        const root = document.documentElement;
        const seen = (el) => el !== null && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
        const is = { game: root.hasAttribute('data-game'), away: root.hasAttribute('data-game-away'), full: document.fullscreenElement === root, settings: seen(document.querySelector('[data-game-keys]')), foot: root.hasAttribute('data-foot-up') }[what];
        return is === want;
      },
      [what, want],
      { timeout: 6000 },
    )
    .then(() => true, () => false);

/** MEDIA's window, by the name it has in the page. */
const MEDIA = 'media-medium';
/**
 * GAMES pressed in the side panel, and a game in its list. (Another window may lie over the key or over the list: the key is then pressed
 * without the mouse, and the list brought to the front as a press on it would. PLAY itself is a true press: full screen needs one.)
 */
async function begin(page, id) {
  await page.evaluate(() => {
    if (document.querySelector('[data-play-list]') === null) [...document.querySelectorAll('[data-side-panel] button')].find((key) => key.textContent.includes('GAMES')).click();
  });
  await page.waitForSelector(`[data-play-key="${id}"]`, { timeout: 30_000 });
  await page.evaluate(() => document.querySelector('[data-play-list]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await sleep(150);
  await page.locator(`[data-play-key="${id}"]`).click({ timeout: 8000 });
  return until(page, 'game');
}
/** The bottom edge: the pointer rests there, and the bar comes up. */
async function bar(page) {
  await page.mouse.move(WIDTH / 2 - 300, HEIGHT - 200);
  await page.mouse.move(WIDTH / 2 - 300, HEIGHT - 1, { steps: 4 });
  return until(page, 'foot');
}
const windowKey = (page, key) => page.locator(`[data-dock-key="${key}"]`).click();

const parts = {
  async whole(browser) {
    const { page, errors } = await open(browser);
    console.log('THE TABLE, ONCE THROUGH');
    say((await page.locator('[data-side-panel] button', { hasText: 'GAMES' }).count()) === 1, 'GAMES stands in the side panel');
    await page.locator('[data-side-panel] button', { hasText: 'GAMES' }).click();
    say(await page.waitForSelector('[data-play-list]', { timeout: 15_000 }).then(() => true, () => false), 'a press on it opens the list');
    await page.screenshot({ path: join(SHOTS, '1-list.png') });
    await windowKey(page, 'media');
    await page.waitForSelector(`[data-dock-window="${MEDIA}"]`);
    await windowKey(page, 'forum');
    await page.waitForSelector('[data-dock-window="forum"]');
    await page.evaluate(() => document.querySelector('[data-play-list]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await sleep(200);
    const list = await page.locator('[data-dock-window="arcade"]').innerText();
    say(['CYCLICAL OMEGA', 'ROUNDS', 'TIC-TAC-TOE', 'PADDLE DUEL', 'LANDFALL', 'ESC SETTINGS', 'TAB THE SITE', 'F11 FULL SCREEN'].every((word) => list.toUpperCase().includes(word)), 'the list holds both games, the two small ones and the line of keys', list.slice(0, 300));
    // Something to lose: a scrolled page, words in a box that has the keyboard.
    await page.evaluate(() => {
      document.querySelector('[data-backdrop-scene] canvas').__mine = 1;
      for (const el of document.querySelectorAll('[data-dock-window="arcade"] *, [data-scroll-pane="page"]')) if (el.scrollHeight > el.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = 20;
    });
    await page.locator('[data-play-key="cyclical"]').focus();
    const before = await look(page);
    say(before.sameSky && before.scene === 'cyclical', 'the universe is the background already');

    await page.locator('[data-play-key="cyclical"]').click();
    await until(page, 'away');
    await until(page, 'full');
    await sleep(500);
    const inside = await look(page);
    say(inside.game === 'cyclical' && inside.away && inside.windowsSeen.length === 0 && !inside.frameSeen, 'chosen, the whole site is out of sight', inside);
    say(inside.full, 'and the screen is full');
    say(inside.sameSky, 'the very same sky goes on: nothing behind the site began anew');
    say(inside.line, 'the line of keys shows');
    say(inside.dock.hides && inside.dock.opacity === '0', 'the bar has gone to the bottom edge', inside.dock);
    say(await page.evaluate(() => { const at = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return at === document.body || at === document.documentElement || at.closest('[data-backdrop-scene], [data-sandbox-keep]') !== null; }), 'a press in the middle of the screen reaches the universe');
    await page.screenshot({ path: join(SHOTS, '2-entering.png') });
    await sleep(7500);
    say(!(await look(page)).line, 'the line goes by itself after a few seconds');

    await page.keyboard.press('Tab');
    await until(page, 'away', false);
    await sleep(300);
    const back = await look(page);
    say(site(back) === site(before), 'TAB: the site is back exactly as it was', `${site(before)}\n      ${site(back)}`);
    await page.keyboard.press('Tab');
    say(await until(page, 'away'), 'TAB again: it is out of the way');

    await page.keyboard.press('Escape');
    say(await until(page, 'settings'), 'ESC: the settings of the game');
    await sleep(500);
    const words = await page.locator('[data-dock-window="aquarium"]').innerText();
    say(['RESUME', 'SHOW THE SITE', 'FULL SCREEN', 'CLOSE GAME', 'ESC SETTINGS · TAB THE SITE · F11 FULL SCREEN'].every((word) => words.includes(word)), 'they hold the four ways and the line of keys', words.slice(0, 200));
    say((await look(page)).windowsSeen.length === 0, 'nothing else of the site came with them');
    const keysTop = await page.evaluate(() => Math.round(document.querySelector('[data-game-key="resume"]').getBoundingClientRect().top));
    say(keysTop > 98, `RESUME and CLOSE GAME stand under the browser's own line (${keysTop} down)`);
    say((await page.locator('[data-game-escape]').getAttribute('data-game-escape')) === (await page.evaluate(() => (typeof navigator.keyboard?.lock === 'function' ? 'ours' : 'leaves'))), 'and say whose ESC is in this browser');
    await page.screenshot({ path: join(SHOTS, '3-settings.png') });
    await page.keyboard.press('Escape');
    say(await until(page, 'settings', false), 'ESC again shuts them');
    say((await look(page)).away, 'and one is in the game still');

    await page.keyboard.press('F11');
    say(await until(page, 'full', false), 'F11 leaves the full screen');
    say((await look(page)).game === 'cyclical' && (await look(page)).away, 'the game stays');
    await page.keyboard.press('F11');
    say(await until(page, 'full'), 'F11 again goes back');

    await page.keyboard.press('Escape');
    await until(page, 'settings');
    await page.locator('[data-game-key="close"]').click();
    await until(page, 'game', false);
    await until(page, 'full', false);
    await sleep(700);
    const after = await look(page);
    say(after.game === null && !after.away && !after.full && !after.settings, 'CLOSE GAME: no game, no full screen, no settings', after);
    say(site({ ...after, focus: '' }) === site({ ...before, focus: '' }), 'the site is as it was before the game', `${site(before)}\n      ${site(after)}`);
    say(after.sameSky && after.chosen === 'cyclical' && !after.dock.hides, 'the same sky, the same chosen background, the bar stands again');
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async other(browser) {
    const { page, errors } = await open(browser, { backdrop: 'mystify' });
    console.log('ANOTHER BACKGROUND CHOSEN');
    const before = await look(page);
    say(before.scene === 'mystify', 'MYSTIFY is the background', before.scene);
    await begin(page, 'cyclical');
    await page.waitForSelector('[data-backdrop-scene="cyclical"]', { state: 'attached', timeout: 20_000 }).catch(() => undefined);
    const inside = await look(page);
    say(inside.scene === 'cyclical', 'in the game the universe is', inside.scene);
    say(inside.chosen === 'mystify', 'what was chosen is not written over', inside.chosen);
    // Full screen before the game: it stays when the game goes.
    await page.keyboard.press('Escape');
    await until(page, 'settings');
    await page.locator('[data-game-key="close"]').click();
    await until(page, 'game', false);
    await page.waitForSelector('[data-backdrop-scene="mystify"]', { state: 'attached', timeout: 20_000 }).catch(() => undefined);
    const after = await look(page);
    say(after.scene === 'mystify' && after.chosen === 'mystify', 'closed, MYSTIFY is back', after.scene);
    await page.locator('[data-site-fullscreen-key="enter"]').first().click({ timeout: 5000 });
    say(await until(page, 'full'), '(the site\'s own key puts it full screen)');
    await begin(page, 'cyclical');
    await bar(page);
    await page.locator('[data-dock-game-close]').click();
    await until(page, 'game', false);
    await sleep(600);
    say((await look(page)).full, 'full screen before the game, it is full after it');
    // The settings window open before the game is open after it.
    await page.evaluate(() => document.querySelector('[data-backdrop-key]')?.click());
    await sleep(500);
    const open1 = await page.locator('[data-dock-window="aquarium"]').count();
    await begin(page, 'cyclical');
    say(!(await look(page)).settings, 'the background\'s own settings window goes as the game begins');
    await bar(page);
    await page.locator('[data-dock-game-close]').click();
    await until(page, 'game', false);
    await sleep(500);
    say(open1 === 1 && (await page.locator('[data-dock-window="aquarium"]').count()) === 1, 'and is back after it');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-dock][data-dock-settled]', { state: 'attached', timeout: 60_000 });
    await sleep(800);
    say((await look(page)).game === null && (await look(page)).scene === 'mystify', 'a reload is the ordinary page');
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async small(browser) {
    const { page, errors } = await open(browser);
    console.log('WHAT IS SMALL AND OPEN HAS ESC FIRST');
    await windowKey(page, 'media');
    await page.waitForSelector(`[data-dock-window="${MEDIA}"]`);
    await begin(page, 'cyclical');
    await page.keyboard.press('Tab');
    await until(page, 'away', false);
    const windows = Object.keys((await look(page)).windows).sort().join();
    const panel = page.locator('[aria-controls="board-controls-panel"]').first();
    await page.evaluate(() => document.querySelector('[aria-controls="board-controls-panel"]')?.click());
    const there = () => page.locator('#board-controls-panel').count();
    await sleep(400);
    if (say((await panel.count()) === 1 && (await there()) === 1, 'a small panel of the board is open')) {
      await page.keyboard.press('Escape');
      await sleep(400);
      say((await there()) === 0, 'ESC shuts the panel');
      say(!(await look(page)).settings, 'and nothing else: the settings stay shut');
    }
    await page.keyboard.press('Escape');
    say(await until(page, 'settings'), 'the next ESC opens the settings');
    await page.keyboard.press('Escape');
    await until(page, 'settings', false);
    for (let n = 0; n < 6; n += 1) {
      await page.keyboard.press('Escape');
      await sleep(150);
    }
    say(Object.keys((await look(page)).windows).sort().join() === windows, 'six more ESC shut none of the windows', `${windows} / ${Object.keys((await look(page)).windows)}`);
    // Held down it is one press.
    const was = (await look(page)).settings;
    await page.keyboard.down('Escape');
    for (let n = 0; n < 5; n += 1) await page.keyboard.down('Escape');
    await page.keyboard.up('Escape');
    await sleep(200);
    say((await look(page)).settings === !was, 'ESC held down is one press');
    if ((await look(page)).settings) await page.keyboard.press('Escape');
    // SANDBOX, a mode of the universe with an ESC of its own.
    await page.keyboard.press('Tab');
    await until(page, 'away');
    await page.keyboard.press('Escape');
    await until(page, 'settings');
    const sandbox = page.locator('[data-dock-window="aquarium"] button', { hasText: 'SANDBOX' }).first();
    await sandbox.click();
    const on = () => page.evaluate(() => document.documentElement.hasAttribute('data-sandbox'));
    await sleep(600);
    if (say(await on(), 'SANDBOX opens from the settings')) {
      await page.keyboard.press('Escape');
      await sleep(500);
      say(!(await on()), 'ESC leaves SANDBOX first');
      say((await look(page)).away && (await look(page)).game === 'cyclical', 'the game is there still, and the site out of the way');
    }
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async foot(browser) {
    const { page, errors } = await open(browser);
    console.log('THE BAR AT THE BOTTOM EDGE');
    await windowKey(page, 'forum');
    await page.waitForSelector('[data-dock-window="forum"]');
    await begin(page, 'cyclical');
    await until(page, 'away');
    await sleep(300);
    say(await bar(page), 'the pointer rests at the edge: the bar comes up');
    await sleep(200);
    say((await look(page)).dock.opacity === '1' && (await page.locator('[data-dock-game="cyclical"]').isVisible()), 'with the game\'s own tile in it');
    await page.screenshot({ path: join(SHOTS, '4-bar.png') });
    await page.mouse.move(WIDTH / 2, 200, { steps: 4 });
    say(await until(page, 'foot', false), 'the pointer gone, it goes');
    // Aiming along the edge.
    await page.mouse.move(400, HEIGHT - 300);
    await page.mouse.down();
    await page.mouse.move(400, HEIGHT - 1, { steps: 3 });
    await sleep(900);
    say(!(await look(page)).dock.up, 'with a button held it does not rise');
    await page.mouse.move(400, HEIGHT - 300, { steps: 3 });
    await page.mouse.up();
    for (let x = 400; x < 1000; x += 60) {
      await page.mouse.move(x, HEIGHT - 1);
      await sleep(90);
    }
    say(!(await look(page)).dock.up, 'nor for a pointer that only passes along it');
    // What is pressed there.
    await bar(page);
    await windowKey(page, 'media');
    await until(page, 'away', false);
    await page.waitForSelector(`[data-dock-window="${MEDIA}"]`, { timeout: 15_000 }).catch(() => undefined);
    let now = await look(page);
    say(!now.away && now.windowsSeen.includes(MEDIA) && now.windowsSeen.includes('forum') && now.game === 'cyclical', 'MEDIA pressed there: the site comes back with MEDIA open, the game goes on', now.windowsSeen);
    await page.keyboard.press('Tab');
    await until(page, 'away');
    await bar(page);
    await windowKey(page, 'forum');
    await until(page, 'away', false);
    await sleep(300);
    now = await look(page);
    say(now.windowsSeen.includes('forum') && now.windowsSeen.includes(MEDIA), 'FORUM, open already: it is shown, not folded away unseen', now.windowsSeen);
    // QUEUE on the player bar is a switch: pressed in the game it shows its window, whether it was shut or open.
    for (const was of ['shut', 'open']) {
      await page.evaluate(() => document.activeElement?.blur?.());
      await page.keyboard.press('Tab');
      await until(page, 'away');
      await bar(page);
      await page.locator('[data-bar-queue]:visible').first().click({ timeout: 6000 });
      await until(page, 'away', false);
      await page.waitForSelector('[data-dock-window="queue"], [data-dock-window="queues"]', { timeout: 8000 }).catch(() => undefined);
      await sleep(300);
      now = await look(page);
      say(!now.away && now.windowsSeen.some((name) => name.startsWith('queue')), `QUEUE on the bar, its window ${was}: the site comes back with it open`, now.windowsSeen);
    }
    // By the mouse alone, all the way round.
    await bar(page);
    await page.locator('[data-dock-game="cyclical"]').click();
    say(await until(page, 'away'), 'the tile, from the site: back into the game');
    await bar(page);
    await page.locator('[data-dock-game="cyclical"]').click();
    say(await until(page, 'settings'), 'the tile, from the game: its settings');
    await page.locator('[data-game-key="site"]').click();
    say((await until(page, 'away', false)) && (await until(page, 'settings', false)), 'SHOW THE SITE');
    await bar(page);
    await page.locator('[data-dock-game-close]').click();
    say((await until(page, 'game', false)) && (await until(page, 'full', false)), 'the key beside the tile closes the game');
    say(!(await look(page)).dock.hides && (await page.evaluate(() => localStorage.getItem('debaser.shell.foot-hide.v1'))) === null, 'the bar stands again as it was chosen');
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async rounds(browser) {
    // (Over the universe too: its corner words must not stand in ROUNDS.)
    const over = await open(browser);
    await begin(over.page, 'rounds');
    await until(over.page, 'away');
    await sleep(900);
    say((await over.page.evaluate(() => [...document.querySelectorAll('[data-sandbox-keep]')].filter((each) => each.getClientRects().length > 0 && getComputedStyle(each).visibility !== 'hidden').length)) === 0 && (await over.page.locator('[data-cyclical-readout]').count()) > 0, 'over the universe, none of its words stand in ROUNDS');
    await over.context.close();
    const { page, errors } = await open(browser, { backdrop: 'mystify' });
    console.log('ROUNDS IN ITS FRAME');
    await begin(page, 'rounds');
    await page.waitForSelector('[data-game-frame]', { state: 'attached' });
    const game = () => page.frames().find((frame) => frame.url().includes('/arcade/rounds'));
    await page.waitForFunction(() => document.querySelector('[data-game-frame]')?.contentWindow.ROUNDS !== undefined, null, { timeout: 60_000 });
    await sleep(600);
    let now = await look(page);
    say(now.game === 'rounds' && now.away && now.windowsSeen.length === 0 && now.full, 'it is the background, the site out of the way, the screen full', now);
    say(now.chosen === 'mystify' && now.scene === 'mystify', 'the background under it is the chosen one', now.scene);
    say((await page.evaluate(() => [...document.querySelectorAll('[data-sandbox-keep]')].filter((each) => each.getClientRects().length > 0 && getComputedStyle(each).visibility !== 'hidden').length)) === 0, 'nothing of the universe stands over it');
    const says = () => game().evaluate(() => document.getElementById('says').textContent);
    /** (Software drawing takes its time over a picture: it is asked until it says so.) */
    const goesOn = () => game().waitForFunction(() => document.getElementById('says').textContent !== 'PAUSED', null, { timeout: 10_000 }).then(() => true, () => false);
    const waits = () => game().waitForFunction(() => document.getElementById('says').textContent === 'PAUSED', null, { timeout: 10_000 }).then(() => true, () => false);
    const where = () => game().evaluate(() => globalThis.ROUNDS.look().player(0)[1]);
    const inFrame = () => page.evaluate(() => document.activeElement?.hasAttribute('data-game-frame') ?? false);
    say(await inFrame(), 'the game has the keyboard without a click');
    const from = await where();
    await page.keyboard.down('d');
    for (let n = 0; n < 40 && Math.abs((await where()) - from) < 0.5; n += 1) await sleep(250);
    await page.keyboard.up('d');
    say(Math.abs((await where()) - from) >= 0.5, 'and runs when told to', `${from} ${await where()}`);
    await page.screenshot({ path: join(SHOTS, '5-rounds.png') });
    await page.keyboard.press('Escape');
    say(await until(page, 'settings'), 'ESC from inside the frame: its settings');
    await sleep(500);
    say(await waits(), 'alone, it waits and says PAUSED', await says());
    say((await page.locator('[data-dock-window="game"] [data-game-offer]').count()) >= 8, 'its own settings are listed', await page.locator('[data-dock-window="game"]').innerText());
    await page.screenshot({ path: join(SHOTS, '6-rounds-settings.png') });
    const sound = () => page.locator('[data-dock-window="game"] [data-game-offer="sound"] button').innerText();
    const was = await sound();
    await page.locator('[data-dock-window="game"] [data-game-offer="sound"] button').click();
    await sleep(400);
    say((await sound()) !== was, 'SOUND pressed here is switched there', `${was} ${await sound()}`);
    await page.locator('[data-dock-window="game"] [data-game-offer="sound"] button').click();
    await page.keyboard.press('Escape');
    await until(page, 'settings', false);
    say(await goesOn(), 'ESC again: it goes on', await says());
    say(await inFrame(), 'with the keyboard');
    await page.keyboard.press('Tab');
    say(await until(page, 'away', false), 'TAB from inside the frame: the site');
    await sleep(400);
    say((await waits()) && !(await inFrame()), 'it waits under it, and the site has the keyboard');
    const stood = await where();
    await page.keyboard.down('d');
    await sleep(400);
    await page.keyboard.up('d');
    say((await where()) === stood, 'nobody runs there meanwhile');
    await page.keyboard.press('Tab');
    await until(page, 'away');
    say(await goesOn(), 'TAB again: it goes on', await says());
    await page.keyboard.press('F11');
    say(await until(page, 'full', false), 'F11 from inside the frame leaves the full screen');
    say((await look(page)).game === 'rounds', 'the game stays');
    await page.keyboard.press('F11');
    say(await until(page, 'full'), 'F11 again goes back');

    // Somebody far away: closing asks once.
    await page.keyboard.press('Escape');
    await until(page, 'settings');
    await page.locator('[data-dock-window="game"] [data-game-offer="online"]').click();
    say((await until(page, 'settings', false)) && (await look(page)).away && (await goesOn()), 'ONLINE goes back into the picture, where its link stands');
    await game().waitForFunction(() => document.getElementById('link').value !== '', null, { timeout: 10_000 });
    const link = await game().evaluate(() => document.getElementById('link').value);
    const other = await page.context().newPage();
    await other.goto(`${link}${link.includes('?') ? '&' : '?'}plain`);
    await game().waitForFunction(() => globalThis.ROUNDS.far !== null && globalThis.ROUNDS.far !== undefined, null, { timeout: 60_000 }).catch(() => undefined);
    await page.bringToFront();
    await sleep(600);
    await page.evaluate(() => window.focus());
    if (!(await look(page)).away) await page.keyboard.press('Tab');
    await bar(page);
    await page.locator('[data-dock-game-close]').click();
    await sleep(400);
    now = await look(page);
    say(now.game === 'rounds' && now.settings && (await page.locator('[data-game-key="close"]').innerText()).includes('LEAVE THE MATCH?'), 'online, closing asks once');
    say((await says()) !== 'PAUSED', 'and online nothing waits', await says());
    await page.locator('[data-game-key="close"]').click();
    say(await until(page, 'game', false), 'the second press closes it');
    await other.waitForFunction(() => /LEFT/.test(document.getElementById('says').textContent), null, { timeout: 15_000 }).then(() => say(true, 'the other side is told at once'), () => say(false, 'the other side is told at once'));
    await other.close();
    await sleep(700);
    now = await look(page);
    say(now.scene === 'mystify' && !now.full && (await page.locator('[data-game-frame]').count()) === 0, 'the frame is gone, the background and the window are back', now);
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async 'bar-list'(browser) {
    const { page, errors } = await open(browser, { path: '/files?kind=audio&games=1' });
    console.log('WHAT THE BAR OPENS FROM INSIDE A GAME');
    // A song on the bar: its [ ⋯ ] opens a small list over the bar.
    const send = 'li:has-text("DRIVE SONG") [data-bar-send]';
    await page.waitForFunction(() => {
      if ([...document.querySelectorAll('li')].some((row) => row.textContent.includes('DRIVE SONG') && row.querySelector('[data-bar-send]') !== null)) return true;
      const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
      (shut.find((button) => button.textContent.includes('DRIVE SONG')) ?? shut.find((button) => button.textContent.includes('[+]')))?.click();
      return false;
    }, null, { timeout: 60_000, polling: 800 });
    await page.locator(send).first().evaluate((key) => key.click());
    await page.waitForSelector('[data-bar-prompt]', { timeout: 15_000 });
    await page.locator('[data-bar-prompt] [data-bar-prompt-key="play-now"]').click();
    await sleep(1500);
    await begin(page, 'cyclical');
    await until(page, 'away');
    await bar(page);
    const keys = ':is([data-bars-foot], [data-foot-strip]) :is([aria-haspopup="true"], [aria-haspopup="menu"])';
    if (say((await page.locator(keys).filter({ visible: true }).count()) > 0, 'the bar has a key with a small list', await page.evaluate(() => [...document.querySelectorAll('[data-bars-foot] button, [data-foot-strip] button')].map((key) => key.textContent.trim() || key.getAttribute('aria-label')).join(' ')))) {
      await page.locator(keys).filter({ visible: true }).first().click({ timeout: 6000 });
      await sleep(500);
      const box = await page.evaluate(() => {
        const open = document.querySelector(':is([data-bars-foot], [data-foot-strip]) [aria-expanded="true"][aria-haspopup]');
        if (open === null) return 'none opened';
        const list = [...document.body.children].findLast((each) => each.classList.contains('z-popout') && each.getClientRects().length > 0);
        return list === undefined ? 'no list' : getComputedStyle(list).visibility;
      });
      say(box === 'visible' && (await look(page)).away, 'the bar\'s own small list is in sight, the site stays out of the way', box);
      await page.screenshot({ path: join(SHOTS, '8-bar-list.png') });
      await page.keyboard.press('Escape');
      await sleep(400);
      say(!(await look(page)).settings && (await page.evaluate(() => document.querySelector(':is([data-bars-foot], [data-foot-strip]) [aria-expanded="true"][aria-haspopup]') === null)), 'ESC shuts that list, and nothing else');
      // Opened a second time it shuts a second time.
      await bar(page);
      await page.locator(keys).filter({ visible: true }).first().click({ timeout: 6000 });
      await sleep(400);
      await page.keyboard.press('Escape');
      await sleep(600);
      say(!(await look(page)).settings && (await page.locator(':is([data-bars-foot], [data-foot-strip]) [aria-expanded="true"][aria-haspopup]').count()) === 0, 'and the same a second time');
    }
    // OPTIONS opens a window over the page: it must not stand there unseen.
    await bar(page);
    const before = await page.evaluate(() => document.body.children.length);
    await page.locator(':is([data-bars-foot], [data-foot-strip]) button').filter({ hasText: /OPTIONS|⚙/, visible: true }).first().click({ timeout: 6000 });
    await sleep(900);
    const opened = await page.evaluate((before) => [...document.body.children].slice(before).concat([...document.querySelectorAll('[role="dialog"]')]).filter((each) => each.id !== 'debaser-gate' && each.getClientRects().length > 0).map((each) => getComputedStyle(each).visibility), before);
    say(opened.length > 0 && opened.every((how) => how === 'visible'), 'what OPTIONS opens is in sight', opened);
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async swap(browser) {
    const { page, errors } = await open(browser, { backdrop: 'mystify' });
    console.log('FROM ONE GAME STRAIGHT INTO THE OTHER');
    await begin(page, 'rounds');
    await page.waitForFunction(() => document.querySelector('[data-game-frame]')?.contentWindow.ROUNDS !== undefined, null, { timeout: 60_000 });
    await sleep(500);
    await page.evaluate(() => window.focus());
    await page.locator('[data-game-frame]').evaluate((frame) => frame.contentWindow.focus());
    await page.keyboard.press('Tab');
    await until(page, 'away', false);
    await begin(page, 'cyclical');
    await page.waitForFunction(() => document.documentElement.getAttribute('data-game') === 'cyclical', null, { timeout: 8000 }).catch(() => undefined);
    await page.waitForSelector('[data-backdrop-scene="cyclical"]', { state: 'attached', timeout: 20_000 }).catch(() => undefined);
    await sleep(900);
    let now = await look(page);
    say(now.game === 'cyclical' && now.scene === 'cyclical' && now.away && now.full, 'OMEGA chosen over ROUNDS: the universe is the background', now);
    say((await page.locator('[data-game-frame]').count()) === 0, 'the frame is gone');
    await page.keyboard.press('Tab');
    await until(page, 'away', false);
    await begin(page, 'rounds');
    await page.waitForFunction(() => document.querySelector('[data-game-frame]')?.contentWindow.ROUNDS !== undefined, null, { timeout: 60_000 });
    now = await look(page);
    say(now.game === 'rounds' && now.scene === 'mystify' && now.chosen === 'mystify', 'and back again, over the chosen background', now.scene);
    await bar(page);
    await page.locator('[data-dock-game-close]').click();
    await until(page, 'game', false);
    await until(page, 'full', false);
    await sleep(600);
    now = await look(page);
    say(now.scene === 'mystify' && !now.full && !now.settings, 'closed, it is as it was before the first', now);
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async 'rounds-not'(browser) {
    const { page } = await open(browser);
    console.log('ROUNDS CAN\'T START');
    await page.context().route('**/rounds.wasm*', (route) => route.fulfill({ status: 404, body: '' }));
    const before = await look(page);
    await begin(page, 'rounds');
    say(await until(page, 'game', false), 'the site is back by itself');
    await until(page, 'full', false);
    await sleep(500);
    const words = await page.locator('[data-game-trouble]').innerText().catch(() => '');
    say(/ROUNDS DID NOT START/.test(words), 'and it says so in words', words);
    const after = await look(page);
    say(!after.away && !after.full && after.chosen === before.chosen && after.scene === before.scene, 'everything as before', after);
    await page.screenshot({ path: join(SHOTS, '7-not-started.png') });
  },

  async 'no-lock'(browser) {
    const { context, page, errors } = await open(browser);
    console.log('A BROWSER THAT KEEPS ESC FOR ITSELF');
    await context.addInitScript(() => Object.defineProperty(navigator, 'keyboard', { value: undefined }));
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-dock][data-dock-settled]', { state: 'attached', timeout: 60_000 });
    await sleep(1200);
    await begin(page, 'cyclical');
    say(await until(page, 'full'), 'the game goes full screen all the same');
    // What the browser does on ESC there: it leaves, and tells no page of the key.
    await page.evaluate(() => document.exitFullscreen());
    say(await until(page, 'settings'), 'ESC leaves the full screen and opens the settings, in one press');
    say((await page.locator('[data-game-escape]').getAttribute('data-game-escape')) === 'leaves', 'the settings say that ESC leaves the full screen here', await page.locator('[data-game-keys]').innerText());
    await page.keyboard.press('Escape');
    say(await until(page, 'settings', false), 'the next ESC shuts them');
    await page.keyboard.press('F11');
    await until(page, 'full');
    // ...and on F11, whose key is heard coming up.
    await page.evaluate(() => document.exitFullscreen());
    await until(page, 'full', false);
    await page.keyboard.up('F11');
    await sleep(400);
    const now = await look(page);
    say(!now.full && !now.settings && now.game === 'cyclical' && now.away, 'F11 leaves the full screen, and the settings do not stay open', now);
    await page.keyboard.press('F11');
    await until(page, 'full');
    await page.keyboard.press('Escape');
    await until(page, 'settings');
    await page.locator('[data-game-key="screen"]').click();
    await until(page, 'full', false);
    await page.locator('[data-game-key="close"]').click();
    say(await until(page, 'game', false), 'FULL SCREEN and CLOSE GAME by the mouse');
    // A browser that has the lock and refuses it, as when its reader said no.
    const other = await open(browser);
    await other.page.evaluate(() => Object.defineProperty(navigator, 'keyboard', { value: { lock: () => { window.__asked = (window.__asked ?? 0) + 1; return Promise.reject(new DOMException('no', 'NotAllowedError')); }, unlock: () => undefined } }));
    await begin(other.page, 'cyclical');
    await until(other.page, 'full');
    await sleep(300);
    const askedLock = await other.page.evaluate(() => window.__asked ?? 0);
    await other.page.evaluate(() => document.exitFullscreen());
    say(askedLock > 0 && (await until(other.page, 'settings')) && (await other.page.locator('[data-game-escape]').getAttribute('data-game-escape')) === 'leaves', 'the lock refused: the same by itself, and the settings say so', askedLock);
    await other.context.close();
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async deaf(browser) {
    const { page, errors } = await open(browser, { path: '/media?games=1&arcade=1' });
    console.log('OUT OF SIGHT THE SITE HEARS NOTHING');
    await page.waitForSelector('#web-search', { timeout: 60_000 });
    // (MEDIA has the side panel folded: the list is opened by its address.)
    await page.waitForSelector('[data-play-list]', { timeout: 30_000 });
    const windows = async () => Object.keys((await look(page)).windows).sort().join();
    const bare = () => page.evaluate(() => document.activeElement?.blur?.());
    await begin(page, 'cyclical');
    const before = await windows();
    await page.keyboard.press('Control+j');
    await sleep(500);
    say((await windows()) === before, 'CTRL + J opens no DOWNLOADS unseen', await windows());
    await page.keyboard.press('/');
    await sleep(200);
    say(await page.evaluate(() => document.activeElement?.id !== 'web-search'), '/ does not go to the search box');
    for (const key of ['ArrowRight', 'ArrowDown', 'PageDown', ' ']) await page.keyboard.press(key);
    await sleep(300);
    await page.keyboard.press('Tab');
    await until(page, 'away', false);
    await bare();
    await page.keyboard.press('/');
    await sleep(200);
    say(await page.evaluate(() => document.activeElement?.id === 'web-search'), 'with the site back, / does as ever');
    await bare();
    await page.keyboard.press('Control+j');
    await page.waitForFunction((before) => document.querySelectorAll('[data-dock-window]').length > before, before.split(',').length, { timeout: 8000 }).catch(() => undefined);
    say((await windows()) !== before, 'and CTRL + J opens DOWNLOADS');
    // The universe has its keys all the while: W shows the whole of it.
    await page.keyboard.press('Tab');
    if (!(await until(page, 'away'))) { await bare(); await page.keyboard.press('Tab'); await until(page, 'away'); }
    await page.evaluate(() => { window.__heard = []; window.addEventListener('keydown', (event) => window.__heard.push(event.key)); });
    for (const key of ['w', 'ArrowLeft', '+', 'm', 'q', 'Enter']) await page.keyboard.press(key);
    const got = await page.evaluate(() => window.__heard.join());
    say(got === 'w,ArrowLeft,+', 'the universe\'s keys go through, and no others', got);
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },

  async pictures(browser) {
    const EPOCH = Date.UTC(2026, 11, 5), HOUR = 3_600_000;
    const by = EPOCH + (Math.floor((Date.now() - EPOCH) / HOUR) + 1.45) * HOUR - Date.now();
    const shift = (by) => { const real = Date.now.bind(Date); Date.now = () => real() + by; };
    const { page } = await open(browser, {
      viewport: { width: 1920, height: 1080 },
      before: async (context) => {
        await context.addInitScript(shift, by);
        await context.addInitScript(() => localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', cell: 4 })));
      },
      made: (page) => page.on('worker', (worker) => worker.evaluate(shift, by).catch(() => {})),
    });
    const shot = (name) => page.screenshot({ path: join(SHOTS, `picture-${name}.png`) });
    await page.locator('[data-side-panel] button', { hasText: 'GAMES' }).click();
    await page.waitForSelector('[data-play-list]', { timeout: 15_000 });
    await sleep(6000);
    await shot('1-list');
    await page.locator('[data-play-key="cyclical"]').click();
    await until(page, 'away');
    await sleep(3500);
    await shot('2-entering');
    await page.keyboard.press('Escape');
    await until(page, 'settings');
    await sleep(1500);
    await shot('3-settings');
    await page.keyboard.press('Escape');
    await until(page, 'settings', false);
    await page.mouse.move(700, 900);
    await page.mouse.move(700, 1079, { steps: 4 });
    await until(page, 'foot');
    await sleep(3500);
    await shot('4-bar');
    say(true, 'four pictures');
  },

  async nobody(browser) {
    const { page, errors } = await open(browser, { path: '/forum' });
    console.log('WITHOUT THE ADDRESS');
    say((await page.locator('[data-side-panel] button', { hasText: /GAMES|ARCADE/ }).count()) === 0, 'no key in the side panel');
    await page.goto(`${BASE}/forum?arcade=1`, { waitUntil: 'load' });
    await page.waitForSelector('[data-dock-window="arcade"]', { timeout: 60_000 });
    const list = await page.locator('[data-dock-window="arcade"]').innerText();
    say(list.includes('ARCADE') && !list.includes('ROUNDS') && !list.includes('CYCLICAL'), 'the ARCADE by its address is the old one', list.slice(0, 200));
    await page.keyboard.press('Escape');
    await sleep(400);
    say((await page.locator('[data-dock-window="arcade"]').count()) === 0, 'ESC shuts the window in front, as ever');
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.keyboard.press('Tab');
    await sleep(200);
    const now = await look(page);
    say(now.game === null && !now.away && now.focus !== 'page', 'TAB walks the keys, as ever', now.focus);
    say((await page.locator('[data-dock-game], [data-game-line], [data-game-frame]').count()) === 0, 'nothing of a game on the page');
    say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
  },
};

/** The practice film, put on and playing. */
async function playFilm(page) {
  await page.waitForFunction(() => {
    if (document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']') !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes('DRIVE VIDEO')) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, null, { timeout: 60_000, polling: 800 });
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']').click());
  await page.waitForFunction(() => [...document.querySelectorAll('video')].some((one) => one.src.includes('flower') && one.readyState > 1), null, { timeout: 30_000 });
  await page.evaluate(() => { const one = [...document.querySelectorAll('video')].find((each) => each.src.includes('flower')); one.loop = true; one.muted = true; void one.play(); });
}

/** Every state, and every way out of each. `busy`: what is going on in the site meanwhile. */
async function states(browser, busy) {
  const film = busy === 'film';
  const { page, errors } = await open(browser, film ? { path: '/files?kind=video&games=1' } : {});
  console.log(`EVERY STATE, EVERY WAY OUT: ${busy}`);
  if (film) await playFilm(page);
  else {
    await windowKey(page, 'media');
    await page.waitForSelector(`[data-dock-window="${MEDIA}"] input`, { timeout: 30_000 });
  }
  const write = async () => {
    const box = page.locator(`[data-dock-window="${MEDIA}"] :is(input[type="search"], input[type="text"], input:not([type]))`).first();
    await box.focus();
    if ((await box.inputValue()) === '') await page.keyboard.type('sea');
  };
  await page.evaluate(() => (document.querySelector('[data-side-panel] button') ? undefined : undefined));
  const wrong = [];
  let asked = 0;
  const ways = ['ESC', 'TAB', 'F11', 'CLOSE', 'TILE', 'X'];
  for (const away of [true, false]) {
    for (const settings of [false, true]) {
      for (const full of [true, false]) {
        for (const way of ways) {
          const state = `${away ? 'site away' : 'site up'}, settings ${settings ? 'open' : 'shut'}, ${full ? 'full screen' : 'a window'}`;
          if ((await look(page)).game === null) await begin(page, 'cyclical');
          // Into the state, by the game's own presses.
          let now = await look(page);
          if (now.settings) { await page.locator('[data-game-key="resume"]').click(); await until(page, 'settings', false); now = await look(page); }
          if (now.full !== full) { await page.evaluate(() => document.activeElement?.blur?.()); await page.keyboard.press('F11'); await until(page, 'full', full); }
          if (now.away !== away) { await page.evaluate(() => document.activeElement?.blur?.()); await page.keyboard.press('Tab'); await until(page, 'away', away); }
          if (settings) { await page.evaluate(() => document.activeElement?.blur?.()); await page.keyboard.press('Escape'); await until(page, 'settings'); }
          if (busy === 'writing' && !away) await write();
          const was = await look(page);
          const writing = busy === 'writing' && !away;
          if (was.game !== 'cyclical' || was.away !== away || was.settings !== settings || was.full !== full) { wrong.push(`${state}: could not be reached (${JSON.stringify({ away: was.away, settings: was.settings, full: was.full, game: was.game })})`); continue; }
          // The way out.
          if (way === 'ESC') await page.keyboard.press('Escape');
          // (A box with words in it has the first ESC, for its words or its list: each press does something, and the third at the latest is the game's.)
          for (let n = 0, held = was; writing && way === 'ESC' && n < 2; n += 1) {
            await sleep(260);
            const mid = await look(page);
            if (mid.settings !== settings) break;
            if (mid.words === held.words && mid.lists === held.lists && mid.focus === held.focus) wrong.push(`${state}, ESC in the box did nothing`);
            held = mid;
            await page.keyboard.press('Escape');
          }
          if (way === 'TAB') await page.keyboard.press('Tab');
          if (way === 'F11') await page.keyboard.press('F11');
          if (way === 'CLOSE') { if (!settings) continue; await page.locator('[data-game-key="close"]').click(); }
          if (way === 'TILE' || way === 'X') {
            if (!(await bar(page)) && away) { wrong.push(`${state}, ${way}: the bar did not come up`); continue; }
            await page.locator(way === 'X' ? '[data-dock-game-close]' : '[data-dock-game="cyclical"]').click({ timeout: 4000 });
          }
          await sleep(260);
          const is = await look(page);
          const want = { game: 'cyclical', away, settings, full };
          if (way === 'ESC') want.settings = !settings;
          if (way === 'TAB' && !writing) want.away = !away;
          if (way === 'F11') want.full = !full;
          if (way === 'TILE') { if (away) want.settings = true; else { want.away = true; want.settings = false; } }
          if (way === 'CLOSE' || way === 'X') Object.assign(want, { game: null, away: false, settings: false, full: false });
          asked += 1;
          const differs = Object.keys(want).filter((key) => is[key] !== want[key]);
          // (Writing, TAB moves on from the box and nothing else: the window does what it always does with it.)
          const kept = JSON.stringify(is.windows) === JSON.stringify(was.windows) && is.chosen === was.chosen && is.address === was.address;
          const playing = !film || (is.film?.on === true);
          const inSight = is.away ? is.windowsSeen.length === 0 && !is.frameSeen : is.frameSeen && is.windowsSeen.length === Object.keys(is.windows).length;
          const right = differs.length === 0 && kept && playing && inSight && (!writing || way !== 'ESC' || is.windows[MEDIA] !== undefined);
          if (!right) wrong.push(`${state}, ${way}: ${differs.map((key) => `${key} ${is[key]}, wanted ${want[key]}`).join('; ')}${kept ? '' : ` windows ${JSON.stringify(was.windows)} -> ${JSON.stringify(is.windows)}`}${playing ? '' : ' the film stopped'}${inSight ? '' : ` in sight: ${is.windowsSeen} ${is.frameSeen}`}`);
        }
      }
    }
  }
  say(wrong.length === 0 && asked > 35, `${asked} ways out of 8 states, each where it should lead, no window lost`, `\n      ${wrong.join('\n      ')}`);
  say(errors.length === 0, 'no error on the page', errors.slice(0, 3));
}
parts['states-window'] = (browser) => states(browser, 'window');
parts['states-film'] = (browser) => states(browser, 'film');
parts['states-writing'] = (browser) => states(browser, 'writing');

(async () => {
  if (parts[PART] === undefined) {
    console.error(`drive-games: no part ${PART}; there are ${Object.keys(parts).join(', ')}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    await parts[PART](browser);
  } catch (error) {
    bad += 1;
    console.log(`  BAD  broke off: ${error.stack ?? error}`);
  }
  await browser.close();
  console.log(bad === 0 ? `drive-games ${PART}: all as it should be` : `drive-games ${PART}: ${bad} wrong`);
  process.exit(bad === 0 ? 0 : 1);
})();
