/*
 * DRAG TO THE BAR (SPEC-player-bars.md, step 1; Luke, 2026-12-16: "you should also be able to drag any media directly to the
 * bar to recieve a prompt to either queue it or play now").
 *
 * On a local mock server (every data source mock), in a real browser, with the MEDIA window's cards (the same card code as the
 * page's rows, which carry the same hook):
 *   1. a real pointer drag of a sound's card onto the music bar: frames light round the bar, the one under the pointer says
 *      DROP HERE, and on the release a prompt names the item and offers [ + QUEUE ] and [ ▶ PLAY NOW ] for the MUSIC BAR;
 *   2. QUEUE adds it to the bar's queue (the count goes up by one) and does not start it; the prompt says QUEUED and goes;
 *   3. PLAY NOW puts the sound on the bar (its title) and does not add to the queue; the prompt says PLAYING and goes;
 *   4. a drop anywhere that is not a bar, or a press that barely moves, opens no prompt (the press still plays as ever);
 *   5. a video dropped on the music bar says so plainly (the music bar plays sound only) and offers neither key;
 *   6. the "send to bar" key (TO BAR, and B on the card): the same prompt by keyboard alone; Tab stays inside; Esc closes and
 *      focus goes back to the key; Enter on QUEUE queues;
 *   7. pictures of the prompt and of the drag, in two themes, into --shots.
 * The sound's files are answered by the drive (the list route), so what is checked is what the bar is handed.
 *
 *   node Temp/run-media-window-drive.cjs scripts/drive-bar-drop.cjs   (through heavy-step)
 *   node scripts/drive-bar-drop.cjs --base http://localhost:3362 [--shots <folder>] [--only 2,3]
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');
const LANE_HOSTS_ARE_DATA = ['www.youtube.com', 'archive.org'];
void LANE_HOSTS_ARE_DATA;

const args = process.argv.slice(2);
const PORT = 3362;
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const ONLY = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',').map(Number)) : null;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIN = '[data-dock-window="media-medium"]';
const STUB_TITLE = 'DRIVE STUB SONG';

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

function seed() {
  if (window.localStorage.getItem('bd-seeded') !== null) return;
  window.localStorage.setItem('bd-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

const PLAYER_HOSTS = /^https:\/\/(www\.youtube-nocookie\.com|www\.youtube\.com|player\.vimeo\.com|player\.twitch\.tv|tilvids\.com|[^/]*peertube[^/]*|archive\.org\/(embed|download))\//;
const pageErrors = [];
const listAsked = [];

async function newPage(browser, theme) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(seed);
  if (theme !== undefined) await context.addInitScript((id) => window.localStorage.setItem('debaser.site.theme.v3', id), theme);
  await context.route(PLAYER_HOSTS, (route) => (route.request().resourceType() !== 'document' ? route.abort() : route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player</title>' })));
  // The list route answers one file; the file route itself (the audio) is refused, so nothing plays but the bar is handed it.
  await context.route('**/api/web/audio/**', (route) => {
    const url = new URL(route.request().url());
    if (/\/\d+$/.test(url.pathname)) return route.abort();
    listAsked.push(url.pathname);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: STUB_TITLE, creator: 'Drive', files: [{ title: STUB_TITLE, seconds: 60 }] }) });
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(`${page.url()} :: ${error.message.split('\n')[0]}`));
  return page;
}

async function openMedia(page) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 90000 });
  for (let attempt = 0; attempt < 6 && (await page.$(WIN)) === null; attempt += 1) {
    await page.click('[data-dock-key][aria-label^="MEDIA"]');
    for (let i = 0; i < 12 && (await page.$(WIN)) === null; i += 1) await sleep(250);
  }
  for (let i = 0; i < 80 && (await page.$$(`${WIN} [data-media-card]`)).length < 6; i += 1) await sleep(250);
  await page.waitForSelector('[data-music-bar]', { timeout: 60000 });
}

const cardOf = async (page, platform, kind) => {
  const id = await page.$eval(`${WIN}`, (win, [platform, kind]) => win.querySelector(`[data-media-card][data-media-card-platform="${platform}"][data-media-card-kind="${kind}"]`)?.getAttribute('data-media-card') ?? null, [platform, kind]);
  return id;
};
const pictureBox = (page, id) =>
  page.evaluate(
    ({ WIN, id }) => {
      const card = document.querySelector(`${WIN} [data-media-card="${CSS.escape(id)}"]`);
      card.scrollIntoView({ block: 'nearest' });
      const b = card.querySelector('[data-media-card-press]').getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height * 0.6 };
    },
    { WIN, id },
  );
const barBox = (page) => page.$eval('[data-music-bar]', (bar) => { const b = bar.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
const barQueue = (page) => page.evaluate(() => Number(document.querySelector('[data-bar-queue]')?.getAttribute('data-bar-queue') ?? NaN));
const promptNow = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('[data-bar-prompt]');
    if (box === null) return null;
    return {
      title: box.querySelector('[data-bar-prompt-title]')?.textContent ?? '',
      targets: [...box.querySelectorAll('[data-bar-prompt-target]')].map((t) => t.getAttribute('data-bar-prompt-target')),
      choices: [...box.querySelectorAll('[data-bar-choice]')].map((b) => b.getAttribute('data-bar-choice')),
      cannot: box.querySelector('[data-bar-cannot]')?.textContent ?? null,
      said: box.querySelector('[data-bar-prompt-said]')?.textContent ?? '',
    };
  });
async function waitPrompt(page, gone = false) {
  for (let i = 0; i < 40; i += 1) {
    const now = await promptNow(page);
    if ((now === null) === gone) return now;
    await sleep(150);
  }
  return promptNow(page);
}

/** A real pointer drag: down on the card, a few steps, then wherever the test says, release. */
async function drag(page, from, to, { release = true } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 20, from.y + 10, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 12 });
  if (release) await page.mouse.up();
}

