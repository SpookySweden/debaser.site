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
 *   6. under 1000 wide (900): ONE full-width bar and the switch key, both ways, nothing restarts; 390 wide: the compact card as before,
 *      no sideways scroll; 1440 -> 900 -> 1440 goes switch <-> halves with the order kept and the song playing on; a carry under way
 *      when the window narrows ends cleanly; at 900 opening a room pauses the song (one thing at a time); folded on a wide window the
 *      song is not silenced by a room video;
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
    if (bodies.personal && bodies.room) {
      const p = R(bodies.personal);
      const r = R(bodies.room);
      if (Math.abs(p.top - r.top) > 1 || Math.abs(p.height - r.height) > 1) out.push(`the bars differ: top ${Math.round(p.top)}/${Math.round(r.top)}, height ${Math.round(p.height)}/${Math.round(r.height)}`);
    }
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push('the page scrolls sideways');
    return out;
  });
/**
 * THE ONE LAYOUT (Luke, 2026-12-17: "very messy and disorderd"): with both bars up, the two halves are one frame. What is measured:
 * the two displays share top, height and inner padding and fill their halves alike; the key rows share top, height and one baseline and
 * are one row each; the head's keys (swap, hide, options) and the names stand at the same offsets; a key both halves have (back, play,
 * next, loop, sound) stands at the same offset inside its half; QUEUE and the dots stand the same way from the right end; the foot is
 * no taller than 120. Empty when all of it holds.
 */
