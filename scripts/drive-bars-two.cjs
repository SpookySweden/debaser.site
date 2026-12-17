/*
 * TWO BARS DOCKED (SPEC-player-bars.md, step 2; Luke, 2026-12-17: "the two bars, when both are in use, should both appear one on
 * the left one on the right, it should have a neat animation ... you can swap them around cleanly and everthing").
 *
 * On a local mock server, in a real browser, with the real mouse and keyboard:
 *   1. your own music on the bar, no room: ONE bar, full width, named PERSONAL, no swap key;
 *   2. a room opens with a video: BOTH bars, halves (PERSONAL left, ROOM right), the music did not restart or pause, both named,
 *      the foot's height is published (--bottom-bar); a picture taken mid-slide;
 *   3. the swap key: the bars trade halves, the music still plays on the same second, the order is remembered across a reload;
 *   4. carried by the name strip with the real mouse: the bar follows, crossing the middle swaps at once, a dashed space stays;
 *      let go: it docks there; Esc mid-carry puts everything back;
 *   5. the video in the room and the song on the personal bar sound together (neither is paused by the other);
 *   6. too narrow for halves (900 wide): they stack; 390 wide: the compact card as before, no sideways scroll;
 *   7. reduced motion: no slide runs, the bars change places at once;
 *   8. pictures (with --shots <dir>).
 *      node Temp/run-mock-drive.cjs scripts/drive-bars-two.cjs   (through heavy-step, --force-server)
 */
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
      stacked: f.getAttribute('data-bars-stacked'),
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
const problems = (page) =>
  page.evaluate(() => {
    const out = [];
    const foot = document.querySelector('[data-bars-foot]');
    if (foot === null) return ['no foot'];
    const stacked = foot.getAttribute('data-bars-stacked') === 'true';
    const R = (n) => n.getBoundingClientRect();
    const bodies = {};
    for (const name of ['personal', 'room']) {
      const body = document.querySelector(`[data-bar-slot="${name}"] [data-bar-body]`);
      if (body === null) continue;
      bodies[name] = body;
      const box = R(body);
      const probes = [...body.querySelectorAll('button, input, [data-bar-led], [data-stream-bar-screen], [data-watch-bar], [data-player-tv], [data-bar-name]')].filter((n) => {
        const r = R(n);
        return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden';
      });
      for (const n of probes) {
        const r = R(n);
        const label = (n.getAttribute('data-bar-led') !== null ? 'display' : n.getAttribute('aria-label') ?? n.textContent.trim().slice(0, 14)) || n.tagName;
        if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) out.push(`${name}: "${label}" leaves its bar (${Math.round(r.left)}..${Math.round(r.right)} of ${Math.round(box.left)}..${Math.round(box.right)})`);
        if (r.right > innerWidth + 1 || r.left < -1) out.push(`${name}: "${label}" is off the screen`);
      }
      for (let i = 0; i < probes.length; i += 1) {
        for (let j = i + 1; j < probes.length; j += 1) {
          const a = probes[i];
          const b = probes[j];
          if (a.contains(b) || b.contains(a)) continue;
          const x = Math.min(R(a).right, R(b).right) - Math.max(R(a).left, R(b).left);
          const y = Math.min(R(a).bottom, R(b).bottom) - Math.max(R(a).top, R(b).top);
          if (x > 2 && y > 2) out.push(`${name}: "${(a.getAttribute('aria-label') ?? a.textContent).trim().slice(0, 12)}" overlaps "${(b.getAttribute('aria-label') ?? b.textContent).trim().slice(0, 12)}"`);
        }
      }
    }
    const led = bodies.personal?.querySelector('[data-bar-led]');
    if (led) {
      if (R(led).width < 240) out.push(`personal: the display is only ${Math.round(R(led).width)} wide`);
      const words = led.textContent.replace(/\s+/g, ' ');
      if (!/\d+:\d\d/.test(words)) out.push('personal: no time in the display');
      if (!/Driven Sound A/.test(words)) out.push('personal: the song title is not in the display');
      const title = [...led.querySelectorAll('*')].find((n) => n.children.length === 0 && /Driven Sound A/.test(n.textContent));
      if (title && (R(title).width < 60 || R(title).height < 6)) out.push('personal: the song title has no room');
      if (bodies.room && led.querySelector('[data-player-tv]')) out.push("personal: shows the room's TV");
    }
    if (bodies.personal && bodies.room && !stacked) {
      const p = R(bodies.personal);
      const r = R(bodies.room);
      if (Math.abs(p.top - r.top) > 1 || Math.abs(p.height - r.height) > 1) out.push(`the bars differ: top ${Math.round(p.top)}/${Math.round(r.top)}, height ${Math.round(p.height)}/${Math.round(r.height)}`);
    }
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push('the page scrolls sideways');
    return out;
  });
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

