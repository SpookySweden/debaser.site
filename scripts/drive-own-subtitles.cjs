/*
 * Browser drive for a viewer's own subtitle file over a KINO player (SPEC-language-picker.md, "A viewer's own file"):
 * node Temp/run-mock-drive.cjs scripts/drive-own-subtitles.cjs. The players are stand-ins that say their time as VidSrc and
 * VidLink do.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = 3364;
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const SHOTS = 'Temp/shots';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIN = '[data-dock-window="media-medium"]';

/** The page in hand, pictured when the drive stops short. */
let seen = null;
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const AT = '2027-01-01T00:00:00.000Z';
const SHOW = {
  id: 'media:tmdb-tv-900002', platform: 'kino', externalId: 'tv-900002', kind: 'video', url: 'https://www.themoviedb.org/tv/900002', canonicalUrl: 'https://www.themoviedb.org/tv/900002',
  title: 'Subbed Show', creator: 'Drive Maker', publishedAt: AT, fetchedAt: AT, description: 'A drive show.', language: 'ja',
  media: { type: 'tv', tmdbId: 900002, copies: [], details: { title: 'Subbed Show', date: '2020-01-01', genres: ['Animation'], seasons: [{ season: 1, episodes: 3 }], lastAired: [1, 3] } },
};

function seed() {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

async function openShow(page) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 120000 });
  for (let attempt = 0; attempt < 8 && (await page.$(WIN)) === null; attempt += 1) {
    await page.click('[data-dock-key][aria-label^="MEDIA"]').catch(() => undefined);
    await sleep(1500);
  }
  const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
  await page.fill(`${WIN} [data-media-window-search] input`, 'in:kino subbed');
  await page.press(`${WIN} [data-media-window-search] input`, 'Enter');
  await page.waitForSelector(`${WIN} [data-media-card="${SHOW.id}"]`, { timeout: 60000 });
  await page.click(`${WIN} [data-media-card="${SHOW.id}"] [data-media-card-press]`);
  const watch = page.locator('[data-watch] button[aria-expanded]').first();
  await watch.waitFor({ timeout: 30000 });
  if ((await watch.getAttribute('aria-expanded')) !== 'true') await watch.click();
  // VidSrc's key comes once it has said it has the title.
  await page.locator('[data-embed-source]').getByRole('button', { name: /on VIDSRC$/ }).waitFor({ timeout: 30000 });
}

/** The source keys, top to bottom as drawn. */
const order = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-embed-source] button')]
      .filter((button) => button.textContent.includes('▶'))
      .map((button) => ({ top: button.getBoundingClientRect().top, name: button.textContent.replace(/[[\]▶]/g, '').trim().split(' ')[0] }))
      .sort((a, b) => a.top - b.top)
      .map((each) => each.name)
      .join(),
  );

/**
 * Plays a source and gives back the address its frame was opened at. The keys are pressed in the page: a floating window or
 * the dev server's corner badge can lie over a row, and what is proved here is the address, not where the key sits.
 */
async function play(page, label) {
  console.log(`  .. playing ${label}`);
  await page.locator('[data-embed-source]').getByRole('button', { name: new RegExp(`on ${label}$`) }).dispatchEvent('click');
  const host = label === 'VIDSRC' ? 'vidsrc.sh' : 'vidlink.pro';
  const frame = page.locator(`iframe[src*="${host}"]`).first();
  await frame.waitFor({ state: 'attached', timeout: 30000 });
  const src = await frame.getAttribute('src');
  // A play goes into your own room, so the row keeps no CLOSE key of its own: empty the room and load again for the next one.
  if (page.url().startsWith(BASE)) await page.evaluate(() => window.localStorage.removeItem('debaser.watch.v1'));
  await openShow(page);
  return src;
}

