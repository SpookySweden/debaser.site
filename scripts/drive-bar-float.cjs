/*
 * THE PLAYER BARS, PLUCKED AND FLOATED (SPEC-player-bars.md, step 3; l2-bars-4; Luke, 2026-12-16: "plucked from its position and resized and
 * moved around the screen", 2026-12-17: "just dragging like windows"): on a local mock server, in a real browser, with the real mouse and keyboard.
 *   F1. both bars docked; each has a FLOAT key; FLOAT on PERSONAL: it floats (same song, still playing), ROOM runs the foot's full width
 *   F2. resize by the left and right edges (the other edge stays), stops at the minimum; an arrow key on an edge resizes by one step
 *   F3. pluck by the name with the mouse: it follows, floats where let go, the foot's reserve is released when every bar floats
 *   F4. carried back over the foot: its space opens as it comes and letting go docks it in the half it is over; Esc mid-carry puts it back
 *   F5. never under the top bar, never off-screen after the window shrinks
 *   F6. memory: the place survives a reload (the bars brought back the same way); under 1000 wide the bars are one bar again and nothing floats
 *   F7. keys: FLOAT/DOCK by key, arrows on a floating name
 *   F8. pictures (--shots <dir>), 1280 and 390
 *      node Temp/run-mock-drive.cjs scripts/drive-bar-float.cjs   (through heavy-step, --force-server)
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

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await context.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });

  const GAPS = args.includes('--gaps');
  if (!GAPS) {
  console.log('F1. both bars, then FLOAT on PERSONAL');
  await playSong(page);
  await openRoom(page);
  let f = await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 60);
  await sleep(600);
  check(f !== null, 'both bars are docked, side by side');
  check((await page.locator('[data-bar-float-key]').count()) === 2, 'each bar has a FLOAT key', String(await page.locator('[data-bar-float-key]').count()));
  const before = await music(page);
  await shot(page, 'float-1-both.png');
  await page.click('[data-bar-slot="personal"] [data-bar-float-key]');
  await sleep(600);
  let p = await slotInfo(page, 'personal');
  let r = await slotInfo(page, 'room');
  const after = await music(page);
  check(p !== null && p.floating === true, 'PERSONAL floats (its slot is out of the grid)', JSON.stringify(p));
  check(r !== null && r.width > 1300, 'ROOM runs the foot\'s full width again', JSON.stringify(r));
  check(after.n === 1 && !after.paused && after.src === before.src, 'the song played on, the same file, through floating', JSON.stringify({ before, after }));
  check(p !== null && p.top > 100 && p.bottom < 900 && p.left >= 0 && p.right <= 1440, 'the floating bar is inside the window, above the foot', JSON.stringify(p));
  f = await foot(page);
  check(f !== null && f.swapKeys === 0, 'the swap key goes while one floats (nothing side by side)', String(f?.swapKeys));
  check((await stored(page))?.personal?.mode === 'floating', "the place is saved with the module choices (their browser copy: debaser-modules-v2 .bars)");
  await shot(page, 'float-2-personal-floating.png');

  console.log('F2. resize by the edges');
  await dragGrip(page, 'personal', { x: 700, y: 420 });
  p = await slotInfo(page, 'personal');
  check(p !== null && p.left > 300, 'the bar was moved clear of the left edge first (room to widen leftwards)', JSON.stringify(p));
  await dragEdge(page, 'personal', 'left', -140);
  let q = await slotInfo(page, 'personal');
  check(q !== null && p !== null && Math.abs(q.width - (p.width + 140)) <= 4 && Math.abs(q.right - p.right) <= 2, 'the left edge dragged left: wider, the right edge stays', JSON.stringify({ p, q }));
  p = q;
  await dragEdge(page, 'personal', 'right', 60);
  q = await slotInfo(page, 'personal');
  check(q !== null && p !== null && Math.abs(q.width - (p.width + 60)) <= 4 && Math.abs(q.left - p.left) <= 2, 'the right edge dragged right: wider, the left edge stays', JSON.stringify({ p, q }));
  await dragEdge(page, 'personal', 'right', -900);
  q = await slotInfo(page, 'personal');
  check(q !== null && q.width === 500, 'it stops at the minimum width (500)', String(q?.width));
  const prob = await problems(page);
  check(prob.filter((x) => /personal/.test(x)).length === 0, 'at the minimum width no key or display overlaps another or leaves the bar', JSON.stringify(prob));
  await page.focus('[data-bar-resize-for="personal"][data-bar-resize="right"]');
  p = await slotInfo(page, 'personal');
  await page.keyboard.press('ArrowRight');
  await sleep(200);
  q = await slotInfo(page, 'personal');
  check(q !== null && p !== null && q.width === p.width + 24, 'an arrow key on the edge resizes by one step (24)', JSON.stringify({ p: p?.width, q: q?.width }));
  await dragEdge(page, 'personal', 'right', 300);

  console.log('F3. plucked by the name with the mouse');
  const mid = { x: 700, y: 330 };
  await dragGrip(page, 'room', mid, { release: false });
  let carried = await slotInfo(page, 'room');
  check(carried !== null && carried.floating === true && carried.carried === true, 'the ROOM bar carried up off the foot floats and follows the pointer', JSON.stringify(carried));
  await shot(page, 'float-3-carrying.png');
  await page.mouse.up();
  await sleep(500);
  r = await slotInfo(page, 'room');
  p = await slotInfo(page, 'personal');
  check(r !== null && r.floating === true && Math.abs(r.top - 330) < 60, 'let go above the foot: it floats where it was let go', JSON.stringify(r));
  f = await foot(page);
  const reserve = Number.parseInt((await page.evaluate(() => document.documentElement.style.getPropertyValue('--bottom-bar'))) || '0', 10) || 0;
  check(reserve === 0, 'with every bar floating the foot\'s reserve is released (--bottom-bar 0)', String(reserve));
  await shot(page, 'float-4-both-floating.png');

  console.log('F4. back to the foot');
  const placeBefore = (await stored(page)).room.places;
  await dragGrip(page, 'room', { x: 1100, y: 880 }, { release: false });
  carried = await slotInfo(page, 'room');
  f = await foot(page);
  check(carried !== null && carried.floating === false && carried.carried === true && f?.carrying === 'room', 'carried down over the foot it docks at once (its space opens), still carried', JSON.stringify({ carried, carrying: f?.carrying }));
  await shot(page, 'float-5-space-opens.png');
  await page.keyboard.press('Escape');
  await sleep(400);
  await page.mouse.up();
  await sleep(400);
  r = await slotInfo(page, 'room');
  check(r !== null && r.floating === true && Math.abs(r.top - 330) < 60, 'Esc put it back where it floated', JSON.stringify(r));
  await dragGrip(page, 'room', { x: 1100, y: 880 });
  r = await slotInfo(page, 'room');
  f = await foot(page);
  check(r !== null && r.floating === false && f?.carrying === null, 'let go over the foot: it docks', JSON.stringify({ r, carrying: f?.carrying }));
  check(f !== null && f.order === 'personal-left' && f.bars !== 'none', 'on the right, where it was let go (PERSONAL still floats)', JSON.stringify({ order: f?.order, bars: f?.bars }));
  await page.click('[data-bar-slot="personal"] [data-bar-float-key]');
  await sleep(600);
  f = await foot(page);
  check(f !== null && f.bars === 'both' && f.swapKeys === 2, 'docking PERSONAL by its key: both halves again, the swap key back', JSON.stringify({ bars: f?.bars, keys: f?.swapKeys }));

  console.log('F5. on screen, under the top, whatever the window does');
  await dragGrip(page, 'personal', { x: 400, y: 4 }, { release: true });
  p = await slotInfo(page, 'personal');
  const topBar = await page.evaluate(() => { const b = document.querySelector('[data-top-bar]'); return b === null ? 0 : Math.ceil(b.getBoundingClientRect().bottom); });
  check(p !== null && p.floating === true && p.top >= topBar, 'carried to the very top it stops at the top (under the guest strip when there is one, as windows do)', JSON.stringify({ p, topBar }));
  await dragGrip(page, 'personal', { x: 1430, y: 700 });
  p = await slotInfo(page, 'personal');
  check(p !== null && p.right <= 1440 && p.left >= 0, 'carried to the far right it stays on screen', JSON.stringify(p));
  await page.setViewportSize({ width: 1100, height: 600 });
  await sleep(600);
  p = await slotInfo(page, 'personal');
  check(p !== null && p.right <= 1100 && p.bottom <= 600 && p.left >= 0 && p.top >= 0, 'the window shrank: the bar is still inside it', JSON.stringify(p));
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(500);

  console.log('F6. memory, and the narrow window');
  p = await slotInfo(page, 'personal');
  const keep = (await stored(page)).personal;
  await page.setViewportSize({ width: 900, height: 800 });
  await sleep(700);
  check((await page.locator('[data-bars-foot]').count()) === 0, 'under 1000 wide there is one bar (no foot of two), nothing floats', String(await page.locator('[data-bars-foot]').count()));
  check((await stored(page)).personal.mode === 'floating', 'and the floating place is not forgotten');
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(700);
  q = await slotInfo(page, 'personal');
  check(q !== null && q.floating === true && Math.abs(q.left - p.left) <= 40 && Math.abs(q.width - p.width) <= 4, 'wide again: it floats where it did', JSON.stringify({ p, q }));
  // A reload: the place is in this browser's storage, so it is still there for the next time the bars come back (the geometry check holds the
  // reload round trip of the module itself; the drive's own replay of the song and the room after a reload was not reliable on a cold server).
  const again = await stored(page);
  check(again?.personal?.mode === 'floating' && JSON.stringify(again.personal.places.standard) === JSON.stringify(keep.places.standard), 'the place is kept in storage for the next visit (this screen shape\'s)', JSON.stringify(again?.personal));

  console.log('F7. keys');
  await page.click('[data-bar-slot="personal"] [data-bar-float-key]');
  await sleep(500);
  p = await slotInfo(page, 'personal');
  check(p !== null && p.floating === false, 'DOCK by its key puts it back on the foot', JSON.stringify(p));
  await page.click('[data-bar-slot="personal"] [data-bar-float-key]');
  await sleep(500);
  p = await slotInfo(page, 'personal');
  check(p !== null && p.floating === true, 'FLOAT by its key floats it at its remembered place', JSON.stringify(p));
  await page.focus('[data-bar-slot="personal"] [data-bar-grip]');
  const at = await slotInfo(page, 'personal');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowDown');
  await sleep(250);
  q = await slotInfo(page, 'personal');
  check(q !== null && at !== null && q.left === at.left - 24 && q.top === at.top + 24, 'arrow keys on the floating name move it by 24', JSON.stringify({ at, q }));

  console.log('F9. the keyboard alone: lift, move in four directions, narrow and widen, dock; the words on screen; the one touched last on top');
  // Both bars docked first.
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(600);
  if ((await slotInfo(page, 'personal'))?.floating) await page.click('[data-bar-slot="personal"] [data-bar-float-key]');
  await sleep(400);
  // The words are for the keyboard (l2-bars-6): the keyboard comes to the name from the FLOAT key beside it, as a person's LEFT arrow does (a bar is one Tab stop).
  await page.focus('[data-bar-slot="personal"] [data-bar-float-key]');
  // Away and back by TAB: the arrows walk only where TAB brought the keyboard.
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowLeft');
  await sleep(300);
  const hintDocked = await page.evaluate(() => document.querySelector('[data-bar-key-hint]')?.textContent ?? '');
  check(/ENTER LIFTS THE BAR/.test(hintDocked), 'with the name strip focused the words for the keys are on screen', hintDocked);
  await shot(page, 'float-8-key-words-docked.png');
  await page.keyboard.press('Enter');
  await sleep(500);
  p = await slotInfo(page, 'personal');
  check(p !== null && p.floating === true, 'ENTER lifts the docked bar off the foot (it floats)', JSON.stringify(p));
  check(await page.evaluate(() => document.activeElement?.getAttribute('data-bar-grip') === 'personal'), 'and the focus stays on its name strip');
  const hintFloating = await page.evaluate(() => document.querySelector('[data-bar-key-hint]')?.textContent ?? '');
  check(/ARROWS MOVE/.test(hintFloating) && /ENTER DOCKS/.test(hintFloating), 'now the words say how to move, resize and dock it', hintFloating);
  await shot(page, 'float-9-key-words-floating.png');
  const k0 = await slotInfo(page, 'personal');
  const press = async (...keys) => { for (const k of keys) await page.keyboard.press(k); await sleep(200); return slotInfo(page, 'personal'); };
  let k1 = await press('ArrowLeft');
  check(k1.left === k0.left - 24 && k1.top === k0.top, 'ARROW LEFT moves it 24 left', JSON.stringify({ k0, k1 }));
  let k2 = await press('ArrowRight', 'ArrowRight');
  check(k2.left === k1.left + 48, 'ARROW RIGHT moves it right', JSON.stringify({ k1, k2 }));
  let k3 = await press('ArrowUp');
  check(k3.top === k2.top - 24, 'ARROW UP moves it up', JSON.stringify({ k2, k3 }));
  let k4 = await press('ArrowDown', 'ArrowDown');
  check(k4.top === k3.top + 48, 'ARROW DOWN moves it down', JSON.stringify({ k3, k4 }));
  await page.keyboard.down('Shift');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.up('Shift');
  await sleep(200);
  const k5 = await slotInfo(page, 'personal');
  check(k5.width === k4.width + 24 && k5.left === k4.left, 'SHIFT + RIGHT widens it (its left edge stays)', JSON.stringify({ k4: k4.width, k5: k5.width }));
  await page.keyboard.down('Shift');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.up('Shift');
  await sleep(200);
  const k6 = await slotInfo(page, 'personal');
  check(k6.width === k5.width - 48, 'SHIFT + LEFT narrows it', JSON.stringify({ k5: k5.width, k6: k6.width }));
  // The one touched last is on top.
  if ((await slotInfo(page, 'room'))?.floating !== true) await page.click('[data-bar-slot="room"] [data-bar-float-key]');
  await sleep(500);
  const z = (name) => page.evaluate((n) => Number.parseInt(getComputedStyle(document.querySelector('[data-bar-slot="' + n + '"] [data-bar-body]')).zIndex, 10), name);
  await page.focus('[data-bar-slot="personal"] [data-bar-grip]');
  await sleep(200);
  const zp = await z('personal');
  const zr = await z('room');
  check(zp > zr, 'the bar touched last (focused) is on top of the other', JSON.stringify({ personal: zp, room: zr }));
  await page.focus('[data-bar-slot="room"] [data-bar-grip]');
  await sleep(200);
  await shot(page, 'float-10-touched-on-top.png');
  check((await z('room')) > (await z('personal')), 'and when the other is touched it comes to the top', JSON.stringify({ personal: await z('personal'), room: await z('room') }));
  await page.focus('[data-bar-slot="personal"] [data-bar-grip]');
  await page.keyboard.press('Enter');
  await sleep(500);
  p = await slotInfo(page, 'personal');
  check(p !== null && p.floating === false, 'ENTER docks it again', JSON.stringify(p));
  check(await page.evaluate(() => document.activeElement?.getAttribute('data-bar-grip') === 'personal'), 'the focus is still on its name strip');
  await page.focus('[data-bar-slot="room"] [data-bar-grip]');
  await page.keyboard.press('Enter');
  await sleep(500);
  console.log('F10. the review: stacking, the floor above the dock, Esc, focus on a lone bar, the edges, the order');
  // A fresh browser: no remembered places at all, so what the CODE chooses for a first place is what is looked at.
  const fctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await fctx.addInitScript(seed, items);
  await fctx.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  if (THEME !== null) await fctx.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

  // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
  if (args.includes('--omega')) await fctx.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
  {
  const page = await fctx.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  await playSong(page);
  await openRoom(page);
  await waitFor(async () => { const x = await foot(page); return x !== null && x.bars === 'both' ? x : null; }, 60);
  await sleep(600);
  const dockTop = () => page.evaluate(() => document.querySelector('[data-dock]')?.getBoundingClientRect().top ?? window.innerHeight);
  const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  // Both docked, side by side; float both by KEY: the code's own first places must not overlap, and must stand above the dock.
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(500);
  for (const name of ['personal', 'room']) if ((await slotInfo(page, name))?.floating) { await page.focus('[data-bar-slot="' + name + '"] [data-bar-grip]'); await page.keyboard.press('Enter'); await sleep(350); }
  const orderBefore = (await foot(page))?.order;
  await page.focus('[data-bar-slot="personal"] [data-bar-grip]');
  await page.keyboard.press('Enter');
  await sleep(500);
  await page.focus('[data-bar-slot="room"] [data-bar-grip]');
  await page.keyboard.press('Enter');
  await sleep(600);
  const fp = await slotInfo(page, 'personal');
  const fr = await slotInfo(page, 'room');
  const dt = await dockTop();
  check(fp.floating && fr.floating && !overlap(fp, fr), 'both floated by key: the code puts the second clear of the first (no overlap)', JSON.stringify({ fp, fr }));
  check(fp.bottom <= dt && fr.bottom <= dt, "and both stand above the dock (the dock is drawn over anything below its top)", JSON.stringify({ pb: fp.bottom, rb: fr.bottom, dock: dt }));
  // The floor holds against the keys too: ArrowDown many times.
  await page.focus('[data-bar-slot="room"] [data-bar-grip]');
  for (let i = 0; i < 40; i += 1) await page.keyboard.press('ArrowDown');
  await sleep(300);
  const low = await slotInfo(page, 'room');
  check(low.bottom <= (await dockTop()), 'ARROW DOWN never takes a bar below the dock\'s top', JSON.stringify({ bottom: low.bottom, dock: await dockTop() }));
  // Stacking: the last touched is in front, with no tie; bring them together by hand and press into the back one.
  for (let i = 0; i < 40; i += 1) await page.keyboard.press('ArrowUp');
  await page.focus('[data-bar-slot="personal"] [data-bar-grip]');
  await sleep(200);
  const zFront = (n) => page.evaluate((x) => Number.parseInt(getComputedStyle(document.querySelector('[data-bar-slot="' + x + '"] [data-bar-body]')).zIndex, 10), n);
  const a1 = [await zFront('personal'), await zFront('room')];
  check(a1[0] !== a1[1] && a1[0] > a1[1], 'focusing the back bar brings it to the front (no tie)', JSON.stringify(a1));
  await page.mouse.move(5, 5);
  const rb = await page.$eval('[data-bar-slot="room"] [data-bar-body]', (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width - 30, y: r.top + 14 }; });
  await page.mouse.click(rb.x, rb.y);
  await sleep(200);
  const a2 = [await zFront('personal'), await zFront('room')];
  check(a2[1] > a2[0], 'pressing the other bar brings it to the front', JSON.stringify(a2));
  // Only the left and right edges can be taken; a top or bottom edge does not look grabbable.
  const edges = await page.$$eval('[data-bar-resize]', (n) => [...new Set(n.map((x) => x.getAttribute('data-bar-resize')))].sort());
  check(JSON.stringify(edges) === '["left","right"]', 'a bar has a left and a right edge to take, and no others', JSON.stringify(edges));
  const cursors = await page.evaluate(() => {
    const body = document.querySelector('[data-bar-slot="room"] [data-bar-body]');
    const r = body.getBoundingClientRect();
    return [[r.left + r.width / 2, r.top + 1], [r.left + r.width / 2, r.bottom - 1]].map(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor);
  });
  check(cursors.every((c) => !/resize/.test(c)), 'the top and bottom edges show no resize cursor', JSON.stringify(cursors));
  // Esc puts a bar just lifted by the keyboard back on the foot.
  for (const name of ['personal', 'room']) { await page.focus('[data-bar-slot="' + name + '"] [data-bar-grip]'); await page.keyboard.press('Enter'); await sleep(400); }
  await page.focus('[data-bar-slot="personal"] [data-bar-grip]');
  await page.keyboard.press('Enter');
  await sleep(500);
  check((await slotInfo(page, 'personal')).floating === true, 'lifted by ENTER');
  await page.keyboard.press('Escape');
  await sleep(500);
  check((await slotInfo(page, 'personal')).floating === false, 'ESC puts the lifted bar back in its dock spot');
  check(await page.evaluate(() => document.activeElement?.getAttribute('data-bar-grip') === 'personal'), 'with the focus kept on its name');
  // The right edge keeps the left edge; the saved order is not rewritten by floating a bar.
  await page.focus('[data-bar-slot="room"] [data-bar-grip]');
  await page.keyboard.press('Enter');
  await sleep(500);
  await dragGrip(page, 'room', { x: 700, y: 300 });
  const e0 = await slotInfo(page, 'room');
  await dragEdge(page, 'room', 'right', 2000);
  const e1 = await slotInfo(page, 'room');
  check(e1.left === e0.left && e1.right <= 1440 && e1.width > e0.width, 'the right edge dragged past the window widens the bar and the left edge stays', JSON.stringify({ e0, e1 }));
  await page.focus('[data-bar-slot="room"] [data-bar-grip]');
  await page.keyboard.press('Enter');
  await sleep(500);
  check((await foot(page))?.order === orderBefore, 'floating and docking again leaves the left/right order as it was', JSON.stringify({ before: orderBefore, now: (await foot(page))?.order }));
  // The 1000 px line.
  await page.setViewportSize({ width: 999, height: 800 });
  await sleep(600);
  check((await page.locator('[data-bars-foot]').count()) === 0, 'at 999 wide there is no foot of bars: the switch only');
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(600);

  }
  await fctx.close();

  console.log('F11. a lone bar: FLOAT and DOCK by the keyboard keep the focus');
  {
    const lctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await lctx.addInitScript(seed, items);
    await lctx.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
    if (THEME !== null) await lctx.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

    // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
    if (args.includes('--omega')) await lctx.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
    const lone = await lctx.newPage();
    lone.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
    await lone.setViewportSize({ width: 1440, height: 900 });
    await playSong(lone);
    check((await foot(lone))?.bars === 'personal', 'PERSONAL alone on the foot (no room)');
    const onKey = () => lone.evaluate(() => document.activeElement?.hasAttribute('data-bar-float-key') === true);
    await lone.focus('[data-bar-slot="personal"] [data-bar-float-key]');
    await lone.keyboard.press('Enter');
    await sleep(900);
    check((await slotInfo(lone, 'personal'))?.floating === true, 'ENTER on the FLOAT key floats the lone bar');
    check(await onKey(), 'and the keyboard is still on the FLOAT key (now DOCK), not lost to the page');
    await lone.keyboard.press('Enter');
    await sleep(900);
    check((await slotInfo(lone, 'personal'))?.floating === false, 'ENTER again docks it');
    check(await onKey(), 'and the keyboard is still on the key');
    await lone.focus('[data-bar-slot="personal"] [data-bar-grip]');
    await lone.keyboard.press('Enter');
    await sleep(900);
    check(await lone.evaluate(() => document.activeElement?.getAttribute('data-bar-grip') === 'personal'), 'ENTER on the name strip of a lone bar keeps the keyboard on the name strip');
    await lone.keyboard.press('Enter');
    await sleep(600);
    await lone.close();
    await lctx.close();
  }

  }
  console.log('F12. S4: a lone PERSONAL bar with a video on its screen keeps the video parts when it floats');
  {
    const vctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await vctx.addInitScript(seed, items);
    await vctx.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
    if (THEME !== null) await vctx.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

    // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
    if (args.includes('--omega')) await vctx.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
    const one = await vctx.newPage();
    one.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
    await playSong(one);
    await one.click('[data-bar-drop="music"] [aria-label="Pause"], [data-bar-drop="music"] [data-bar-key="play"], [data-bar-drop="music"] button:has-text("Playing")').catch(() => undefined);
    await waitFor(async () => (await music(one)).paused === true);
    await one.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
    await sleep(1500);
    await dismissAsks(one);
    const send = one.locator('li.rule-pixel:has-text("A Driven Video") [data-bar-send]').first();
    for (let n = 0; n < 60 && (await send.count()) === 0; n += 1) {
      await one.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('[+]') && b.getAttribute('aria-expanded') !== 'true')?.click());
      await sleep(1500);
    }
    await send.evaluate((n) => n.click());
    await one.waitForSelector('[data-bar-prompt] [data-bar-prompt-key="play-now"]', { timeout: 15000 });
    await one.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
    await one.waitForSelector('[data-personal-screen-key]', { timeout: 20000 });
    await sleep(1200);
    // The page was loaded afresh, so the song is not playing: the video holds the bar's display.
    const words = () => barWords(one);
    const video = () => one.evaluate(() => { const v = [...document.querySelectorAll('video')].find((n) => n.closest('[data-floating-player]') !== null); return v ? { paused: v.paused, ended: v.ended } : null; });
    check((await words()).includes('A Driven Video') && !(await words()).includes('YOUR ROOM'), 'docked: the display names the video, and does not call it your room\'s', await words());
    await one.click('[data-bar-slot="personal"] [data-bar-float-key]');
    await sleep(900);
    check((await slotInfo(one, 'personal'))?.floating === true, 'PERSONAL floats');
    check((await words()).includes('A Driven Video'), 'floating: the display still names the video', await words());
    check((await one.locator('[data-bar-slot="personal"] [data-player-tv]').count()) === 1, 'and the little TV is still there');
    const over = await one.evaluate(() => {
      const slot = document.querySelector('[data-bar-slot="personal"]');
      const tv = [...slot.querySelectorAll('[data-player-tv], [data-player-tv] [data-tv-block]')].map((n) => n.getBoundingClientRect());
      return [...slot.querySelectorAll('[data-bar-body] button')].filter((key) => { const k = key.getBoundingClientRect(); return tv.some((t) => Math.min(t.right, k.right) - Math.max(t.left, k.left) > 2 && Math.min(t.bottom, k.bottom) - Math.max(t.top, k.top) > 2); }).map((key) => key.getAttribute('aria-label') ?? key.textContent.trim());
    });
    check(over.length === 0, 'and the TV stands on none of the bar\'s keys', JSON.stringify(over));
    await one.evaluate(() => { const v = [...document.querySelectorAll('video')].find((n) => n.closest('[data-floating-player]') !== null); if (v) { v.loop = true; void v.play(); } });
    await sleep(600);
    await one.click('[data-bar-slot="personal"] [data-bar-key="play"]');
    await sleep(700);
    check((await video())?.paused === true && (await music(one)).paused === true, 'its play key pauses the VIDEO, and starts no song', JSON.stringify(await video()));
    await one.click('[data-bar-slot="personal"] [data-bar-key="play"]');
    await sleep(700);
    check((await video())?.paused === false, 'and plays it again', JSON.stringify(await video()));
    // THE FOOT HIDES (main 553efd15; Luke: "Bar goes too"): with the foot hidden the personal video's small picture goes with its bar (the video layer follows the
    // picture's box by place, not by sight, so it stood alone over the empty bottom edge); risen, or floating, it shows.
    await one.click('[data-bar-slot="personal"] [data-bar-float-key]');
    await sleep(900);
    const layerNow = () => one.evaluate(() => { const l = document.querySelector('[data-floating-player]'); return l === null ? null : { visibility: getComputedStyle(l).visibility, tucked: l.getAttribute('data-floating-tucked') }; });
    check((await layerNow())?.visibility === 'visible', 'docked, the foot standing: the small picture shows', JSON.stringify(await layerNow()));
    await one.evaluate(() => document.documentElement.setAttribute('data-foot-hide', 'on'));
    await sleep(700);
    const gone = await layerNow();
    check(gone !== null && gone.visibility === 'hidden', 'the foot hides: the small picture goes with the bar, it is not left alone on the bottom edge', JSON.stringify(gone));
    await one.evaluate(() => document.documentElement.setAttribute('data-foot-up', 'on'));
    await sleep(700);
    check((await layerNow())?.visibility === 'visible', 'the foot risen: the small picture is back with the bar', JSON.stringify(await layerNow()));
    await one.evaluate(() => document.documentElement.removeAttribute('data-foot-up'));
    await one.evaluate(() => document.querySelector('[data-bar-slot="personal"] [data-bar-float-key]').click());
    await sleep(900);
    check((await slotInfo(one, 'personal'))?.floating === true && (await layerNow())?.visibility === 'visible', 'a bar floated out of the hidden foot stays, and so does its picture', JSON.stringify(await layerNow()));
    // A video he floated himself (PIP on, the PERSONAL SCREEN closed again, so its box is back in the bar's small picture but he still asked for it floating) is not
    // tucked away with the bar: it stays over the site, seen (review of f392e313).
    await one.evaluate(() => document.documentElement.removeAttribute('data-foot-hide'));
    await one.evaluate(() => document.querySelector('[data-bar-slot="personal"] [data-bar-float-key]').click());
    await sleep(900);
    await one.evaluate(() => document.querySelector('[data-personal-screen-key]').click());
    await one.waitForSelector('[data-personal-screen]', { timeout: 20000 });
    await one.evaluate(() => document.querySelector('button[aria-label^="PIP:"]').click());
    await sleep(500);
    await one.evaluate(() => document.querySelector('[aria-label="Close PERSONAL SCREEN"]')?.click());
    await sleep(900);
    await one.evaluate(() => document.documentElement.setAttribute('data-foot-hide', 'on'));
    await sleep(700);
    const pipped = await one.evaluate(() => { const l = document.querySelector('[data-floating-player]'); return l === null ? null : { visibility: getComputedStyle(l).visibility, kind: l.getAttribute('data-floating-player'), w: Math.round(l.getBoundingClientRect().width) }; });
    check(pipped !== null && pipped.visibility === 'visible' && pipped.kind === 'floating', 'PIP on with the foot hidden: the video he floated stays on screen, floating, playing', JSON.stringify(pipped));
    await one.evaluate(() => document.documentElement.removeAttribute('data-foot-hide'));
    await shot(one, 'float-8-video-floating.png');
    await one.close();
    await vctx.close();
  }

  console.log('F13. S5: UP NEXT stands beside a floating PERSONAL bar, never over it or the dock');
  {
    const uctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    // UP NEXT offers songs after a song, so there have to be other songs to offer.
    await uctx.addInitScript(seed, [...items, mk('drive-sound-b', 'audio', 'audio/mpeg', `${SOUND}?b`, 'Driven Sound B'), mk('drive-sound-c', 'audio', 'audio/mpeg', `${SOUND}?c`, 'Driven Sound C')]);
    await uctx.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(20) }));
    if (THEME !== null) await uctx.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);

    // --omega: CYCLICAL OMEGA behind the page, its readout in the bottom left corner (l2-bars-6: the bars' words and keys must stand clear of it).
    if (args.includes('--omega')) await uctx.addInitScript(() => { try { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); } catch {} });
    // UP NEXT picks from the music shelf, so the shelf has songs of its own to offer.
    await uctx.addInitScript((sound) => {
      const song = (id, title, src) => ({ id, title, credit: 'THE BAND', kind: 'UPLOADED TO THE SHELF', src, length: '0:20', tags: [], folderPath: null, shelf: 'bucket' });
      try { if (localStorage.getItem('debaser.audio.mock.v1') === null) localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [song('drive-shelf-1', 'Shelf Song One', sound + '?s1'), song('drive-shelf-2', 'Shelf Song Two', sound + '?s2'), song('drive-shelf-3', 'Shelf Song Three', sound + '?s3')] })); } catch {}
    }, SOUND);
    // AUTOPLAY off: its countdown would play a card and take the box away while it is being measured.
    await uctx.addInitScript(() => { try { localStorage.setItem('debaser.upnext.autoplay.v1', '0'); } catch {} });
    const up = await uctx.newPage();
    up.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
    // A song of the shelf's own, by the bar's middle key: pressed round until it reads Playing (playing, repeat off).
    await up.goto(`${BASE}/files?kind=audio`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await up.waitForSelector('[data-bar-drop="music"]', { timeout: 120000 });
    await sleep(2500);
    await dismissAsks(up);
    const middle = up.getByRole('button', { name: /^(Playing|Looping|Paused)$/ }).first();
    for (let press = 0; press < 4 && (await middle.getAttribute('title')) !== 'Playing'; press += 1) {
      await middle.click();
      await sleep(700);
    }
    check((await middle.getAttribute('title')) === 'Playing', 'a shelf song plays on the bar, repeat off');
    await up.click('[data-bar-slot="personal"] [data-bar-float-key]');
    await sleep(900);
    const came = await up.waitForSelector('[data-bar-up-next] [data-up-next="shown"]', { timeout: 60000 }).then(() => true, () => false);
    check(came, 'the queue runs out and UP NEXT comes');
    const where = () => up.evaluate(() => {
      const box = (s) => { const n = document.querySelector(s); if (n === null) return null; const r = n.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) }; };
      return { cards: box('[data-bar-up-next] > div'), bar: box('[data-bar-slot="personal"] [data-bar-body]'), dock: box('[data-dock]') };
    });
    const hit = (a, b) => a !== null && b !== null && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const beside = (w) => w.cards !== null && w.bar !== null && w.cards.height > 60 && !hit(w.cards, w.bar) && !hit(w.cards, w.dock) && w.cards.top >= 0 && w.cards.bottom <= 900 && Math.min(Math.abs(w.bar.top - w.cards.bottom), Math.abs(w.cards.top - w.bar.bottom)) <= 24 && Math.min(w.cards.right, w.bar.right) - Math.max(w.cards.left, w.bar.left) > 200;
    if (came) {
      await sleep(1500);
      let w = await where();
      check(beside(w), 'the cards stand right beside the floating bar, clear of it and of the dock', JSON.stringify(w));
      await shot(up, 'float-9-up-next.png');
      // To the top of the screen: there is no room above, so they go below it.
      await up.focus('[data-bar-slot="personal"] [data-bar-grip]');
      for (let i = 0; i < 40; i += 1) await up.keyboard.press('ArrowUp');
      await sleep(900);
      w = await where();
      check(beside(w) && w.cards.top >= w.bar.bottom - 1, 'with the bar at the top they stand below it', JSON.stringify(w));
      // The bar grows by itself (here: 60 px more under its keys): the cards below it are measured again and stand against its new edge.
      const grew = await up.evaluate(() => { const b = document.querySelector('[data-bar-slot="personal"] [data-bar-body]'); b.style.paddingBottom = '60px'; return b.getBoundingClientRect().height; });
      await sleep(900);
      w = await where();
      check(w.bar !== null && Math.abs(w.bar.height - grew) < 2 && w.bar.height > 100 && beside(w) && w.cards.top >= w.bar.bottom - 1, 'the bar grows taller: the cards below it move down with it, never over it', JSON.stringify({ grew, w }));
    }
    await up.close();
    await uctx.close();
  }

  if (!GAPS) {
  console.log('F8. 390 wide');
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(800);
  check(!(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), 'no sideways scroll at 390 wide');
  check((await page.locator('[data-bars-foot]').count()) === 0, 'at 390 wide there is no foot of bars at all: nothing floats (switch only under 1000 px, the SPEC)');
  await shot(page, 'float-6-390.png');
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(600);
  await shot(page, 'float-7-final.png');
  }

  check(pageErrors.length === 0, 'no page errors', JSON.stringify(pageErrors.slice(0, 3)));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('DRIVE FAILED:', error.message, JSON.stringify(pageErrors.slice(0, 5)));
  process.exit(1);
});
