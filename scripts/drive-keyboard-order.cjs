/*
 * ONE TAB STOP PER BAR (the Lane 2 keyboard audit, 2026-12-19: "Tab from the bars reaches the top bar only after every bar key";
 * Luke, 2026-12-23: "One Tab stop per bar"; app/lib/ui/bar-roving.ts).
 *
 * On a local mock server, in a real browser, with the real keyboard and mouse:
 *   1. your own music, one bar at full width: one Tab stop, the arrows go round every key;
 *   2. both bars: how many TAB and SHIFT+TAB presses it takes from a bar key to the top bar (printed, with what they pass), and
 *      from every bar key one TAB leaves that bar;
 *   3. each bar: one stop, every key reached by the arrows with a ring on it, the last key remembered;
 *   4. the sliders keep LEFT and RIGHT; ENTER and SPACE act; the dots list and ESC; the name's SHIFT + arrows swap;
 *   5. a floating bar: its name moves it with the arrows, its keys are one stop, its edges still resize;
 *   6. the words on screen are for the keyboard only and move nothing; the mouse presses keys as before;
 *   7. a narrow window (900): the one bar is one stop;
 *   8. THE DOCK is one stop (Luke, 2026-12-23: "Dock as one stop too"): OS first, arrows round every key with a ring, ENTER acts,
 *      a window opened and shut keeps the place, a clicked key leaves the arrows to the page;
 *   9. a visitor with no account: the same dock as before to the eye, one stop.
 *      node Temp/run-mock-drive.cjs scripts/drive-keyboard-order.cjs [--shots <dir>]
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : 'Temp/shots';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};
const SOUND = 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
function wav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const mk = (id, kind, mime, src, title) => ({ id, kind, bucket: 'x', path: 'x', src, sha256: 'x' + id, bytes: 1000, mime, length: '0:05', title, credit: '', tags: [], source: 'upload', uploadedBy: 'drive-user', uploadedByLabel: 'TEST DRIVE', createdAt: new Date().toISOString() });

function seed(items) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const id = '00000000-0000-4000-8000-0000000000b2';
      const user = { id, email: 'drive-keys@debaser.site', displayName: 'KEYS DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [user], sessionUserId: id }));
    }
    if (localStorage.getItem('debaser.media.items.v1') === null) localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
  } catch {}
}

async function waitFor(fn, tries = 40) {
  let value = null;
  for (let i = 0; i < tries; i += 1) {
    value = await fn();
    if (value) return value;
    await sleep(250);
  }
  return value;
}

async function dismissAsks(page) {
  for (const text of ['[ KEEP IT PRIVATE ]', 'NOT NOW', '[ KEEP THESE SETTINGS ]', '[ I NEVER HAD ONE ]', '[ SKIP ]']) {
    const key = page.getByText(text, { exact: false });
    if ((await key.count()) > 0) await key.first().click({ timeout: 2000 }).catch(() => undefined);
  }
}

/** The music on the bar (the steps of scripts/drive-bars-two.cjs). */
async function playSong(page) {
  const row = 'li.rule-pixel:has-text("Driven Sound A") [data-bar-send]';
  const key = page.locator(row).first();
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto(`${BASE}/files?kind=audio`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForSelector('[data-bar-queue], [data-stream-bar], [data-bars-foot]', { timeout: 120000 });
    await dismissAsks(page);
    await sleep(1500);
    for (let n = 0; n < 120 && (await page.locator(row).count()) === 0; n += 1) {
      const shelf = page.locator('main button', { hasText: '[+]' }).first();
      if ((await shelf.count()) > 0) await shelf.click().catch(() => undefined);
      await sleep(600);
    }
    if (await key.waitFor({ state: 'attached', timeout: 30000 }).then(() => true, () => false)) break;
    if (attempt === 3) throw new Error('the song row never appeared');
  }
  await sleep(1500);
  await dismissAsks(page);
  await key.evaluate((n) => n.click());
  await page.waitForSelector('[data-bar-prompt]', { timeout: 15000 });
  await page.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
  await waitFor(() => page.evaluate(() => document.querySelector('[data-bar-drop="music"]')?.getAttribute('data-bar-playing') === 'true'), 80);
  await sleep(1000);
  await dismissAsks(page);
}

