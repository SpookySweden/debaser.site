/*
 * SPEC-search-everything.md, push 1, in a real browser on mock data; the web search's and MEDIA's answers are made up here and
 * nothing outside is asked:
 *   node Temp/run-mock-drive.cjs scripts/drive-search-everything.cjs [--shots Temp/browse/search-everything]
 *   1. the site's own answer on every letter; MEDIA once the words rest; typing asks the web nothing; Enter asks once
 *   2. SITES: six real-looking rows and which search found them; OUTSIDE rows carry the date and length each source gave
 *   3. a site opens in BROWSER for its owner; with BROWSER off the bar it is a plain new-tab link
 *   4. a busy search says so and TRY AGAIN asks again; an address is never sent
 *   5. a post titled <script> stays words; 390 wide has no sideways scroll
 *   6. the tabs' counts equal their rows; MORE opens a section's tab, then asks MEDIA for its next page
 *   7. the arrows walk the rows and the tabs; a wide window shows PREVIEW; Q queues, L saves for later, Esc goes back then shuts
 *   8. ten letters make one MEDIA ask and no web ask; recent and suggested searches under the box
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const OUT = opt('--shots', join('Temp', 'browse', 'search-everything'));
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (ok, what, detail = '') => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const SITES = Array.from({ length: 9 }, (_, n) => ({
  address: n === 0 ? 'https://synth.museum/moog' : `https://site${n}.org/page`,
  site: n === 0 ? 'synth.museum' : `site${n}.org`,
  title: n === 0 ? 'The Moog <img src=x onerror="window.stolen=1">, a history' : n === 1 ? 'A very long title about modular synthesisers and the people who built them in their garages, with much more to say than one line holds' : `Synth page ${n}`,
  says: '',
}));

const day = 86_400_000;
const media = () => {
  const fetchedAt = new Date().toISOString();
  const row = (platform, n, extra) => ({ id: `${platform}:drive-${n}`, platform, externalId: `drive-${n}`, kind: 'video', url: `https://example.test/${platform}/${n}`, canonicalUrl: `https://example.test/${platform}/${n}`, fetchedAt, ...extra });
  return {
    items: [
      row('youtube', 1, { title: 'Corridor, a long film about it', creator: 'Drive Channel', publishedAt: new Date(Date.now() - 3 * 365 * day).toISOString(), durationSeconds: 602, description: 'Walking the length of a very long corridor.', url: 'https://youtu.be/dQw4w9WgXcQ', canonicalUrl: 'https://youtu.be/dQw4w9WgXcQ', embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' }),
      row('internet_archive', 2, { title: 'Corridor reel', creator: 'Drive Archive', publishedAt: '2010-05-04T12:00:00.000Z', durationSeconds: 3700 }),
      row('books', 3, { kind: 'text', title: 'The Corridor', creator: 'A. Writer', publishedAt: '1965-01-01T00:00:00.000Z' }),
      row('openverse', 4, { kind: 'image', title: 'Corridor photograph', publishedAt: '2020-02-02T00:00:00.000Z' }),
      ...[5, 6, 7, 8].map((n) => row('peertube', n, { title: `Corridor film ${n}`, publishedAt: '2024-03-01T00:00:00.000Z' })),
    ],
    nextCursor: 'page-2',
    statuses: [],
    // What the source also said (only SEARCH asks, `details=1`).
    facts: { 'youtube:drive-1': { count: { n: 1234567, of: 'views' }, badge: '4K', makerIcon: 'c'.repeat(32) } },
  };
};
/** MEDIA's second page, three more. */
const mediaMore = () => ({ items: [9, 10, 11].map((n) => ({ ...media().items[4], id: `peertube:drive-${n}`, externalId: `drive-${n}`, title: `Corridor film ${n}` })), nextCursor: null, statuses: [] });

