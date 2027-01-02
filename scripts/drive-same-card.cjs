/*
 * MEDIA's own card in Tag Station (/discover) and in a profile's SHOWCASE (Luke, 2026-12-16 to 18: "Same card (Recommended)";
 * "In the ... menu (Recommended)"). Mock data only:
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-same-card.cjs
 *   node scripts/drive-same-card.cjs --base http://localhost:3350 [--only station,keys,bar,shapes,many,narrow,showcase]
 *
 *   station   every item is the uniform card, whatever view the reader keeps for MEDIA; nothing of the old row is left
 *   keys      GO TO by title, by picture and by keyboard; FIND IN MEDIA on a seen-only item; the dots hold OPEN, SEE and the
 *             text size; Esc shuts them and gives the focus back; every name a screen reader hears is the one it was
 *   bar       a card dragged to the player bar, and the B key on it: a sound can be queued or played, the rest say why not
 *   shapes    a long title, no picture, a picture that breaks, one item; cards of a row line up; nothing moves as pictures land
 *   many      hundreds of items, a dozen a press; every one a card
 *   narrow    no sideways scroll at 900 and 390 wide, at the usual and the largest text size
 *   showcase  a book is the uniform card with MEDIA's own keys, whole in its block; the other three tiles are untouched
 *
 * `--pictures <folder>` only takes the pictures (it works on older code too, for a before-and-after).
 * `--media-html <file>` only writes MEDIA's own cards, every view, menus shut and open, as the page holds them. With
 * `--against <file>`, written by this same drive on older code, it then compares the two and fails on the first card that differs:
 * a change to app/components/media-card/ must leave MEDIA's cards as they were.
 */
const assert = require('node:assert/strict');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3350');
const ONLY = opt('--only', null)?.split(',') ?? null;
const PICTURES = opt('--pictures', null);
const MEDIA_HTML = opt('--media-html', null);
const AGAINST = opt('--against', null);
const PIXELS = readFileSync(join(__dirname, '..', 'public', 'app-icon-192.png'));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let passed = 0;
const failed = [];
async function step(what, run) {
  try {
    await run();
    passed += 1;
    console.log(`  ok   ${what}`);
  } catch (error) {
    failed.push(what);
    console.log(`  FAIL ${what}\n       ${String(error.message).split('\n').slice(0, 12).join('\n       ')}`);
  }
}

const OWNER = { id: 'same-card-owner', name: 'CARD OWNER' };
const LONG = 'A very long title that goes on well past two lines of any card, with a wordthatneverbreaksbecauseithasnospacesanywhereinit, and then goes on again after that';
const BOOK = 'books:OL45804W';

const words = (...list) => list.map((word) => ({ word, claude: true, platform: false }));
const video = (n, more = {}) => {
  const externalId = `sameCard${String(n).padStart(3, '0')}`;
  return { id: `youtube:${externalId}`, platform: 'youtube', externalId, kind: 'video', url: `https://youtu.be/${externalId}`, canonicalUrl: `https://youtu.be/${externalId}`, title: `SAME CARD ${n}`, creator: `Mock Channel ${n % 7}`, publishedAt: '2024-03-01T00:00:00.000Z', fetchedAt: '2026-10-31T12:00:00.000Z', thumbnailUrl: `https://i.ytimg.com/vi/${externalId}/hqdefault.jpg`, words: words('dub', 'bass'), ...more };
};
/** The awkward ones: a long title, one that breaks, one with no picture, one only ever seen in a search. */
const AWKWARD = [
  video(1, { title: LONG, creator: 'A Mock Channel With A Name Too Long For One Line Of A Card' }),
  video(2, { title: 'A PICTURE THAT BREAKS', thumbnailUrl: 'https://i.ytimg.com/vi/breaksbreak/hqdefault.jpg' }),
  video(3, { title: 'NO PICTURE AT ALL', thumbnailUrl: undefined }),
  video(4, { title: 'ONLY SEEN IN A SEARCH', url: '', canonicalUrl: '', thumbnailUrl: undefined, seenOnly: true }),
];