/** A room with a video, by the page's own keys: the second bar. */
async function openRoom(page) {
  await page.evaluate(() => [...document.querySelectorAll('a, button')].find((n) => n.textContent.includes('ALL CATEGORIES'))?.click());
  await sleep(800);
  await page.waitForFunction(
    () => {
      if (document.querySelector('button[aria-label=\'Play "A Driven Video" here\']') !== null) return true;
      const cat = [...document.querySelectorAll('a, button')].find((n) => /VIDEOS \(1\)/.test(n.textContent));
      if (cat !== undefined) { if (Date.now() - (window.__catAt ?? 0) > 10000) { window.__catAt = Date.now(); cat.click(); } return false; }
      const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
      (shut.find((n) => n.textContent.includes('A Driven Video')) ?? shut.find((n) => n.textContent.includes('[+]')))?.click();
      return false;
    },
    null,
    { timeout: 150000, polling: 500 },
  );
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "A Driven Video" here\']').click());
  await page.waitForSelector('[data-dock-window="stream"] video[data-watch-video]', { timeout: 60000 });
  await page.waitForSelector('[data-bars-foot][data-bars="both"]', { timeout: 60000 });
  await sleep(1500);
  // The room's video is five seconds long: looped, so the room bar keeps its sound and time line for as long as this looks at them.
  await page.evaluate(() => document.querySelector('[data-bars-foot] [data-room-loop="off"]')?.click());
  await sleep(500);
}

/** Where the keyboard is, in words. */
const where = (page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    if (a === null || a === document.body) return { place: 'page start', bar: null, name: '', key: null };
    const bar = a.closest('[data-bar-slot]')?.getAttribute('data-bar-slot') ?? (a.closest('[data-bar-drop="music"]') ? 'personal' : a.closest('[data-stream-bar]') ? 'room' : null);
    const place = bar !== null ? `${bar} bar` : a.closest('nav[aria-label="Modules"]') ? 'top bar' : a.closest('[data-dock]') ? 'dock' : a.closest('[data-dock-window]') ? `window ${a.closest('[data-dock-window]').getAttribute('data-dock-window')}` : a.closest('[data-site-window="head"]') ? 'title line' : 'other';
    return { place, bar, name: (a.getAttribute('aria-label') ?? a.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), key: a.getAttribute('data-drive-key') };
  });

/** Every key a bar shows that can be pressed, whatever its Tab order, each marked with its own name `<bar>-<n>`. */
const markKeys = (page, scope) =>
  page.evaluate((selector) => {
    const out = [];
    for (const [bar, root] of selector) {
      const found = document.querySelector(root);
      if (found === null) continue;
      const keys = [...found.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex]')].filter((n) => !n.matches('[data-bar-resize], :disabled') && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden');
      keys.forEach((n, i) => {
        n.setAttribute('data-drive-key', `${bar}-${i}`);
        out.push({ id: `${bar}-${i}`, bar, name: (n.getAttribute('aria-label') ?? n.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 30), slider: n.matches('input[type="range"]') });
      });
    }
    return out;
  }, scope);
const SLOTS = [['personal', '[data-bar-slot="personal"] [data-bar-body]'], ['room', '[data-bar-slot="room"] [data-bar-body]']];
const byKey = (id) => `[data-drive-key="${id}"]`;
const onKey = (page) => page.evaluate(() => document.activeElement?.getAttribute('data-drive-key') ?? null);

/** Presses of `key` from the focused place until `done(where)`; the places passed, in order. */
async function walkTo(page, key, done, limit = 250) {
  const passedBy = [];
  for (let n = 1; n <= limit; n += 1) {
    await page.keyboard.press(key);
    const at = await where(page);
    if (done(at)) return { n, passedBy };
    passedBy.push(at.place);
  }
  return { n: null, passedBy };
}
const tally = (places) => Object.entries(places.reduce((sum, place) => ({ ...sum, [place]: (sum[place] ?? 0) + 1 }), {})).map(([place, n]) => `${place} ${n}`).join(', ');

/** How many Tab stops each bar holds, as the browser has them. */
const stops = (page) =>
  page.evaluate(() => Object.fromEntries(['personal', 'room'].map((bar) => [bar, [...document.querySelectorAll(`[data-bar-slot="${bar}"] [data-bar-body] :is(button, a[href], input, select, textarea, summary, [tabindex])`)].filter((n) => n.tabIndex >= 0 && !n.disabled && n.getClientRects().length > 0).map((n) => (n.getAttribute('aria-label') ?? n.textContent).trim().slice(0, 24))])));

