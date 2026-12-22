/*
 * VIDEO ON THE PERSONAL BAR AND ITS WINDOW (SPEC-player-bars.md, step 5; l2-bars-4): on a local mock server, in a real browser, with the real mouse.
 *   P1. your song on the personal bar; a catalogue video carried onto it: the prompt offers PLAY NOW only (the bar has no queue for a video);
 *       its small picture stands in the bar, live (the site's one video layer sits over it), beside the SCREEN key
 *   P2. SCREEN opens the PERSONAL SCREEN window: the SAME <video> element (never reloaded, its time kept), now over the window's box
 *   P3. its keys: PLAY/PAUSE, -10, +10, the time line, FULL and PIP, ADD TO ROOM (the video goes on in your room from the same second)
 *   P3b. the site's own keys, each doing its job: speed, + QUEUE (your own queue, nowhere else; refused while your room is live), + PLAYLIST,
 *       + LETTER, DISCUSS (the composer filled in), SOURCE, DETAILS (the file's row, the video stays in the window), BKG, FULL
 *   P3c. the window at its smallest (420 x 320): every key inside it, the picture still there
 *   P4. closing the window puts the video back in the bar, still the same element, still playing
 *      node Temp/run-mock-drive.cjs scripts/drive-personal-screen.cjs   (through heavy-step)
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const BIG = args.includes('--big'); // Luke's real size: 2400 x 1290 at a device scale of 0.8
const BASE_SIZE = BIG ? { width: 2400, height: 1290 } : { width: 1280, height: 800 };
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
  const until = Date.now() + 90000;
  for (let n = 0; n < (row === null ? 4 : 120) && Date.now() < until; n += 1) {
    if (row !== null && n % 10 === 0) console.log('  .. openFiles', kind, 'look', n, page.url().slice(-40));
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
  await page.evaluate(() => [...document.querySelectorAll('a, button')].find((n) => /VIDEOS \(\d+\)/.test(n.textContent))?.click());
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


const videoInfo = (page) => page.evaluate(() => {
  const v = [...document.querySelectorAll('video')].find((n) => n.closest('[data-floating-player]') !== null);
  if (!v) return null;
  window.__pv = window.__pv ?? v;
  const r = v.getBoundingClientRect();
  return { same: window.__pv === v, paused: v.paused, t: Math.round(v.currentTime * 10) / 10, left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
});
const boxRect = (page, selector) => page.evaluate((s) => { const n = document.querySelector(s); if (!n) return null; const r = n.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }; }, selector);
const covers = (video, box) => video !== null && box !== null && Math.abs(video.left - box.left) <= 4 && Math.abs(video.top - box.top) <= 4 && Math.abs(video.width - box.width) <= 6 && Math.abs(video.height - box.height) <= 6;

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const items = [mk('drive-sound-a', 'audio', 'audio/mpeg', SOUND, 'Driven Sound A with a long title that is nowhere near short enough for half of the screen'), mk('drive-video', 'video', 'video/webm', VIDEO, 'A Driven Video'), mk('drive-video-2', 'video', 'video/webm', VIDEO, 'Second Driven Video')];
  const context = await browser.newContext({ viewport: BASE_SIZE, deviceScaleFactor: BIG ? 0.8 : 1 });
  await context.addInitScript(seed, items);
  await context.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  await context.route(VIDEO + '*', (route) => route.continue());
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  if (THEME !== null) await context.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await context.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });

  console.log('P1. a video carried onto the personal bar');
  await playSong(page);
  check((await foot(page))?.bars === 'personal', 'your song on the personal bar');
  await openFiles(page, 'video', 'li.rule-pixel:has-text("A Driven Video")');
  const row = page.locator('li.rule-pixel:has-text("A Driven Video")').first();
  await row.waitFor({ state: 'attached', timeout: 120000 });
  const at = await row.evaluate((n) => { const b = n.getBoundingClientRect(); return { x: b.left + 120, y: b.top + b.height / 2 }; });
  const bar = await page.$eval('[data-bar-slot="personal"] [data-bar-body]', (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (let i = 1; i <= 7; i += 1) await page.mouse.move(at.x + ((bar.x - at.x) * i) / 14, at.y + ((bar.y - at.y) * i) / 14);
  // Step 4: with a card carried the missing bar's space opens beside this one, so the bar moves: take its place again before the last of the way.
  await sleep(700);
  const bar2 = await page.$eval('[data-bar-slot="personal"] [data-bar-body]', (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  for (let i = 1; i <= 7; i += 1) await page.mouse.move(at.x + ((bar.x - at.x) * 7) / 14 + ((bar2.x - at.x - ((bar.x - at.x) * 7) / 14) * i) / 7, at.y + ((bar.y - at.y) * 7) / 14 + ((bar2.y - at.y - ((bar.y - at.y) * 7) / 14) * i) / 7);
  await sleep(300);
  await page.mouse.up();
  const asked = await page.waitForSelector('[data-bar-prompt]', { timeout: 8000 }).then(() => true, () => false);
  const keys = asked ? await page.$$eval('[data-bar-prompt] button', (b) => b.map((x) => x.getAttribute('data-bar-prompt-key'))) : [];
  check(asked && keys.includes('play-now') && !keys.includes('queue'), 'the prompt offers PLAY NOW only (no queue on the personal bar for a video)', JSON.stringify(keys));
  if (asked) await page.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
  const picture = await page.waitForSelector('[data-personal-picture] [data-player-box]', { timeout: 20000 }).then(() => true, () => false);
  check(picture, "its small picture stands in the personal bar", String(picture));
  check((await page.locator('[data-personal-screen-key]').count()) === 1, 'beside the SCREEN key');
  await sleep(1200);
  let v = await videoInfo(page);
  let small = await boxRect(page, '[data-personal-picture] [data-player-box]');
  check(covers(v, small), "the site's video layer sits over the small picture, live", JSON.stringify({ v, small }));
  await shot(page, 'screen-1-in-the-bar.png');

  console.log('P2. SCREEN opens the window; the same video, not reloaded');
  const before = await videoInfo(page);
  await page.click('[data-personal-screen-key]');
  await page.waitForSelector('[data-personal-screen]', { timeout: 15000 });
  await sleep(900);
  v = await videoInfo(page);
  const big = await boxRect(page, '[data-personal-screen] [data-player-box]');
  check(covers(v, big) && big.width > 400, 'in the window the video is over the window\'s box, large', JSON.stringify({ v, big }));
  check(v !== null && v.same, 'and it is the very same <video> element (never reloaded)');
  check(v !== null && before !== null && v.t >= before.t, 'its time carried on (not back to the start)', JSON.stringify({ before: before?.t, now: v?.t }));
  await shot(page, 'screen-2-window.png');

  console.log('P3. its keys');
  const keysThere = await page.evaluate(() => ['play', 'back', 'forward', 'seek', 'clock', 'add-to-room'].map((k) => [k, document.querySelector('[data-personal-screen-' + k + ']') !== null]));
  check(keysThere.every(([, ok]) => ok), 'play, back 10, forward 10, the time line, the clock and ADD TO ROOM are all there', JSON.stringify(keysThere));
  await page.click('[data-personal-screen-play]');
  await sleep(600);
  v = await videoInfo(page);
  check(v !== null && v.paused === true, 'PAUSE pauses the same video', JSON.stringify(v));
  await page.click('[data-personal-screen-play]');
  await sleep(600);
  v = await videoInfo(page);
  check(v !== null && v.paused === false || (v !== null && v.t >= 4.5), 'PLAY plays it again (or it had reached its end)', JSON.stringify(v));
  await page.click('[data-personal-screen-back]');
  await sleep(600);
  const rewound = await videoInfo(page);
  check(rewound !== null && rewound.t < 3, '-10 takes it back (the video is five seconds long: to the start)', JSON.stringify(rewound));
  console.log('P3b. the site\'s own keys');
  const win = '[data-personal-screen]';
  const missing = await page.evaluate((w) => ['[data-personal-screen-speed]', '[data-split-half]', '[data-add-to-playlist]', '[aria-label$="to a letter"]', '[data-personal-screen-discuss]', '[data-personal-screen-details]', '[data-personal-screen-source]', '[data-stage-bkg]', '[aria-label^="Fullscreen:"]'].filter((s) => document.querySelector(w + ' ' + s) === null), win);
  check(missing.length === 0, 'speed, + QUEUE, + PLAYLIST, + LETTER, DISCUSS, DETAILS, SOURCE, BKG and FULL are all there', JSON.stringify(missing));
  check(!(await page.$$eval(win + ' button', (b) => b.some((x) => /LIKE|ANNOTATE/.test(x.textContent)))), 'no like key (likes are for songs) and no ANNOTATE');
  if (missing.length === 0) {
    const rate = () => page.evaluate(() => [...document.querySelectorAll('video')].find((n) => n.closest('[data-floating-player]') !== null)?.playbackRate);
    await page.click('[data-personal-screen-speed]');
    await sleep(400);
    check((await rate()) === 1.25 && (await page.locator('[data-personal-screen-speed]').textContent()).includes('1.25'), 'speed: one press plays it at 1.25, and the key says so', String(await rate()));
    for (let i = 0; i < 5; i += 1) await page.click('[data-personal-screen-speed]');
    await sleep(400);
    check((await rate()) === 1, 'and round the speeds back to 1', String(await rate()));

    const rooms = () => page.evaluate(() => {
      const t = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}');
      const mine = t.rooms.filter((r) => r.origin === 'music' && r.hostId === '00000000-0000-4000-8000-0000000000b2').map((r) => r.id);
      return { queued: t.queue.filter((q) => q.mediaItemId === 'drive-video').length, mine: t.queue.filter((q) => q.mediaItemId === 'drive-video' && mine.includes(q.roomId)).length, rooms: mine.length };
    });
    await page.click(win + ' [data-split-half]');
    const queued = await waitFor(async () => (await rooms()).queued === 1);
    await sleep(900);
    const q = await rooms();
    check(queued === true && q.mine === 1, '+ QUEUE puts it on your own queue, once', JSON.stringify(q));
    v = await videoInfo(page);
    check(v !== null && v.same && (await page.locator('[data-personal-picture]').count()) === 1, 'and the personal video plays on where it was (the queue did not take it)', JSON.stringify(v));
    // Your room gone live: its queue is everybody's, so the personal window will not add to it.
    const setPublic = (on) => page.evaluate((value) => {
      const t = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      for (const r of t.rooms) if (r.origin === 'music') r.isPublic = value;
      t.queue = t.queue.filter((e) => e.mediaItemId !== 'drive-video');
      localStorage.setItem('debaser.watch.v1', JSON.stringify(t));
    }, on);
    await setPublic(true);
    await sleep(4500);
    await page.click(win + ' [data-split-half]');
    await sleep(1200);
    const refusal = await page.locator(win + ' [role="status"]').allTextContents();
    check((await rooms()).queued === 0 && refusal.join(' ').includes('LIVE'), 'your room LIVE: + QUEUE adds nothing and says why', JSON.stringify(refusal));
    await setPublic(false);

    await page.click(win + ' [data-add-to-playlist]');
    const picker = await page.waitForSelector('[role="dialog"]:has-text("A Driven Video")', { timeout: 8000 }).then(() => true, () => false);
    check(picker, '+ PLAYLIST opens your playlists for this video');
    const closeDialogs = () => page.evaluate(() => [...document.querySelectorAll('[role="dialog"] [aria-label^="Close"]')].forEach((n) => n.click()));
    await closeDialogs();
    await sleep(500);
    await page.click(win + ' [aria-label$="to a letter"]');
    check(await page.waitForSelector('[role="dialog"]:has-text("LETTER")', { timeout: 8000 }).then(() => true, () => false), '+ LETTER opens your letters');
    await closeDialogs();
    await sleep(500);

    await page.click('[data-personal-screen-discuss]');
    const composer = await page.waitForSelector('[role="dialog"] textarea', { timeout: 15000 }).then(() => true, () => false);
    const filled = composer ? await page.evaluate(() => {
      const d = [...document.querySelectorAll('[role="dialog"]')].find((n) => n.querySelector('textarea'));
      return { title: d.querySelector('input[type="text"], input:not([type])')?.value ?? '', body: d.querySelector('textarea').value };
    }) : { title: '', body: '' };
    check(/A Driven Video/.test(filled.title) && /A Driven Video/.test(filled.body) && /\b00:0\d\b/.test(filled.body) && filled.body.includes(VIDEO), 'DISCUSS opens the forum composer with the video, the second and its link filled in', JSON.stringify(filled));
    await closeDialogs();
    await sleep(500);

    const source = await page.$eval('[data-personal-screen-source]', (a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target') }));
    check(source.href === VIDEO && source.target === '_blank', 'SOURCE opens the file it plays, in a new tab', JSON.stringify(source));

    const bkg = () => page.$eval(win + ' [data-stage-bkg]', (n) => n.getAttribute('aria-pressed'));
    const was = await bkg();
    await page.click(win + ' [data-stage-bkg]');
    check((await bkg()) !== was, 'BKG turns the background round a full screen picture on and off', was);
    await page.click(win + ' [data-stage-bkg]');

    await page.click(win + ' [aria-label^="Fullscreen:"]');
    const full = await waitFor(async () => await page.evaluate(() => document.fullscreenElement !== null), 20);
    check(full === true, 'FULL fills the screen');
    await page.evaluate(() => document.exitFullscreen().catch(() => undefined));
    await sleep(700);

    await page.click('[data-personal-screen-details]');
    const rowOpen = await page.waitForSelector('li.rule-pixel:has-text("A Driven Video") button[aria-expanded="true"]', { timeout: 60000 }).then(() => true, () => false);
    check(rowOpen && (await page.locator('li.rule-pixel:has-text("WHERE IT IS USED")').count()) === 1, 'DETAILS opens the file\'s own row on FILES, with its details', page.url());
    await sleep(1200);
    v = await videoInfo(page);
    const still = await boxRect(page, '[data-personal-screen] [data-player-box]');
    check(covers(v, still) && v.same, 'and the video stays in the window (the open row does not take it)', JSON.stringify({ v, still }));
  }
  await shot(page, 'screen-2b-keys.png');

  console.log('P3c. the window at its smallest');
  const grip = await page.$('[data-dock-window="personal-screen"] .cursor-nwse-resize.-bottom-1');
  const gb = await grip.boundingBox();
  await page.mouse.move(gb.x + 4, gb.y + 4);
  await page.mouse.down();
  await page.mouse.move(40, 40, { steps: 6 });
  await page.mouse.up();
  await sleep(900);
  const small2 = await page.evaluate(() => {
    const w = document.querySelector('[data-dock-window="personal-screen"]').getBoundingClientRect();
    const out = [...document.querySelectorAll('[data-personal-screen] :is(button, input, a)')].filter((n) => { const r = n.getBoundingClientRect(); return r.width > 0 && (r.left < w.left - 1 || r.right > w.right + 1 || r.top < w.top - 1 || r.bottom > w.bottom + 1); }).map((n) => n.textContent.trim() || n.getAttribute('aria-label'));
    const box = document.querySelector('[data-personal-screen] [data-player-box]').getBoundingClientRect();
    return { w: Math.round(w.width), h: Math.round(w.height), out, picture: Math.round(box.height) };
  });
  check(small2.w <= 422 && small2.h <= 322 && small2.out.length === 0 && small2.picture >= 60, 'at 420 x 320 every key is inside the window and the picture is still there', JSON.stringify(small2));
  await shot(page, 'screen-2c-smallest.png');

  await page.click('[data-personal-screen-add-to-room]');
  const room = await page.waitForSelector('[data-dock-window="stream"] video[data-watch-video]', { timeout: 45000 }).then(() => true, () => false);
  check(room, 'ADD TO ROOM: your room opens with the video on its screen');
  // The video now belongs to the room, so the personal bar lets go of it: the window has nothing of its own left to show.
  await sleep(1200);
  const leftOpen = (await page.locator('[data-personal-screen]').count()) > 0;
  const empty = (await page.locator('[data-personal-screen-empty]').count()) > 0;
  check(!leftOpen || empty, 'and the PERSONAL SCREEN holds no second copy of it (it is gone, or says nothing is playing)');

  console.log('P4. closing the window');
  await page.evaluate(() => document.querySelector('[aria-label="Close PERSONAL SCREEN"]')?.click());
  await sleep(900);
  check((await page.locator('[data-personal-screen]').count()) === 0 && (await page.locator('[data-personal-screen-empty]').count()) === 0, 'the window is gone');
  await shot(page, 'screen-3-back-in-the-bar.png');

  console.log('P5. by keyboard, and at 390 wide');
  // A clean browser (no room kept from the steps above): the room's own video would otherwise hold the site's one video layer.
  const ctx5 = await browser.newContext({ viewport: BASE_SIZE, deviceScaleFactor: BIG ? 0.8 : 1 });
  await ctx5.addInitScript(seed, items);
  await ctx5.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  await ctx5.route(VIDEO + '*', (route) => route.continue());
  if (THEME !== null) await ctx5.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await ctx5.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
  const page5 = await ctx5.newPage();
  page5.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  // The video went to the room above, so a fresh one: the row's TO BAR key, PLAY NOW.
  await openFiles(page5, 'video', 'li.rule-pixel:has-text("A Driven Video")');
  const k5 = page5.locator('li.rule-pixel:has-text("Second Driven Video") [data-bar-send]').first();
  // The shelf may be shut (the page5 is new, the room bar is up): press its [+] until the row's key is drawn.
  for (let n = 0; n < 6 && (await k5.count()) === 0; n += 1) {
    await page5.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('[+]') && b.getAttribute('aria-expanded') !== 'true')?.click());
    await sleep(1500);
  }
  await k5.waitFor({ state: 'attached', timeout: 60000 }).catch(async (error) => {
    console.log('  -- url:', page5.url(), JSON.stringify(await page5.evaluate(() => document.body.innerText.slice(0, 700))));
    throw error;
  });
  await k5.evaluate((n) => n.click());
  await page5.waitForSelector('[data-bar-prompt] [data-bar-prompt-key="play-now"]', { timeout: 15000 });
  await page5.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
  await page5.waitForSelector('[data-personal-screen-key]', { timeout: 20000 }).catch(async (error) => {
    console.log('  -- P5 the foot:', JSON.stringify(await page5.evaluate(() => ({ slots: [...document.querySelectorAll('[data-bar-slot]')].map((n) => n.getAttribute('data-bar-slot')), picture: document.querySelector('[data-personal-picture]') !== null, boxes: [...document.querySelectorAll('[data-player-box]')].map((n) => n.getAttribute('data-player-box')), videos: [...document.querySelectorAll('video')].map((v) => (v.currentSrc || v.src).slice(-30)), text: document.body.innerText.slice(-500) }))));
    throw error;
  });
  await page5.focus('[data-personal-screen-key]');
  await page5.keyboard.press('Enter');
  const kopen = await page5.waitForSelector('[data-personal-screen]', { timeout: 15000 }).then(() => true, () => false);
  check(kopen, 'ENTER on the SCREEN key opens the window');
  const kplay = await page5.evaluate(() => { const n = document.querySelector('[data-personal-screen-play]'); n?.focus(); return document.activeElement === n; });
  check(kplay, 'its play key can be reached and focused');
  await page5.evaluate(() => document.querySelector('[aria-label="Close PERSONAL SCREEN"]')?.click());
  await sleep(600);
  // Your room's window is not the personal video's screen: it neither shows it nor drives it (review M3).
  await page5.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'ROOM')?.click());
  const roomWin = await page5.waitForSelector('[data-dock-window="stream"]', { timeout: 20000 }).then(() => true, () => false);
  check(roomWin, 'the ROOM key opens your room window while a personal video plays');
  await sleep(1500);
  check((await page5.locator('[data-own-room-play]').count()) === 0, "the room window has no play key for the personal video (it is not the room's screen)");
  check(!((await page5.locator('[data-own-room-window]').first().innerText().catch(() => '')).includes('Second Driven Video')), "and it does not name the personal video as what is on");
  await page5.setViewportSize({ width: 390, height: 800 });
  await sleep(1200);
  const wide = await page5.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  check(!wide, 'at 390 wide there is no sideways scroll');
  await shot(page5, 'screen-4-390.png');
  await page5.setViewportSize(BASE_SIZE);
  await sleep(600);

  await ctx5.close();

  console.log('P6. your room is open and no song is on the personal bar: a video sent to the personal bar still shows its picture and SCREEN key, and the room keeps its own video');
  let p6Skipped = false;
  {
    // A clean browser: no song left on the personal bar by the steps above, which is the whole point of this step.
    const ctx6 = await browser.newContext({ viewport: BASE_SIZE, deviceScaleFactor: BIG ? 0.8 : 1 });
    await ctx6.addInitScript(seed, items);
    await ctx6.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
    await ctx6.route(VIDEO + '*', (route) => route.continue());
    if (THEME !== null) await ctx6.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

    // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
    if (args.includes('--omega')) await ctx6.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
    const p6 = await ctx6.newPage();
    const p6Errors = [];
    p6.on('pageerror', (error) => p6Errors.push(error.message.split('\n')[0] + ' @ ' + String(error.stack ?? '').split('\n').slice(1, 4).join(' | ')));
    console.log('  .. P6 opening FILES');
    await openFiles(p6, 'video', 'li.rule-pixel:has-text("A Driven Video")');
    console.log('  .. P6 opening the room');
    await openRoom(p6);
    console.log('  .. P6 the room is open');
    const roomSrc = await p6.$eval('[data-dock-window="stream"] video[data-watch-video]', (v) => v.currentSrc || v.src);
    await openFiles(p6, 'video', 'li.rule-pixel:has-text("A Driven Video")');
    const sendKey = p6.locator('li.rule-pixel:has-text("Second Driven Video") [data-bar-send]').first();
    for (let n = 0; n < 6 && (await sendKey.count()) === 0; n += 1) {
      await p6.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('[+]') && b.getAttribute('aria-expanded') !== 'true')?.click());
      await sleep(1500);
    }
    console.log('  .. P6 looking for the second video row');
    const there = await sendKey.waitFor({ state: 'attached', timeout: 60000 }).then(() => true, () => false);
    check(there, 'the video row has its TO BAR key with the room open');
    if (there) {
      // With the room up the row's TO BAR key goes to the room's bar, so the video is carried to the personal bar's space, which opens as the card is carried.
      const rowBox = await sendKey.evaluate((n) => { const b = n.closest('li').getBoundingClientRect(); return { x: b.left + 120, y: b.top + b.height / 2 }; });
      const vh = BASE_SIZE.height;
      // At 1280 wide the room's window stands over the file list, so the row cannot be taken there: said, and counted at 2400 wide (--big).
      const rowHit = await p6.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('li.rule-pixel') != null, rowBox);
      if (!rowHit) {
        console.log('  -- P6 NOT DRIVEN at this width: the room window covers the file list (the step is counted with --big, 2400 wide)');
        await p6.close();
        await ctx6.close();
        p6Skipped = true;
      }
      if (!p6Skipped) {
      console.log('  .. P6 carrying the card');
      await p6.mouse.move(rowBox.x, rowBox.y);
      await p6.mouse.down();
      for (let k = 1; k <= 8; k += 1) await p6.mouse.move(rowBox.x + (300 - rowBox.x) * (k / 8), rowBox.y + (vh - 40 - rowBox.y) * (k / 8));
      // The space opens as the card is carried: look for it for a few seconds, moving a little so the carry keeps going.
      let space = null;
      for (let k = 0; k < 8 && space === null; k += 1) {
        await p6.mouse.move(300 + (k % 2) * 6, vh - 40);
        await sleep(500);
        space = await p6.$eval('[data-bars-space="personal"]', (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }).catch(() => null);
      }
      // Where the room has restored a song of its own the personal bar is already up (both bars): the drop goes on its body instead.
      if (space === null) {
        space = await p6.$eval('[data-bar-slot="personal"] [data-bar-body]', (n) => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }).catch(() => null);
        if (space !== null) console.log('  -- P6 the personal bar was already up (the room restored a song): the drop goes on its body');
      }
      if (space === null) console.log('  -- P6 the foot:', JSON.stringify(await p6.evaluate(() => ({ slots: [...document.querySelectorAll('[data-bar-slot]')].map((n) => n.getAttribute('data-bar-slot')), spaces: [...document.querySelectorAll('[data-bars-space]')].map((n) => n.getAttribute('data-bars-space')), foot: document.querySelector('[data-bars-foot]')?.getAttribute('data-bars-carrying') ?? null, prompt: document.querySelector('[data-bar-prompt]') !== null, w: window.innerWidth }))));
      check(space !== null, "there is a personal bar or its space to drop on while the card is carried");
      if (space !== null) for (let k = 1; k <= 6; k += 1) await p6.mouse.move(300 + (space.x - 300) * (k / 6), vh - 40 + (space.y - vh + 40) * (k / 6));
      await sleep(300);
      await p6.mouse.up();
      const asked6 = await p6.waitForSelector('[data-bar-prompt]', { timeout: 8000 }).then(() => true, () => false);
      const keys6 = asked6 ? await p6.$$eval('[data-bar-prompt] button', (b) => b.map((x) => x.getAttribute('data-bar-prompt-key'))) : [];
      check(keys6.includes('play-now') && !keys6.includes('queue'), 'the prompt on the personal space offers PLAY NOW only', JSON.stringify(keys6));
      if (keys6.includes('play-now')) await p6.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
      const pic = await p6.waitForSelector('[data-personal-picture]', { timeout: 20000 }).then(() => true, () => false);
      check(pic && (await p6.locator('[data-personal-screen-key]').count()) === 1,  'the personal bar is up with its small picture and the SCREEN key, though no song is on it', JSON.stringify(keys6));
      // The room's own video is five seconds long: what is checked is that its window is still open and the room was not handed the personal video.
      const roomOpen = (await p6.locator('[data-dock-window="stream"]').count()) === 1;
      check(roomOpen, 'and your room window is still open (the personal video did not go into it)', roomSrc);
      }
    }
    if (p6Errors.length > 0) console.log('  -- P6 page errors (the mock room autoplays a YouTube page in a sandbox; told, not counted):', JSON.stringify(p6Errors.slice(0, 3)));
    if (!p6Skipped) {
      await p6.close();
      await ctx6.close();
    }
  }

  check(pageErrors.length === 0, 'no page errors', JSON.stringify(pageErrors.slice(0, 3)));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('DRIVE FAILED:', error.message, JSON.stringify(pageErrors.slice(0, 5)));
  process.exit(1);
});
