/*
 * DRAG TO THE BAR (SPEC-player-bars.md, step 1; Luke, 2026-12-16: "you should also be able to drag any media directly to the
 * bar to recieve a prompt to either queue it or play now").
 *
 * On a local mock server, in a real browser, with the real mouse and the real keyboard, in the MEDIA window's grid:
 *   1. a card dragged (mouse down, moved, up) onto the music bar: the card's words follow the pointer, the bar is marked while it
 *      is carried, and on the drop the prompt asks + QUEUE or ▶ PLAY NOW; the drop is not a press (the window stays the grid);
 *   2. + QUEUE adds exactly one to the bar's queue (the card's own queue half); the prompt goes;
 *   3. ▶ PLAY NOW puts the card on the bar (the bar's own play): the queue does not grow;
 *   4. a drop off a bar does nothing; a short press on the card still presses it (the drag starts only after a few pixels);
 *   5. the keyboard: B on a focused card opens the same prompt with + QUEUE focused; Tab stays inside it; Esc shuts it and gives
 *      the focus back; B then Enter queues one; the TO BAR key on the picture does the same with a click;
 *   6. a card the music bar cannot play says so plainly and offers only OK;
 *   7. pictures in two themes (with --shots).
 *      node Temp/run-mock-drive.cjs scripts/drive-bar-drop.cjs   (through heavy-step)
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = 3362;
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIN = '[data-dock-window="media-medium"]';
const PROMPT = '[data-bar-prompt]';

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

function seed() {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

const PLAYER_HOSTS = /^https:\/\/(www\.youtube-nocookie\.com|www\.youtube\.com|player\.vimeo\.com|player\.twitch\.tv|tilvids\.com|[^/]*peertube[^/]*|archive\.org\/(embed|download))\//;
const pageErrors = [];
const barQueue = (page) => page.evaluate(() => Number(document.querySelector('[data-bar-queue]')?.getAttribute('data-bar-queue') ?? NaN));
const barWords = (page) => page.evaluate(() => (document.querySelector('[data-bar-drop="music"] [data-bar-led]')?.textContent ?? '').replace(/\s+/g, ' ').trim());
/** Cards the music bar plays: sound from the platforms whose files the bar takes (web-audio.ts). */
const soundIds = (page, only = ['internet_archive', 'podcast', 'openverse', 'audiobooks']) => page.$$eval(`${WIN} [data-media-card][data-media-card-kind="audio"]`, (cards, only) => cards.filter((card) => only.includes(card.getAttribute('data-media-card-platform'))).map((card) => card.getAttribute('data-media-card')), only);
const promptNow = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('[data-bar-prompt]');
    if (box === null) return null;
    return { bar: box.getAttribute('data-bar-prompt-bar'), title: box.querySelector('[data-bar-prompt-title]')?.textContent ?? '', keys: [...box.querySelectorAll('[data-bar-prompt-key]')].map((k) => k.getAttribute('data-bar-prompt-key')), cannot: box.querySelector('[data-bar-prompt-cannot]')?.textContent ?? null, focus: document.activeElement?.getAttribute('data-bar-prompt-key') ?? null };
  });
async function waitFor(fn, tries = 40) {
  let value = null;
  for (let i = 0; i < tries; i += 1) {
    value = await fn();
    if (value) return value;
    await sleep(250);
  }
  return value;
}

/** A real mouse drag from the middle of a card's picture to the middle of the music bar, in steps. */
async function dragToBar(page, id, { drop = true, shot = null } = {}) {
  await page.$eval(`${WIN} [data-media-card="${id}"]`, (n) => n.scrollIntoView({ block: 'center' }));
  await sleep(300);
  const from = await page.$eval(`${WIN} [data-media-card="${id}"] [data-media-card-press]`, (n) => {
    const b = n.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  });
  const to = await page.$eval('[data-bar-drop="music"]', (n) => {
    const b = n.getBoundingClientRect();
    return { x: b.left + b.width * 0.7, y: b.top + b.height / 2 };
  });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
  const carrying = await page.evaluate(() => ({ html: document.documentElement.dataset.barDragging === 'true', ghost: document.querySelector('[data-bar-drag-ghost]')?.textContent ?? null }));
  if (shot && SHOTS) await page.screenshot({ path: join(SHOTS, shot) });
  if (drop) await page.mouse.up();
  else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.up();
  }
  return carrying;
}