/** Where each bar's Tab stop is, in words: PLAY, or the name of whatever else holds it. */
const stopNames = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-bar-slot] [data-bar-body]')]
      .map((body) => {
        const on = [...body.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex]')].filter((n) => n.tabIndex >= 0 && !n.disabled && n.getClientRects().length > 0);
        return `${body.closest('[data-bar-slot]').getAttribute('data-bar-slot')}:${on.map((n) => (n.closest('[data-bar-key="play"]') ? 'PLAY' : (n.getAttribute('aria-label') ?? n.textContent).trim().slice(0, 24))).join('+')}`;
      })
      .join(', '),
  );
/** The same once it reads `wanted`, or what it still reads after a few seconds. */
async function stopsBecome(page, wanted) {
  await waitFor(async () => (await stopNames(page)) === wanted, 20);
  return stopNames(page);
}

/** Whether an arrow gets to the page's own listeners untouched. */
async function arrowReachesPage(page, key) {
  await page.evaluate(() => {
    window.__arrow = null;
    document.addEventListener('keydown', (event) => { window.__arrow = !event.defaultPrevented; }, { once: true });
  });
  await page.keyboard.press(key);
  await sleep(200);
  return (await page.evaluate(() => window.__arrow)) === true;
}

/** The dock's keys, as drawn: each one's name, box and classes, to hold it against what stood before. */
const dockLook = (page) => page.evaluate(() => [...document.querySelectorAll('[data-dock] button')].map((n) => { const r = n.getBoundingClientRect(); return `${(n.getAttribute('aria-label') ?? n.textContent).trim().slice(0, 14)}|${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}|${n.className}`; }).join(' ; '));
/** What holds a Tab stop in the dock, by which key it is. */
const dockStops = (page) => page.evaluate(() => [...document.querySelectorAll('[data-dock] :is(button, a[href], input, [tabindex])')].filter((n) => n.tabIndex >= 0 && !n.disabled && n.getClientRects().length > 0).map((n) => n.getAttribute('data-dock-key') ?? (n.hasAttribute('data-dock-hide') ? 'hide arrow' : n.textContent.trim())).join('+'));
const onDock = (page) => page.evaluate(() => { const a = document.activeElement; return a?.closest('[data-dock]') ? (a.getAttribute('data-dock-key') ?? (a.hasAttribute('data-dock-hide') ? 'hide arrow' : a.textContent.trim())) : null; });

/** Round the dock by RIGHT from where the keyboard is: the keys met, those with no ring, and whether it came back. */
async function dockRound(page) {
  const start = await onDock(page);
  const met = [];
  const ringless = [];
  for (let n = 0; n < 40; n += 1) {
    const at = await onDock(page);
    met.push(at);
    const ring = await page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return a.matches(':focus-visible') && ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'); });
    if (!ring) ringless.push(at);
    await page.keyboard.press('ArrowRight');
    if ((await onDock(page)) === start) return { met, ringless, came: true };
  }
  return { met, ringless, came: false };
}

