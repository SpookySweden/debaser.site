/*
 * THE QUEUE LIST, DRAGGED (SPEC-media-redesign.md Phase Q, Q3; l2-queue-3): on a local mock server, in a real browser.
 *   Q1. three songs queued in your own room; the queue window's rows can be taken by their body (a grab mark)
 *   Q2. the third row dragged above the first: the order the window shows changes
 *   Q3. a pasted address shows what [ + ADD ] will do, in words
 *      node Temp/run-mock-drive.cjs scripts/drive-queue-reorder.cjs [--theme dark] [--shots <dir>]   (through heavy-step)
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('../../scripts/browser.cjs');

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

/** A song put in the queue by its TO BAR key and the prompt's QUEUE key. */
const waiting = (page) => page.evaluate(() => Number(document.querySelector('[data-bar-queue]')?.getAttribute('data-bar-queue') ?? -1));
async function queueSong(page, title) {
  // Asked again up to three times: on a cold dev server the first press can be lost, and the drive needs every song in the queue.
  const had = await waiting(page).catch(() => -1);
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await queueSongOnce(page, title);
    const now = await waiting(page).catch(() => -1);
    if (had < 0 || now > had) return;
  }
}
async function queueSongOnce(page, title) {
  await openFiles(page, 'audio');
  const key = page.locator(`li.rule-pixel:has-text("${title}") [data-bar-send]`).first();
  await key.waitFor({ state: 'attached', timeout: 120000 });
  await sleep(800);
  await dismissAsks(page);
  await key.evaluate((n) => n.click());
  await page.waitForSelector('[data-bar-prompt]', { timeout: 15000 });
  console.log(`   ${title}: prompt keys`, await page.$$eval('[data-bar-prompt] [data-bar-prompt-key]', (n) => n.map((b) => b.getAttribute('data-bar-prompt-key'))));
  await page.click('[data-bar-prompt] [data-bar-prompt-key="queue"]');
  await sleep(900);
}
// The rows by their song, not their text: the text carries "Next 2:", which a move itself changes.
const rows = (page) => page.$$eval('[data-watch-queue] > li[data-queue-state="queued"]', (list) => list.map((li) => /(Alpha|Bravo|Charlie|Delta) Song/.exec(li.textContent ?? '')?.[0] ?? (li.textContent ?? '').trim().slice(0, 30)));

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const titles = ['Alpha Song', 'Bravo Song', 'Charlie Song', 'Delta Song'];
  const items = titles.map((t, i) => mk('drive-sound-' + i, 'audio', 'audio/mpeg', `${SOUND}?song=${i}`, t));
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(seed, items);
  await context.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(120) }));
  if (THEME !== null) await context.addInitScript((t) => { try { localStorage.setItem('debaser.site.theme.v3', t); } catch {} }, THEME);
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));

  console.log('Q1. three songs queued');
  await openFiles(page, 'audio');
  const first = page.locator('li.rule-pixel:has-text("Alpha Song") [data-bar-send]').first();
  await first.waitFor({ state: 'attached', timeout: 120000 });
  await sleep(1500);
  await dismissAsks(page);
  await first.evaluate((n) => n.click());
  await page.waitForSelector('[data-bar-prompt]', { timeout: 15000 });
  await page.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
  await sleep(1200);
  for (const t of ['Bravo Song', 'Charlie Song', 'Delta Song']) await queueSong(page, t);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((n) => /QUEUE \]/.test(n.textContent) && /↻/.test(n.textContent))?.click());
  await page.waitForSelector('[data-watch-queue]', { timeout: 30000 });
  await sleep(1200);
  const order = await rows(page);
  check(order.length === 3, 'three rows wait in the queue', JSON.stringify(order));
  const grabbable = await page.$$eval('[data-watch-queue] > li[data-queue-grab]', (l) => l.length);
  check(grabbable === 3, 'each can be taken by its body (a grab mark)', String(grabbable));
  await shot(page, 'queue-1-list.png');

  console.log('Q2. the third dragged above the first');
  const lis = await page.$$('[data-watch-queue] > li[data-queue-state="queued"]');
  const a = await lis[2].boundingBox();
  const b = await lis[0].boundingBox();
  await page.mouse.move(a.x + 60, a.y + a.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) await page.mouse.move(a.x + 60, a.y + a.height / 2 + ((b.y + 2 - (a.y + a.height / 2)) * i) / 12);
  await sleep(300);
  await shot(page, 'queue-2-dragging.png');
  await page.mouse.up();
  await sleep(1200);
  const after = await rows(page);
  check(after.length === 3 && after[0] === order[2], 'the dragged row now plays first of the queue', JSON.stringify({ order, after }));
  await shot(page, 'queue-3-after.png');

  // Dragged DOWN: the row lands where the line was drawn (the slot is counted without the dragged row), and a small wobble changes nothing.
  async function dragRow(from, toY) {
    const list = await page.$$('[data-watch-queue] > li[data-queue-state="queued"]');
    const box = await list[from].boundingBox();
    const y0 = box.y + box.height / 2;
    await page.mouse.move(box.x + 60, y0);
    console.log('   UNDER', from, await page.evaluate(([x, y]) => { const n = document.elementFromPoint(x, y); return [n?.tagName, (n?.textContent ?? '').trim().slice(0, 40), n?.closest('button, a, input')?.tagName ?? 'free', n?.closest('[data-grab-key]')?.dataset.grabTitle ?? 'no row']; }, [box.x + 60, y0]));
    await page.mouse.down();
    const target = await toY(list);
    for (let i = 1; i <= 12; i += 1) await page.mouse.move(box.x + 60, y0 + ((target - y0) * i) / 12);
    await sleep(250);
    await shot(page, 'down-' + from + '-' + Date.now() % 1000 + '.png');
    console.log('   ZONE', await page.evaluate(() => { const z = document.querySelector('[data-watch-queue]').getBoundingClientRect(); return [z.top, z.bottom].map(Math.round); }), 'to', Math.round(target));
    const line = await page.$eval('[data-drop-line], [data-queue-drop-line]', (n) => n.length).catch(() => 0);
    await page.mouse.up();
    await sleep(1200);
    return line;
  }
  const mid = async (list, i) => {
    const b = await list[i].boundingBox();
    return b.y + b.height / 2;
  };
  console.log('Q4. dragged down');
  const before = await rows(page);
  await dragRow(0, async (list) => ((await mid(list, 1)) + (await mid(list, 2))) / 2);
  const down = await rows(page);
  check(down[0] === before[1] && down[1] === before[0] && down[2] === before[2], 'the first row dropped between the second and the third lands there', JSON.stringify({ before, down }));
  await shot(page, 'queue-5-down.png');
  console.log('Q5. dragged to the end');
  const b2 = await rows(page);
  await dragRow(0, async (list) => (await mid(list, 2)) + 30);
  const end = await rows(page);
  check(end[2] === b2[0] && end[0] === b2[1] && end[1] === b2[2], 'a row dropped below the last goes to the end', JSON.stringify({ b2, end }));
  console.log('Q6. a small wobble changes nothing');
  const b3 = await rows(page);
  await dragRow(1, async (list) => (await mid(list, 1)) + 8);
  const wobble = await rows(page);
  check(JSON.stringify(wobble) === JSON.stringify(b3), 'pressing a row and moving 8px inside it leaves the queue as it was', JSON.stringify({ b3, wobble }));

  console.log('Q3. what [ + ADD ] will do');
  await page.fill('#stream-queue-search', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const preview = await page.waitForSelector('[data-add-preview]', { timeout: 20000 }).then((n) => n.textContent(), () => null);
  // In his own room a plain [ + ADD ] puts it straight into the queue (room-add.ts addGoesToQueue), and the words say so.
  check(preview !== null && /END OF THE QUEUE/.test(preview) && !/ADDITIONS LIST/.test(preview), 'a pasted address says what [ + ADD ] does: at the end of the queue, in his own room', String(preview));
  await shot(page, 'queue-4-preview.png');

  check(pageErrors.length === 0, 'no page errors', JSON.stringify(pageErrors.slice(0, 3)));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('DRIVE FAILED:', error.message, JSON.stringify(pageErrors.slice(0, 5)));
  process.exit(1);
});