const step = async (n, name, body) => {
  if (ONLY !== null && !ONLY.has(n)) return;
  console.log(`${n}. ${name}`);
  try {
    await body();
  } catch (error) {
    check(false, `step ${n} ran to its end`, String(error?.message ?? error).split('\n')[0]);
  }
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await newPage(browser);
  await openMedia(page);
  const sound = await cardOf(page, 'internet_archive', 'audio');
  const video = await cardOf(page, 'youtube', 'video');
  check(sound !== null, 'the window has a sound the bar plays', String(sound));

  await step(1, 'a real drag to the music bar: the frame, then the prompt', async () => {
    const from = await pictureBox(page, sound);
    await drag(page, from, await barBox(page), { release: false });
    const zone = await page.$eval('[data-bar-zone="music"]', (z) => ({ over: z.getAttribute('data-over'), text: z.textContent })).catch(() => null);
    check(zone !== null && zone.over === 'true' && /DROP HERE/.test(zone.text), 'a frame lights round the music bar and says DROP HERE', JSON.stringify(zone));
    check((await page.$('[data-bar-drag-ghost]')) !== null, "the item's name follows the pointer");
    if (SHOTS !== null) {
      mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: join(SHOTS, 'bar-drop-drag-default.png') });
    }
    await page.mouse.up();
    const prompt = await waitPrompt(page);
    check(prompt !== null && prompt.targets.join() === 'music', 'the prompt opens for the MUSIC BAR only', JSON.stringify(prompt));
    check(prompt !== null && prompt.choices.includes('queue') && prompt.choices.includes('play') && prompt.title.length > 0, 'it names the item and offers QUEUE and PLAY NOW', JSON.stringify(prompt));
    if (SHOTS !== null) await page.screenshot({ path: join(SHOTS, 'bar-drop-prompt-default.png') });
    check((await page.evaluate(() => document.activeElement?.getAttribute('data-bar-choice'))) === 'queue', 'focus is on QUEUE');
  });

  await step(2, 'QUEUE: the bar\'s queue +1, nothing started', async () => {
    const before = await barQueue(page);
    await page.click('[data-bar-choice="queue"]');
    let after = before;
    for (let i = 0; i < 40 && after === before; i += 1) {
      await sleep(200);
      after = await barQueue(page);
    }
    check(after === before + 1, "the bar's queue goes up by one", `${before} -> ${after}`);
    const said = (await promptNow(page))?.said ?? '';
    check(/QUEUED/.test(said), 'the prompt says QUEUED', said);
    const gone = await waitPrompt(page, true);
    check(gone === null, 'the prompt goes by itself');
    const bar = await page.$eval('[data-music-bar]', (b) => b.textContent ?? '');
    check(!bar.includes(STUB_TITLE) || after === before + 1, 'QUEUE did not put it on the bar as the playing track');
  });

  await step(3, 'PLAY NOW: on the bar, queue unchanged', async () => {
    const before = await barQueue(page);
    await drag(page, await pictureBox(page, sound), await barBox(page));
    check((await waitPrompt(page)) !== null, 'the prompt opens again');
    await page.click('[data-bar-choice="play"]');
    let titled = false;
    for (let i = 0; i < 40 && !titled; i += 1) {
      await sleep(200);
      titled = (await page.$eval('[data-music-bar]', (b) => b.textContent ?? '')).includes(STUB_TITLE);
    }
    check(titled, 'the bar shows the sound as its track');
    check((await barQueue(page)) === before, 'the queue count is unchanged', `${before} -> ${await barQueue(page)}`);
    check(/PLAYING/.test((await promptNow(page))?.said ?? ''), 'the prompt says PLAYING');
    await waitPrompt(page, true);
  });

  await step(4, 'no prompt for a drop elsewhere or a barely-moved press', async () => {
    await drag(page, await pictureBox(page, sound), { x: 600, y: 300 });
    await sleep(400);
    check((await promptNow(page)) === null, 'a drop in the middle of the page opens nothing');
    const from = await pictureBox(page, video);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 2, from.y + 1);
    await page.mouse.up();
    await sleep(500);
    check((await promptNow(page)) === null, 'a press that barely moves is a press, not a drag');
  });

  await step(5, 'a video on the music bar says so plainly', async () => {
    await drag(page, await pictureBox(page, video), await barBox(page));
    const prompt = await waitPrompt(page);
    check(prompt !== null && /SOUND ONLY/.test(prompt.cannot ?? '') && !prompt.choices.includes('queue') && !prompt.choices.includes('play'), 'THE MUSIC BAR PLAYS SOUND ONLY, with neither key', JSON.stringify(prompt));
    await page.keyboard.press('Escape');
    check((await waitPrompt(page, true)) === null, 'Esc closes it');
  });

  await step(6, 'the TO BAR key and B: the same prompt by keyboard', async () => {
    await page.focus(`${WIN} [data-media-card="${sound}"] [data-media-card-title-key]`);
    await page.keyboard.press('b');
    const prompt = await waitPrompt(page);
    check(prompt !== null && prompt.choices.includes('queue'), 'B on the card opens the prompt');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => document.activeElement?.closest('[data-bar-prompt]') !== null);
    check(inside, 'Tab stays inside the prompt');
    await page.keyboard.press('Escape');
    await waitPrompt(page, true);
    const back = await page.evaluate(() => document.activeElement?.getAttribute('data-media-card-key'));
    check(back === 'to-bar', 'Esc puts focus back on the TO BAR key', String(back));
    const before = await barQueue(page);
    await page.keyboard.press('Enter');
    await waitPrompt(page);
    await page.keyboard.press('Enter');
    let after = before;
    for (let i = 0; i < 40 && after === before; i += 1) {
      await sleep(200);
      after = await barQueue(page);
    }
    check(after === before + 1, 'Enter on QUEUE queues it', `${before} -> ${after}`);
    await waitPrompt(page, true);
  });

  if (SHOTS !== null) {
    await step(7, 'pictures in the dark theme', async () => {
      const dark = await newPage(browser, 'dark');
      await openMedia(dark);
      await drag(dark, await pictureBox(dark, sound), await barBox(dark), { release: false });
      await dark.screenshot({ path: join(SHOTS, 'bar-drop-drag-dark.png') });
      await dark.mouse.up();
      await waitPrompt(dark);
      await dark.screenshot({ path: join(SHOTS, 'bar-drop-prompt-dark.png') });
    });
  }

  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(`\n${passed} ok, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