/** A real mouse drag from a handle's left part to the music bar, in steps. */
async function dragHandleToBar(page, handle) {
  await handle.evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await sleep(300);
  const from = await handle.evaluate((n) => {
    const b = n.getBoundingClientRect();
    return { x: b.left + Math.min(b.width / 2, 40), y: b.top + b.height / 2 };
  });
  const to = await page.$eval('[data-bar-drop="music"]', (n) => {
    const b = n.getBoundingClientRect();
    return { x: b.left + b.width * 0.7, y: b.top + b.height / 2 };
  });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
  await page.mouse.up();
}

/** The first row of the MEDIA page (or file of the catalogue) that passes `test`, as a handle; waits for it. */
async function rowWhere(page, rowSelector, test, tries = 120) {
  for (let i = 0; i < tries; i += 1) {
    const handle = await page.evaluateHandle(({ rowSelector, test }) => [...document.querySelectorAll(rowSelector)].find((row) => new Function('row', 'return ' + test)(row)) ?? null, { rowSelector, test });
    if ((await handle.evaluate((n) => n !== null)) === true) return handle;
    await sleep(500);
  }
  return null;
}

async function openAddress(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await waitFor(async () => (await page.$('[data-bar-drop="music"]')) !== null, 120);
}

async function openWindow(page, id) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 90000 });
  for (let attempt = 0; attempt < 6 && (await page.$(WIN)) === null; attempt += 1) {
    await page.click('[data-dock-key][aria-label^="MEDIA"]');
    await sleep(1500);
  }
  await waitFor(async () => (await page.$$(`${WIN} [data-media-card]`)).length >= 6);
  await waitFor(async () => (await page.$('[data-bar-drop="music"]')) !== null);
  // The feed may order the cards otherwise on a fresh page: load more until the one wanted is there.
  for (let i = 0; i < 12 && id !== undefined && (await page.$(`${WIN} [data-media-card="${id}"]`)) === null; i += 1) {
    await page.$eval(`${WIN} [data-media-window-scroll]`, (n) => n.scrollTo(0, n.scrollHeight)).catch(() => undefined);
    await sleep(800);
  }
  await page.$eval(`${WIN} [data-media-card="${id}"]`, (n) => n.scrollIntoView({ block: 'center' })).catch(() => undefined);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--autoplay-policy=no-user-gesture-required'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  let context = null;
  let page = null;
  /** A browser with nothing remembered: the first look, an empty bar queue. */
  const fresh = async () => {
    if (context !== null) await context.close();
    context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await context.addInitScript(seed);
    // The feed's order changes with the day, and these steps need the sounds it shows on the day they were written.
    await context.addInitScript((day) => {
      const RealDate = Date;
      const off = day - RealDate.now();
      window.Date = class extends RealDate {
        constructor(...given) {
          if (given.length === 0) super(RealDate.now() + off);
          else super(...given);
        }
        static now() {
          return RealDate.now() + off;
        }
      };
    }, Date.parse('2026-12-16T09:30:00Z'));
    await context.route(PLAYER_HOSTS, (route) => (route.request().resourceType() !== 'document' ? route.abort() : route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player</title>' })));
    page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  };
  await fresh();

  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 90000 });
  for (let attempt = 0; attempt < 6 && (await page.$(WIN)) === null; attempt += 1) {
    await page.click('[data-dock-key][aria-label^="MEDIA"]');
    await sleep(1500);
  }
  await waitFor(async () => (await page.$$(`${WIN} [data-media-card]`)).length >= 6);
  let ids = await soundIds(page);
  for (let i = 0; i < 8 && (ids.length < 5 || (await soundIds(page, ['openverse'])).length === 0); i += 1) {
    await page.$eval(`${WIN} [data-media-window-scroll]`, (n) => n.scrollTo(0, n.scrollHeight)).catch(() => undefined);
    await sleep(800);
    ids = await soundIds(page);
  }
  // The mock's Openverse sound is the one whose files the bar finds, so the QUEUE steps use it.
  const queueId = (await soundIds(page, ['openverse']))[0];
  // The bar's file lookup is compiled on first ask by the dev server: ask once now so no step waits on it.
  if (queueId !== undefined) await page.request.get(`${BASE}/api/web/audio/openverse/${encodeURIComponent(queueId.replace(/^openverse:/, ''))}`, { timeout: 120000 }).catch(() => undefined);
  check(queueId !== undefined, 'an Openverse sound card is there for QUEUE', String(queueId) + (queueId === undefined ? ` (cards: ${JSON.stringify(await page.$$eval(`${WIN} [data-media-card]`, (cards) => cards.map((c) => `${c.getAttribute('data-media-card-platform')}/${c.getAttribute('data-media-card-kind')}`)))})` : ''));
  check(ids.length >= 5, 'the grid has sound cards the bar plays', String(ids.length));
  await page.$eval(`${WIN} [data-media-card="${ids[0]}"]`, (n) => n.scrollIntoView({ block: 'center' }));
  await waitFor(async () => (await page.$('[data-bar-drop="music"]')) !== null);

  console.log('1. drag to the music bar');
  const before = await barQueue(page);
  const carrying = await dragToBar(page, queueId, { shot: 'bar-drop-1-carrying.png' });
  check(carrying.html && carrying.ghost !== null && /PERSONAL BAR/.test(carrying.ghost), 'carried: the html is marked and the card words follow, naming the bar', JSON.stringify(carrying));
  const prompt = await waitFor(() => promptNow(page), 12);
  check(prompt !== null && prompt.bar === 'music' && prompt.keys.join() === 'queue,play-now,cancel', 'the drop opens the prompt: QUEUE, PLAY NOW, CANCEL', JSON.stringify(prompt));
  check(prompt !== null && prompt.focus === 'queue', '+ QUEUE has the focus (Enter takes it)', prompt?.focus);
  check((await page.$(`${WIN} [data-media-window-title]`)) === null && (await page.$(`${WIN} [data-media-watching]`)) === null, 'the drop was not a press on the card', '');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, 'bar-drop-2-prompt.png') });

  console.log('2. + QUEUE');
  await page.click(`${PROMPT} [data-bar-prompt-key="queue"]`);
  const after = await waitFor(async () => ((await barQueue(page)) === before + 1 ? before + 1 : 0), 120);
  check(after === before + 1, "QUEUE: the bar's queue goes up by exactly one", `${before} -> ${await barQueue(page)}`);
  check((await page.$(PROMPT)) === null, 'the prompt is gone', '');

  console.log('3. ▶ PLAY NOW');
  const queued = await barQueue(page);
  const wordsBefore = await barWords(page);
  await dragToBar(page, ids[1]);
  await waitFor(() => promptNow(page), 12);
  await page.click(`${PROMPT} [data-bar-prompt-key="play-now"]`);
  const changed = await waitFor(async () => (await barWords(page)) !== wordsBefore, 120);
  check(changed, 'PLAY NOW: the bar shows another track', `${wordsBefore.slice(0, 40)} -> ${(await barWords(page)).slice(0, 40)}`);
  check((await barQueue(page)) <= queued, 'it did not queue a second copy', `${queued} -> ${await barQueue(page)}`);

  console.log('4. a drop off the bar; a short press');
  await dragToBar(page, ids[2], { drop: false });
  await sleep(400);
  check((await page.$(PROMPT)) === null, 'let go off a bar: nothing happens', '');
  check(await page.evaluate(() => document.documentElement.dataset.barDragging === undefined), 'the bar mark is gone', '');

  console.log('5. the keyboard (on a fresh page: queueing the same song twice only moves it)');
  await fresh();
  await openWindow(page, queueId);
  const title = `${WIN} [data-media-card="${queueId}"] [data-media-card-title-key]`;
  await page.focus(title);
  await page.keyboard.press('b');
  let p = await waitFor(() => promptNow(page), 12);
  check(p !== null && p.bar === 'music' && p.focus === 'queue', 'B opens the prompt with + QUEUE focused', JSON.stringify(p));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  p = await promptNow(page);
  check(p !== null && p.focus === 'queue', 'Tab goes round inside the prompt (three Tabs, back on + QUEUE)', p?.focus);
  await page.keyboard.press('Escape');
  await sleep(250);
  check((await page.$(PROMPT)) === null, 'Esc shuts it', '');
  const back = await page.evaluate(() => document.activeElement?.hasAttribute('data-media-card-title-key') || document.activeElement?.hasAttribute('data-bar-send'));
  check(back, 'and the focus is back on the card', '');
  const kq = await barQueue(page);
  await page.focus(title);
  await page.keyboard.press('b');
  await waitFor(() => promptNow(page), 12);
  await page.keyboard.press('Enter');
  await waitFor(async () => (await barQueue(page)) === kq + 1, 120);
  check((await barQueue(page)) === kq + 1, 'B then Enter queues one', `${kq} -> ${await barQueue(page)}`);
  await fresh();
  await openWindow(page, queueId);
  const kb2 = await barQueue(page);
  await page.hover(`${WIN} [data-media-card="${queueId}"]`);
  await page.click(`${WIN} [data-media-card="${queueId}"] [data-media-card-menu-key]`);
  if (SHOTS) await page.screenshot({ path: join(SHOTS, 'bar-drop-6-more-menu.png') });
  await page.click(`${WIN} [data-media-card="${queueId}"] [data-media-menu-item="to-bar"]`);
  p = await waitFor(() => promptNow(page), 12);
  check(p !== null && p.keys.includes('queue'), 'MORE > TO THE BAR opens the prompt (click, touch)', JSON.stringify(p));
  await page.click(`${PROMPT} [data-bar-prompt-key="queue"]`);
  await waitFor(async () => (await barQueue(page)) === kb2 + 1, 120);
  check((await barQueue(page)) === kb2 + 1, 'and its + QUEUE adds one', `${kb2} -> ${await barQueue(page)}`);

  console.log('6. what the music bar cannot play');
  const odd = await page.$$eval(`${WIN} [data-media-card]`, (cards) => cards.find((c) => c.getAttribute('data-media-card-kind') === 'video' && c.getAttribute('data-media-card-platform') !== 'youtube')?.getAttribute('data-media-card') ?? null);
  if (odd === null) console.log('  (no card of another kind in the mock: step skipped)');
  else {
    await dragToBar(page, odd);
    p = await waitFor(() => promptNow(page), 12);
    check(p !== null && p.cannot !== null && p.keys.join() === 'cancel', 'it says so plainly and offers only OK', JSON.stringify(p));
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'bar-drop-3-cannot.png') });
    await page.keyboard.press('Escape');
  }

  console.log('7. a second theme');
  if (SHOTS) {
    await page.evaluate(() => window.localStorage.setItem('debaser.site.theme.v3', 'dark'));
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 90000 });
    for (let attempt = 0; attempt < 6 && (await page.$(WIN)) === null; attempt += 1) {
      await page.click('[data-dock-key][aria-label^="MEDIA"]');
      await sleep(1500);
    }
    await waitFor(async () => (await page.$$(`${WIN} [data-media-card]`)).length >= 6);
    const again = await soundIds(page);
    await dragToBar(page, again[0], { drop: false, shot: 'bar-drop-4-carrying-dark.png' });
    await dragToBar(page, again[0]);
    await waitFor(() => promptNow(page), 12);
    await page.screenshot({ path: join(SHOTS, 'bar-drop-5-prompt-dark.png') });
  }

  console.log("8. the MEDIA page's rows (WebRow)");
  const PAGE_ROW = 'li[data-view]';
  const SOUND_ROW = "row.querySelector('[data-split-half=\"bar-play\"]') !== null && /openverse/i.test(row.textContent)";
  await fresh();
  await openAddress(page, '/media');
  let row = await rowWhere(page, PAGE_ROW, SOUND_ROW, 240);
  check(row !== null, 'the page has an Openverse sound row the bar plays', '');
  if (row !== null) {
    const q0 = await barQueue(page);
    await dragHandleToBar(page, row);
    let rp = await waitFor(() => promptNow(page), 12);
    check(rp !== null && rp.bar === 'music' && rp.keys.join() === 'queue,play-now,cancel', 'a row dragged to the bar opens the prompt', JSON.stringify(rp));
    check(page.url().includes('/media') && !page.url().includes('/watch'), 'and the drop was not a press on the row', page.url());
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'bar-drop-7-row-prompt.png') });
    await page.click(`${PROMPT} [data-bar-prompt-key="queue"]`);
    await waitFor(async () => (await barQueue(page)) === q0 + 1, 120);
    check((await barQueue(page)) === q0 + 1, "the row's + QUEUE adds exactly one", `${q0} -> ${await barQueue(page)}`);
  }
  await fresh();
  await openAddress(page, '/media');
  row = await rowWhere(page, PAGE_ROW, SOUND_ROW, 240);
  if (row !== null) {
    const q1 = await barQueue(page);
    await row.evaluate((n) => n.querySelector('button, a')?.focus());
    await page.keyboard.press('b');
    let rp = await waitFor(() => promptNow(page), 12);
    check(rp !== null && rp.focus === 'queue', 'B on a focused row opens the prompt, + QUEUE focused', JSON.stringify(rp));
    await page.keyboard.press('Enter');
    await waitFor(async () => (await barQueue(page)) === q1 + 1, 120);
    check((await barQueue(page)) === q1 + 1, 'B then Enter queues one from the row', `${q1} -> ${await barQueue(page)}`);
    const words = await barWords(page);
    // GRID keeps its keys to one line (2026-12-16, MEDIA DENSITY): TO BAR waits behind the card's arrow.
    await row.evaluate((n) => n.querySelector('[data-more-keys="shut"]')?.click());
    await sleep(300);
    await row.evaluate((n) => n.querySelector('[data-bar-send]')?.click());
    rp = await waitFor(() => promptNow(page), 12);
    check(rp !== null && rp.keys.includes('play-now'), "the row's TO BAR key opens the prompt", JSON.stringify(rp));
    await page.click(`${PROMPT} [data-bar-prompt-key="play-now"]`);
    check(await waitFor(async () => (await barWords(page)) !== words, 120), "the row's PLAY NOW puts it on the bar", `${words.slice(0, 30)} -> ${(await barWords(page)).slice(0, 30)}`);
  }

  console.log("9. the catalogue's files (CatalogueRow)");
  const FILE_ROW = 'li.rule-pixel';
  for (const [kind, tag] of [['audio', 'a sound file'], ['video', 'a video file']]) {
    await fresh();
    await openAddress(page, '/files');
    await page.evaluate((k) => {
      const mk = (id, kind, mime, src, title) => ({ id, kind, bucket: 'x', path: 'x', src, sha256: 'x' + id, bytes: 1000, mime, length: '0:05', title, credit: '', tags: [], source: 'upload', uploadedBy: 'drive-user', uploadedByLabel: 'TEST DRIVE', createdAt: new Date().toISOString() });
      localStorage.setItem('debaser.media.items.v1', JSON.stringify([
        mk('drive-sound-a', 'audio', 'audio/mpeg', 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3', 'Driven Sound A'),
        mk('drive-sound-b', 'audio', 'audio/mpeg', 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3?b', 'Driven Sound B'),
        mk('drive-video', 'video', 'video/webm', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm', 'A Driven Video'),
      ]));
    }, kind);
    await openAddress(page, `/files?kind=${kind}`);
    await sleep(3000);
    for (let n = 0; n < 4; n += 1) {
      const shelf = page.locator('main button', { hasText: '[+]' }).first();
      if ((await shelf.count()) === 0) break;
      await shelf.click();
      await sleep(400);
    }
    const file = await rowWhere(page, FILE_ROW, "row.querySelector('[data-bar-send]') !== null", 120);
    if (file === null) {
      console.log(`  (no ${tag} with a TO BAR key in the mock catalogue)`);
      check(false, `the mock catalogue has ${tag}`, '');
      continue;
    }
    const q2 = await barQueue(page);
    await dragHandleToBar(page, file);
    const fp = await waitFor(() => promptNow(page), 12);
    if (kind === 'audio') {
      check(fp !== null && fp.keys.join() === 'queue,play-now,cancel', 'a sound file dragged to the bar opens the prompt', JSON.stringify(fp));
      await page.click(`${PROMPT} [data-bar-prompt-key="queue"]`);
      await waitFor(async () => (await barQueue(page)) === q2 + 1, 60);
      check((await barQueue(page)) === q2 + 1, "the file's + QUEUE adds exactly one", `${q2} -> ${await barQueue(page)}`);
      const words = await barWords(page);
      await file.evaluate((n) => n.querySelector('[data-bar-send]')?.click());
      await waitFor(() => promptNow(page), 12);
      await page.click(`${PROMPT} [data-bar-prompt-key="play-now"]`);
      check(await waitFor(async () => (await barWords(page)) !== words, 120), "the file's PLAY NOW puts it on the bar", `${words.slice(0, 30)} -> ${(await barWords(page)).slice(0, 30)}`);
    } else {
      check(fp !== null && fp.cannot !== null && fp.keys.join() === 'cancel', 'a video file dropped on the music bar says it cannot, plainly', JSON.stringify(fp));
      await page.keyboard.press('Escape');
    }
  }

  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