const layout = (page) =>
  page.evaluate(() => {
    const out = [];
    const R = (n) => n.getBoundingClientRect();
    const halves = {};
    for (const name of ['personal', 'room']) {
      const body = document.querySelector(`[data-bar-slot="${name}"] [data-bar-body]`);
      const frame = body?.querySelector('[data-bar-half-frame]');
      if (!frame) return ['no frame for ' + name];
      const head = frame.querySelector('.bar-half-head');
      const display = frame.querySelector('[data-bar-led]');
      const keys = frame.querySelector('[data-bar-keys]');
      if (!display || !keys) return ['no display or key row in ' + name];
      halves[name] = { frame, head, display, keys, box: R(frame), body };
    }
    const a = halves.personal;
    const b = halves.room;
    const near = (x, y, tol, what) => { if (Math.abs(x - y) > tol) out.push(`${what} differs: ${Math.round(x * 10) / 10} / ${Math.round(y * 10) / 10}`); };
    // The displays.
    const da = R(a.display);
    const db = R(b.display);
    near(da.top - a.box.top, db.top - b.box.top, 1, 'display top');
    near(da.height, db.height, 1, 'display height');
    near(da.left - a.box.left, db.left - b.box.left, 1, 'display left edge');
    near(a.box.right - da.right, b.box.right - db.right, 1, 'display right edge');
    for (const side of ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom']) near(parseFloat(getComputedStyle(a.display)[side]), parseFloat(getComputedStyle(b.display)[side]), 0.5, 'display ' + side);
    // The key rows: one row each, the same top, height and baseline.
    const ka = R(a.keys);
    const kb = R(b.keys);
    near(ka.top - a.box.top, kb.top - b.box.top, 1, 'key row top');
    near(ka.height, kb.height, 1, 'key row height');
    for (const [name, h] of Object.entries(halves)) {
      const buttons = [...h.keys.querySelectorAll('button, input')].filter((n) => R(n).width > 0);
      if (buttons.length === 0) { out.push(name + ': no keys'); continue; }
      const centres = buttons.map((n) => R(n).top + R(n).height / 2);
      if (Math.max(...centres) - Math.min(...centres) > 3) out.push(`${name}: the keys are not one row (${Math.round(Math.min(...centres))}..${Math.round(Math.max(...centres))})`);
      for (const n of buttons) if (R(n).right > h.box.right + 1 || R(n).left < h.box.left - 1) out.push(`${name}: a key leaves its half`);
    }
    const mid = (h) => { const r = R(h.keys.querySelector('button')); return r.top + r.height / 2 - h.box.top; };
    near(mid(a), mid(b), 1.5, 'key row baseline');
    // The same key at the same offset from its half's left (the left group) or right (QUEUE and the dots).
    const at = (h, sel) => { const n = h.keys.querySelector(sel); return n === null ? null : R(n); };
    for (const key of ['back', 'play', 'next', 'loop', 'sound']) {
      const x = at(a, `[data-bar-key="${key}"]`);
      const y = at(b, `[data-bar-key="${key}"]`);
      if (x !== null && y !== null) near(x.left - a.box.left, y.left - b.box.left, 1.5, `the ${key} key's offset`);
    }
    for (const key of ['queue']) {
      const x = at(a, `[data-bar-key="${key}"]`);
      const y = at(b, `[data-bar-key="${key}"]`);
      if (x === null || y === null) out.push('no QUEUE key in one half');
      else near(a.box.right - x.right, b.box.right - y.right, 1.5, 'the QUEUE key from the right');
    }
    near(a.box.right - R(a.keys.querySelector('[data-bar-more]') ?? a.keys).right, b.box.right - R(b.keys.querySelector('[data-bar-more]') ?? b.keys).right, 1.5, 'the dots key from the right');
    // The head: the name, and its small keys, named by what they are (FLOAT, SWAP, HIDE, OPTIONS), each at the same offset in both halves.
    const headKey = (h, selector) => { const n = h.head.querySelector(selector); return n === null ? null : R(n); };
    for (const [label, selector] of [['FLOAT', '[data-bar-float-key]'], ['SWAP', '[data-bar-swap-key]'], ['HIDE', '[data-bar-hide]'], ['OPTIONS', '[data-bar-options], [data-stream-bar-options]']]) {
      const x = headKey(a, selector);
      const y = headKey(b, selector);
      if (x === null || y === null) out.push(`head key ${label}: missing in ${x === null ? 'one' : 'the other'} half`);
      else {
        near(a.box.right - x.right, b.box.right - y.right, 1.5, `head key ${label} from the right`);
        near(x.top - a.box.top, y.top - b.box.top, 1.5, `head key ${label} top`);
      }
    }
    near(R(a.head.firstElementChild).left - a.box.left, R(b.head.firstElementChild).left - b.box.left, 1, 'the mark and name start');
    // One thin frame: the display is not boxed twice, and the rows leave no empty gap.
    near(R(a.keys).bottom - R(a.frame).top, R(b.keys).bottom - R(b.frame).top, 1, 'frame depth');
    const foot = document.querySelector('[data-bars-foot]');
    if (foot && R(foot).height > 120.5) out.push(`the foot is ${Math.round(R(foot).height)} tall, wanted 120 or less`);
    return out;
  });

/** What stands on the foot where two bars do not fit: one bar, which one, how wide, its switch key. */
const oneBar = (page) =>
  page.evaluate(() => {
    const music = document.querySelector('[data-bar-drop="music"]');
    const stream = document.querySelector('[data-stream-bar]');
    const bar = music ?? stream;
    return {
      foot: document.querySelector('[data-bars-foot]') !== null,
      music: music !== null,
      stream: stream !== null,
      width: bar === null ? 0 : Math.round(bar.getBoundingClientRect().width),
      key: document.querySelector('[data-stream-bar-swap]')?.getAttribute('data-stream-bar-swap') ?? null,
      playing: music?.getAttribute('data-bar-playing') ?? null,
      scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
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
      throw error;
    });
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "A Driven Video" here\']').click());
  await page.waitForSelector('[data-dock-window="stream"] video[data-watch-video]', { timeout: 60000 });
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const items = [mk('drive-sound-a', 'audio', 'audio/mpeg', SOUND, 'Driven Sound A with a long title that is nowhere near short enough for half of the screen'), mk('drive-video', 'video', 'video/webm', VIDEO, 'A Driven Video')];
  if (process.argv.includes('--channel-only')) {
    await channelSteps();
    console.log(`\n${passed} passed, ${failed} failed`);
    await browser.close();
    process.exit(failed === 0 ? 0 : 1);
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, items);
  await context.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  if (THEME !== null) await context.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await context.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });

  console.log('1. your own music, no room');
  await playSong(page);
  // The prompt's dashed space for the missing bar (step 4) is still closing for a moment after PLAY NOW: measure once it has.
  await waitFor(async () => { const x = await foot(page); return x !== null && x.personal !== null && x.personal.width > 1300 ? x : null; }, 30);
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

    console.log('6. under 1000 wide: one bar and the switch');
    const orderBefore = (await foot(page)).order;
    const musicBefore = await music(page);
    await page.setViewportSize({ width: 900, height: 800 });
    await sleep(900);
    const one = await oneBar(page);
    check(!one.foot && one.music !== one.stream && one.width > 800 && !one.scrollX, 'at 900 wide there is no foot of two: one full-width bar', JSON.stringify(one));
    check(one.key !== null, 'and the switch key is on it', String(one.key));
    // The dock's PLAYER key wears the TV mark while the bar shows the stream (the TV drawing is not on disk yet: its stand-in differs).
    const dockMarkHtml = () => page.evaluate(() => [...document.querySelectorAll('button, a')].find((n) => /^PLAYER/.test(n.getAttribute('aria-label') ?? ''))?.innerHTML ?? null);
    const dockA = await dockMarkHtml();
    await shot(page, 'bars-5-switch-a.png');
    await page.click('[data-stream-bar-swap]');
    await sleep(600);
    const dockB = await dockMarkHtml();
    const turned = await oneBar(page);
    check(turned.music !== one.music && turned.stream !== one.stream && turned.width > 800, 'the switch turns the bar to the other one', JSON.stringify({ one, turned }));
    await shot(page, 'bars-5-switch-b.png');
    await page.click('[data-stream-bar-swap]');
    await sleep(600);
    const back = await oneBar(page);
    check(back.music === one.music && back.stream === one.stream, 'and back again', JSON.stringify(back));
    check(dockA !== null && dockB !== null && dockA !== dockB, 'the dock turns PLAYER to the stream (the TV) exactly while the bar shows the stream', JSON.stringify({ same: dockA === dockB }));
    await page.setViewportSize({ width: 390, height: 800 });
    await sleep(700);
    const phone = await foot(page);
    check(phone === null, 'at 390 wide the foot of two bars is gone: the compact card as before', JSON.stringify(phone?.bars));
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), 'no sideways scroll at 390');
    await page.setViewportSize({ width: 1440, height: 900 });
    await sleep(900);
    const round = await foot(page);
    const musicRound = await music(page);
    check(round !== null && round.bars === 'both' && round.order === orderBefore, '1440 -> 900 -> 1440: both bars are back in halves, the remembered order kept', JSON.stringify({ bars: round?.bars, order: round?.order, orderBefore }));
    check(musicRound.src === musicBefore.src && musicRound.paused === false, 'and the song played on through it, the same file', JSON.stringify({ musicBefore, musicRound }));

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

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await c3.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
  const p3 = await c3.newPage();
  p3.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  await openFiles(p3, '');
  await openRoom(p3);
  const alone = await waitFor(async () => { const x = await foot(p3); return x !== null && x.bars === 'room' ? x : null; }, 40);
  check(alone !== null && alone.personal === null && alone.room !== null && alone.room.width > 1300, 'only the room: one ROOM bar at full width', JSON.stringify(alone));
  check(alone !== null && alone.swapKeys === 0, 'no swap key with one bar', String(alone?.swapKeys));
  await sleep(700); // the bar slides in from its edge: measured once it has settled
  const aloneProblems = await problems(p3);
  check(aloneProblems.length === 0, 'the room bar alone: every key inside it, none over another', aloneProblems.join(' | '));
  await shot(p3, 'bars-6-room-alone.png');
  await c3.close();

  console.log('9. both: measured at every width, both orders; a page change; the room ends mid-carry');
  const c4 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c4.addInitScript(seed, items);
  await c4.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  if (THEME !== null) await c4.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await c4.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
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
    for (const width of [1440, 1280, 1100, 1000]) {
      await p4.setViewportSize({ width, height: 900 });
      await sleep(600);
      const found = await problems(p4);
      check(found.length === 0, `${order} at ${width}: nothing overlaps or leaves its bar; title and time read; bars line up`, found.join(' | '));
      const laid = await layout(p4);
      check(laid.length === 0, `${order} at ${width}: ONE layout (displays, key rows, head keys, offsets, height)`, laid.join(' | '));
      if (SHOTS && (width === 1440 || width === 1280)) await shot(p4, `bars-w${width}-${order}.png`);
    }
  }
  await p4.setViewportSize({ width: 1440, height: 900 });
  await sleep(500);
  // The dots: what is not on the row is in each bar's dots menu, by mouse and by keyboard, each key with its name.
  for (const name of ['personal', 'room']) {
    const dots = `[data-bar-slot="${name}"] [data-bar-more]`;
    check((await p4.$(dots)) !== null, `${name}: the dots key is on the row`);
    if ((await p4.$(dots)) === null) continue;
    await p4.click(dots);
    await sleep(300);
    const names = await p4.evaluate(() => [...document.querySelectorAll('[data-bar-more-panel] button')].map((n) => (n.getAttribute('aria-label') ?? n.getAttribute('title') ?? n.textContent).trim()));
    console.log('     ' + name + ' dots menu:', JSON.stringify(names));
    check(names.length > 0 && names.every((n) => n.length > 0), `${name}: the dots menu opens with named keys`, JSON.stringify(names));
    const focusIn = await p4.evaluate(() => document.querySelector('[data-bar-more-panel]')?.contains(document.activeElement) ?? false);
    check(focusIn, `${name}: the keyboard lands in the menu`);
    await p4.keyboard.press('Escape');
    await sleep(250);
    const closed = await p4.evaluate(() => ({ open: document.querySelector('[data-bar-more-panel]') !== null, onKey: document.activeElement?.hasAttribute('data-bar-more') ?? false }));
    check(!closed.open && closed.onKey, `${name}: Esc closes the menu and returns to the dots key`, JSON.stringify(closed));
  }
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

  // The window narrows across the line while a bar is being carried: the carry ends cleanly, nothing restarts.
  const gripA = await p4.$eval('[data-bar-grip="personal"]', (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  const orderA = (await foot(p4)).order;
  const musicA = await music(p4);
  await p4.mouse.move(gripA.x, gripA.y);
  await p4.mouse.down();
  for (let i = 1; i <= 4; i += 1) await p4.mouse.move(gripA.x + i * 20, gripA.y);
  await sleep(250);
  check((await foot(p4))?.carrying === 'personal', 'a carry is under way before the window narrows');
  await p4.setViewportSize({ width: 900, height: 800 });
  await sleep(900);
  const cut = await oneBar(p4);
  const leftover = await p4.evaluate(() => ({ outlined: document.querySelectorAll('[data-bar-carried]').length, shifted: [...document.querySelectorAll('[data-bar-body]')].filter((n) => n.style.transform !== '').length }));
  check(!cut.foot && cut.music !== cut.stream && leftover.outlined === 0 && leftover.shifted === 0, 'narrowing mid-carry: one bar, the carry is over, nothing outlined or shifted', JSON.stringify({ cut, leftover }));
  await p4.mouse.move(gripA.x + 300, gripA.y);
  await p4.mouse.up();
  await p4.setViewportSize({ width: 1440, height: 900 });
  await sleep(900);
  const afterCut = await foot(p4);
  const musicB = await music(p4);
  check(afterCut !== null && afterCut.bars === 'both' && afterCut.order === orderA && afterCut.carrying === null, 'wider again: both bars, the order kept, nothing carried', JSON.stringify({ bars: afterCut?.bars, order: afterCut?.order, orderA, carrying: afterCut?.carrying }));
  check(musicB.src === musicA.src && musicB.paused === false, 'the song never stopped through it', JSON.stringify({ musicA, musicB }));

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
  // A lone bar can be carried too now (step 3: it floats), so the carry is still held by the mouse when the room goes: it ends when the button is let go.
  await p4.mouse.up();
  await sleep(600);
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

  console.log('10. under 1000 wide a room still pauses your song: one thing at a time (as before)');
  const c5 = await browser.newContext({ viewport: { width: 900, height: 800 } });
  await c5.addInitScript(seed, items);
  await c5.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  if (THEME !== null) await c5.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await c5.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
  const p5 = await c5.newPage();
  p5.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  await playSong(p5);
  await openRoom(p5);
  await sleep(1500);
  const room900 = await oneBar(p5);
  check(!room900.foot && room900.width > 800, 'at 900 with a room open: one bar, no foot of two', JSON.stringify(room900));
  if (room900.stream) {
    await p5.click('[data-stream-bar-swap]');
    await sleep(700);
  }
  const musicBar900 = await oneBar(p5);
  check(musicBar900.music === true && musicBar900.playing === 'false', 'the room paused the song (one thing sounds at a time), PLAYER shows it paused', JSON.stringify(musicBar900));
  await c5.close();

  console.log('11. the bars folded on a wide window: a room video does not silence the song');
  const c6 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c6.addInitScript(seed, items);
  await c6.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  if (THEME !== null) await c6.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await c6.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
  const p6 = await c6.newPage();
  p6.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  await playSong(p6);
  await p6.evaluate(() => [...document.querySelectorAll('[data-bar-drop="music"] button')].find((n) => /HIDE/.test(n.textContent))?.click());
  await sleep(600);
  const folded = await p6.evaluate(() => document.querySelector('[data-bar-drop="music"]') === null && document.querySelector('[data-bars-foot]') === null);
  check(folded, 'the bars are folded away');
  await openRoom(p6);
  await sleep(1500);
  await p6.evaluate(() => document.querySelector('[data-dock-window="stream"] video[data-watch-video]')?.play().catch(() => undefined));
  await sleep(1500);
  await p6.evaluate(() => [...document.querySelectorAll('button')].find((n) => /^PLAYER/.test(n.getAttribute('aria-label') ?? '') && /OPEN/.test(n.getAttribute('aria-label') ?? ''))?.click());
  await sleep(1200);
  const open = await foot(p6);
  const musicF = await music(p6);
  check(open !== null && open.bars === 'both', 'unfolded: both bars', String(open?.bars));
  check(musicF.paused === false, 'the song played on while folded, though a room video came', JSON.stringify(musicF));
  await c6.close();

  async function channelSteps() {
  console.log("12. the room's own channel: a room song and your own song sound together (wide), the room's sound is its own");
  const SOUND_B = SOUND + '?room=1';
  const SOUND_C = SOUND + '?room=2';
  const items12 = [items[0], mk('drive-sound-b', 'audio', 'audio/mpeg', SOUND_B, 'Driven Sound B'), mk('drive-sound-c', 'audio', 'audio/mpeg', SOUND_C, 'Driven Sound C'), items[1]];
  const watchAudios = () => {
    const Native = window.Audio;
    window.__audios = [];
    function Mine(...args) {
      const element = new Native(...args);
      window.__audios.push(element);
      return element;
    }
    Mine.prototype = Native.prototype;
    window.Audio = Mine;
  };
  const audiosOf = (page) => page.evaluate(() => window.__audios.map((a) => ({ src: a.currentSrc, paused: a.paused, muted: a.muted, volume: a.volume, at: a.currentTime, length: a.duration })).filter((a) => a.src !== ''));
  const sounding = (list, needle) => list.some((a) => !a.paused && a.src.includes(needle));
  async function songRoomPage(width, height, initial) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    await ctx.addInitScript(seed, items12);
    await ctx.addInitScript(watchAudios);
    if (initial) await ctx.addInitScript(initial);
    await ctx.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
    if (THEME !== null) await ctx.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

    // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
    if (args.includes('--omega')) await ctx.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
    const page = await ctx.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
    return { ctx, page };
  }
  /** In the room's own window: the shelf's AUDIO, then one song's TO BAR key and the choice it asks (a room is live: PLAY NOW or QUEUE). */
  async function sendSong(page, title, choice) {
    const key = page.locator('li.rule-pixel:has-text("' + title + '") [data-bar-send]').first();
    let found = false;
    // The shelf is not always drawn at once on a cold dev server: look again, up to four times.
    for (let attempt = 1; attempt <= 4 && !found; attempt += 1) {
      await page.evaluate(() => [...document.querySelectorAll('a, button')].find((n) => n.textContent.includes('ALL CATEGORIES'))?.click());
      await sleep(800);
      await page.evaluate(() => [...document.querySelectorAll('a, button')].find((n) => /UNFILED MUSIC \(\d+\)/.test(n.textContent))?.click());
      await sleep(1200);
      for (let n = 0; n < 3; n += 1) {
        const shelf = page.locator('button', { hasText: '[+]' }).first();
        if ((await shelf.count()) === 0) break;
        await shelf.click().catch(() => undefined);
        await sleep(400);
      }
      found = await key.waitFor({ state: 'attached', timeout: 12000 }).then(() => true, () => false);
    }
    if (!found) {
      console.log('  -- the page said:', JSON.stringify(await page.evaluate(() => document.body.innerText.slice(0, 700))));
      return false;
    }
    await key.evaluate((n) => n.click());
    if (await page.waitForSelector('[data-bar-prompt]', { timeout: 8000 }).then(() => true, () => false)) await page.click('[data-bar-prompt] [data-bar-prompt-key="' + choice + '"]');
    return true;
  }
  {
    const { ctx: c12, page: p12 } = await songRoomPage(1440, 900);
    await playSong(p12);
    await openRoom(p12);
    await waitFor(async () => { const x = await foot(p12); return x !== null && x.bars === 'both' ? x : null; }, 60);
    check(await sendSong(p12, 'Driven Sound B', 'queue'), "a song is put on in the room (the host's own press)");
    const both = await waitFor(async () => { const a = await audiosOf(p12); return a.filter((x) => !x.paused).length >= 2 && sounding(a, 'room=1') ? a : null; }, 60);
    check(both !== null, "your own song and the room's song both sound at once", JSON.stringify(await audiosOf(p12)));
    if (both === null) console.log('  -- the room bar said:', JSON.stringify(await p12.evaluate(() => (document.querySelector('[data-stream-bar]')?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 400))), JSON.stringify(await p12.evaluate(() => [...document.querySelectorAll('[data-stream-bar] [title], [data-stream-bar-screen]')].map((n) => n.getAttribute('title') ?? n.textContent).join(' | ').slice(0, 500))));
    const words = await barWords(p12);
    check(/Driven Sound A/.test(words), 'the personal bar still shows YOUR song', words);
    // The room's speaker key is the room's: it mutes the room's song and not yours, and is remembered under its own key.
    await p12.evaluate(() => document.querySelector('[data-stream-bar] [data-bar-key="sound"] button')?.click());
    await sleep(600);
    const muted = await audiosOf(p12);
    const roomEl = muted.find((a) => a.src.includes('room=1'));
    const ownEl = muted.find((a) => a.src.includes('t-rex-roar.mp3') && !a.src.includes('room='));
    check(roomEl !== undefined && roomEl.muted === true && ownEl !== undefined && ownEl.muted === false, "the room's mute is the room's: your song is not muted", JSON.stringify(muted));
    const kept = await p12.evaluate(() => localStorage.getItem('debaser.room-sound.v1'));
    check(kept !== null && JSON.parse(kept).muted === true, "the room's mute is remembered under its own key", String(kept));
    // A press on your own bar no longer leaves the room, and does not stop the room's song.
    await p12.evaluate(() => document.querySelector('[data-bar-drop="music"] [data-bar-key="play"]')?.click());
    await sleep(900);
    const pressed = await audiosOf(p12);
    const afterPress = await foot(p12);
    check(!sounding(pressed, 't-rex-roar.mp3') || sounding(pressed, 'room=1'), 'pausing your own song leaves the room playing', JSON.stringify(pressed));
    check(sounding(pressed, 'room=1') && afterPress !== null && afterPress.bars === 'both', 'and you are still in the room: both bars stay', String(afterPress?.bars));
    // The next song in the room's queue comes on the room's channel.
    check(await sendSong(p12, 'Driven Sound C', 'queue'), 'a second song is queued in the room');
    await sleep(800);
    await p12.evaluate(() => { const room = window.__audios.find((a) => a.currentSrc.includes('room=1')); if (room && Number.isFinite(room.duration)) room.currentTime = Math.max(0, room.duration - 0.6); if (room) room.playbackRate = 16; });
    const nextOn = await waitFor(async () => { const a = await audiosOf(p12); return sounding(a, 'room=2') && !sounding(a, 'room=1') ? a : null; }, 60);
    if (nextOn === null) console.log('  -- the room bar said:', JSON.stringify(await p12.evaluate(() => [...document.querySelectorAll('[data-stream-bar] [title], [data-stream-bar-screen]')].map((n) => n.getAttribute('title') ?? n.textContent).join(' | ').slice(0, 600))), JSON.stringify(await audiosOf(p12)));
    check(nextOn !== null, "the room's next song takes the room's channel when the first ends", JSON.stringify(await audiosOf(p12)));
    await shot(p12, 'bars-7-room-song.png');
    // The room ends mid-song: its channel falls silent.
    await p12.evaluate(() => document.querySelector('[data-room-settings-key]')?.click());
    await sleep(800);
    for (let n = 0; n < 2; n += 1) {
      await p12.evaluate(() => [...document.querySelectorAll('button')].find((b) => /END ROOM|END FOR EVERYBODY/.test(b.textContent))?.click());
      await sleep(500);
    }
    const silent = await waitFor(async () => { const a = await audiosOf(p12); return !sounding(a, 'room=1') && !sounding(a, 'room=2') ? a : null; }, 40);
    check(silent !== null, "ending the room mid-song silences the room's channel", JSON.stringify(await audiosOf(p12)));
    await c12.close();
  }
  {
    // Narrowing under 1000 with both sounding: one thing at a time, the room's song carries on from the same second.
    const { ctx: c13, page: p13 } = await songRoomPage(1440, 900);
    await playSong(p13);
    await openRoom(p13);
    await waitFor(async () => { const x = await foot(p13); return x !== null && x.bars === 'both' ? x : null; }, 60);
    await sendSong(p13, 'Driven Sound B', 'queue');
    await waitFor(async () => { const a = await audiosOf(p13); return a.filter((x) => !x.paused).length >= 2 && sounding(a, 'room=1') ? a : null; }, 60);
    await p13.setViewportSize({ width: 900, height: 800 });
    const one = await waitFor(async () => { const a = await audiosOf(p13); const live = a.filter((x) => !x.paused); return live.length === 1 && live[0].src.includes('room=1') ? a : null; }, 60);
    check(one !== null, "narrowed under 1000: one thing sounds, and it is the room's song", JSON.stringify(await audiosOf(p13)));
    await p13.setViewportSize({ width: 1440, height: 900 });
    await sleep(1500);
    check(sounding(await audiosOf(p13), 'room=1'), "widened again: the room's song plays on", JSON.stringify(await audiosOf(p13)));
    await c13.close();
  }
  {
    // A muted room stays muted on the next join: the remembered mute and volume reach the room's player.
    const { ctx: c14, page: p14 } = await songRoomPage(1440, 900, () => { try { localStorage.setItem('debaser.room-sound.v1', JSON.stringify({ volume: 0.4, muted: true })); } catch {} });
    await openFiles(p14, '');
    await openRoom(p14);
    await sleep(1500);
    const joined = await p14.evaluate(() => { const v = document.querySelector('[data-dock-window="stream"] video[data-watch-video]'); return v === null ? null : { muted: v.muted, volume: v.volume }; });
    check(joined !== null && joined.muted === true && Math.abs(joined.volume - 0.4) < 0.01, "a muted room stays muted on the next join, at its own volume", JSON.stringify(joined));
    await c14.close();
  }

  }
  await channelSteps();
  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