/** A player that says its time four times a second, as VidSrc's and VidLink's do. */
const PLAYER = `<!doctype html><title>player</title><body style="margin:0;background:#333"><script>
window.at = 0; window.running = false;
setInterval(() => {
  if (window.running) window.at += 0.25;
  parent.postMessage({ type: 'PLAYER_EVENT', data: { currentTime: window.at, duration: 3000, player_progress: window.at, player_duration: 3000, player_status: 'playing' } }, '*');
}, 250);
</script></body>`;

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(seed);
    const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    // Registered first, so the routes below win over it: nothing else leaves the machine.
    await ctx.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
    await ctx.route(/^https:\/\/(vidlink\.pro|vidsrc\.sh|www\.nontongo\.win)\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: PLAYER }));
    await ctx.route('**/api/web/search?*', (route) => {
      const url = new URL(route.request().url());
      if (!(url.searchParams.get('q') ?? '').toLowerCase().includes('subbed')) return route.continue();
      return json(route, { items: url.searchParams.get('provider') === 'kino' ? [SHOW] : [], statuses: [], nextCursor: null });
    });
    await ctx.route('**/api/web/kino/sources?*', (route) => json(route, { sources: {} }));
    await ctx.route('**/api/web/kino/vidsrc?*', (route) => json(route, { vidsrc: { 'tv-900002': { available: true } } }));

    const page = await ctx.newPage();
    seen = page;
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));

    const words = () => page.locator('[data-own-words]').innerText({ timeout: 800 }).catch(() => '');
    /** Says where the stand-in player is, paused there or playing on. */
    const player = async (seconds, running = false) => {
      const frame = page.frames().find((one) => /vidsrc\.sh|vidlink\.pro/.test(one.url()));
      await frame.evaluate(([at, on]) => { window.at = at; window.running = on; }, [seconds, running]);
      await sleep(900);
    };
    const play = async (label) => {
      if (page.url().startsWith(BASE)) await page.evaluate(() => window.localStorage.removeItem('debaser.watch.v1'));
      await openShow(page);
      await page.locator('[data-embed-source]').getByRole('button', { name: new RegExp(`on ${label}$`) }).dispatchEvent('click');
      await sleep(1500);
      if (!(await page.locator('[data-watch-embed="embed"]').first().isVisible().catch(() => false))) await page.goto(`${BASE}/stream`, { waitUntil: 'load', timeout: 180000 });
      await page.locator('[data-watch-embed="embed"]').first().waitFor({ timeout: 60000 });
      await sleep(1500);
    };
    const srt = '1\n00:00:01,000 --> 00:00:20,000\nFIRST WORDS\n\n2\n00:00:20,000 --> 00:00:40,000\n<i>SECOND</i> WORDS\n';
    const give = () => page.locator('[data-own-subtitles] input[type="file"]').setInputFiles({ name: 'mine.srt', mimeType: 'application/x-subrip', buffer: Buffer.from(srt) });

    await play('VIDSRC');
    await page.locator('[data-own-subtitles]').waitFor({ timeout: 30000 });
    await player(5);
    check((await page.locator('[data-own-subtitles="none"]').count()) === 1 && (await words()) === '', 'no file, no words');
    await give();
    await player(5);
    check((await words()) === 'FIRST WORDS', 'a chosen file is drawn', await words());
    await player(25);
    check((await words()) === 'SECOND WORDS', 'the words follow the player, tags off', await words());
    await player(20.2);
    await page.getByRole('button', { name: 'Subtitles half a second later' }).click();
    await sleep(400);
    check((await words()) === 'FIRST WORDS', 'LATER holds the words back', await words());
    check((await page.locator('[data-own-offset]').innerText()) === '+0.5s', 'and says by how much');
    await page.getByRole('button', { name: 'Subtitles half a second earlier' }).click();
    await sleep(400);
    check((await words()) === 'SECOND WORDS', 'EARLIER brings them back', await words());
    const over = await page.evaluate(() => {
      const said = document.querySelector('[data-own-words] span')?.getBoundingClientRect();
      const frame = document.querySelector('[data-watch-embed="embed"]')?.getBoundingClientRect();
      return said && frame ? said.top >= frame.top && said.bottom <= frame.bottom && said.left >= frame.left - 1 && said.right <= frame.right + 1 : null;
    });
    check(over === true, 'the words lie over the picture', String(over));
    // A theme is written on the page from what is stored, so it is chosen there and the page loaded again.
    for (const theme of ['default', 'dark']) {
      await page.evaluate((id) => window.localStorage.setItem('debaser.site.theme.v3', id), theme);
      await page.reload({ waitUntil: 'load', timeout: 180000 });
      await page.locator('[data-watch-embed="embed"]').first().waitFor({ timeout: 60000 });
      await page.locator('[data-own-subtitles]').waitFor({ timeout: 30000 });
      await sleep(1500);
      await player(5);
      const worn = await page.evaluate(() => document.documentElement.dataset.scheme);
      check(worn === (theme === 'dark' ? 'dark' : 'light') && (await words()) === 'FIRST WORDS', `the ${theme} theme, loaded again: its colours, and the file still there`, worn);
      await page.locator('[data-own-subtitles]').scrollIntoViewIfNeeded().catch(() => undefined);
      await page.screenshot({ path: `${SHOTS}/own-subtitles-${theme}-1366.png` });
    }
    await page.evaluate(() => window.localStorage.removeItem('debaser.site.theme.v3'));

    await play('VIDLINK');
    await player(5);
    check((await words()) === 'FIRST WORDS', 'VidLink, the same episode: the same file, kept', await words());
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(1500);
    await page.locator('[data-own-subtitles]').scrollIntoViewIfNeeded().catch(() => undefined);
    await page.screenshot({ path: `${SHOTS}/own-subtitles-390.png` });
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'at 390 wide nothing scrolls sideways');
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.getByRole('button', { name: /^Take away the subtitle file/ }).click();
    await sleep(400);
    check((await words()) === '' && (await page.evaluate(() => window.localStorage.getItem('debaser.kino.own-subtitles.v1'))) === '[]', 'OFF takes the words and the file away');

    await page.evaluate((text) => {
      const data = new DataTransfer();
      data.items.add(new File([text], 'dropped.vtt'));
      window.testDrop = data;
      window.dispatchEvent(new DragEvent('dragover', { dataTransfer: data, bubbles: true }));
    }, 'WEBVTT\n\n00:01.000 --> 00:30.000\nDROPPED WORDS\n');
    await page.locator('[data-own-drop]').waitFor({ timeout: 5000 });
    await page.evaluate(() => document.querySelector('[data-own-drop]').dispatchEvent(new DragEvent('drop', { dataTransfer: window.testDrop, bubbles: true, cancelable: true })));
    await sleep(900);
    check((await words()) === 'DROPPED WORDS', 'a file dropped on the picture is drawn', await words());

    await play('NONTONGO');
    check((await page.getByText('NO SUBTITLE FILE ON THIS SOURCE').count()) === 1, 'NontonGo says why it has none');
    check(errors.length === 0, 'no page errors', errors.join(' | '));
  } catch (error) {
    check(false, 'the drive ran to its end', error.message.split('\n').slice(0, 6).join(' / '));
    await seen?.screenshot({ path: `${SHOTS}/own-subtitles-stopped.png` }).catch(() => undefined);
  } finally {
    await browser.close();
  }
  console.log(`${failed === 0 ? 'PASS' : 'FAIL'} drive-own-subtitles: ${passed} ok, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
