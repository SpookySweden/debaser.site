/* PLAYER BARS 6 (l2-bars-6): the help line for the keyboard only, a bar picked up by any empty part, wide edges that float a docked bar, and a LIVE room. See the header of the main part below. */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const THEME = args.includes('--theme') ? args[args.indexOf('--theme') + 1] : null;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};
const pageErrors = [];
const SOUND = 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
/** A silent minute of sound (8 kHz, 8 bit, mono), so the song is still playing when the room comes. */
function wav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const mk = (id, kind, mime, src, title) => ({ id, kind, bucket: 'x', path: 'x', src, sha256: 'x' + id, bytes: 1000, mime, length: '0:05', title, credit: '', tags: [], source: 'upload', uploadedBy: 'drive-user', uploadedByLabel: 'TEST DRIVE', createdAt: new Date().toISOString() });

function seed(items, theme) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const id = '00000000-0000-4000-8000-0000000000b2';
      const user = { id, email: 'drive-bars@debaser.site', displayName: 'BARS DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [user], sessionUserId: id }));
    }
    if (localStorage.getItem('debaser.media.items.v1') === null) localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
  } catch {}
}

const foot = (page) =>
  page.evaluate(() => {
    const f = document.querySelector('[data-bars-foot]');
    if (f === null) return null;
    const rect = (n) => (n === null ? null : (({ left, right, top, width, height }) => ({ left: Math.round(left), right: Math.round(right), top: Math.round(top), width: Math.round(width), height: Math.round(height) }))(n.getBoundingClientRect()));
    const body = (name) => document.querySelector(`[data-bar-slot="${name}"] [data-bar-body]`);
    return {
      bars: f.getAttribute('data-bars'),
      order: f.getAttribute('data-bars-order'),
      carrying: f.getAttribute('data-bars-carrying'),
      personal: rect(body('personal')),
      room: rect(body('room')),
      reserve: document.documentElement.style.getPropertyValue('--bottom-bar'),
      names: [...f.querySelectorAll('[data-bar-name]')].map((n) => n.getAttribute('data-bar-name') + ':' + n.textContent),
      swapKeys: f.querySelectorAll('[data-bar-swap-key]').length,
      scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
/**
 * What is wrong with how the bars sit (empty when nothing): a key or display leaving its own bar, any two keys or displays of one bar on
 * top of each other, the song's title or time not readable in PERSONAL's display, bars not one height with one top line (halves), the
 * room's picture on PERSONAL, the TV missing from ROOM while a video plays.
 */
const music = (page) => page.evaluate(() => { const b = document.querySelector('[data-bar-drop="music"]'); return { n: b === null ? 0 : 1, paused: b === null || b.getAttribute('data-bar-playing') !== 'true', src: b?.getAttribute('data-bar-track') ?? '' }; });
const barWords = (page) => page.evaluate(() => (document.querySelector('[data-bar-drop="music"] [data-bar-led]')?.textContent ?? '').replace(/\s+/g, ' ').trim());
async function waitFor(fn, tries = 40) {
  let value = null;
  for (let i = 0; i < tries; i += 1) {
    value = await fn();
    if (value) return value;
    await sleep(250);
  }
  return value;
}
const shot = async (page, name) => {
  if (SHOTS) await page.screenshot({ path: join(SHOTS, (THEME ?? 'fresh') + '-' + name) });
};

async function dismissAsks(page) {
  for (const text of ['[ KEEP IT PRIVATE ]', 'NOT NOW', '[ KEEP THESE SETTINGS ]', '[ I NEVER HAD ONE ]', '[ SKIP ]']) {
    const key = page.getByText(text, { exact: false });
    if ((await key.count()) > 0) await key.first().click({ timeout: 2000 }).catch(() => undefined);
  }
}

async function openFiles(page, kind, row = null) {
  await page.goto(`${BASE}/files${kind === '' ? '' : `?kind=${kind}`}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar], [data-bars-foot]', { timeout: 120000 });
  await dismissAsks(page);
  await sleep(1500);
  // With the row wanted named, the shelf is opened until THE ROW is there (a loaded host draws the catalogue late: a shelf key that is not drawn yet is
  // waited for, where the old loop gave up at once and the row never came: the "song row never appeared" runs of 2026-12-21/22). Fixed times only for the first look.
  for (let n = 0; n < (row === null ? 4 : 120); n += 1) {
    if (row !== null && (await page.locator(row).count()) > 0) break;
    const shelf = page.locator('main button', { hasText: '[+]' }).first();
    if ((await shelf.count()) === 0) {
      if (row === null) break;
      await sleep(500);
      continue;
    }
    await shelf.click().catch(() => undefined);
    await sleep(row === null ? 400 : 600);
  }
}

/** The music on the bar: the first sound file's TO BAR key, PLAY NOW. */
async function playSong(page) {
  const key = page.locator('li.rule-pixel:has-text("Driven Sound A") [data-bar-send]').first();
  // The shelf sometimes is not drawn on the first load of a cold dev server: look again, up to three times.
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await openFiles(page, 'audio', 'li.rule-pixel:has-text("Driven Sound A") [data-bar-send]');
    if (await key.waitFor({ state: 'attached', timeout: 120000 }).then(() => true, () => false)) break;
    if (attempt === 3) throw new Error('the song row never appeared');
  }
  await sleep(1500);
  await dismissAsks(page);
  await key.evaluate((n) => n.click());
  await page.waitForSelector('[data-bar-prompt]', { timeout: 15000 });
  await page.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
  await waitFor(async () => (await music(page)).paused === false, 80);
}

/** A room with a video: the catalogue's `Play "A Driven Video" here`. */
async function openRoom(page) {
  // By the page's own keys, so the bar's music is not dropped by a reload.
  await dismissAsks(page);
  await page.evaluate(() => [...document.querySelectorAll('a, button')].find((n) => n.textContent.includes('ALL CATEGORIES'))?.click());
  await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll('a, button')].find((n) => /VIDEOS \(1\)/.test(n.textContent))?.click());
  await sleep(800);
  await page
    .waitForFunction(
      () => {
        if (document.querySelector('button[aria-label=\'Play "A Driven Video" here\']') !== null) return true;
        // The front page again (the first click can land before the page is awake): open the videos category.
        const cat = [...document.querySelectorAll('a, button')].find((n) => /VIDEOS \(1\)/.test(n.textContent));
        // Once in ten seconds: pressed every poll, a slow host re-opened the category before its rows were drawn, and they never came (l2-bars-6).
        if (cat !== undefined) { if (Date.now() - (window.__catAt ?? 0) > 10000) { window.__catAt = Date.now(); cat.click(); } return false; }
        const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
        (shut.find((n) => n.textContent.includes('A Driven Video')) ?? shut.find((n) => n.textContent.includes('[+]')))?.click();
        return false;
      },
      null,
      { timeout: 150000, polling: 500 },
    )
    .catch(async (error) => {
      console.log('  -- the page said:', JSON.stringify(await page.evaluate(() => document.body.innerText.slice(0, 900))));
      console.log('  -- its buttons:', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('main button, main a')].map((n) => (n.getAttribute('aria-label') ?? n.textContent).trim().slice(0, 40)).filter(Boolean).slice(0, 60))));
      console.log('  -- the url:', page.url());
      throw error;
    });
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "A Driven Video" here\']').click());
  await page.waitForSelector('[data-dock-window="stream"] video[data-watch-video]', { timeout: 60000 });
}


const slotInfo = (page, name) =>
  page.evaluate((n) => {
    const slot = document.querySelector(`[data-bar-slot="${n}"]`);
    if (slot === null) return null;
    const r = (slot.querySelector('[data-bar-body]') ?? slot).getBoundingClientRect();
    return { floating: slot.getAttribute('data-bar-floating') === 'true', carried: slot.getAttribute('data-bar-carried') === 'true', left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) };
  }, name);
const centre = (page, selector) => page.$eval(selector, (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
// The places are the saved module choices' `bars` part (the dock's pattern); the browser's copy of them is what a drive can read.
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('debaser-modules-v2') ?? 'null')?.bars ?? null);
const probe = (page, x, y) => page.evaluate(([px, py]) => { const chain = document.elementsFromPoint(px, py).slice(0, 4).map((n) => n.tagName.toLowerCase() + (n.getAttribute('data-bar-grip') ? '[grip=' + n.getAttribute('data-bar-grip') + ']' : '') + (n.getAttribute('data-bar-resize') ? '[resize=' + n.getAttribute('data-bar-resize') + ']' : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.split(' ')[0] : '')); return chain.join(' > '); }, [x, y]);
async function dragGrip(page, name, to, { release = true } = {}) {
  const from = await centre(page, `[data-bar-grip="${name}"]`);
  console.log('  .. grip', name, 'at', Math.round(from.x), Math.round(from.y), 'hits', await probe(page, from.x, from.y));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const steps = 16;
  for (let i = 1; i <= steps; i += 1) await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
  await sleep(300);
  if (release) {
    await page.mouse.up();
    await sleep(450);
  }
  return from;
}
async function dragEdge(page, name, edge, dx) {
  const p = await centre(page, `[data-bar-resize-for="${name}"][data-bar-resize="${edge}"]`);
  console.log('  .. edge', name, edge, 'at', Math.round(p.x), Math.round(p.y), 'hits', await probe(page, p.x, p.y));
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) await page.mouse.move(p.x + (dx * i) / 10, p.y);
  await page.mouse.up();
  await sleep(300);
}


const WIDTH = args.includes('--width') ? Number(args[args.indexOf('--width') + 1]) : 1440;
const HEIGHT = args.includes('--height') ? Number(args[args.indexOf('--height') + 1]) : 900;
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const OMEGA = !args.includes('--no-omega');
const wants = (id) => ONLY === null || ONLY.split(',').includes(id);

/** The help line: whether it is there, where, and whether anything stands over any part of it. */
const hintState = (page) =>
  page.evaluate(() => {
    const hint = document.querySelector('[data-bar-key-hint]');
    const readout = document.querySelector('.cyclical-readout-label');
    const R = (n) => (n === null ? null : (({ left, right, top, bottom }) => ({ left: Math.round(left), right: Math.round(right), top: Math.round(top), bottom: Math.round(bottom) }))(n.getBoundingClientRect()));
    if (hint === null) return { hint: null, readout: R(readout) };
    const box = hint.getBoundingClientRect();
    const covered = [];
    // The help line takes no clicks, so the page would look straight through it: for this look it takes them, and gives them back after.
    const was = hint.style.pointerEvents;
    hint.style.pointerEvents = 'auto';
    for (const [fx, fy] of [[0.1, 0.25], [0.5, 0.5], [0.9, 0.25], [0.1, 0.75], [0.9, 0.75]]) {
      const x = box.left + box.width * fx;
      const y = box.top + box.height * fy;
      const top = document.elementFromPoint(x, y);
      if (top === null || top.closest('[data-bar-key-hint]') === null) covered.push(`${Math.round(x)},${Math.round(y)} is ${top === null ? 'nothing' : top.tagName.toLowerCase() + '.' + String(top.className).split(' ')[0]}`);
    }
    hint.style.pointerEvents = was;
    return { hint: R(hint), words: hint.textContent, covered, readout: R(readout), onScreen: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight };
  });

/** A spot on a bar that is nobody's key: where the mouse can take hold of the bar itself. */
const emptySpot = (page, name) =>
  page.evaluate((n) => {
    const body = document.querySelector(`[data-bar-slot="${n}"] [data-bar-body]`);
    if (body === null) return null;
    const box = body.getBoundingClientRect();
    const own = 'button, a, input, select, textarea, label, [data-bar-grip], [data-bar-led], [data-stream-bar-screen], [data-bar-resize], [data-bar-edge], [tabindex], [data-player-tv], video, canvas';
    for (let y = box.top + 4; y < box.bottom - 3; y += 3) {
      for (let x = box.left + 30; x < box.right - 30; x += 5) {
        const el = document.elementFromPoint(x, y);
        if (el === null || !body.contains(el) || el.closest(own) !== null) continue;
        return { x: Math.round(x), y: Math.round(y), cursor: getComputedStyle(el).cursor, tag: el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] };
      }
    }
    return null;
  }, name);

async function dragFrom(page, from, to, { release = true } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const steps = 14;
  for (let i = 1; i <= steps; i += 1) await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
  await sleep(250);
  if (release) {
    await page.mouse.up();
    await sleep(450);
  }
}
const edgeAt = (page, name, edge) => centre(page, `[data-bar-edge-for="${name}"][data-bar-edge="${edge}"]`);
const edgeBox = (page, sel) => page.$eval(sel, (n) => { const b = n.getBoundingClientRect(); return { width: Math.round(b.width), height: Math.round(b.height), left: Math.round(b.left), top: Math.round(b.top) }; });
const afterOpacity = (page, sel) => page.$eval(sel, (n) => getComputedStyle(n, '::after').opacity);

async function newPage(browser, items, { width = WIDTH, height = HEIGHT } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(seed, items);
  await context.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  if (THEME !== null) await context.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);
  if (OMEGA) await context.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  return { context, page };
}

const bothDocked = async (page) => waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 60);

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-angle=swiftshader'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const items = [mk('drive-sound-a', 'audio', 'audio/mpeg', SOUND, 'Driven Sound A with a long title that is nowhere near short enough for half of the screen'), mk('drive-video', 'video', 'video/webm', VIDEO, 'A Driven Video')];

  if (wants('H')) {
    console.log(`H1. the help line: the keyboard only, and never under CYCLICAL OMEGA's readout (${WIDTH}x${HEIGHT}${OMEGA ? ', CYCLICAL OMEGA on' : ''})`);
    const { context, page } = await newPage(browser, items);
    await playSong(page);
    await openRoom(page);
    await bothDocked(page);
    await sleep(1500);
    check((await page.locator('.cyclical-readout-label').count()) === (OMEGA ? 1 : 0), OMEGA ? "CYCLICAL OMEGA's readout is on the page (so the corner is really there)" : 'no readout', String(await page.locator('.cyclical-readout-label').count()));
    const grip = await centre(page, '[data-bar-slot="personal"] [data-bar-grip]');
    await page.mouse.click(grip.x, grip.y);
    await sleep(500);
    check((await page.locator('[data-bar-key-hint]').count()) === 0, 'a mouse click on the bar\'s name shows NO help line', String(await page.locator('[data-bar-key-hint]').count()));
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await sleep(200);
    // The keyboard: from the FLOAT key one step back, to the name (LEFT: a bar is one Tab stop, the arrows walk it).
    await page.focus('[data-bar-slot="personal"] [data-bar-float-key]');
    // Away and back by TAB: the arrows walk only where TAB brought the keyboard.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowLeft');
    await sleep(500);
    const on = await page.evaluate(() => document.activeElement?.getAttribute('data-bar-grip') ?? null);
    check(on === 'personal', 'LEFT from the FLOAT key puts the keyboard on PERSONAL\'s name', String(on));
    const state = await hintState(page);
    check(state.hint !== null, 'the keyboard on the name shows the help line', JSON.stringify(state));
    check(state.hint !== null && state.covered.length === 0, 'nothing stands over any part of the help line (readout, windows, the dock)', JSON.stringify(state));
    check(state.hint !== null && state.onScreen === true, 'the help line is wholly on the screen');
    if (state.hint !== null && state.readout !== null) console.log('  -- readout', JSON.stringify(state.readout), 'help line', JSON.stringify(state.hint), state.hint.left < state.readout.right && state.hint.right > state.readout.left && state.hint.top < state.readout.bottom && state.hint.bottom > state.readout.top ? '(they share the corner)' : '(apart)');
    await shot(page, `help-line-${WIDTH}.png`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, (THEME ?? 'fresh') + `-help-line-corner-${WIDTH}.png`), clip: { x: 0, y: Math.max(0, HEIGHT - 330), width: Math.min(820, WIDTH), height: Math.min(330, HEIGHT) } });
    // The press of a key while a bar was grabbed by the mouse shows it too (the mouse took the focus first).
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.mouse.click(grip.x, grip.y);
    await sleep(200);
    await page.keyboard.press('ArrowRight');
    await sleep(300);
    check((await page.locator('[data-bar-key-hint]').count()) === 1, 'after a mouse click, a key press on the name does bring the help line', String(await page.locator('[data-bar-key-hint]').count()));
    await page.keyboard.press('Tab');
    await sleep(300);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await sleep(300);
    check((await page.locator('[data-bar-key-hint]').count()) === 0, 'the help line goes when the focus leaves');
    await context.close();
  }

  if (wants('G')) {
    console.log('G2. a bar is picked up by any empty part of it');
    const { context, page } = await newPage(browser, items);
    await playSong(page);
    await openRoom(page);
    await bothDocked(page);
    await sleep(800);
    const spot = await emptySpot(page, 'personal');
    check(spot !== null, 'PERSONAL has an empty part to take hold of', JSON.stringify(spot));
    check(spot !== null && spot.cursor === 'grab', 'the cursor over it is the grabbing hand', JSON.stringify(spot));
    // A key keeps its own job: pressed and dragged away, the bar stays on the foot.
    const key = await centre(page, '[data-bar-slot="personal"] [data-bar-key="next"], [data-bar-slot="personal"] [data-bar-key="loop"]');
    await dragFrom(page, key, { x: key.x + 40, y: key.y - 300 });
    let p = await slotInfo(page, 'personal');
    check(p !== null && p.floating === false, 'dragging from a key does not lift the bar', JSON.stringify(p));
    const vol = await page.$('[data-bar-slot="personal"] input[type="range"]');
    if (vol !== null) {
      const v = await centre(page, '[data-bar-slot="personal"] input[type="range"]');
      await dragFrom(page, v, { x: v.x - 6, y: v.y - 300 });
      p = await slotInfo(page, 'personal');
      check(p !== null && p.floating === false, 'dragging from the volume does not lift the bar', JSON.stringify(p));
    }
    if (spot !== null) {
      await dragFrom(page, spot, { x: 700, y: 330 });
      p = await slotInfo(page, 'personal');
      check(p !== null && p.floating === true && Math.abs(p.top - 330) < 90, 'taken hold of at an empty part and carried up: it floats where it was let go', JSON.stringify(p));
      const again = await emptySpot(page, 'personal');
      if (again !== null) {
        // Sideways toward whichever side has the room (a bar 560 wide in a 1280 window has little on its right).
        const dir = p !== null && p.right + 140 < WIDTH ? 1 : -1;
        await dragFrom(page, again, { x: again.x + dir * 120, y: again.y - 60 });
        const q = await slotInfo(page, 'personal');
        check(q !== null && p !== null && Math.abs(q.left - p.left) > 80 && q.top < p.top - 40, 'a floating bar is moved by an empty part too', JSON.stringify({ p, q }));
      }
      await shot(page, `grab-anywhere-${WIDTH}.png`);
    }
    await context.close();
  }

  if (wants('E')) {
    console.log('G3. edges: wide, marked, and a docked bar\'s edge floats it at the new width');
    const { context, page } = await newPage(browser, items);
    await playSong(page);
    await openRoom(page);
    await bothDocked(page);
    await sleep(800);
    const count = await page.locator('[data-bar-edge]').count();
    check(count === 4, 'each docked bar has a grab at each side edge', String(count));
    if (count === 4) {
      const wide = await edgeBox(page, '[data-bar-edge-for="room"][data-bar-edge="right"]');
      check(wide.width >= 10, 'a docked bar\'s edge is 10 or more pixels wide to catch', JSON.stringify(wide));
      // A docked edge lies just inside the bar: no key of the bar may stand under it (a press there would be the edge's).
      const under = await page.evaluate(() => {
        const out = [];
        for (const h of document.querySelectorAll('[data-bar-edge]')) {
          const r = h.getBoundingClientRect();
          const body = h.closest('[data-bar-body]');
          for (const k of body.querySelectorAll('button, input, [data-bar-grip]')) {
            const b = k.getBoundingClientRect();
            if (b.width > 0 && Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1) out.push(h.getAttribute('data-bar-edge-for') + ' ' + h.getAttribute('data-bar-edge') + ' edge over "' + (k.getAttribute('aria-label') ?? k.textContent).trim().slice(0, 16) + '"');
          }
        }
        return out;
      });
      check(under.length === 0, 'no key or name stands under a docked edge', JSON.stringify(under));
      const at = await edgeAt(page, 'room', 'right');
      await page.mouse.move(at.x, at.y);
      await sleep(300);
      check((await afterOpacity(page, '[data-bar-edge-for="room"][data-bar-edge="right"]')) === '1', 'pointing at the edge draws a mark along it');
      check((await page.evaluate((a) => getComputedStyle(document.elementFromPoint(a.x, a.y)).cursor, at)) === 'ew-resize', 'and the cursor is the resize arrows');
      const r0 = await slotInfo(page, 'room');
      await dragFrom(page, at, { x: at.x - 120, y: at.y });
      const r1 = await slotInfo(page, 'room');
      check(r1 !== null && r0 !== null && r1.floating === true, 'dragging the docked ROOM bar\'s right edge in lifts it into floating, in one move', JSON.stringify({ r0, r1 }));
      check(r1 !== null && r0 !== null && Math.abs(r1.width - (r0.width - 120)) <= 6 && Math.abs(r1.left - r0.left) <= 2, 'at the new width, the left edge where it was', JSON.stringify({ r0, r1 }));
      check(r1 !== null && r1.right <= WIDTH && r1.left >= 0 && r1.top > 60, 'wholly on the screen', JSON.stringify(r1));
      const personal = await slotInfo(page, 'personal');
      check(personal !== null && personal.floating === false && personal.width > WIDTH - 40, 'PERSONAL runs the foot\'s whole width again', JSON.stringify(personal));
      await shot(page, `edge-floated-${WIDTH}.png`);
      const fw = await edgeBox(page, '[data-bar-resize-for="room"][data-bar-resize="left"]');
      check(fw.width >= 14, 'a floating bar\'s edge is 14 or more pixels wide to catch', JSON.stringify(fw));
      const fat = await centre(page, '[data-bar-resize-for="room"][data-bar-resize="left"]');
      await page.mouse.move(fat.x, fat.y);
      await sleep(300);
      check((await afterOpacity(page, '[data-bar-resize-for="room"][data-bar-resize="left"]')) === '1', 'pointing at a floating bar\'s edge draws the mark too');
      await page.mouse.move(5, 300);
      // Narrower than the least: it stops at the minimum.
      await page.click('[data-bar-slot="room"] [data-bar-float-key]');
      await sleep(500);
      const seam = await edgeAt(page, 'room', 'left');
      await dragFrom(page, seam, { x: seam.x + 900, y: seam.y });
      const r2 = await slotInfo(page, 'room');
      check(r2 !== null && r2.floating === true && r2.width === 500, 'dragged in as far as it goes it stops at the least width (500), and is not off the screen', JSON.stringify(r2));
      await page.click('[data-bar-slot="room"] [data-bar-float-key]');
      await sleep(500);
      // Esc mid-drag puts it back.
      const again = await edgeAt(page, 'room', 'right');
      await page.mouse.move(again.x, again.y);
      await page.mouse.down();
      for (let i = 1; i <= 8; i += 1) await page.mouse.move(again.x - i * 15, again.y);
      await page.keyboard.press('Escape');
      await page.mouse.up();
      await sleep(400);
      const r3 = await slotInfo(page, 'room');
      check(r3 !== null && r3.floating === false, 'Esc during the drag leaves the bar docked', JSON.stringify(r3));
    }
    await context.close();

    console.log('G3b. a lone docked bar');
    const one = await newPage(browser, items);
    await playSong(one.page);
    await sleep(1200);
    const lone = await slotInfo(one.page, 'personal');
    check(lone !== null && lone.floating === false && lone.width > WIDTH - 40, 'PERSONAL alone docked runs the whole width', JSON.stringify(lone));
    const edge = await edgeAt(one.page, 'personal', 'left');
    await dragFrom(one.page, edge, { x: edge.x + 300, y: edge.y });
    const floated = await slotInfo(one.page, 'personal');
    check(floated !== null && floated.floating === true && Math.abs(floated.width - (lone.width - 300)) <= 6 && Math.abs(floated.right - lone.right) <= 2, 'its left edge dragged in: floating, the right edge where it was', JSON.stringify({ lone, floated }));
    check(floated !== null && floated.bottom <= HEIGHT - 20, 'standing above the dock', JSON.stringify(floated));
    await one.context.close();
  }

  if (wants('L')) {
    console.log('G4. a LIVE room: float, drag, resize, dock and swap');
    const { context, page } = await newPage(browser, items);
    await playSong(page);
    const pressed = await page.evaluate(() => { const k = [...document.querySelectorAll('button')].find((n) => /GO LIVE/.test(n.textContent)); if (k === undefined) return false; k.click(); return true; });
    check(pressed, 'a GO LIVE key is on the page and is pressed');
    const start = await page.waitForSelector('[data-go-live-start]', { timeout: 15000 }).then(() => true, () => false);
    check(start, 'GO LIVE asks who can join');
    if (start) {
      await page.evaluate(() => { const o = document.querySelector('[role="radio"][aria-label*="OPEN" i], [data-room-privacy="open"]'); if (o !== null) o.click(); });
      await page.click('[data-go-live-start]');
      const both = await bothDocked(page);
      check(both !== null, 'your own room is up, live, beside PERSONAL', JSON.stringify(both));
      const words = await page.evaluate(() => (document.querySelector('[data-bar-slot="room"]')?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 160));
      console.log('  -- the room bar says:', JSON.stringify(words));
      await shot(page, `live-both-${WIDTH}.png`);
      const playing0 = await music(page);
      // Float ROOM by its key, drag it by an empty part, widen it by its edge, dock it by dragging it back, swap.
      await page.click('[data-bar-slot="room"] [data-bar-float-key]');
      await sleep(600);
      let r = await slotInfo(page, 'room');
      check(r !== null && r.floating === true, 'the LIVE room bar floats by its key', JSON.stringify(r));
      const spot = await emptySpot(page, 'room');
      check(spot !== null, 'the floating LIVE bar has an empty part to take hold of', JSON.stringify(spot));
      if (spot !== null) {
        await dragFrom(page, spot, { x: spot.x - 200, y: spot.y - 120 });
        const moved = await slotInfo(page, 'room');
        check(moved !== null && r !== null && moved.left < r.left - 100 && moved.top < r.top - 60, 'carried by an empty part: it moves', JSON.stringify({ r, moved }));
        r = moved;
      }
      const edge = await centre(page, '[data-bar-resize-for="room"][data-bar-resize="right"]');
      await dragFrom(page, edge, { x: edge.x + 90, y: edge.y });
      const wider = await slotInfo(page, 'room');
      check(wider !== null && r !== null && Math.abs(wider.width - (r.width + 90)) <= 6, 'its right edge dragged: wider', JSON.stringify({ r, wider }));
      const grip = await centre(page, '[data-bar-grip="room"]');
      await dragFrom(page, grip, { x: Math.round(WIDTH * 0.76), y: HEIGHT - 20 });
      const docked = await slotInfo(page, 'room');
      check(docked !== null && docked.floating === false, 'dragged back over the foot, it docks', JSON.stringify(docked));
      await page.click('[data-bar-slot="personal"] [data-bar-swap-key]');
      await sleep(700);
      const order = await foot(page);
      check(order !== null && order.order === 'room-left', 'the swap key trades the two bars', JSON.stringify(order?.order));
      // The docked edge of the live bar floats it too.
      const roomEdge = await edgeAt(page, 'room', 'left');
      await dragFrom(page, roomEdge, { x: roomEdge.x + 80, y: roomEdge.y });
      const fl = await slotInfo(page, 'room');
      check(fl !== null && fl.floating === true, 'the live room bar\'s docked edge, dragged, floats it', JSON.stringify(fl));
      const still = await music(page);
      check(!still.paused && still.src === playing0.src, 'PERSONAL\'s song played on through all of it', JSON.stringify({ playing0, still }));
      check((await page.locator('[data-dock-window="stream"]').count()) === 1 || (await page.locator('[data-stream-bar]').count()) >= 1, 'and the live room is still there');
      await shot(page, `live-floated-${WIDTH}.png`);
    }
    await context.close();
  }

  check(pageErrors.length === 0, 'no page errors', JSON.stringify(pageErrors.slice(0, 3)));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('DRIVE FAILED:', error.message, JSON.stringify(pageErrors.slice(0, 5)));
  process.exit(1);
});