/** Runs before the page's own code: signed in, BROWSER on the bar (so SEE is drawn), a profile with a SHOWCASE. */
function seed({ owner, book, view, theme, size, bookLast }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  if (window.sessionStorage.getItem('same-card-seeded') !== null) return;
  window.sessionStorage.setItem('same-card-seeded', '1');
  const at = new Date(Date.now() - 3600000).toISOString();
  const put = (key, value) => window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  put('debaser.lost-account.never.v1', '1');
  put('debaser.tour.v2', 'skipped');
  put('debaser.moderation.blocked.v1', '[]');
  put('debaser.site.theme.v3', theme);
  put('debaser.media.view.v1', view);
  put('debaser-modules-v2', { on: { browser: true }, colours: {} });
  if (size !== null) put('tag-station-text-size', size);
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  put('debaser.auth.mock.v1', { users: [{ id: owner.id, email: 'test-mock@debaser.site', displayName: owner.name, createdAt: at, salt: '', secretHash: '', hidden: false }], sessionUserId: owner.id, bannedIds: [] });
  put('debaser.media.items.v1', [{ id: 'media-same-card', kind: 'image', bucket: '', path: '', src: '/app-icon-192.png', sha256: '0'.repeat(64), bytes: 1000, mime: 'image/png', width: 192, height: 192, length: '', title: 'A FILE FROM FILES', credit: owner.name, tags: [], source: 'upload', uploadedBy: owner.id, uploadedByLabel: owner.name, createdAt: at }]);
  put('debaser.audio.mock.v1', { version: 1, tracks: [{ id: 'same-card-song', title: 'A SONG', credit: owner.name, kind: 'upload', src: '/drive-audio/same-card.mp3', length: '0:06', tags: [] }] });
  put('debaser.forum.ugc.v2', { version: 2, threads: [{ id: 'thread-same-card', title: 'A POST', body: 'words on the board.', author: { id: owner.id, displayName: owner.name }, createdAt: at, anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' }, tags: [], comments: [], origin: 'user' }], pins: [] });
  const picks = [{ kind: 'book', id: book }, { kind: 'file', id: 'media-same-card' }, { kind: 'song', id: 'same-card-song' }, { kind: 'post', id: 'thread-same-card' }];
  if (bookLast) picks.push(picks.shift());
  put('debaser.profile.mock.v1', { version: 1, profiles: { [owner.id]: { userId: owner.id, displayName: owner.name, bio: 'x', country: 'SE', visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true }, tags: [], comments: [], updatedAt: at, privacySeen: true, layout: [{ id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 }, { id: 'showcase', kind: 'showcase', x: 0, y: 5, w: 12, h: 9, picks }] } } });
}

let outside = 0;
/** A page signed in on mock data. `items` replaces what the station holds; `picture` answers every outside picture. */
async function open(browser, { width = 1280, height = 900, view = 'grid', theme = 'dark', size = null, items = null, pictureDelay = 0, bookPicture = true, scale = 1, touch = false, bookLast = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce', hasTouch: touch, isMobile: touch });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), async (route) => {
    const url = route.request().url();
    if (/supabase|api\.debaser/.test(url)) outside += 1;
    if (route.request().resourceType() !== 'image') return route.abort();
    if (pictureDelay > 0) await sleep(pictureDelay);
    return /breaksbreak/.test(url) ? route.fulfill({ status: 404, body: '' }).catch(() => undefined) : route.fulfill({ status: 200, contentType: 'image/png', body: PIXELS }).catch(() => undefined);
  });
  await context.route('**/api/tag-station/graph', async (route) => {
    const graph = await (await route.fetch()).json();
    graph.items = items !== null ? items : [...AWKWARD, ...graph.items];
    return route.fulfill({ json: graph });
  });
  await context.route('**/api/web/book/info**', (route) => route.fulfill({ json: { item: { id: BOOK, platform: 'books', externalId: BOOK.slice(6), kind: 'text', url: `https://openlibrary.org/works/${BOOK.slice(6)}`, canonicalUrl: `https://openlibrary.org/works/${BOOK.slice(6)}`, title: 'A MOCK BOOK WITH A TITLE LONG ENOUGH FOR TWO LINES', creator: 'A Mock Author', publishedAt: '1818-01-01T00:00:00.000Z', fetchedAt: '2026-10-31T12:00:00.000Z', thumbnailUrl: bookPicture ? 'https://covers.openlibrary.org/b/id/12345-M.jpg' : undefined } } }));
  await context.addInitScript(seed, { owner: OWNER, book: BOOK, view, theme, size, bookLast });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.setDefaultNavigationTimeout(180_000);
  return { context, page };
}

async function clearNotices(page) {
  for (const name of [/KEEP THESE SETTINGS/, /NOT NOW/]) {
    const key = page.getByRole('button', { name });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
}

const NEAR = 'section[aria-labelledby="ts-near"]';
async function station(page, query = 'tag=dub&view=list') {
  await page.goto(`${BASE}/discover?${query}`, { waitUntil: 'domcontentloaded' });
  await page.locator(NEAR).waitFor({ timeout: 180_000 });
  await page.waitForFunction(() => !document.body.innerText.includes('LOOKING...'), null, { timeout: 60_000 });
  await sleep(600);
  await clearNotices(page);
}
async function profile(page, path = `/profile/${OWNER.id}`) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-showcase-slot="book"] [data-view], [data-showcase-slot="book"] li', { timeout: 180_000 });
  await clearNotices(page);
  await sleep(800);
}
/** How far anything can be scrolled sideways: the page, or a pane of the site's window, which scrolls in its own box. */
const sideways = (page) => page.evaluate(() => Math.max(...[document.documentElement, ...document.querySelectorAll('[data-scroll-pane]')].map((box) => box.scrollWidth - box.clientWidth)));
/** The keys of an open menu that a press at their corners would not reach: cut off, or under something. */
const hiddenKeys = (menu) => menu.evaluate((box) => [...box.querySelectorAll('a, button')].filter((key) => key.getClientRects().length > 0).filter((key) => { const r = key.getBoundingClientRect(); return [[r.left + 2, r.top + 2], [r.right - 2, r.bottom - 2]].some(([x, y]) => !key.contains(document.elementFromPoint(x, y))); }).map((key) => key.textContent));
/** The item cards of the neighbourhood, by the item's title. */
const cardOf = (page, title) => page.locator(`${NEAR} li.media-card`).filter({ hasText: title }).first();

async function takePictures(browser) {
  mkdirSync(PICTURES, { recursive: true });
  for (const theme of ['default', 'dark', 'signal']) {
    const { context, page } = await open(browser, { theme });
    await station(page);
    await page.locator('#ts-near').evaluate((node) => node.scrollIntoView({ block: 'start' }));
    await sleep(1500);
    await page.screenshot({ path: join(PICTURES, `station-${theme}.png`) });
    const dots = page.locator(`${NEAR} [data-card-dots]`).nth(1);
    if (await dots.count()) {
      await dots.click();
      await sleep(300);
      await page.screenshot({ path: join(PICTURES, `station-menu-${theme}.png`) });
      await dots.click();
    }
    // An item only seen in a search: FIND IN MEDIA stands on its picture with no pointer near.
    const seen = cardOf(page, 'ONLY SEEN IN A SEARCH');
    if (await seen.count()) {
      await seen.evaluate((node) => node.scrollIntoView({ block: 'center' }));
      await page.mouse.move(0, 0);
      await sleep(500);
      await page.screenshot({ path: join(PICTURES, `station-seen-${theme}.png`) });
    }
    await profile(page);
    await page.locator('[data-showcase]').evaluate((node) => node.scrollIntoView({ block: 'center' }));
    await sleep(800);
    await page.screenshot({ path: join(PICTURES, `showcase-${theme}.png`) });
    await page.locator('[data-showcase-slot="book"] [data-card-dots]').click();
    await sleep(300);
    await page.screenshot({ path: join(PICTURES, `showcase-menu-${theme}.png`) });
    await context.close();
  }
}

/** MEDIA's own cards as the page holds them, by view, menus shut and then open. Left out: ids React makes up, and the clock
 * time of the mock reading rows, which are always "some hours ago". */
async function mediaHtml(browser) {
  const out = {};
  for (const view of ['grid', 'list', 'large', 'editorial', 'dense']) {
    const { context, page } = await open(browser, { view });
    await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector(`li[data-view="${view}"]`, { timeout: 180_000 });
    await sleep(6000);
    await clearNotices(page);
    await sleep(500);
    const read = () => page.$$eval('li[data-view]', (rows) => Object.fromEntries(rows.map((row) => [row.querySelector('[id^="web-row-"]')?.id ?? '?', row.outerHTML.replace(/_r_[a-z0-9]+_/g, '_r_').replace(/ data-feed-(?:lane|block|why)="[^"]*"/g, '').replace(/<time datetime="[^"]*"/g, '<time')])));
    out[`${view} shut`] = await read();
    await page.$$eval('[data-more-keys="shut"]', (dots) => dots.forEach((dot) => dot.click()));
    await sleep(1000);
    out[`${view} open`] = await read();
    console.log(`${view}: ${Object.keys(out[`${view} shut`]).length} cards`);
    await context.close();
  }
  writeFileSync(MEDIA_HTML, JSON.stringify(out, null, 1));
  if (AGAINST !== null) compare(JSON.parse(readFileSync(AGAINST, 'utf8')), out);
}

function compare(before, after) {
  let cards = 0;
  const differ = [];
  for (const state of new Set([...Object.keys(before), ...Object.keys(after)])) {
    for (const id of new Set([...Object.keys(before[state] ?? {}), ...Object.keys(after[state] ?? {})])) {
      cards += 1;
      const was = before[state]?.[id] ?? '';
      const is = after[state]?.[id] ?? '';
      if (was === is) continue;
      let at = 0;
      while (was[at] === is[at]) at += 1;
      differ.push(`${state} ${id}\n  was: ${was.slice(Math.max(0, at - 80), at + 120)}\n  is:  ${is.slice(Math.max(0, at - 80), at + 120)}`);
    }
  }
  const opened = Object.entries(after).filter(([state, rows]) => state.endsWith('open') && Object.values(rows).some((html) => html.includes('data-row-more'))).length;
  if (cards < 50 || opened < 4) differ.push(`too little was compared: ${cards} cards, menus open in ${opened} views`);
  console.log(differ.length > 0 ? `FAILED: MEDIA's cards differ (${differ.length} of ${cards})\n${differ.slice(0, 5).join('\n')}` : `ok: MEDIA's cards are the same, letter for letter (${cards} compared, menus shut and open)`);
  process.exitCode = differ.length > 0 ? 1 : 0;
}

const PARTS = {
  async station(browser) {
    // The reader keeps MEDIA in its one-line view: the station's cards are the uniform card all the same.
    const { context, page } = await open(browser, { view: 'dense' });
    await station(page);
    const seen = await page.evaluate((near) => {
      const heads = [...document.querySelectorAll(`${near} h3`)].filter((h) => /ITEMS|EDGE PICKS|SAME MIX/.test(h.textContent));
      const lists = [...document.querySelectorAll(`${near} ul.media-grid`)];
      const rows = lists.flatMap((list) => [...list.children]);
      return { heads: heads.length, lists: lists.length, rows: rows.length, cards: rows.filter((row) => row.matches('li.media-card[data-view="grid"]') && row.querySelector('[data-card-thumb]') && row.querySelector('[data-card-title]') && row.querySelector('[data-card-words]') && row.querySelector('[data-card-dots]')).length, map: [...document.querySelectorAll('[aria-label="Show words as"] button')].map((key) => key.textContent) };
    }, NEAR);
    await step('station: every item is the uniform card, though MEDIA is kept in its one-line view', () => {
      assert.ok(seen.rows >= 8, `${seen.rows} rows`);
      assert.equal(seen.cards, seen.rows, JSON.stringify(seen));
      assert.equal(seen.lists, seen.heads, JSON.stringify(seen));
    });
    await step('station: its own MAP / LIST choice is still there', () => assert.deepEqual(seen.map, ['[ MAP ]', 'LIST']));
    await step('station: the source is on every card', async () => assert.match(await cardOf(page, 'A PICTURE THAT BREAKS').innerText(), /YOUTUBE/));
    await context.close();
    // SAME MIX leaves out the first dozen, so it needs more than a dozen that share two words.
    const mix = await open(browser, { items: Array.from({ length: 30 }, (_, n) => video(n + 10, { words: words('dub', 'bass', 'reggae') })) });
    await station(mix.page, 'must=dub&must=bass&view=list');
    await step('station: SAME MIX says what differs on its card', async () => {
      const notes = await mix.page.locator(`${NEAR} [data-card-note]`).allInnerTexts();
      assert.ok(notes.length > 0 && notes.every((note) => /INSTEAD OF|ADDS|WITHOUT/.test(note)), JSON.stringify(notes));
    });
    await mix.context.close();
  },

  async keys(browser) {
    const { context, page } = await open(browser);
    const at = () => new URL(page.url()).searchParams.get('item');
    await station(page);
    await step('keys: the title is named "Go to ..." and opens the item in the station', async () => {
      await page.getByRole('button', { name: 'Go to A PICTURE THAT BREAKS', exact: true }).click();
      await page.waitForURL(/item=/, { timeout: 10_000 });
      assert.equal(at(), AWKWARD[1].id);
      assert.match(await page.locator('section[aria-labelledby="ts-input"]').innerText(), /A PICTURE THAT BREAKS/);
    });
    await station(page);
    await step('keys: a press on the picture goes there too', async () => {
      await cardOf(page, 'NO PICTURE AT ALL').locator('[data-thumb-play]').click();
      await page.waitForURL(/item=/, { timeout: 10_000 });
      assert.equal(at(), AWKWARD[2].id);
    });
    await station(page);
    await step('keys: by keyboard, Tab goes from the title to its dots, and Enter on the title goes there', async () => {
      const title = page.getByRole('button', { name: 'Go to NO PICTURE AT ALL', exact: true });
      await title.focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'More for "NO PICTURE AT ALL"');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Enter');
      await page.waitForURL(/item=/, { timeout: 10_000 });
      assert.equal(at(), AWKWARD[2].id);
    });
    await station(page);
    const seenCard = cardOf(page, 'ONLY SEEN IN A SEARCH');
    await step('keys: an item only seen has FIND IN MEDIA on its picture, and a saved one has not', async () => {
      await page.mouse.move(0, 0);
      const find = seenCard.locator('[data-card-thumb] a');
      assert.equal(await find.getAttribute('aria-label'), 'Find "ONLY SEEN IN A SEARCH" in MEDIA');
      assert.equal(await find.getAttribute('href'), '/media?q=ONLY%20SEEN%20IN%20A%20SEARCH');
      // With the pointer nowhere near: it is the main thing to do with such an item.
      assert.equal(await find.evaluate((node) => getComputedStyle(node).opacity), '1');
      assert.ok((await find.boundingBox()).height >= 43.5);
      assert.equal(await cardOf(page, 'A PICTURE THAT BREAKS').locator('[data-card-thumb] a').count(), 0);
    });
    const names = (card) => card.locator('[data-row-more] :is(a, button)').evaluateAll((keys) => keys.map((key) => key.getAttribute('aria-label')));
    await step('keys: the dots hold GO TO, OPEN, SEE and the text size', async () => {
      const card = cardOf(page, 'A PICTURE THAT BREAKS');
      await card.locator('[data-card-dots]').click();
      assert.deepEqual(await names(card), ['Go to A PICTURE THAT BREAKS', 'Open "A PICTURE THAT BREAKS" on YOUTUBE (new tab)', `See ${AWKWARD[1].url} in BROWSER`, 'Text size S', 'Text size M', 'Text size L', 'Text size XL']);
      const out = card.locator('[data-row-more] a[target="_blank"]');
      assert.equal(await out.getAttribute('href'), AWKWARD[1].url);
      assert.match(await out.getAttribute('rel'), /noopener noreferrer nofollow/);
    });
    await step('keys: ... and on an item only seen, FIND IN MEDIA, with no OPEN or SEE', async () => {
      await seenCard.locator('[data-card-dots]').click();
      assert.deepEqual(await names(seenCard), ['Go to ONLY SEEN IN A SEARCH', 'Find "ONLY SEEN IN A SEARCH" in MEDIA', 'Text size S', 'Text size M', 'Text size L', 'Text size XL']);
    });
    await step('keys: a text size picked on a card grows the page, its own card included, and is kept', async () => {
      const card = cardOf(page, 'A PICTURE THAT BREAKS');
      const px = () => card.locator('[data-card-title]').evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
      const before = await px();
      await card.getByRole('button', { name: 'Text size L', exact: true }).click();
      assert.ok((await px()) > before, `${before} -> ${await px()}`);
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tag-station-text-size')), 'L');
      assert.equal(await card.getByRole('button', { name: 'Text size L', exact: true }).getAttribute('aria-pressed'), 'true');
    });
    await step('keys: Esc shuts the dots and gives them the focus back', async () => {
      const card = cardOf(page, 'A PICTURE THAT BREAKS');
      await card.getByRole('button', { name: 'Text size M', exact: true }).focus();
      await page.keyboard.press('Escape');
      assert.equal(await card.locator('[data-row-more]').count(), 0);
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'More for "A PICTURE THAT BREAKS"');
    });
    await step('keys: none of MEDIA\'s keys that do nothing here (queue, play) is drawn', async () => assert.equal(await page.locator(`${NEAR} li.media-card`).getByRole('button', { name: /^(Queue|Play|Add .* to)/ }).count(), 0));
    await step('keys: every key on a card is 44 px or more to press', async () => {
      const small = await page.$$eval(`${NEAR} li.media-card :is([data-card-dots], [data-card-press])`, (keys) => keys.map((key) => key.getBoundingClientRect()).filter((r) => r.height < 43.5 || r.width < 43.5).map((r) => `${Math.round(r.width)}x${Math.round(r.height)}`));
      assert.deepEqual(small, []);
    });
    await context.close();
    // Where there is nothing to hover with.
    const touch = await open(browser, { width: 390, height: 844, touch: true });
    await station(touch.page);
    await step('keys: on a touch screen FIND IN MEDIA still stands on the picture, and a tap follows it', async () => {
      assert.equal(await touch.page.evaluate(() => window.matchMedia('(hover: none)').matches), true);
      const find = cardOf(touch.page, 'ONLY SEEN IN A SEARCH').locator('[data-card-thumb] a');
      await find.scrollIntoViewIfNeeded();
      assert.equal(await find.isVisible(), true);
      assert.equal(await find.evaluate((node) => getComputedStyle(node).opacity), '1');
      await find.tap();
      await touch.page.waitForURL(/\/media\?q=ONLY/, { timeout: 30_000 });
    });
    await touch.context.close();
  },

  /** To the player bar (BarDrop.tsx): by a drag and by the B key, for an item with something to play and for one with nothing. */
  async bar(browser) {
    const playable = 'A TAPE THE MUSIC BAR PLAYS';
    const nothing = 'WORDS ONLY, NOTHING TO PLAY';
    const film = 'A FILM FOR THE STREAM BAR';
    const at = (id, more) => video(1, { id: `internet_archive:${id}`, platform: 'internet_archive', externalId: id, url: `https://archive.org/details/${id}`, canonicalUrl: `https://archive.org/details/${id}`, thumbnailUrl: undefined, ...more });
    const { context, page } = await open(browser, { items: [at('same-card-tape', { kind: 'audio', title: playable }), at('same-card-words', { kind: 'text', title: nothing }), video(5, { title: film })] });
    let asked = 0;
    await context.route('**/api/web/audio/internet_archive/same-card-tape', (route) => {
      asked += 1;
      return route.fulfill({ status: 404, json: {} });
    });
    await station(page);
    await page.waitForSelector('[data-bar-drop="music"]', { timeout: 60_000 });
    const prompt = page.locator('[data-bar-prompt]');
    const read = () => prompt.evaluate((box) => ({ title: box.querySelector('[data-bar-prompt-title]').textContent, keys: [...box.querySelectorAll('[data-bar-prompt-key]')].map((key) => key.getAttribute('data-bar-prompt-key')), cannot: box.querySelector('[data-bar-prompt-cannot]')?.textContent ?? null }));
    const shut = async () => {
      if (await prompt.count()) await prompt.locator('[data-bar-prompt-key="cancel"]').click();
    };
    // While a card is carried the foot is two halves, the music bar and the stream bar: aimed at once it is carried.
    const drag = async (title, bar) => {
      const picture = cardOf(page, title).locator('[data-card-thumb]');
      await picture.evaluate((node) => node.scrollIntoView({ block: 'center' }));
      const from = await picture.boundingBox();
      const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 40, y + 40, { steps: 4 });
      const to = await page.locator(`[data-bar-drop="${bar}"]`).first().boundingBox();
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
      await page.mouse.up();
    };
    const byKey = async (title) => {
      await cardOf(page, title).locator('[data-card-dots]').focus();
      await page.keyboard.press('b');
    };
    const NAMES = { music: 'PERSONAL BAR', stream: 'ROOM BAR' };
    const asks = async (send, title, bar) => {
      await shut();
      const before = page.url();
      await send(title, bar);
      await prompt.waitFor({ timeout: 5000 });
      assert.equal(page.url(), before, 'the station stays where it was');
      const said = await read();
      assert.equal(said.title, `${NAMES[bar]}: ${title}`);
      return said;
    };
    // A drag goes to either half; B goes to the bar on the page, here the music bar.
    for (const [way, send, bars] of [['dragged', drag, ['music', 'stream']], ['by the B key', byKey, ['music']]]) {
      await step(`bar: a sound, ${way} to the music bar: QUEUE or PLAY NOW, and PLAY NOW asks for its files`, async () => {
        const said = await asks(send, playable, 'music');
        assert.deepEqual(said.keys, ['queue', 'play-now', 'cancel']);
        assert.equal(said.cannot, null);
        if (way !== 'dragged') return;
        await prompt.locator('[data-bar-prompt-key="play-now"]').click();
        for (let i = 0; i < 50 && asked === 0; i += 1) await sleep(200);
        assert.ok(asked > 0, 'the card\'s own play was called');
      });
      if (bars.includes('stream')) {
        await step(`bar: a video, ${way} to the stream bar: it can be queued or played`, async () => {
          const said = await asks(send, film, 'stream');
          assert.ok(said.keys.includes('play-now'), JSON.stringify(said));
          assert.equal(said.cannot, null);
        });
      }
      for (const [title, what, bar] of [[film, 'a video', 'music'], ...bars.map((bar) => [nothing, 'an item with nothing to play', bar])]) {
        await step(`bar: ${what}, ${way} to the ${bar} bar: it says so in words, with only OK`, async () => {
          const said = await asks(send, title, bar);
          assert.match(said.cannot, bar === 'music' ? /THE PERSONAL BAR CANNOT PLAY THIS/ : /THE ROOM BAR TAKES WHAT YOUR ROOM CAN PLAY/);
          assert.deepEqual(said.keys, ['cancel']);
        });
      }
      await shut();
    }
    await context.close();
  },

  async shapes(browser) {
    const { context, page } = await open(browser, { pictureDelay: 4000 });
    await page.goto(`${BASE}/discover?tag=dub&view=list`, { waitUntil: 'domcontentloaded' });
    await page.locator(`${NEAR} li.media-card`).first().waitFor({ timeout: 180_000 });
    await page.waitForFunction(() => !document.body.innerText.includes('LOOKING...'));
    const boxes = () => page.$$eval(`${NEAR} li.media-card`, (cards) => cards.map((card) => { const r = card.getBoundingClientRect(); return [Math.round(r.top + window.scrollY), Math.round(r.height), Math.round(r.width)].join(' '); }));
    await page.locator('#ts-near').evaluate((node) => node.scrollIntoView({ block: 'start' }));
    await sleep(700);
    const loading = await page.locator(`${NEAR} [data-media-state="loading"]`).count();
    const before = await boxes();
    await page.waitForFunction((near) => { const card = [...document.querySelectorAll(`${near} li.media-card`)].find((one) => one.textContent.includes('A PICTURE THAT BREAKS')); return card?.querySelector('[data-media-state="failed"]') != null; }, NEAR, { timeout: 30_000 });
    await sleep(1500);
    const after = await boxes();
    await step(`shapes: nothing moves as the pictures land (${loading} on their way, one breaks)`, () => {
      assert.ok(loading > 0, 'pictures were still on their way when it was first measured');
      assert.deepEqual(after, before);
    });
    await step('shapes: no picture says NO PICTURE; a broken one says it failed', async () => {
      assert.equal(await cardOf(page, 'NO PICTURE AT ALL').locator('[data-media-state="missing"]').count(), 1);
      assert.equal(await cardOf(page, 'A PICTURE THAT BREAKS').locator('[data-media-state="failed"]').count(), 1);
    });
    await step('shapes: a long title is cut at two lines, nothing leaves its card, and the cards of a list are one height', async () => {
      const found = await page.evaluate((near) => {
        const cards = [...document.querySelectorAll(`${near} li.media-card`)];
        const out = [];
        for (const card of cards) {
          const box = card.getBoundingClientRect();
          for (const node of card.querySelectorAll('*')) if (node.getClientRects().length > 0 && node.getBoundingClientRect().right > box.right + 1 && getComputedStyle(node.parentElement).overflow === 'visible' && node.closest('[data-card-words], [data-card-title]') === null) out.push(`${node.tagName} ${node.textContent.slice(0, 20)}`);
        }
        const title = cards.find((card) => card.textContent.includes('A very long title')).querySelector('[data-card-title]');
        const lists = [...document.querySelectorAll(`${near} ul.media-grid`)].map((list) => new Set([...list.children].map((card) => Math.round(card.getBoundingClientRect().height))).size);
        return { out, lines: Math.round(title.clientHeight / parseFloat(getComputedStyle(title).lineHeight)), cut: title.scrollHeight > title.clientHeight, lists };
      }, NEAR);
      assert.deepEqual(found.out, []);
      assert.equal(found.lines, 2);
      assert.equal(found.cut, true);
      assert.ok(found.lists.every((heights) => heights === 1), JSON.stringify(found.lists));
    });
    await context.close();

    const one = await open(browser, { items: [AWKWARD[0]] });
    await station(one.page, 'must=dub&view=list');
    await step('shapes: one item is one card, no wider than its share of the page', async () => {
      const cards = one.page.locator(`${NEAR} li.media-card`);
      const count = await cards.filter({ hasText: 'A very long title' }).count();
      assert.equal(count, 1);
      const box = await cards.filter({ hasText: 'A very long title' }).boundingBox();
      assert.ok(box.width <= 440, `${box.width} wide`);
    });
    await one.context.close();
  },

  async many(browser) {
    const { context, page } = await open(browser, { items: Array.from({ length: 300 }, (_, n) => video(n)) });
    await station(page);
    const list = page.locator(`${NEAR} ul.media-grid`).first();
    const more = page.getByRole('button', { name: '[ MORE ITEMS ]' });
    for (let press = 0; press < 40 && (await more.count()) > 0; press += 1) await more.click();
    await step('many: hundreds of items all draw as cards', async () => assert.ok((await list.locator('> li.media-card').count()) >= 300, `${await list.locator('> li.media-card').count()}`));
    await step('many: with hundreds drawn, opening a card\'s dots answers within half a second', async () => {
      const took = await page.evaluate(async (near) => {
        const dots = [...document.querySelectorAll(`${near} [data-card-dots]`)].at(150);
        const start = performance.now();
        dots.click();
        await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
        return document.querySelector(`${near} [data-row-more]`) === null ? Infinity : performance.now() - start;
      }, NEAR);
      assert.ok(took < 500, `${Math.round(took)} ms`);
    });
    await context.close();
  },

  async narrow(browser) {
    for (const width of [900, 390]) {
      for (const size of ['M', 'XL']) {
        const { context, page } = await open(browser, { width, size });
        await station(page);
        const over = await sideways(page);
        const cards = await page.locator(`${NEAR} li.media-card`).count();
        await page.$$eval(`${NEAR} [data-more-keys="shut"]`, (dots) => dots.forEach((dot) => dot.click()));
        await sleep(300);
        const cut = await page.$$eval(`${NEAR} [data-row-more]`, (menus) => menus.flatMap((menu) => [...menu.querySelectorAll('a, button')].filter((key) => key.getBoundingClientRect().height > 60 || key.scrollWidth > key.clientWidth + 1 || key.getBoundingClientRect().right > menu.getBoundingClientRect().right + 1).map((key) => key.textContent)));
        await step(`narrow: ${width} wide, text size ${size}: ${cards} cards, no sideways scroll, no key cut or broken`, async () => {
          assert.ok(cards >= 4);
          assert.ok(over <= 1, `scrolls ${over} px sideways`);
          assert.ok((await sideways(page)) <= 1, 'with the dots open');
          assert.deepEqual(cut, []);
        });
        await context.close();
      }
    }
  },

  async showcase(browser) {
    for (const bookPicture of [true, false]) {
      const { context, page } = await open(browser, { view: 'dense', bookPicture });
      await profile(page);
      const said = bookPicture ? 'with a cover' : 'with no cover';
      const seen = await page.evaluate(() => {
        const slots = [...document.querySelectorAll('[data-showcase-slot]')];
        const book = slots.find((slot) => slot.getAttribute('data-showcase-slot') === 'book');
        const body = book.closest('[data-block-body]') ?? book.closest('[data-profile-block]');
        const thumb = book.querySelector('[data-card-thumb]')?.getBoundingClientRect();
        return { card: book.querySelector('ul.media-grid > li.media-card[data-view="grid"] [data-card-dots]') !== null, thumb: thumb && thumb.width / thumb.height, kinds: slots.map((slot) => slot.getAttribute('data-showcase-slot')), cards: slots.filter((slot) => slot.querySelector('li.media-card') !== null).length, scrolls: body.scrollHeight - body.clientHeight, words: book.innerText };
      });
      await step(`showcase: a book ${said} is the uniform card, though MEDIA is kept in its one-line view`, () => {
        assert.equal(seen.card, true);
        assert.ok(Math.abs(seen.thumb - 16 / 9) < 0.06, `the picture is ${seen.thumb}`);
        assert.match(seen.words, /A MOCK BOOK/);
      });
      await step(`showcase: the card says its kind, BOOK (${said})`, async () => assert.deepEqual(await page.locator('[data-showcase-slot="book"] [data-card-kind]').allInnerTexts(), ['BOOK']));
      await step(`showcase: the file, the song and the post are not (${said})`, () => {
        assert.deepEqual(seen.kinds, ['book', 'file', 'song', 'post']);
        assert.equal(seen.cards, 1);
      });
      await step(`showcase: every tile shows whole in the block (${said})`, () => assert.ok(seen.scrolls <= 1, `scrolls ${seen.scrolls}`));
      const book = page.locator('[data-showcase-slot="book"]');
      const height = async () => (await book.boundingBox()).height;
      const shut = await height();
      await book.locator('[data-card-dots]').click();
      const others = () => page.$$eval('[data-showcase-slot]:not([data-showcase-slot="book"])', (slots) => slots.map((slot) => { const r = slot.getBoundingClientRect(); return [r.x, r.y, r.width].map(Math.round).join(' '); }));
      const beside = await others();
      await step(`showcase: the dots hold MEDIA's own keys, every one in view at once, below the card, moving nothing (${said})`, async () => {
        const menu = book.locator('[data-row-more]');
        const keys = (await menu.innerText()).replace(/\s+/g, ' ');
        for (const key of ['READ', 'WATCH LATER', 'LETTER', 'DOWNLOAD', 'DETAILS', 'EDITIONS']) assert.ok(keys.includes(`${key} ]`), `${key} in ${keys}`);
        const found = await menu.evaluate((box) => ({ all: [...box.querySelectorAll('a, button')].filter((key) => key.getClientRects().length > 0).length, scrolls: box.scrollHeight - box.clientHeight, below: box.getBoundingClientRect().top - box.closest('li.media-card').getBoundingClientRect().bottom }));
        assert.deepEqual(await hiddenKeys(menu), []);
        assert.ok(found.all >= 8, `${found.all} keys`);
        assert.ok(found.scrolls <= 1, `the menu scrolls ${found.scrolls}`);
        assert.ok(found.below >= -1, `the menu starts ${found.below} px from the card's foot`);
        assert.equal(await height(), shut);
        assert.deepEqual(await others(), beside);
      });
      await step(`showcase: a second press of the dots shuts them (${said})`, async () => {
        await book.locator('[data-card-dots]').click();
        assert.equal(await book.locator('[data-row-more]').count(), 0);
      });
      await context.close();
    }
    // As the last pick the menu has no room to its right: it stays inside the SHOWCASE all the same.
    const last = await open(browser, { bookLast: true });
    await profile(last.page);
    await step('showcase: with the book as the last tile, every key is still in view and nothing scrolls sideways', async () => {
      await last.page.locator('[data-showcase]').evaluate((node) => node.scrollIntoView({ block: 'center' }));
      const book = last.page.locator('[data-showcase-slot="book"]');
      await book.locator('[data-card-dots]').click();
      const [menu, wall] = [await book.locator('[data-row-more]').boundingBox(), await last.page.locator('[data-showcase]').boundingBox()];
      assert.ok(menu.x >= wall.x - 1 && menu.x + menu.width <= wall.x + wall.width + 1, `menu ${Math.round(menu.x)}-${Math.round(menu.x + menu.width)}, showcase ${Math.round(wall.x)}-${Math.round(wall.x + wall.width)}`);
      assert.deepEqual(await hiddenKeys(book.locator('[data-row-more]')), []);
      assert.ok((await sideways(last.page)) <= 1);
    });
    await last.context.close();
    const phone = await open(browser, { width: 390, height: 844 });
    await profile(phone.page, `/m/profile/${OWNER.id}`);
    await step('showcase: at 390 wide the book is the card and nothing scrolls sideways', async () => {
      assert.equal(await phone.page.locator('[data-showcase-slot="book"] li.media-card').count(), 1);
      assert.ok((await sideways(phone.page)) <= 1);
    });
    await phone.context.close();
  },
};

(async () => {
  const chrome = process.env.CHROME_PATH;
  const browser = await chromium.launch({ executablePath: chrome && existsSync(chrome) ? chrome : findChrome(), headless: true });
  try {
    if (PICTURES !== null) return await takePictures(browser);
    if (MEDIA_HTML !== null) return await mediaHtml(browser);
    // Each part has pages of its own, so they run side by side; one after another with `--jobs 1`.
    const names = Object.keys(PARTS).filter((name) => ONLY === null || ONLY.includes(name));
    const jobs = Number(opt('--jobs', '3'));
    const run = async () => {
      for (let name = names.shift(); name !== undefined; name = names.shift()) {
        const part = name;
        await PARTS[part](browser).catch((error) => step(`${part}: ran to its end`, () => { throw error; }));
      }
    };
    await Promise.all(Array.from({ length: jobs }, run));
    await step('no request tried to reach the database', () => assert.equal(outside, 0));
  } finally {
    await browser.close();
  }
  console.log(failed.length > 0 ? `FAILED: ${failed.length} failed, ${passed} passed` : `ok: ${passed} passed`);
  process.exitCode = failed.length > 0 ? 1 : 0;
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