async function openFiles(page, kind) {
  await page.goto(`${BASE}/files${kind === '' ? '' : `?kind=${kind}`}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar], [data-bars-foot]', { timeout: 120000 });
  await dismissAsks(page);
  await sleep(1500);
  for (let n = 0; n < 4; n += 1) {
    const shelf = page.locator('main button', { hasText: '[+]' }).first();
    if ((await shelf.count()) === 0) break;
    await shelf.click().catch(() => undefined);
    await sleep(400);
  }
}

/** The music on the bar: the first sound file's TO BAR key, PLAY NOW. */
async function playSong(page) {
  const key = page.locator('li.rule-pixel:has-text("Driven Sound A") [data-bar-send]').first();
  // The shelf sometimes is not drawn on the first load of a cold dev server: look again, up to three times.
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await openFiles(page, 'audio');
    if (await key.waitFor({ state: 'attached', timeout: 40000 }).then(() => true, () => false)) break;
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
        const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
        (shut.find((n) => n.textContent.includes('A Driven Video')) ?? shut.find((n) => n.textContent.includes('[+]')))?.click();
        return false;
      },
      null,
      { timeout: 60000, polling: 500 },
    )
    .catch(async (error) => {
      console.log('  -- the page said:', JSON.stringify(await page.evaluate(() => document.body.innerText.slice(0, 900))));
      throw error;
    });
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "A Driven Video" here\']').click());
  await page.waitForSelector('[data-dock-window="stream"] video[data-watch-video]', { timeout: 60000 });
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const items = [mk('drive-sound-a', 'audio', 'audio/mpeg', SOUND, 'Driven Sound A with a long title that is nowhere near short enough for half of the screen'), mk('drive-video', 'video', 'video/webm', VIDEO, 'A Driven Video')];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, items);
  await context.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  if (THEME !== null) await context.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  console.log('1. your own music, no room');
  await playSong(page);
  let f = await foot(page);
  check(f !== null && f.bars === 'personal', 'one bar on the foot', JSON.stringify(f?.bars));
  check(f !== null && f.personal !== null && f.personal.width > 1300, 'it runs the full width', String(f?.personal?.width));
  check(f !== null && f.names.some((n) => /PERSONAL/.test(n)) && f.swapKeys === 0, 'it carries its name PERSONAL and no swap key (nothing to swap with)', JSON.stringify(f?.names));
  await shot(page, 'bars-1-one.png');
  const played = await music(page);

  console.log('2. a room opens: both bars');
  const t0 = await music(page);
  await openRoom(page);
  await sleep(110);
  await shot(page, 'bars-2-mid-slide.png');
  f = await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 40);
  const after = await music(page);
  check(f !== null, 'both bars are on the foot', 'bars=' + (await foot(page))?.bars);
  check(after.n === 1 && !after.paused && after.src === t0.src && t0.src !== '', 'the music played on, the same file, when the room came', JSON.stringify({ t0, after }));
  f = await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 40);
  await sleep(500);
  f = await foot(page);
  check(f !== null && f.order === 'personal-left', 'PERSONAL on the left, ROOM on the right', f?.order);
  check(f !== null && f.personal !== null && f.room !== null && Math.abs(f.personal.width - f.room.width) < 8 && f.personal.right <= f.room.left + 2, 'two equal halves, side by side', JSON.stringify({ p: f?.personal, r: f?.room }));
  check(f !== null && f.names.some((n) => /PERSONAL/.test(n)) && f.names.some((n) => /ROOM/.test(n)) && f.swapKeys === 2, 'each bar carries its name, and the swap key', JSON.stringify(f?.names));
  check(f !== null && Number.parseInt(f.reserve, 10) >= (f.personal?.height ?? 999), 'the foot publishes its height (--bottom-bar)', f?.reserve);
  await shot(page, 'bars-3-both.png');
  const before = await music(page);

  console.log('3. the swap key');
  await page.click('[data-bars-foot] [data-bar-swap-key] >> nth=0');
  await sleep(500);
  f = await foot(page);
  const mid = await music(page);
  check(f !== null && f.order === 'room-left' && f.room.left < f.personal.left, 'the bars traded halves', JSON.stringify({ order: f?.order, r: f?.room?.left, p: f?.personal?.left }));
  check(mid.n === 1 && !mid.paused && mid.src === before.src, 'the music played on through it (same file, still playing)', JSON.stringify({ b: before, m: mid }));
  check((await page.evaluate(() => localStorage.getItem('debaser.bar-order.v1'))) === 'room-left', 'the order is remembered (stored)');

  console.log('4. carried by the name strip');
  f = await foot(page);
  if (f !== null) {
    const startOrder = f.order;
    const grip = await page.$eval(`[data-bar-grip="${startOrder === 'room-left' ? 'room' : 'personal'}"]`, (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await page.mouse.move(grip.x, grip.y);
    await page.mouse.down();
    for (let i = 1; i <= 14; i += 1) await page.mouse.move(grip.x + (i * 70), grip.y);
    await sleep(350);
    const carried = await foot(page);
    check(carried !== null && carried.carrying !== null, 'mid-carry the foot says a bar is carried', carried?.carrying);
    check(carried !== null && carried.order !== startOrder, 'crossing the middle swapped the bars at once, before letting go', `${startOrder} -> ${carried?.order}`);
    await shot(page, 'bars-4-mid-swap.png');
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.mouse.up();
    const put = await foot(page);
    check(put !== null && put.order === startOrder && put.carrying === null, 'Esc mid-carry put everything back', `${put?.order} carrying=${put?.carrying}`);
    // Again, and let go over the other half: it docks there.
    await page.mouse.move(grip.x, grip.y);
    await page.mouse.down();
    for (let i = 1; i <= 14; i += 1) await page.mouse.move(grip.x + (i * 70), grip.y);
    await sleep(300);
    await page.mouse.up();
    await sleep(500);
    const docked = await foot(page);
    check(docked !== null && docked.order !== startOrder && docked.carrying === null, 'let go over the other half: it docked there', `${startOrder} -> ${docked?.order}`);
    check(docked !== null && docked.personal.width > 600 && docked.room.width > 600 && Math.abs(docked.personal.width - docked.room.width) < 8, 'and both are halves again', JSON.stringify({ p: docked?.personal?.width, r: docked?.room?.width }));

    console.log('5. two sounds at once');
    const sound = await page.evaluate(() => ({ video: !document.querySelector('[data-dock-window="stream"] video[data-watch-video]')?.paused, audio: document.querySelector('[data-bar-drop="music"]')?.getAttribute('data-bar-playing') === 'true' }));
    check(sound.audio === true, "the personal bar's song plays beside the room", JSON.stringify(sound));
    // The room's video is held until a press by the browser's rules in a drive; asking it to play must not pause the song.
    await page.evaluate(() => document.querySelector('[data-dock-window="stream"] video[data-watch-video]')?.play().catch(() => undefined));
    await sleep(800);
    const both = await page.evaluate(() => ({ audio: document.querySelector('[data-bar-drop="music"]')?.getAttribute('data-bar-playing') === 'true', video: !document.querySelector('[data-dock-window="stream"] video[data-watch-video]')?.paused }));
    check(both.audio === true, 'the song went on when the room video started', JSON.stringify(both));

    console.log('6. narrow widths');
    await page.setViewportSize({ width: 900, height: 800 });
    await sleep(700);
    const narrow = await foot(page);
    check(narrow !== null && narrow.stacked === 'true' && narrow.personal.top !== narrow.room.top && narrow.personal.width > 800, 'at 900 wide the two stack, one above the other, each full width', JSON.stringify({ s: narrow?.stacked, p: narrow?.personal, r: narrow?.room }));
    await shot(page, 'bars-5-stacked.png');
    await page.setViewportSize({ width: 390, height: 800 });
    await sleep(700);
    const phone = await foot(page);
    check(phone === null, 'at 390 wide the foot of two bars is gone: the compact card as before', JSON.stringify(phone?.bars));
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), 'no sideways scroll at 390');
    await page.setViewportSize({ width: 1440, height: 900 });
    await sleep(500);

    const keep = await page.evaluate(() => localStorage.getItem('debaser.bar-order.v1'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-bar-drop]', { timeout: 60000 });
    check((await page.evaluate(() => localStorage.getItem('debaser.bar-order.v1'))) === keep && keep !== null, 'the order survives a reload', String(keep));

    console.log('7. reduced motion');
    await context.close();
  }

  try {
    const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await rm.addInitScript(seed, items);
    await rm.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
    const p2 = await rm.newPage();
    p2.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
    await playSong(p2);
    await openRoom(p2);
    await waitFor(async () => { const x = await foot(p2); return x !== null && x.bars === 'both' ? x : null; }, 60);
    await p2.click('[data-bars-foot] [data-bar-swap-key] >> nth=0');
    const anims = await p2.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('[data-bars-foot]') && a.playState === 'running').length);
    check(anims === 0, 'reduced motion: no slide runs on a swap', String(anims));

  } catch (error) {
    check(false, "reduced motion: the drive could not set it up", String(error.message).split("\n")[0]);
  }

  console.log('8. the room bar alone (no song of your own)');
  const c3 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c3.addInitScript(seed, items);
  if (THEME !== null) await c3.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);
  const p3 = await c3.newPage();
  p3.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  await openFiles(p3, '');
  await openRoom(p3);
  const alone = await waitFor(async () => { const x = await foot(p3); return x !== null && x.bars === 'room' ? x : null; }, 40);
  check(alone !== null && alone.personal === null && alone.room !== null && alone.room.width > 1300, 'only the room: one ROOM bar at full width', JSON.stringify(alone));
  check(alone !== null && alone.swapKeys === 0, 'no swap key with one bar', String(alone?.swapKeys));
  const aloneProblems = await problems(p3);
  check(aloneProblems.length === 0, 'the room bar alone: every key inside it, none over another', aloneProblems.join(' | '));
  await shot(p3, 'bars-6-room-alone.png');
  await c3.close();

  console.log('9. both: measured at every width, both orders; a page change; the room ends mid-carry');
  const c4 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c4.addInitScript(seed, items);
  await c4.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  if (THEME !== null) await c4.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);
  const p4 = await c4.newPage();
  p4.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  await playSong(p4);
  await openRoom(p4);
  await waitFor(async () => { const x = await foot(p4); return x !== null && x.bars === 'both' ? x : null; }, 60);
  await sleep(700);
  for (const order of ['personal-left', 'room-left']) {
    if ((await foot(p4)).order !== order) {
      await p4.click('[data-bars-foot] [data-bar-swap-key] >> nth=0');
      await sleep(500);
    }
    for (const width of [1440, 1280, 1100, 1000, 900]) {
      await p4.setViewportSize({ width, height: 900 });
      await sleep(600);
      const found = await problems(p4);
      check(found.length === 0, `${order} at ${width}: nothing overlaps or leaves its bar; title and time read; bars line up`, found.join(' | '));
      if (SHOTS && (width === 1440 || width === 1280 || width === 900)) await shot(p4, `bars-w${width}-${order}.png`);
    }
  }
  await p4.setViewportSize({ width: 1440, height: 900 });
  await sleep(500);
  const dockMark = await p4.evaluate(() => {
    const key = [...document.querySelectorAll('button, a')].find((n) => /^PLAYER/.test(n.getAttribute('aria-label') ?? ''));
    return key === undefined ? null : key.querySelector('img[src*="tv.png"]') !== null;
  });
  check(dockMark === false, 'the dock keeps the note for PLAYER while a room is open (the TV is the ROOM bar\'s)', String(dockMark));

  // A page change with both showing: both stay, nothing restarts.
  const beforeMove = await music(p4);
  await p4.evaluate(() => [...document.querySelectorAll('a')].find((n) => n.getAttribute('href') === '/forum')?.click());
  await sleep(1500);
  const afterMove = await foot(p4);
  const musicMove = await music(p4);
  check(afterMove !== null && afterMove.bars === 'both', 'a page change with both showing: both bars stay', String(afterMove?.bars));
  check(musicMove.src === beforeMove.src && musicMove.paused === false, 'and the music plays on through it', JSON.stringify({ beforeMove, musicMove }));

  // The room ends while a bar is being carried: the carry ends cleanly.
  const grip = await p4.$eval('[data-bar-grip="personal"]', (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await p4.mouse.move(grip.x, grip.y);
  await p4.mouse.down();
  for (let i = 1; i <= 4; i += 1) await p4.mouse.move(grip.x + i * 20, grip.y);
  await sleep(250);
  const carryMid = await foot(p4);
  check(carryMid !== null && carryMid.carrying === "personal", "a carry is under way", String(carryMid?.carrying));
  // The room ends from its cog: END ROOM, two presses.
  await p4.evaluate(() => document.querySelector('[data-room-settings-key]')?.click());
  await sleep(800);
  for (let n = 0; n < 2; n += 1) {
    await p4.evaluate(() => [...document.querySelectorAll('button')].find((b) => /END ROOM|END FOR EVERYBODY/.test(b.textContent))?.click());
    await sleep(500);
  }
  const gone = await waitFor(async () => { const x = await foot(p4); return x !== null && x.bars !== 'both' ? x : null; }, 30);
  await sleep(500);
  const left = await p4.evaluate(() => ({
    carrying: document.querySelector('[data-bars-foot]')?.getAttribute('data-bars-carrying') ?? null,
    outlined: document.querySelectorAll('[data-bar-carried]').length,
    transforms: [...document.querySelectorAll('[data-bar-body]')].map((n) => n.style.transform).filter((t) => t !== ''),
  }));
  check(gone !== null, 'the room went away: one bar is left', String(gone?.bars));
  check(left.carrying === null && left.outlined === 0 && left.transforms.length === 0, 'the carry ended cleanly: nothing carried, nothing outlined, nothing left shifted', JSON.stringify(left));
  await p4.mouse.move(grip.x + 200, grip.y);
  await p4.mouse.up();
  await sleep(300);
  const settled = await foot(p4);
  check(settled !== null && settled.carrying === null && settled.personal !== null && settled.personal.width > 1300, 'moving and letting go after that changes nothing; the bar is full width', JSON.stringify(settled?.personal));
  await c4.close();

  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
