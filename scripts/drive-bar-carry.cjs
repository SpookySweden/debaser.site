/*
 * MEDIA BETWEEN THE BARS (SPEC-player-bars.md, step 4; l2-bars-4): on a local mock server, in a real browser, with the real mouse.
 *   C1. one bar up and a media card carried: the missing bar's space opens beside it, named; dropped on it, step 1's prompt asks QUEUE or PLAY NOW
 *   C2. both bars with a song each (yours, the room's): the personal bar's display carried onto the room bar swaps them at once, the bar says so
 *       and offers UNDO; UNDO puts both back; the send key does the same as the drag
 *   C3. a room whose screen holds a video (the personal bar cannot play it): carried across, nothing moves and the bar says why
 *      node Temp/run-mock-drive.cjs scripts/drive-bar-carry.cjs   (through heavy-step)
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
    // The head: name and the three small keys.
    const headKeys = (h) => [...h.head.querySelectorAll('button')].map((n) => R(n));
    const ha = headKeys(a);
    const hb = headKeys(b);
    if (ha.length !== 3 || hb.length !== 3) out.push(`head keys: ${ha.length}/${hb.length}, wanted 3 each`);
    else for (let i = 0; i < 3; i += 1) { near(a.box.right - ha[i].right, b.box.right - hb[i].right, 1.5, `head key ${i + 1} from the right`); near(ha[i].top - a.box.top, hb[i].top - b.box.top, 1.5, `head key ${i + 1} top`); }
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
        // The front page again (the first click can land before the page is awake): open the videos category, once in ten seconds (pressed every poll, a slow
        // host re-opened it before its rows were drawn, and they never came: the openRoom timeout of 2026-12-22).
        const cat = [...document.querySelectorAll('a, button')].find((n) => /VIDEOS \(1\)/.test(n.textContent));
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


const noteOf = (page) => page.evaluate(() => { const n = document.querySelector('[data-bar-carry-note]'); return n === null ? null : { text: n.textContent.replace(/\s+/g, ' ').trim(), undo: n.querySelector('[data-bar-undo]') !== null }; });
const personalSrc = async (page) => (await music(page)).src;
async function carryDisplay(page, from, toSelector) {
  const a = await page.$eval(`[data-bar-slot="${from}"] [data-bar-led], [data-bar-slot="${from}"] [data-stream-bar-screen]`, (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 3, y: b.top + b.height / 2 }; });
  const t = await page.$eval(toSelector, (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 14; i += 1) await page.mouse.move(a.x + ((t.x - a.x) * i) / 14, a.y + ((t.y - a.y) * i) / 14);
  await sleep(250);
  await page.mouse.up();
  await sleep(600);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const items = [mk('drive-sound-a', 'audio', 'audio/mpeg', SOUND, 'Driven Sound A with a long title that is nowhere near short enough for half of the screen'), mk('drive-video', 'video', 'video/webm', VIDEO, 'A Driven Video')];
  const SOUND_B = SOUND.replace('.mp3', '-b.mp3');
  const SOUND_C = SOUND.replace('.mp3', '-c.mp3');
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
    // AUTOPLAY off, as drive-bar-float's UP NEXT step has it: when the room's five-second video ends, UP NEXT's countdown would pick a song for the room and
    // take its screen from the one this drive put there (the run that found "no song reached the mock room").
    await ctx.addInitScript(() => { try { localStorage.setItem('debaser.upnext.autoplay.v1', '0'); } catch {} });
    if (initial) await ctx.addInitScript(initial);
    await ctx.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
    await ctx.route(/t-rex-roar-[bc]\.mp3/, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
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

  console.log('C1. a media card carried with only one bar up');
  {
    const { ctx, page } = await songRoomPage(1440, 900);
    await playSong(page);
    check((await foot(page))?.bars === 'personal', 'one bar up: PERSONAL alone');
    const row = page.locator('li.rule-pixel:has-text("Driven Sound B")').first();
    await sendSongRowReady(page, row);
    const at = await row.evaluate((n) => { const b = n.getBoundingClientRect(); return { x: b.left + 120, y: b.top + b.height / 2 }; });
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i += 1) await page.mouse.move(at.x + i * 20, at.y + i * 12);
    // The space opens by the grid's own 220 ms slide, and a busy host is late: wait for it to be there and wide (moving the pointer a pixel now and then, so the carry goes on being sampled), not a fixed half second.
    let wiggle = 0;
    await waitFor(async () => { wiggle += 1; await page.mouse.move(at.x + 160 + (wiggle % 2), at.y + 96); return page.evaluate(() => (document.querySelector('[data-bars-space]')?.getBoundingClientRect().width ?? 0) > 400); }, 80);
    const space = await page.evaluate(() => { const s = document.querySelector('[data-bars-space]'); return s === null ? null : { name: s.getAttribute('data-bars-space'), drop: s.getAttribute('data-bar-drop'), text: s.textContent.replace(/\s+/g, ' ').trim(), w: Math.round(s.getBoundingClientRect().width) }; });
    check(space !== null && space.name === 'room' && space.drop === 'stream' && /ROOM/.test(space.text) && space.w > 400, "the room's space opens beside the personal bar, named, wide enough to take a drop", JSON.stringify(space));
    const display = await page.evaluate(() => Math.round(document.querySelector('[data-bar-slot="personal"] [data-bar-led]')?.getBoundingClientRect().width ?? 0));
    check(display >= 240, 'and the personal bar beside it keeps a display that can be read', `${display} px`);
    await shot(page, 'carry-1-space-opens.png');
    const target = await page.$eval('[data-bars-space]', (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await page.mouse.move(target.x, target.y, { steps: 6 });
    await page.mouse.up();
    const prompt = await page.waitForSelector('[data-bar-prompt]', { timeout: 8000 }).then(() => true, () => false);
    check(prompt, 'dropped on that space: the prompt asks QUEUE or PLAY NOW (step 1)');
    await ctx.close();
  }

  console.log('C2. both bars with a song each: swap by carrying the display, UNDO, the send key');
  {
    const { ctx, page } = await songRoomPage(1440, 900);
    await playSong(page);
    await openRoom(page);
    await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 60);
    // A song put on the room by its own window's shelf (the host's press), PLAY NOW: it takes the room's screen from the video at once, so the room holds a song of ours and not the autoplay's pick.
    check(await sendSong(page, 'Driven Sound B', 'play-now'), "a song is put on in the room (the host's own press)");
    const bothSound = async () => { const a = await audiosOf(page); return a.filter((x) => !x.paused).length >= 2 && sounding(a, '-b.mp3') ? a : null; };
    let two = await waitFor(bothSound, 60);
    // The press came while the room's five-second video was still being set up or was just ending, and the room kept the video (the run of 2026-12-22 that found "no
    // song reached the mock room"): the press is made again, up to twice, and what the room's bar said is printed each time it did not take.
    for (let again = 1; again <= 2 && two === null; again += 1) {
      console.log('  -- the room did not take the song; the room bar said:', JSON.stringify(await page.evaluate(() => (document.querySelector('[data-stream-bar]')?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 200))));
      await sendSong(page, 'Driven Sound B', 'play-now');
      two = await waitFor(bothSound, 60);
    }
    if (two === null) {
      // Not a failure of the carry: the mock room would not hold a song (UP NEXT's autoplay took its screen after the video), so the swap itself cannot be driven here.
      // A skipped swap is not a pass: a green drive has to mean the swap, UNDO and the send key were really pressed.
      check(false, 'the room holds a song of ours, so the swap, UNDO and the send key can be driven (NOT DRIVEN counts as a failure)');
      await ctx.close();
    } else {
    check(true, "the room's song plays on its own channel beside yours");
    if (two === null) console.log('  -- the room bar said:', JSON.stringify(await page.evaluate(() => (document.querySelector('[data-stream-bar]')?.textContent ?? '').replace(/\\s+/g, ' ').slice(0, 300))));
    const before = await audiosOf(page);
    const mineBefore = await personalSrc(page);
    check(/t-rex-roar\.mp3$/.test(mineBefore) && sounding(before, '-b.mp3'), 'your song plays on the personal bar and the room has its own', JSON.stringify({ mineBefore, before }));
    await shot(page, 'carry-2-before.png');
    await carryDisplay(page, 'personal', '[data-bar-slot="room"] [data-bar-body]');
    const mid = await waitFor(async () => { const n = await noteOf(page); return n !== null ? n : null; }, 20);
    check(mid !== null && /SWAPPED WITH THE ROOM/.test(mid.text) && mid.undo, 'the bar says SWAPPED WITH THE ROOM and offers UNDO', JSON.stringify(mid));
    // Which bar plays which song is told by the files: the personal bar's player is the one at the shelf's volume (under 1), the room's is the other.
    const srcs = (list) => ({ mine: list.find((x) => x.volume < 1)?.src ?? null, room: list.find((x) => x.volume === 1)?.src ?? null });
    // UNDO lasts 8 seconds, so nothing that can be slow stands between the swap showing and UNDO being pressed (a busy host made the old order miss
    // it: pictures and the long waits ran first, then the key was gone): poll the swap every 100 ms, press UNDO the moment it shows, and judge it all after.
    const timeline = Date.now();
    let swapped = null;
    let swappedList = [];
    for (let i = 0; i < 80 && swapped === null; i += 1) {
      swappedList = await audiosOf(page);
      const n = srcs(swappedList);
      if (n.mine !== null && n.room !== null && /-b\.mp3/.test(n.mine) && !/-b\.mp3/.test(n.room)) swapped = n;
      else await sleep(100);
    }
    const reached = Date.now() - timeline;
    // The key itself, as a hand would meet it: whether anything stands over it, then the press (the page's own click, so there is no wait for the key to "hold still").
    const pressed = await page.evaluate(() => {
      const k = document.querySelector('[data-bar-undo]');
      if (k === null) return { found: false };
      const b = k.getBoundingClientRect();
      const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      const over = top !== null && !k.contains(top) ? top.tagName.toLowerCase() + '.' + String(top.className).split(' ')[0] + (top.closest('[data-dock-window]') ? '@' + top.closest('[data-dock-window]').getAttribute('data-dock-window') : '') : null;
      k.click();
      return { found: true, over };
    });
    check(swapped !== null, "the personal bar now plays the room's song and the room plays yours", JSON.stringify({ swapped, after: reached + ' ms' }));
    check(swappedList.filter((x) => !x.paused).length >= 2, 'both still sound, one each', JSON.stringify(swappedList));
    check(pressed.found, 'UNDO was still there to press (it lasts 8 seconds)', reached + ' ms after the swap was first looked for');
    check(pressed.found && pressed.over === null, 'and nothing stands over the UNDO key', JSON.stringify(pressed));
    const back = await waitFor(async () => { const n = srcs(await audiosOf(page)); return n.mine !== null && n.room !== null && !/-b\.mp3/.test(n.mine) && /-b\.mp3/.test(n.room) ? n : null; }, 40);
    check(back !== null, 'UNDO puts each bar back on its own song', JSON.stringify(srcs(await audiosOf(page))));
    check((await noteOf(page)) === null, 'and the offer is gone');
    // The send key does the same as the drag.
    await page.click('[data-bar-slot="personal"] [data-bar-send-media]');
    const viaKey = await waitFor(async () => { const n = await noteOf(page); return n !== null && /SWAPPED/.test(n.text) ? n : null; }, 20);
    check(viaKey !== null, 'the send key swaps just as the drag does', JSON.stringify(viaKey));
    await sleep(9000);
    check((await noteOf(page)) === null, 'UNDO goes by itself after 8 seconds');
    await ctx.close();
    }
  }

  console.log('C2b. the same, in a room taken LIVE: the room keeps its own song, yours goes to its queue, nobody is taken out');
  {
    const { ctx, page } = await songRoomPage(1440, 900);
    await playSong(page);
    await openRoom(page);
    await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 60);
    check(await sendSong(page, 'Driven Sound B', 'play-now'), 'a song is put on in the room');
    const gone = await page.evaluate(() => { const k = [...document.querySelectorAll('button')].find((n) => /GO LIVE/.test(n.textContent)); if (k === undefined) return false; k.click(); return true; });
    check(gone, 'a GO LIVE key is pressed');
    // GO LIVE asks who can join first (SPEC-privacy-phase-2.md): START there makes the live room. (The old run pressed the key and never answered, so no room ever went live.)
    const asked = await page.waitForSelector('[data-go-live-start]', { timeout: 15000 }).then(() => true, () => false);
    check(asked, 'GO LIVE asks who can join, with START');
    if (asked) {
      await page.click('[data-go-live-start]');
      await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' && (await page.locator('[data-stream-bar]').count()) >= 1 ? x : null; }, 80);
    }
    await sleep(1500);
    console.log('  -- after GO LIVE the page says:', JSON.stringify(await page.evaluate(() => { const t = document.body.innerText; const at = t.indexOf('LIVE'); return t.slice(Math.max(0, at - 200), at + 400); })));
    const mineLive = await personalSrc(page);
    await carryDisplay(page, 'personal', '[data-bar-slot="room"] [data-bar-body]');
    const nl = await waitFor(async () => { const n = await noteOf(page); return n !== null ? n : null; }, 20);
    if (nl === null) check(false, 'the live room answers a carry with a line (ADDED TO THE ROOM or ROOM IS LIVE); the real carry code is also held by Temp/check-bar-carry-live.cjs');
    else check(/ADDED TO THE ROOM|ROOM IS LIVE/.test(nl.text) && !/SWAPPED|MOVED/.test(nl.text), 'a live room is never swapped or moved: the bar says it was queued, or that the room is live', JSON.stringify(nl));
    check((await personalSrc(page)) === mineLive, 'the personal bar is as it was');
    check((await page.locator('[data-dock-window="stream"]').count()) === 1, 'and you are still in your room (its window is open)');
    await ctx.close();
  }

  console.log('C3. the room holds a video the personal bar cannot play');
  {
    const { ctx, page } = await songRoomPage(1440, 900);
    await playSong(page);
    await openRoom(page);
    await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 60);
    const mine = await personalSrc(page);
    await carryDisplay(page, 'personal', '[data-bar-slot="room"] [data-bar-body]');
    const n = await waitFor(async () => { const x = await noteOf(page); return x; }, 20);
    // The room's own video lasts five seconds in the mock, so by now the room may have nothing on (the song then MOVES over) or still hold the video (the bars cannot swap that: nothing moves). Either is right by the table; what is checked is that what happened is what was said.
    if (n !== null && /MOVED TO THE ROOM/.test(n.text)) {
      const roomHas = await waitFor(async () => ((await page.evaluate(() => (document.querySelector('[data-stream-bar]')?.textContent ?? ''))).includes('Driven Sound A') ? true : null), 40);
      check(roomHas === true && !n.undo, 'the room had nothing on: your song moved over to the room (its bar names it), and the bar says so', JSON.stringify(n));
      check((await music(page)).paused === true, 'and the personal bar let go of it (it plays in the room now)');
    } else {
      check(n !== null && /CANNOT PLAY HERE/.test(n.text) && !n.undo, 'the room holds a video the bars cannot swap: nothing moves and the bar says why', JSON.stringify(n));
      check((await personalSrc(page)) === mine, 'the personal bar is as it was');
    }
    await ctx.close();
  }

  check(pageErrors.length === 0, 'no page errors', JSON.stringify(pageErrors.slice(0, 3)));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('DRIVE FAILED:', error.message, JSON.stringify(pageErrors.slice(0, 5)));
  process.exit(1);
});

/** The catalogue row of a song, opened: its shelf folded open so the row can be pressed. */
async function sendSongRowReady(page, row) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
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
    if (await row.waitFor({ state: 'attached', timeout: 12000 }).then(() => true, () => false)) return;
  }
  throw new Error('the song row never appeared');
}