/** KINO's answer: a film and a show, shaped as TMDB's details come. */
const kino = () => {
  const fetchedAt = new Date().toISOString();
  const title = (type, tmdbId, name, details, extra) => ({ id: `media:tmdb-${type}-${tmdbId}`, platform: 'kino', externalId: `tmdb-${type}-${tmdbId}`, kind: 'video', url: `https://www.themoviedb.org/${type}/${tmdbId}`, canonicalUrl: `https://www.themoviedb.org/${type}/${tmdbId}`, title: name, publishedAt: `${details.date}T00:00:00.000Z`, fetchedAt, media: { type, tmdbId, copies: [], details: { title: name, genres: [], ...details } }, ...extra });
  return {
    items: [
      title('movie', 603, 'The Corridor Film', { date: '1999-03-31', runtimeMinutes: 136 }, { durationSeconds: 8160 }),
      title('tv', 1396, 'Corridor', { date: '2004-10-05', seasons: [{ season: 1, episodes: 20 }, { season: 2, episodes: 21 }] }, {}),
    ],
    nextCursor: null,
    statuses: [],
  };
};

const ME = { id: 'search-me', name: 'DESKREADER' };
/** A made-up icon SERVER would hold: one red dot. */
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGM4oaFBEmIY1TCqYfhqAAB8MxgQ+Pjr0gAAAABJRU5ErkJggg==', 'base64');
const ICONS = { 'synth.museum': `/api/web/icon/${'a'.repeat(32)}`, 'www.youtube.com': `/api/web/icon/${'b'.repeat(32)}`, [`${'c'.repeat(32)}`]: `/api/web/icon/${'d'.repeat(32)}` };

function seed({ me, browserOn, wide }) {
  if (window.localStorage.getItem('ds-seeded') !== null) return;
  window.localStorage.setItem('ds-seeded', '1');
  const put = (key, value) => window.localStorage.setItem(key, JSON.stringify(value));
  const at = new Date(Date.now() - 3_600_000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem('debaser.desk.opened-day.v1', new Date().toLocaleDateString('en-CA'));
  put('debaser.auth.mock.v1', { users: [{ id: me.id, email: `${me.id}@debaser.site`, displayName: me.name, createdAt: at, salt: '', secretHash: '', hidden: true }], sessionUserId: me.id, bannedIds: [] });
  put('debaser.profile.mock.v1', { version: 1, profiles: { [me.id]: { userId: me.id, displayName: me.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true } } });
  // The owner: the mock's moderator list.
  put('debaser.moderation.mock.v1', { moderators: [{ id: me.id, owner: true, addedAt: at }] });
  if (browserOn) put('debaser-modules-v2', { on: { browser: true }, colours: {} });
  // A search window already dragged wide (the layout the site keeps for this account).
  if (wide) put('debaser.windows.mock.v1', { [me.id]: { standard: { screen: { w: 1440, h: 900 }, windows: { search: { rect: { x: 400, y: 70, w: 1000, h: 640 }, group: null, open: false, restore: null } }, order: ['search'] } } });
  put('debaser.forum.ugc.v2', { version: 2, pins: [], threads: [{ id: 'xss', title: '<script>window.stolen=1</script> corridor', body: 'Words.', author: { id: me.id, displayName: me.name }, createdAt: at, anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, tags: [], comments: [], origin: 'user' }] });
}

async function open(browser, { browserOn = true, wide = false, size = [1440, 900] } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] } });
  await context.addInitScript(seed, { me: ME, browserOn, wide });
  const log = { web: [], kino: [], media: [], pages: [], details: [], icons: [], outside: [], answer: 'found' };
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname !== 'localhost') {
      log.outside.push(url.href);
      return route.abort().catch(() => {});
    }
    if (url.pathname === '/api/web/sites') {
      log.web.push(request.postData());
      return route.fulfill({ json: log.answer === 'busy' ? { problem: 'busy' } : { source: 'MARGINALIA', sites: SITES } }).catch(() => {});
    }
    if (url.pathname === '/api/web/icon') {
      log.icons.push(JSON.parse(request.postData() ?? '{}').hosts ?? []);
      return route.fulfill({ json: { icons: ICONS } }).catch(() => {});
    }
    if (url.pathname.startsWith('/api/web/icon/')) return route.fulfill({ body: DOT, contentType: 'image/png' }).catch(() => {});
    if (url.pathname === '/api/web/search') {
      const only = url.searchParams.get('provider');
      if (only === 'kino') log.kino.push(url.searchParams.get('q'));
      const cursor = url.searchParams.get('cursor');
      if (cursor !== null) log.pages.push(cursor);
      else if (only === null) log.media.push(`${url.searchParams.get('q')}${url.searchParams.get('typing') === '1' ? ' (typed)' : ''}`);
      log.details.push(url.searchParams.get('details'));
      return route.fulfill({ json: only === 'kino' ? kino() : cursor === null ? media() : mediaMore() }).catch(() => {});
    }
    if (url.pathname === '/api/web/related') return route.fulfill({ json: { suggestion: 'corridors', topics: [{ label: 'LIMINAL SPACE', query: 'liminal space' }] } }).catch(() => {});
    if (url.pathname.startsWith('/api/web/')) return route.fulfill({ json: { items: [], hosts: [] } });
    return route.continue().catch(() => {});
  });
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: '+ NEW POST' }).first().waitFor({ timeout: 180_000 });
  await sleep(2500);
  await page.keyboard.press('Control+k');
  await page.locator('#site-search-box').waitFor();
  return { context, page, log };
}