/** The dock's own checks, with the site as drawn at 1280. */
async function theDock(page) {
  console.log('8. the dock');
  // Tall enough that the dock stands whole: at 800 it tucks behind the bars, and a press at its middle is the bar's.
  await page.setViewportSize({ width: 1280, height: 900 });
  await blur(page);
  await page.mouse.click(2, 300);
  await sleep(1200);
  console.log(`  DOCK-LOOK signed in: ${await dockLook(page)}`);
  const count = await page.locator('[data-dock] button').count();
  check((await dockStops(page)) === 'os', 'the dock is one Tab stop, on OS the first time', await dockStops(page));
  check(await page.evaluate(() => document.querySelector('[data-dock]').getAttribute('role') === 'toolbar' && document.querySelector('[data-dock] nav[aria-label="DOCK"]') !== null), 'it says it is a toolbar and stays the DOCK landmark');
  const os = page.locator('[data-dock-key="os"]');
  await page.keyboard.press('Tab');
  await os.focus();
  const all = await dockRound(page);
  check(all.came && new Set(all.met).size === count && count >= 8, 'RIGHT goes round every dock key and back', `${new Set(all.met).size} of ${count}`);
  check(all.ringless.length === 0, 'every dock key shows a ring', all.ringless.join(' | '));
  await page.screenshot({ path: join(SHOTS, 'keys-dock-ring-1280.png') });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await sleep(700);
  await page.screenshot({ path: join(SHOTS, 'keys-dock-ring-1920.png') });
  await page.setViewportSize({ width: 1280, height: 900 });
  await sleep(700);
  await page.keyboard.press('ArrowLeft');
  check((await onDock(page)) === 'hide arrow', 'LEFT from the first goes round to the last', String(await onDock(page)));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const kept = await onDock(page);
  await page.keyboard.press('Tab');
  check((await onDock(page)) === null, 'one TAB leaves the dock', String(await onDock(page)));
  await page.keyboard.press('Shift+Tab');
  check((await onDock(page)) === kept, 'SHIFT+TAB comes back to the key the keyboard left', `${kept} -> ${await onDock(page)}`);

  // A window opened and shut from where the keyboard stands: the place is kept.
  const media = page.locator('[data-dock-key="media"]');
  await page.keyboard.press('Tab');
  await media.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  const opened = await page.waitForSelector('[data-dock-window="media-medium"]', { timeout: 30000 }).then(() => true, () => false);
  await sleep(800);
  check(opened && (await onDock(page)) === 'media', 'ENTER opens the MEDIA window and the keyboard stays on MEDIA', String(await onDock(page)));
  await page.keyboard.press('Escape');
  await sleep(800);
  check((await page.locator('[data-dock-window="media-medium"]').count()) === 0 && (await onDock(page)) === 'media' && (await dockStops(page)) === 'media', 'the window shut: still on MEDIA', `${await onDock(page)}, stop ${await dockStops(page)}`);
  await page.keyboard.press('ArrowRight');
  check((await onDock(page)) === 'forum', 'and the arrows walk on', String(await onDock(page)));

  // The mouse: a press does its job, and the arrows after it are the page's.
  await blur(page);
  const lit = () => os.getAttribute('aria-pressed');
  const was = await lit();
  // The key's own click: it hovers first, which unfolds the dock on a short screen, as a person's pointer does.
  await os.click();
  await sleep(500);
  check((await lit()) !== was, 'a click on a dock key does what it did', `${was} -> ${await lit()}`);
  check(await arrowReachesPage(page, 'ArrowRight') && (await onDock(page)) === 'os', 'an arrow after a click on a dock key is left to the page', String(await onDock(page)));
  await os.click();
  await sleep(500);
}

