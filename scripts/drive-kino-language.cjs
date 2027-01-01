/*
 * KINO's subtitle language, in a real browser on mock data (SPEC-language-picker.md):
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-kino-language.cjs
 *
 * The show, VidSrc's and VidLink's players are stand-ins answered by this drive. So it proves what the site does (the
 * picker, the order, the address each player is opened at), never what the services then draw. Nothing leaves the machine.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = 3363;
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
  await page.evaluate(() => window.localStorage.removeItem('debaser.watch.v1'));
  await openShow(page);
  return src;
}

/** The same list on the /media page itself. */
async function openShowOnPage(page) {
  await page.goto(`${BASE}/media?q=in%3Akino+subbed&layout=desktop`, { waitUntil: 'load', timeout: 180000 });
  const watch = page.locator('[data-watch] button[aria-expanded]').first();
  await watch.waitFor({ timeout: 120000 });
  const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
  if ((await watch.getAttribute('aria-expanded')) !== 'true') await watch.dispatchEvent('click');
  await page.locator('[data-embed-source]').getByRole('button', { name: /on VIDSRC$/ }).waitFor({ timeout: 30000 });
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(seed);
    const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    // Registered first, so the routes below win over it: nothing else leaves the machine.
    await ctx.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
    await ctx.route(/^https:\/\/(vidlink\.pro|vidsrc\.sh)\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player</title>' }));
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
    await openShow(page);

    const notes = () => page.evaluate(() => ({ each: [...document.querySelectorAll('[data-source-languages]')].map((node) => node.textContent), title: document.querySelector('[data-kino-languages]')?.textContent ?? '' }));
    const before = await notes();
    check(before.each.length === 3 && before.each.every((words) => /NOT SAID/.test(words)), 'before a press, each source says what it does and does not tell', JSON.stringify(before.each));
    check(/^MADE IN JAPANESE\./.test(before.title), "the title's own language is said, and that no sound language can be asked for", before.title);
    const start = await order(page);
    check(start === 'VIDLINK,VIDSRC,NONTONGO', 'Japanese sound, nothing chosen: VIDLINK first', start);
    const plain = await play(page, 'VIDSRC');
    check(plain !== null && !plain.includes('ds_lang'), 'nothing chosen: VidSrc is opened as before', plain);

    await page.selectOption('[data-kino-subtitles] select', 'fr');
    await sleep(500);
    const french = await order(page);
    check(french === 'VIDSRC,VIDLINK,NONTONGO', 'French chosen: VIDSRC first', french);
    const inFrench = await notes();
    check(inFrench.each.some((words) => /STARTS IN FRENCH/.test(words)), 'French chosen: VidSrc says it starts in French', JSON.stringify(inFrench.each));
    const asked = await play(page, 'VIDSRC');
    check(asked !== null && asked.endsWith('?ds_lang=fr'), 'French chosen: VidSrc is opened in French', asked);
    const other = await play(page, 'VIDLINK');
    check(other !== null && !other.includes('ds_lang'), 'VidLink is given no language', other);
    await page.screenshot({ path: `${SHOTS}/kino-language-1.png` });

    await openShow(page);
    const kept = await page.inputValue('[data-kino-subtitles] select');
    check(kept === 'fr', 'after a reload the choice is still there', kept);

    const picker = await page.evaluate(() => {
      const box = document.querySelector('[data-kino-subtitles] select').getBoundingClientRect();
      return { height: Math.round(box.height) };
    });
    check(picker.height >= 44, 'the picker is a full tap high', JSON.stringify(picker));
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(1500);
    const narrow = await page.evaluate(() => document.documentElement.scrollWidth);
    check(narrow <= 390, 'at 390 wide nothing scrolls sideways', String(narrow));
    check(errors.length === 0, 'no page errors', errors.join(' | '));

    // Pictures to look at: the WATCH list in a light and a dark look, at desktop width and at 390.
    for (const theme of ['default', 'dark']) {
      for (const [width, height] of [[1366, 900], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await page.evaluate((id) => {
          window.localStorage.removeItem('debaser.watch.v1');
          window.localStorage.setItem('debaser.site.theme.v3', id);
        }, theme);
        // Narrow, by the /media page, where the phone layout's WATCH leads. (The dock's own MEDIA window at this width does
        // not scroll, before this work and without it: not what is looked at here.)
        if (width === 390) await openShowOnPage(page);
        else await openShow(page);
        await page.evaluate(() => document.querySelector('[data-kino-subtitles]')?.scrollIntoView({ block: 'center' }));
        await sleep(900);
        await page.screenshot({ path: `${SHOTS}/kino-subtitles-${theme === 'dark' ? 'dark' : 'light'}-${width}.png` });
        const seen = await page.evaluate(() => {
          const box = document.querySelector('[data-kino-subtitles]')?.getBoundingClientRect();
          return box ? { left: Math.round(box.left), right: Math.round(box.right), top: Math.round(box.top), wide: window.innerWidth } : null;
        });
        const clear = await page.evaluate(() => {
          const pick = document.querySelector('[data-kino-subtitles] select');
          const box = pick?.getBoundingClientRect();
          if (!box) return 'no picker';
          const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          return top === pick ? 'clear' : `under ${top?.tagName} ${String(top?.className).slice(0, 60)} at ${Math.round(box.top)}`;
        });
        check(clear === 'clear', `${theme} ${width}: nothing lies over the picker`, clear);
        if (width === 390) {
          await page.evaluate(() => {
            window.localStorage.removeItem('debaser.shell.foot-hide.v1');
          });
        }
        check(seen !== null && seen.left >= 0 && seen.right <= seen.wide, `${theme} ${width}: the picker is wholly on screen`, JSON.stringify(seen));
      }
    }
  } catch (error) {
    check(false, 'the drive ran to its end', error.message.split('\n').slice(0, 6).join(' / '));
    await seen?.screenshot({ path: `${SHOTS}/kino-language-stopped.png` }).catch(() => undefined);
  } finally {
    await browser.close();
  }
  console.log(`${failed === 0 ? 'PASS' : 'FAIL'} drive-kino-language: ${passed} ok, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