const group = (page, name) => page.locator(`[data-search-group="${name}"]`);
const words = async (locator) => ((await locator.textContent().catch(() => '')) ?? '').replace(/\s+/g, ' ');
const sideways = (page) => page.evaluate(() => {
  const body = document.querySelector('[data-site-search]')?.parentElement;
  return document.documentElement.scrollWidth > window.innerWidth + 1 || (body !== null && body !== undefined && body.scrollWidth > body.clientWidth + 1);
});

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  try {
    console.log('1. asked only when searched');
    let { context, page, log } = await open(browser);
    await page.locator('#site-search-box').pressSequentially('corridor', { delay: 80 });
    check(/corridor/.test(await words(group(page, 'POSTS & REPLIES'))), "the site's own answer before any Enter");
    await sleep(2500);
    check(log.web.length === 0 && log.kino.length === 0, 'typing asks the web and the film search nothing', `${log.web.length} ${log.kino.length}`);
    check(log.media.join(',') === 'corridor (typed)', 'MEDIA is asked once, when the words rest', log.media.join(','));
    check((await group(page, 'MEDIA').locator('a').count()) > 0, 'and its results show');
    check(/PRESS ENTER FOR WEB SITES/.test(await words(group(page, 'SITES'))), 'SITES says it waits for Enter');
    await page.locator('#site-search-box').press('Enter');
    await group(page, 'SITES').locator('a').first().waitFor();
    await sleep(1500);
    check(log.web.length === 1 && log.web[0] === JSON.stringify({ q: 'corridor' }), 'Enter asks once, with the words alone', log.web.join(' | '));
    check(log.media.join(',') === 'corridor (typed),corridor', 'and asks MEDIA again, in full', log.media.join(','));

    console.log('2. what the rows say');
    check((await group(page, 'SITES').locator('a').count()) === 6, 'six sites at a glance');
    check(/SITES · VIA MARGINALIA/.test(await words(group(page, 'SITES'))), 'and which search found them');
    const outside = await words(group(page, 'MEDIA'));
    check(/3 yr ago · 10:02/.test(outside), 'YouTube: how old, and how long', outside.slice(0, 300));
    check(/ADDED 2010-05-04 · 1:01:40/.test(outside), 'the Archive: when it was added');
    check(/BOOKS↗1965/.test(outside), 'a book: its year');
    const photo = group(page, 'MEDIA').locator('a', { hasText: 'Corridor photograph' });
    check((await photo.locator('[data-row-details]').count()) === 0, 'a thing with nothing to say says nothing');
    check(!/unknown|undefined|NaN| — /i.test(outside), 'no dash, no "unknown"');
    const logoOf = (name, text) => group(page, name).locator('a', { hasText: text }).locator('[data-row-logo]');
    check((await logoOf('SITES', 'The Moog').locator('img').count()) === 1 && (await logoOf('MEDIA', 'long film').locator('img').count()) === 1, "a site's and a platform's own logo on its row");
    check((await logoOf('MEDIA', 'Corridor reel').textContent()) === 'IA', 'letters where there is no logo');
    check(log.icons.flat().every((host) => /^[a-z0-9.-]+$/.test(host)) && log.icons.flat().includes('synth.museum'), 'only host names are sent', log.icons.flat().join(',').slice(0, 120));
    check(/10:02 · 1\.2M VIEWS · 4K/.test(outside), "the source's views and quality, after the length");
    check(log.details.length > 0 && log.details.every((each) => each === '1'), 'every SEARCH ask says it wants them', log.details.join(','));
    check((await group(page, 'MEDIA').locator('a', { hasText: 'long film' }).locator('[data-row-maker-icon] img').count()) === 1, "the channel's own picture beside its name");
    const films = await words(group(page, 'FILMS & SHOWS'));
    check(/The Corridor Film· FILM1999 · 2:16:00/.test(films), 'a film: its release year and length', films.slice(0, 200));
    check(/Corridor· SHOW2004 · 2 SEASONS · 41 EPISODES/.test(films), 'a show: its year, seasons and episodes');
    check(log.kino.join(',') === 'corridor', 'asked once, for the words', log.kino.join(','));
    check((await group(page, 'FILMS & SHOWS').locator('[data-tmdb-credit]').count()) === 1, "with TMDB's credit");
    check((await group(page, 'FILMS & SHOWS').locator('a').first().getAttribute('href')) === '/media?q=The+Corridor+Film&in=kino', "a film opens MEDIA's KINO search for it");
    const posts = await words(group(page, 'POSTS & REPLIES'));
    check(posts.includes('<script>window.stolen=1</script> corridor'), 'a post titled <script> is shown as words', posts.slice(0, 120));
    check((await page.evaluate(() => window.stolen)) === undefined, 'and nothing of it, or of a site title, ran');
    // A long source and date must not squeeze a short title away (seen on the first pictures: "Co…").
    const cut = await group(page, 'MEDIA').locator('a', { hasText: 'Corridor reel' }).evaluate((row) => {
      const title = row.querySelector('span > span.truncate');
      return title.scrollWidth - title.clientWidth;
    });
    check(cut <= 0, 'a short title is shown whole beside a long source and date', `${cut}px cut`);
    check(!(await sideways(page)), 'no sideways scroll');
    await group(page, 'SITES').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(OUT, 'search-desktop.png') });
    const win = page.locator('[data-dock-window="search"]');
    await win.screenshot({ path: join(OUT, 'search-window.png') }).catch(() => undefined);

    console.log('2b. the tabs and MORE');
    const tabKey = (id) => page.locator(`[data-search-tab="${id}"]`);
    const rowsDrawn = () => page.locator('[data-site-search] [data-search-group] a').count();
    const says = async (id) => (await words(tabKey(id))).trim();
    check((await says('media')) === '[ MEDIA 10+ ]', 'MEDIA counts both its sections, with a + while there is more', await says('media'));
    check((await says('sites')) === '[ SITES 9 ]', 'SITES counts what was found', await says('sites'));
    check((await tabKey('people').isDisabled()) && (await tabKey('yours').isDisabled()), 'tabs with nothing are greyed');
    for (const id of ['posts', 'docs', 'sites']) {
      const count = Number(/(\d+)/.exec(await says(id))?.[1]);
      await tabKey(id).click();
      await sleep(300);
      check((await rowsDrawn()) === count, `${id}: as many rows as its tab says`, `${await rowsDrawn()} of ${count}`);
    }
    await tabKey('all').click();
    await sleep(300);
    await group(page, 'SITES').locator('[data-search-more]').click();
    await sleep(400);
    check((await tabKey('sites').getAttribute('aria-pressed')) === 'true' && (await rowsDrawn()) === 9, 'MORE opens the SITES tab, all nine', String(await rowsDrawn()));
    await tabKey('media').click();
    await sleep(300);
    check((await rowsDrawn()) === 10, 'MEDIA shows its eight and the two films and shows', String(await rowsDrawn()));
    await group(page, 'MEDIA').locator('[data-search-more]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-search-group="MEDIA"] a').length === 11, null, { timeout: 15_000 }).catch(() => null);
    check(log.pages.join(',') === 'page-2' && (await rowsDrawn()) === 13, "MORE asks MEDIA's next page and adds it", `${log.pages} ${await rowsDrawn()}`);
    check((await says('media')) === '[ MEDIA 13 ]', 'and the count is whole, with no + left', await says('media'));
    check((await group(page, 'MEDIA').locator('[data-search-more]').count()) === 0, 'no MORE once there is none');
    await page.screenshot({ path: join(OUT, 'media-tab.png') });
    await tabKey('all').click();
    await sleep(300);
    await page.screenshot({ path: join(OUT, 'all-tabs.png') });

    console.log('2d. SORT and the filters');
    const firstMedia = async () => (await words(group(page, 'MEDIA').locator('a').first())).slice(0, 60);
    await page.locator('[data-search-sort-by="newest"]').click();
    await sleep(300);
    check(/Corridor, a long film|Corridor film/.test(await firstMedia()), 'NEWEST puts a recent one first', await firstMedia());
    await page.locator('[data-search-only="film"]').click();
    await sleep(300);
    check((await group(page, 'MEDIA').count()) === 0 && (await group(page, 'SITES').count()) === 0 && (await group(page, 'FILMS & SHOWS').locator('a').count()) === 1, 'FILM shows only the film', await words(page.locator('[data-site-search]')));
    await page.locator('[data-search-only="film"]').click();
    await page.locator('[data-search-sort-by="best"]').click();
    await sleep(300);
    check((await group(page, 'SITES').count()) === 1, 'and pressed again, everything is back');

    console.log('2c. keys and PREVIEW');
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute('data-search-row') ?? document.activeElement?.id ?? '');
    const box2 = page.locator('#site-search-box');
    await box2.focus();
    await page.keyboard.press('ArrowDown');
    const firstRow = await focused();
    check(firstRow.startsWith('POSTS & REPLIES|'), 'down from the box enters the results', firstRow);
    check((await page.locator('[data-search-row][tabindex="0"]').count()) === 1, 'one tab stop among the rows');
    await page.keyboard.press('ArrowDown');
    check((await focused()).startsWith('DOCS & LORE|'), 'down walks to the next row', await focused());
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    check((await focused()) === 'site-search-box', 'up from the first row goes back to the box', await focused());
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await sleep(400);
    check((await tabKey('posts').getAttribute('aria-pressed')) === 'true' && (await focused()).startsWith('POSTS'), 'right goes to the next tab with something, its first row picked', await focused());
    await page.keyboard.press('ArrowLeft');
    await sleep(400);
    check((await tabKey('all').getAttribute('aria-pressed')) === 'true', 'left goes back');
    await page.keyboard.press('Escape');
    check((await focused()) === 'site-search-box' && (await page.locator('#site-search-box').count()) === 1, 'Esc from a row goes back to the box, the window stays', await focused());

    const pictureKey = page.locator('[data-search-pictures]');
    check((await pictureKey.getAttribute('data-search-pictures')) === 'off' && (await page.locator('[data-site-search] [data-search-group] img.h-9').count()) === 0, 'PICTURES is off at first');
    await pictureKey.click();
    await sleep(800);
    const starts = await page.locator('[data-search-group="MEDIA"] a').evaluateAll((rows) => rows.map((row) => row.firstElementChild?.className.includes('h-9')));
    check(starts.length > 0 && starts.every(Boolean), 'on, every MEDIA row starts with a picture box', String(starts.length));
    check((await page.locator('[data-search-group="POSTS & REPLIES"] .h-9').count()) === 0, 'posts have no pictures, so no empty boxes');
    check(!(await sideways(page)), 'no sideways scroll with pictures');
    await page.screenshot({ path: join(OUT, 'pictures.png') });
    await pictureKey.click();
    check((await page.locator('[data-site-search] [data-search-group] img.h-9').count()) === 0, 'and off again');

    check((await page.locator('[data-search-preview]').count()) === 0, 'no PREVIEW at the window\'s own width');

    {
      const { context: wideContext, page } = await open(browser, { wide: true });
      const focused = () => page.evaluate(() => document.activeElement?.getAttribute('data-search-row') ?? document.activeElement?.id ?? '');
      const tabKey = (id) => page.locator(`[data-search-tab="${id}"]`);
      const box2 = page.locator('#site-search-box');
      await box2.fill('corridor');
      await box2.press('Enter');
      await group(page, 'SITES').locator('a').first().waitFor();
      await sleep(600);
      const preview = page.locator('[data-search-preview]');
      check((await preview.count()) === 1, 'in a wide window, PREVIEW stands beside the results');
      await group(page, 'MEDIA').locator('a').first().focus();
      await sleep(400);
      const shownThere = await words(preview);
      check(/Corridor, a long film about it/.test(shownThere) && /3 yr ago · 10:02/.test(shownThere) && /very long corridor/.test(shownThere), 'PREVIEW: the title, facts and the source\'s words', shownThere.slice(0, 200));
      check(/\[ OPEN ↗ \]/.test(shownThere) && /\[ \+ QUEUE \]/.test(shownThere) && /WATCH LATER/.test(shownThere), 'and the keys that apply', shownThere.slice(-120));
      await page.screenshot({ path: join(OUT, 'preview.png') });
      const status = page.locator('[data-search-said]');
      await page.keyboard.press('q');
      await page.waitForFunction(() => /QUEUE|ROOM/.test(document.querySelector('[data-search-said]')?.textContent ?? ''), null, { timeout: 15_000 }).catch(() => null);
      check(/✓/.test(await words(status)), 'Q queues it, and says so', await words(status));
      await sleep(1500);
      await page.keyboard.press('l');
      await page.waitForFunction(() => /WATCH LATER/.test(document.querySelector('[data-search-said]')?.textContent ?? ''), null, { timeout: 15_000 }).catch(() => null);
      check(/SAVED TO WATCH LATER/.test(await words(status)), 'L saves it for later', await words(status));
      await sleep(800);
      await page.keyboard.press('l');
      await sleep(800);
      check(/TAKEN OUT/.test(await words(status)), 'L again takes it out', await words(status));
      // Q must act on what PREVIEW shows: the pointer resting on another row takes the keyboard with it.
      await group(page, 'MEDIA').locator('a').nth(1).hover();
      await sleep(500);
      const followed = await page.evaluate(() => [document.activeElement?.textContent ?? '', document.querySelector('[data-search-preview]')?.textContent ?? '']);
      check(followed[0].includes('Corridor reel') && followed[1].includes('Corridor reel'), 'the pointer resting on a row takes PREVIEW and the keyboard together', followed[0].slice(0, 60));
      check((await words(status)).trim() === '', 'and what the last key said is gone', await words(status));
      await group(page, 'SITES').locator('a').first().hover();
      await sleep(500);
      check(!/QUEUE/.test(await words(preview)) && /synth\.museum/.test(await words(preview)), 'a site: its own words, no queue key', (await words(preview)).slice(0, 120));
      await group(page, 'POSTS & REPLIES').locator('a').first().hover();
      await sleep(500);
      check((await words(preview)).includes('<script>window.stolen=1</script>') && (await page.evaluate(() => window.stolen)) === undefined, "PREVIEW shows somebody's words as words too");
      await tabKey('sites').focus();
      await page.keyboard.press('Escape');
      await sleep(300);
      check((await focused()) === 'site-search-box', 'Esc from a tab key goes to the box too', await focused());
      await page.keyboard.press('Escape');
      await sleep(600);
      check((await page.locator('#site-search-box').count()) === 0, 'Esc from the box shuts the window');
      await wideContext.close();
    }

    console.log('3. pressing a site');
    const first = group(page, 'SITES').locator('a').first();
    check((await first.getAttribute('href')) === '/browser#see=https%3A%2F%2Fsynth.museum%2Fmoog', 'the owner: it goes to BROWSER', String(await first.getAttribute('href')));
    await first.click();
    await page.waitForURL(/\/browser/, { timeout: 120_000 }).catch(() => null);
    await sleep(4000);
    check(/\/browser/.test(page.url()), 'BROWSER opens', page.url());
    check((await page.locator('#site-search-box').count()) === 0, 'and the search window closes');
    check((await page.locator('body').innerText()).includes('synth.museum'), 'with that site in it');
    await page.screenshot({ path: join(OUT, 'opened-in-browser.png') });
    await context.close();

    console.log('4. BROWSER off the bar; busy; an address');
    ({ context, page, log } = await open(browser, { browserOn: false }));
    log.answer = 'busy';
    const box = page.locator('#site-search-box');
    await box.fill('corridor');
    await box.press('Enter');
    await group(page, 'SITES').getByRole('button', { name: '[ TRY AGAIN ]' }).waitFor();
    check(/THE WEB SEARCH IS BUSY/.test(await words(group(page, 'SITES'))), 'busy is said');
    log.answer = 'found';
    await group(page, 'SITES').getByRole('button', { name: '[ TRY AGAIN ]' }).click();
    await group(page, 'SITES').locator('a').first().waitFor();
    check(log.web.length === 2, 'TRY AGAIN asks again', String(log.web.length));
    const link = group(page, 'SITES').locator('a').first();
    check((await link.getAttribute('href')) === 'https://synth.museum/moog' && (await link.getAttribute('target')) === '_blank', 'BROWSER off the bar: a plain new tab');
    await box.fill('https://bank.example/reset?token=abc');
    await sleep(1500);
    check(!log.media.some((q) => q.includes('bank.example')), 'an address is sent nowhere while it is typed', log.media.join(','));
    await box.press('Enter');
    await sleep(1500);
    check(log.web.length === 2, 'an address is never sent to the web search', String(log.web.length));
    check(!log.kino.some((q) => q.includes('bank.example')), 'nor to the film search', log.kino.join(','));
    check((await group(page, 'SITES').count()) === 0, 'and has no SITES section');
    await context.close();

    console.log('8. as you type; recent and suggested');
    ({ context, page, log } = await open(browser));
    {
      const field = page.locator('#site-search-box');
      const recent = page.locator('[data-recent-searches]');
      await field.pressSequentially('co', { delay: 80 });
      await sleep(1500);
      check(log.media.length === 0 && /TYPE 3 LETTERS/.test(await words(group(page, 'MEDIA'))), 'two letters ask nothing outside', log.media.join(','));
      await field.fill('');
      await field.pressSequentially('modularity', { delay: 80 });
      await sleep(2500);
      check(log.media.join(',') === 'modularity (typed)' && log.web.length === 0, 'ten letters: one MEDIA ask and no web ask', `${log.media.join(',')} / ${log.web.length}`);
      await field.fill('');
      check((await recent.count()) === 0, 'words only typed are not kept as recent');
      await field.fill('corridor');
      await field.press('Enter');
      await page.locator('[data-search-suggest="corridors"]').waitFor({ timeout: 15_000 }).catch(() => null);
      check(/DID YOU MEAN:\s*\[ CORRIDORS \]\s*TRY:\s*\[ LIMINAL SPACE \]/.test(await words(page.locator('[data-search-suggested]'))), 'did you mean, and a topic', await words(page.locator('[data-search-suggested]')));
      await field.fill('');
      check(/RECENT:\s*\[ CORRIDOR \]/.test(await words(recent)), 'an empty box shows the recent searches', await words(recent));
      await page.screenshot({ path: join(OUT, 'recent.png') });
      await recent.locator('[data-recent="corridor"]').click();
      await group(page, 'SITES').locator('a').first().waitFor();
      check((await field.inputValue()) === 'corridor', 'a recent search is searched again');
      await page.locator('[data-search-suggest="corridors"]').click();
      await sleep(1500);
      check((await field.inputValue()) === 'corridors' && log.web[log.web.length - 1] === JSON.stringify({ q: 'corridors' }), 'a suggestion is searched in full', log.web.join(' | '));
      await field.fill('');
      await page.locator('[data-recent-clear]').click();
      check((await recent.count()) === 0, 'CLEAR RECENT forgets them');
    }
    await context.close();

    console.log('5. 390 wide');
    ({ context, page, log } = await open(browser, { size: [390, 844] }));
    await page.locator('#site-search-box').fill('corridor');
    await page.locator('#site-search-box').press('Enter');
    await group(page, 'SITES').locator('a').first().waitFor();
    await sleep(1000);
    check(!(await sideways(page)), 'no sideways scroll at 390');
    await page.screenshot({ path: join(OUT, 'search-390.png') });
    await context.close();
  } catch (error) {
    failed += 1;
    console.log(`  FAIL stopped: ${error.message.slice(0, 300)}`);
  } finally {
    await browser.close();
  }
  console.log(failed === 0 ? 'ok: search everything' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})();