/** A visitor with no account, in a browser of their own. */
async function visitorDock(browser) {
  console.log('9. a visitor with no account');
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(() => {
    window.localStorage.setItem('debaser.lost-account.never.v1', '1');
    window.localStorage.setItem('debaser.tour.v2', 'skipped');
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('[data-dock][data-dock-settled]', { timeout: 120000 });
  await sleep(3000);
  await dismissAsks(page);
  await sleep(1000);
  console.log(`  DOCK-LOOK visitor: ${await dockLook(page)}`);
  const count = await page.locator('[data-dock] button').count();
  const stops = await dockStops(page);
  check(count >= 2 && stops !== '' && !stops.includes('+'), 'the visitor\'s dock is one Tab stop', `${stops} of ${count} keys`);
  await page.keyboard.press('Tab');
  await page.locator('[data-dock] button').first().focus();
  const all = await dockRound(page);
  check(all.came && new Set(all.met).size === count, 'and the arrows reach every one', `${new Set(all.met).size} of ${count}: ${all.met.join(' | ')}`);
  await context.close();
}

/** Walks a bar by DOWN from the key that has the keyboard until it comes round: the keys met, and those that showed no ring. */
async function round(page) {
  const met = [];
  const ringless = [];
  const start = await onKey(page);
  for (let n = 0; n < 60; n += 1) {
    const state = await page.evaluate(() => {
      const a = document.activeElement;
      const s = getComputedStyle(a);
      return { key: a.getAttribute('data-drive-key'), ring: a.matches(':focus-visible') && ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none') };
    });
    met.push(state.key);
    if (!state.ring) ringless.push(state.key);
    await page.keyboard.press('ArrowDown');
    if ((await onKey(page)) === start) return { met, ringless, came: true };
  }
  return { met, ringless, came: false };
}

/** The boxes of everything in the foot, to prove the words move nothing. */
const boxes = (page) => page.evaluate(() => [...document.querySelectorAll('[data-bars-foot] button, [data-bars-foot] [data-bar-led], [data-dock]')].map((n) => { const r = n.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`; }).join(' '));
const words = (page) => page.evaluate(() => document.querySelector('[data-bar-key-hint]')?.textContent ?? '');
const blur = (page) => page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  mkdirSync(SHOTS, { recursive: true });
  const items = [mk('drive-sound-a', 'audio', 'audio/mpeg', SOUND, 'Driven Sound A'), mk('drive-video', 'video', 'video/webm', VIDEO, 'A Driven Video')];
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(seed, items);
  await context.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(180) }));
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));

  console.log('1. one bar, full width');
  await playSong(page);
  await page.waitForSelector('[data-bars-foot][data-bars="personal"]', { timeout: 30000 });
  await sleep(1000);
  // Before this drive has put the keyboard anywhere: where the first Tab would land.
  let landing = await stopsBecome(page, 'personal:PLAY');
  check(landing === 'personal:PLAY', 'the first Tab into the bar lands on PLAY', landing);
  let keys = await markKeys(page, SLOTS);
  let held = await stops(page);
  check(held.personal.length === 1, 'the one bar is one Tab stop', `${held.personal.length}: ${held.personal.slice(0, 5).join(' | ')}`);
  // Round from PLAY and back to it, so PLAY is the key this bar remembers below.
  await page.keyboard.press('Tab');
  await page.locator('[data-bar-slot="personal"] [data-bar-body] [data-bar-key="play"]').focus();
  let all = await round(page);
  check(all.came && new Set(all.met).size === keys.length, 'the arrows go round every key and come back', `${new Set(all.met).size} of ${keys.length}`);

  console.log('2. both bars: the way to the top bar');
  await openRoom(page);
  // The room bar's PLAY is drawn in after the bar itself: the stop must move to it with nothing focused there yet.
  landing = await stopsBecome(page, 'personal:PLAY, room:PLAY');
  check(landing === 'personal:PLAY, room:PLAY', 'the first Tab into each bar lands on PLAY, the room bar too', landing);
  keys = await markKeys(page, SLOTS);
  const mine = keys.filter((k) => k.bar === 'personal');
  const theirs = keys.filter((k) => k.bar === 'room');
  check(mine.length >= 8 && theirs.length >= 6, 'both bars are up, with their keys', `${mine.length} + ${theirs.length} keys`);
  const top = (at) => at.place === 'top bar';
  for (const [label, id] of [['the personal bar\'s first key', mine[0].id], ['the room bar\'s last key', theirs[theirs.length - 1].id]]) {
    for (const press of ['Tab', 'Shift+Tab']) {
      await page.locator(byKey(id)).focus();
      const way = await walkTo(page, press, top);
      console.log(`  -- from ${label}: ${press} ${way.n} presses to the top bar (passes: ${tally(way.passedBy)})`);
      if (label.startsWith('the personal') && press === 'Tab') check(way.n !== null && way.n <= 25 && way.passedBy.filter((place) => place === 'dock').length === 1, 'TAB from the bar to the top bar: 25 presses at most, the dock one of them', `${way.n} (${tally(way.passedBy)})`);
    }
  }
  const slow = [];
  for (const k of keys) {
    await page.locator(byKey(k.id)).focus();
    await page.keyboard.press('Tab');
    const at = await where(page);
    // A bar's handles (none while both are docked) would be their own stops; a docked bar is left at once.
    if (at.bar === k.bar) slow.push(`${k.bar}:${k.name} -> ${at.name}`);
  }
  check(slow.length === 0, 'from every bar key, ONE Tab leaves that bar', slow.slice(0, 5).join(' | '));
  await page.keyboard.press('Tab');
  await page.locator(byKey(mine[0].id)).focus();
  const out = await walkTo(page, 'Tab', (at) => at.bar === null);
  check(out.n !== null && out.n <= 2, 'from the personal bar, two Tabs are past both bars', String(out.n));

  console.log('3. each bar: one stop, every key, the ring, the memory');
  held = await stops(page);
  check(held.personal.length === 1 && held.room.length === 1, 'one Tab stop in each bar', `personal ${held.personal.length}, room ${held.room.length}`);
  check(await page.evaluate(() => ['personal', 'room'].every((bar) => document.querySelector(`[data-bar-slot="${bar}"] [data-bar-body]`).getAttribute('role') === 'toolbar')), 'each bar says it is a toolbar');
  await page.keyboard.press('Tab');
  for (const [name, set] of [['personal', mine], ['room', theirs]]) {
    await page.locator(byKey(set[0].id)).focus();
    await page.keyboard.press('Shift');
    all = await round(page);
    const missed = set.filter((k) => !all.met.includes(k.id)).map((k) => k.name);
    check(all.came && missed.length === 0, `${name}: DOWN goes round every key`, `${new Set(all.met).size} of ${set.length}${missed.length ? ', missed ' + missed.join(' | ') : ''}`);
    check(all.ringless.length === 0, `${name}: every key shows a ring`, all.ringless.map((id) => keys.find((k) => k.id === id)?.name).join(' | '));
  }
  await page.locator(byKey(mine[1].id)).focus();
  await page.keyboard.press('ArrowLeft');
  check((await onKey(page)) === mine[0].id, 'LEFT goes back one key', String(await onKey(page)));
  await page.keyboard.press('ArrowLeft');
  check((await onKey(page)) === mine[mine.length - 1].id, 'and from the first round to the last', String(await onKey(page)));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const kept = await onKey(page);
  await page.keyboard.press('Tab');
  check((await where(page)).bar === 'room', 'TAB goes to the room bar', (await where(page)).place);
  await page.keyboard.press('Shift+Tab');
  check((await onKey(page)) === kept, 'SHIFT+TAB comes back to the key the keyboard left', `${kept} -> ${await onKey(page)}`);
  // Greyed out for a while with the keyboard elsewhere, then back: the stop goes to another key and returns.
  await page.keyboard.press('Tab');
  const stopIn = () => page.evaluate(() => [...document.querySelectorAll('[data-bar-slot="personal"] [data-bar-body] [data-drive-key]')].filter((n) => n.tabIndex >= 0 && !n.disabled).map((n) => n.getAttribute('data-drive-key')).join('+'));
  await page.locator(byKey(kept)).evaluate((n) => { n.disabled = true; });
  const meanwhile = await stopIn();
  await page.locator(byKey(kept)).evaluate((n) => { n.disabled = false; });
  const returned = await stopIn();
  check(meanwhile !== kept && meanwhile !== '' && returned === kept, 'a remembered key greyed for a while gets the stop back', `${kept} -> ${meanwhile} -> ${returned}`);

  await page.keyboard.press('Tab');
  console.log('4. sliders, ENTER and SPACE, the dots, the swap');
  const sliders = keys.filter((k) => k.slider);
  check(sliders.length >= 1, 'there is a slider in a bar to try', sliders.map((k) => `${k.bar}:${k.name}`).join(' | '));
  for (const k of sliders) {
    const slider = page.locator(byKey(k.id));
    await slider.focus();
    // The slider's own arrows: it says so itself (an input event), wherever its value stands (the seek bar may be at its end).
    await slider.evaluate((n) => {
      window.__moved = 0;
      n.addEventListener('input', () => { window.__moved += 1; });
    });
    await page.keyboard.press('ArrowLeft');
    await sleep(200);
    const afterLeft = await onKey(page);
    await page.keyboard.press('ArrowRight');
    await sleep(200);
    const moved = await page.evaluate(() => window.__moved);
    check(moved >= 1 && afterLeft === k.id && (await onKey(page)) === k.id, `${k.bar} ${k.name}: LEFT and RIGHT change it and the keyboard stays`, `${moved} change(s), on ${await onKey(page)}`);
    if (/volume/i.test(k.name)) {
      const before = await slider.inputValue();
      await page.keyboard.press('ArrowDown');
      const next = await onKey(page);
      await page.keyboard.press('ArrowUp');
      check(next !== k.id && (await onKey(page)) === k.id && (await slider.inputValue()) === before, `${k.bar} ${k.name}: DOWN and UP walk off and back, the value kept`, `${before} -> ${await slider.inputValue()}, ${next}`);
    }
  }
  const loop = mine.find((k) => /loop/i.test(k.name));
  const pressed = () => page.locator(byKey(loop.id)).getAttribute('aria-pressed');
  await page.locator(byKey(loop.id)).focus();
  const first = await pressed();
  await page.keyboard.press('Enter');
  await sleep(300);
  const second = await pressed();
  await page.keyboard.press('Space');
  await sleep(300);
  check(second !== first && (await pressed()) === first, 'ENTER and SPACE press the key the keyboard is on', `${first} -> ${second} -> ${await pressed()}`);
  const dots = mine.find((k) => /More keys/i.test(k.name));
  if (dots) {
    await page.locator(byKey(dots.id)).focus();
    await page.keyboard.press('Enter');
    const inside = await waitFor(() => page.evaluate(() => document.activeElement?.closest('[data-bar-more-panel]') !== null), 20);
    check(inside, 'ENTER on the dots opens the list and goes into it');
    await page.keyboard.press('Escape');
    await sleep(300);
    check((await onKey(page)) === dots.id, 'ESC shuts it and the keyboard is back on the dots', String(await onKey(page)));
  } else check(false, 'a dots key to try', mine.map((k) => k.name).join(' | '));
  const grip = page.locator('[data-bar-grip="personal"]');
  const order = () => page.locator('[data-bars-foot]').getAttribute('data-bars-order');
  await grip.focus();
  const o0 = await order();
  await page.keyboard.press('ArrowRight');
  await sleep(300);
  check((await order()) === o0 && (await where(page)).bar === 'personal' && (await page.evaluate(() => !document.activeElement.hasAttribute('data-bar-grip'))), 'RIGHT on the name walks on and swaps nothing', `${o0} -> ${await order()}`);
  await grip.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await sleep(500);
  check((await order()) !== o0, 'SHIFT + RIGHT on the name swaps the two bars', `${o0} -> ${await order()}`);
  await page.locator('[data-bar-grip="personal"]').focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await sleep(500);
  check((await order()) === o0, 'and SHIFT + LEFT swaps them back', String(await order()));

  await page.keyboard.press('Tab');
  console.log('5. a floating bar');
  await grip.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-bar-floating="true"]', { timeout: 10000 });
  await sleep(600);
  check(await page.evaluate(() => document.activeElement?.getAttribute('data-bar-grip') === 'personal'), 'ENTER on the name lifts it, the keyboard stays on the name', (await where(page)).name);
  held = await stops(page);
  check(held.personal.length === 4, 'floating: its name, its keys and its two edges are the stops', `${held.personal.length}: ${held.personal.join(' | ')}`);
  const at = await grip.boundingBox();
  await page.keyboard.press('ArrowUp');
  await sleep(250);
  const moved = await grip.boundingBox();
  check(moved.y === at.y - 24, 'ARROW UP on a floating name still moves the bar', `${at.y} -> ${moved.y}`);
  await page.keyboard.press('Tab');
  const key = await page.evaluate(() => ({ grip: document.activeElement.hasAttribute('data-bar-grip'), bar: document.activeElement.closest('[data-bar-slot]')?.getAttribute('data-bar-slot') }));
  check(!key.grip && key.bar === 'personal', 'TAB from the name goes to its keys', (await where(page)).name);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await sleep(250);
  const still = await grip.boundingBox();
  check(still.x === moved.x && still.y === moved.y && (await where(page)).bar === 'personal', 'the arrows among its keys walk and move nothing', `${moved.x},${moved.y} -> ${still.x},${still.y}`);
  await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.activeElement.getAttribute('data-bar-resize') === 'left'), 'TAB on to its left edge', (await where(page)).name);
  const edge = () => page.evaluate(() => Math.round(document.querySelector('[data-bar-slot="personal"] [data-bar-body]').getBoundingClientRect().width));
  const w0 = await edge();
  // RIGHT on the left edge narrows: a bar standing at the screen's side cannot grow that way.
  await page.keyboard.press('ArrowRight');
  await sleep(250);
  check((await edge()) !== w0, 'an arrow on the edge still resizes', `${w0} -> ${await edge()}`);
  await grip.focus();
  await page.keyboard.press('Enter');
  await sleep(700);
  held = await stops(page);
  check(held.personal.length === 1 && (await page.locator('[data-bar-floating="true"]').count()) === 0, 'docked again: one stop again', `${held.personal.length}: ${held.personal.join(' | ')}`);

  console.log('6. the words, and the mouse');
  keys = await markKeys(page, SLOTS);
  await blur(page);
  await page.mouse.click(2, 300);
  const before = await boxes(page);
  check((await words(page)) === '', 'no words while the keyboard is elsewhere', await words(page));
  const back = keys.find((k) => k.bar === 'room' && /queue/i.test(k.name)) ?? keys.find((k) => k.bar === 'room');
  const trace = () => page.evaluate(() => { const a = document.activeElement; return `${a.getAttribute('data-drive-key')} "${(a.getAttribute('aria-label') ?? a.textContent).trim().slice(0, 20)}" ring=${a.matches(':focus-visible')} words=${document.querySelector('[data-bar-key-hint]') !== null}`; });
  await page.keyboard.press('Tab');
  await page.locator(byKey(back.id)).focus();
  console.log(`  -- after a click elsewhere, put on a key by the page: ${await trace()}`);
  await page.keyboard.press('ArrowDown');
  await sleep(100);
  console.log(`  -- DOWN: ${await trace()}`);
  await page.keyboard.press('ArrowUp');
  await sleep(200);
  console.log(`  -- UP: ${await trace()}`);
  check(/ARROWS GO FROM KEY TO KEY. TAB LEAVES/.test(await words(page)), 'the keyboard in a bar: the words are on screen', await words(page));
  const after = await boxes(page);
  const movedBoxes = before.split(' ').map((box, i) => [box, after.split(' ')[i]]).filter(([was, is]) => was !== is);
  check(after === before, 'and nothing in the foot or the dock moved', movedBoxes.slice(0, 6).map(([was, is]) => `${was} -> ${is}`).join(' | '));
  await page.screenshot({ path: join(SHOTS, 'keys-ring-words-1280.png') });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await sleep(700);
  keys = await markKeys(page, SLOTS);
  const volume = keys.find((k) => k.slider && /volume/i.test(k.name));
  const playKey = keys.find((k) => k.bar === 'personal' && /^(Play|Pause)$/.test(k.name));
  await page.keyboard.press('Tab');
  await page.locator(byKey(playKey.id)).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await sleep(200);
  await page.screenshot({ path: join(SHOTS, 'keys-ring-words-1920.png') });
  if (volume) {
  await page.keyboard.press('Tab');
    await page.locator(byKey(volume.id)).focus();
    await page.keyboard.press('Shift');
    await sleep(200);
    check(/UP OR DOWN GOES TO THE NEXT KEY/.test(await words(page)), 'on a slider the words say how to go on', await words(page));
    await page.screenshot({ path: join(SHOTS, 'keys-slider-1920.png') });
  }
  await blur(page);
  const playAt = await page.locator(byKey(playKey.id)).boundingBox();
  const label = () => page.locator(byKey(playKey.id)).getAttribute('aria-label');
  const l0 = await label();
  await page.mouse.click(playAt.x + playAt.width / 2, playAt.y + playAt.height / 2);
  await sleep(500);
  check((await label()) !== l0, 'a press with the mouse still works', `${l0} -> ${await label()}`);
  check((await words(page)) === '', 'and brings no words', await words(page));
  // A key clicked, then an arrow: the arrow is the page's, and the keyboard stays where the mouse left it (drive-bar-arrows too).
  const loopId = keys.find((k) => k.bar === 'personal' && /loop/i.test(k.name)).id;
  const loopAt = await page.locator(byKey(loopId)).boundingBox();
  await page.mouse.click(loopAt.x + loopAt.width / 2, loopAt.y + loopAt.height / 2);
  await page.mouse.click(loopAt.x + loopAt.width / 2, loopAt.y + loopAt.height / 2);
  await sleep(300);
  await page.keyboard.press('ArrowDown');
  await sleep(300);
  check((await onKey(page)) === loopId, 'an arrow after a click on a bar key walks nowhere', String(await onKey(page)));
  await blur(page);
  if (volume) {
    const slider = await page.locator(byKey(volume.id)).boundingBox();
    await page.mouse.click(slider.x + slider.width * 0.7, slider.y + slider.height / 2);
    await sleep(300);
    check((await words(page)) === '', 'nor does a press on the volume', await words(page));
  }

  console.log('7. a narrow window');
  await blur(page);
  await page.setViewportSize({ width: 900, height: 800 });
  await sleep(1500);
  const narrow = await markKeys(page, [['only', '[data-bar-drop="music"], [data-stream-bar]']]);
  const narrowStops = await page.evaluate(() => [...document.querySelector('[data-bar-drop="music"], [data-stream-bar]').querySelectorAll('button, a[href], input, select, [tabindex]')].filter((n) => n.tabIndex >= 0 && !n.disabled && n.getClientRects().length > 0).length);
  check((await page.locator('[data-bars-foot]').count()) === 0 && narrow.length > 4 && narrowStops === 1, 'under 1000 wide the one bar is one Tab stop', `${narrowStops} stop(s), ${narrow.length} keys`);
  await page.keyboard.press('Tab');
  await page.locator(byKey(narrow[0].id)).focus();
  await page.keyboard.press('Shift');
  all = await round(page);
  check(all.came && new Set(all.met).size === narrow.length, 'and the arrows go round every key', `${new Set(all.met).size} of ${narrow.length}`);

  await theDock(page);
  await visitorDock(browser);

  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
