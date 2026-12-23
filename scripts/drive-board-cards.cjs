/*
 * BOARD CARDS (docs/lanes/board-cards/BRIEF.md): the open post shows the thing it is about. Driven in a real browser on a
 * LOCAL mock dev server only; the live hosts are blocked and the run fails if anything asked them.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-board-cards.cjs
 *   node scripts/drive-board-cards.cjs --base http://localhost:<port>
 *   ... --shots before|after [--real] [--out docs/lanes/board-cards]     only takes the pictures for Luke
 *
 * Every picture and every book's details are answered here (a flat test tile, never artwork), unless --real, which lets the
 * site ask Open Library and the picture hosts itself.
 *
 * What it holds: each kind opens with its card and its key goes where it says; a closed page of 20 rows asks for no book and
 * reads no document; a document, a recommendation and a reader's own file that aren't this reader's show nothing of
 * themselves; signing out takes away what the account could see; an answer that comes late, or fails, moves nothing under it;
 * no sideways scroll at 1440, in the narrow FORUM window or at 390.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const sharp = require('sharp');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3370');
const SHOTS = opt('--shots', null);
const REAL = args.includes('--real');
const OUT = opt('--out', join('docs', 'lanes', 'board-cards'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const ME = 'drive-me';
const OTHER = 'drive-other';
const SECRET = 'THE-SECRET-LINE-NOBODY-ELSE-MAY-READ';
const MINE = 'MY-OWN-PRIVATE-LINE';
const VIDEO = 'youtube:H5TGt-susIY';
const FILLER = 12;

const reply = (threadId, k, body) => ({ id: `${threadId}-r${k}`, threadId, body, author: { id: OTHER, displayName: 'MARMALADE' }, createdAt: '2026-12-20T10:00:00.000Z', tags: [] });
const HIGHLIGHT = '"There are such beings as vampires; some of us have evidence that they exist."\n\nThis is where it **stops** being a travel diary. #dracula\n\nREAD IT THERE: /read/books:OL85892W?at=epubcfi(/6/14!/4/2/10,/1:0,/1:45)';
const NEAR_MISS = '"There are such beings as vampires"\n\nREAD IT THERE: https://example.org/read/books:OL85892W';

/** The board: one thread of each kind, the ones that aren't this reader's, and ordinary posts to make a full page. */
function seed() {
  const now = Date.now();
  const thread = (id, minutes, anchor, extra = {}) => ({
    id, title: extra.title ?? `COMMENTS ON ${anchor.label}`, body: '', author: { id: OTHER, displayName: 'MARMALADE' },
    createdAt: new Date(now - minutes * 60000).toISOString(), anchor, tags: [], comments: [reply(id, 1, 'What did you think of it?')], origin: 'user', ...extra,
  });
  const book = (ref, label) => ({ kind: 'board', id: `book:${OTHER}:${ref}`, label });
  const doc = (id, title, href) => ({ kind: 'doc', id, label: `DOC // ${title}`, href });
  const threads = [
    thread('book', 1, book('books:OL85892W', 'Dracula'), { title: 'MARMALADE READING DRACULA', comments: [reply('book', 1, HIGHLIGHT), reply('book', 2, NEAR_MISS)] }),
    thread('own', 2, book(`own:${'a'.repeat(64)}`, 'A Diary'), { title: 'MARMALADE READING A DIARY' }),
    thread('doc', 3, doc('doc-open', 'HOW THE GRID WAS DRAWN', '/docs/doc-open')),
    thread('lore', 4, doc('doc-lore', 'THE GLASS CORRIDOR', '/lore/the-glass-corridor')),
    thread('private', 5, doc('doc-private', 'PLANS', '/docs/doc-private')),
    thread('mine', 6, doc('doc-mine', 'MY NOTES', '/docs/doc-mine')),
    thread('media', 7, { kind: 'web', id: VIDEO, label: 'MOCK ITEM 19: a fake title over a real YouTube video', href: '/media' }),
    thread('gone', 8, { kind: 'web', id: 'youtube:gonegonegon', label: 'A VIDEO THAT LEFT', href: '/media' }),
    thread('rec-none', 9, { kind: 'board', id: 'recommendation:not-this-readers', label: 'RECOMMENDATION' }, { title: 'FOR SOMEBODY ELSE' }),
    ...Array.from({ length: FILLER }, (_u, i) => thread(`p${i}`, 20 + i, { kind: 'asset', id: `sheet-${i}`, label: `SHEET ${i}`, href: '/concepts' })),
    // The FORUM window's list is the feed, where a thread stands only with words of its own.
    thread('wide-book', 40, book('books:OL85892W', 'Dracula'), { title: 'A book, in the narrow window', body: 'Words.' }),
    thread('wide-media', 41, { kind: 'web', id: VIDEO, label: 'MOCK ITEM 19: a fake title over a real YouTube video', href: '/media' }, { title: 'A video, in the narrow window', body: 'Words.' }),
  ];
  const at = '2026-12-19T09:00:00.000Z';
  const written = (id, title, access, ownerId, bodyText, slug = null) => ({
    id, slug, title, summary: '', access, folderId: slug === null ? null : '00000000-0000-4000-8000-00000000d0c1', ownerId, ownerLabel: 'MARMALADE',
    createdAt: at, createdByLabel: 'MARMALADE', updatedAt: at, updatedByLabel: 'MARMALADE', state: '', bodyText, boardThreadId: null,
  });
  const docs = {
    version: 1, shares: [], comments: [], versions: [],
    folders: [{ id: '00000000-0000-4000-8000-00000000d0c1', name: 'LORE', parentId: null, kind: 'shared', ownerId: null, ownerLabel: 'debaser.site', defaultAccess: 'public', createdAt: at }],
    docs: [
      written('doc-open', 'HOW THE GRID WAS DRAWN', 'public', OTHER, 'Nine blocks and a substation. I started from the substation, because it is the one building the comic never shows from outside, and worked outwards until the streets stopped making sense.'),
      written('doc-lore', 'THE GLASS CORRIDOR', 'public', null, 'The corridor is glass on one side and poured concrete on the other, and it runs the length of the building without a single door in it. Everything that happens in the first act happens on the other side of that glass.', 'the-glass-corridor'),
      written('doc-private', 'PLANS', 'private', OTHER, SECRET),
      written('doc-mine', 'MY NOTES', 'private', ME, MINE),
    ],
  };
  const user = { id: ME, email: 'drive-me@debaser.site', displayName: 'DRIVER', createdAt: at, salt: '', secretHash: '', hidden: true };
  return {
    forum: { version: 2, threads, pins: [] },
    docs,
    auth: { users: [user], sessionUserId: ME, bannedIds: [] },
    profile: { version: 1, profiles: { [ME]: { userId: ME, displayName: 'DRIVER', bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true } } },
  };
}

const row = (id, title, platform, kind, thumbnailUrl) => ({ id: `${platform}:${id}`, platform, externalId: id, kind, url: `https://youtu.be/${id}`, canonicalUrl: `https://youtu.be/${id}`, title, thumbnailUrl, publishedAt: '2026-10-30T20:22:59.000Z', fetchedAt: '2026-10-31T12:00:00.000Z' });
const FOUND = [
  row('H5TGt-susIY', 'A night train film', 'youtube', 'video', 'https://i.ytimg.com/vi/H5TGt-susIY/hqdefault.jpg'),
  row('YsKxkP_kGbE', 'Concrete, explained slowly', 'youtube', 'video', 'https://i.ytimg.com/vi/YsKxkP_kGbE/hqdefault.jpg'),
  ...['One more for the road', 'Corridors of the world', 'Substations at dusk', 'The last block', 'Glass'].map((title, i) => row(`aaaaaaaaaa${i}`, title, 'youtube', 'video')),
];
const DRACULA = { ...row('OL85892W', 'Dracula', 'books', 'text', 'https://covers.openlibrary.org/b/id/12216503-M.jpg'), url: 'https://openlibrary.org/works/OL85892W', creator: 'Bram Stoker' };

/** A browser with the mock board in it. `book` answers for the book's details: how long it waits, and with what. */
async function open(browser, { width = 1440, height = 900, theme = null, signedIn = true, book = { wait: 0, status: 200 }, phone = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  const seen = { live: 0, books: 0, pictures: 0 };
  await context.route(/supabase\.(co|in)\/|debaser-site\.vercel\.app|api\.debaser\.site/, (route) => ((seen.live += 1), route.abort()));
  if (!REAL) {
    const tile = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#7a7f9a' } }).png().toBuffer();
    const [tall, wide] = await Promise.all([tile(180, 280), tile(480, 270)]);
    await context.route(/covers\.openlibrary\.org/, (route) => ((seen.pictures += 1), route.fulfill({ contentType: 'image/png', body: tall })));
    await context.route(/i\.ytimg\.com|archive\.org\/services/, (route) => ((seen.pictures += 1), route.fulfill({ contentType: 'image/png', body: wide })));
  }
  await context.route(/\/api\/web\/book\/info/, async (route) => {
    seen.books += 1;
    if (REAL) return route.continue();
    if (book.wait) await sleep(book.wait);
    return route.fulfill({ status: book.status, contentType: 'application/json', body: JSON.stringify(book.status === 200 ? { item: DRACULA } : { error: 'x' }) }).catch(() => undefined);
  });
  await context.route(/\/api\/web\/search\?/, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: FOUND, statuses: [], nextCursor: null }) }));
  await context.addInitScript(({ data, theme: id, signedIn: inside }) => {
    // The docs' store is this browser's own: reading a document reads this key, so a closed board that reads one is caught.
    window.docsReads = 0;
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function getItem(key) {
      if (key === 'debaser.docs.mock.v1') window.docsReads += 1;
      return read.call(this, key);
    };
    if (read.call(localStorage, 'cards-seeded') !== null) return;
    localStorage.setItem('cards-seeded', '1');
    localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify(data.forum));
    localStorage.setItem('debaser.docs.mock.v1', JSON.stringify(data.docs));
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...data.auth, sessionUserId: inside ? data.auth.sessionUserId : null }));
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify(data.profile));
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.desk.auto.v1', '0');
    if (id !== null) localStorage.setItem('debaser.site.theme.v3', id);
  }, { data: seed(), theme, signedIn });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
  return { context, page, seen };
}

/** The ACTIVITY tab, where the threads of things stand, at twenty rows a page. */
async function board(page) {
  await page.goto(`${BASE}/forum?view=activity`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('#forum-thread-list article').first().waitFor({ timeout: 45000 });
  await sleep(1200);
  await page.locator('#forum-per-page').selectOption('20');
  await page.locator('#thread-book').waitFor({ timeout: 30000 });
  await sleep(1200);
}
const post = (page, id) => page.locator(`#thread-${id}`);
const card = (page, id) => post(page, id).locator('[data-thread-thing]');
async function toggle(page, id) {
  await post(page, id).locator('summary').first().click({ position: { x: 12, y: 10 } });
}
async function settled(page, id, state = 'here') {
  await post(page, id).locator(`[data-thread-thing][data-thing-state="${state}"]`).waitFor().catch(() => undefined);
  return (await card(page, id).count()) === 0 ? '(no card)' : said(page, id);
}
/** The card's words: not the picture box's own label. */
const said = async (page, id) => (await card(page, id).locator('[data-thing-words]').innerText()).replace(/\s+/g, ' ').trim();
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Presses the card's main key and says where it went. */
async function pressed(page, id, wants) {
  await card(page, id).locator('[data-thing-key]').click();
  await page.waitForURL(wants, { timeout: 45000, waitUntil: 'commit' }).catch(() => undefined);
  const url = new URL(page.url());
  return decodeURIComponent(url.pathname + url.search);
}

/** A public recommendation, sent the way a person sends one, so its thread is the site's own. Back on the board in the same page load. */
async function recommend(page, only = null) {
  await page.goto(`${BASE}/recommendations`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('button', { name: 'MAKE A RECOMMENDATION' }).click();
  await page.getByRole('button', { name: '[ SEARCH ]' }).last().click();
  await page.getByLabel('Search MEDIA or paste a link').fill('corridor');
  await page.getByRole('button', { name: '[ FIND ]' }).click();
  for (const item of FOUND) await page.getByRole('button', { name: `Add "${item.title}" to the pre-list` }).click();
  await page.getByRole('button', { name: /BACK TO THE PRE-LIST/ }).click();
  for (const item of FOUND) await page.getByRole('button', { name: `Put "${item.title}" at the end of your queue` }).click();
  await page.getByLabel(/^MESSAGE/).fill('Seven things about concrete');
  await (only === null ? page.getByLabel(/^PUBLIC/) : page.getByRole('checkbox', { name: only })).check();
  await page.getByRole('button', { name: 'SEND', exact: true }).click();
  await page.getByText('SENT.').waitFor();
  await page.keyboard.press('Escape');
  if (only !== null) return null;
  await page.getByRole('link', { name: 'THREAD' }).first().click();
  await page.waitForURL(/\/forum/, { timeout: 45000, waitUntil: 'commit' });
  await page.locator('#forum-thread-list article').first().waitFor({ timeout: 30000 });
  await sleep(1000);
  return page.evaluate(() => JSON.parse(localStorage.getItem('debaser.forum.ugc.v2')).threads.find((thread) => thread.anchor.id.startsWith('recommendation:mock')).id);
}

async function shots(browser) {
  mkdirSync(OUT, { recursive: true });
  await Promise.all([null, 'signal'].map(async (theme) => {
    const { context, page } = await open(browser, { theme });
    const rec = await recommend(page);
    const take = async (list) => { for (const [name, id] of list) {
      if (!(await post(page, id).locator('details').first().evaluate((node) => node.open))) await toggle(page, id);
      if (SHOTS === 'after') await settled(page, id, name === 'private-doc' ? 'gone' : 'here');
      await sleep(REAL ? 3500 : 700);
      await page.mouse.move(2, 2);
      await post(page, id).screenshot({ path: join(OUT, `${SHOTS}-${name}-${theme ?? 'default'}.png`) });
      await toggle(page, id);
    } };
    await take([['recommendation', rec]]);
    await board(page);
    await take([['book', 'book'], ['doc', 'doc'], ['lore', 'lore'], ['media', 'media'], ['private-doc', 'private']]);
    await post(page, 'book').scrollIntoViewIfNeeded();
    await sleep(300);
    await page.screenshot({ path: join(OUT, `${SHOTS}-board-closed-${theme ?? 'default'}.png`) });
    await context.close();
  }));
}

async function closedBoard(browser) {
  console.log('1. A closed board asks for nothing');
  const { context, page, seen } = await open(browser);
  await board(page);
  await sleep(1500);
  const rows = await page.locator('#forum-thread-list article').count();
  const read = await page.evaluate(() => window.docsReads);
  check(rows >= 20, 'a full page of closed rows', String(rows));
  check(seen.books === 0, "no book's details asked for", String(seen.books));
  check(read === 0, 'no document read', String(read));
  check((await page.locator('[data-thread-thing]').count()) === 0, 'no card drawn in a closed row');
  const chips = await page.locator('[data-thing-chip]').evaluateAll((nodes) => nodes.map((node) => `${node.closest('article').id.replace('thread-', '')}:${node.textContent}`));
  check(chips.join(' ') === 'book:BOOK doc:DOC lore:DOC private:DOC mine:DOC media:MEDIA gone:MEDIA rec-none:RECOMMENDED', 'one small word for the kind on each, none on a plain post or an own file', chips.join(' '));
  check((await sideways(page)) <= 0, 'no sideways scroll at 1440');

  console.log('2. An open post asks once, and keeps the answer for the visit');
  await toggle(page, 'book');
  const words = await settled(page, 'book');
  check(/^BOOK Dracula Bram Stoker \[ READ \]$/.test(words), 'BOOK: the title, the author, READ', words);
  check((await card(page, 'book').locator('img').getAttribute('src')) === DRACULA.thumbnailUrl, 'and its cover');
  await toggle(page, 'book');
  await toggle(page, 'book');
  check(/Bram Stoker/.test(await said(page, 'book')) && seen.books === 1, 'opened again: there at once, asked once', String(seen.books));

  console.log('3. A highlight is a quote; a near miss is words');
  const quote = post(page, 'book').locator('#comment-book-r1');
  check((await quote.locator('blockquote').innerText()) === 'There are such beings as vampires; some of us have evidence that they exist.', 'the quote stands apart, without its marks');
  check((await quote.locator('strong').innerText()) === 'stops' && (await quote.locator('a[href="/forum#tag-dracula"]').count()) === 1, "the reader's words keep their bold and their tag");
  check(!/READ IT THERE:/.test(await quote.innerText()), 'the address is a key, not words');
  const miss = post(page, 'book').locator('#comment-book-r2');
  check((await miss.locator('blockquote').count()) === 0 && (await miss.locator('[data-highlight-key]').count()) === 0 && /READ IT THERE: https:\/\/example\.org/.test(await miss.innerText()), "another site's address stays words");
  const where = await quote.locator('[data-highlight-key]').getAttribute('href');
  check(decodeURIComponent(where) === '/read/books:OL85892W?at=epubcfi(/6/14!/4/2/10,/1:0,/1:45)', 'READ IT THERE goes to the spot', where);
  const went = await pressed(page, 'book', /\/read\//);
  check(went === '/read/books:OL85892W', 'READ opens the book', went);
  await context.close();
  return seen.live;
}

async function kinds(browser) {
  const { context, page, seen } = await open(browser);
  const rec = await recommend(page);
  console.log('4. A recommendation');
  if ((await card(page, rec).count()) === 0) await toggle(page, rec);
  let words = await settled(page, rec);
  check(/^RECOMMENDED A night train film MEDIA Concrete, explained slowly MEDIA One more for the road MEDIA \+ 4 MORE \[ OPEN IT \]$/.test(words), 'the first three by title and kind, + 4 MORE, OPEN IT', words);
  check((await card(page, rec).locator('img').getAttribute('src')) === FOUND[0].thumbnailUrl, 'and the first picture in it');
  let went = await pressed(page, rec, /\/recommendations/);
  check(went === '/recommendations?open=mock-rec-1', 'OPEN IT goes to it', went);

  console.log("5. What isn't this reader's shows nothing of itself");
  await board(page);
  for (const id of ['private', 'own', 'rec-none', 'gone']) await toggle(page, id);
  words = await settled(page, 'private', 'gone');
  check(words === 'DOC GONE, OR NOT OPEN TO YOU.', 'a private document: one plain line', words);
  check(!(await page.content()).includes(SECRET), 'its line is nowhere in the page');
  check((await card(page, 'own').count()) === 0, "a reader's own file: no card, today's strip");
  words = await settled(page, 'rec-none', 'gone');
  check(words === 'RECOMMENDED GONE, OR NOT OPEN TO YOU.', 'a recommendation sent to somebody else: the same line', words);
  words = await settled(page, 'gone', 'gone');
  check(/^MEDIA A VIDEO THAT LEFT ITEM GONE: NO LONGER IN MEDIA$/.test(words), 'a MEDIA item that left: its name and one line, no key', words);

  console.log('6. A document, a lore page, a MEDIA item');
  await toggle(page, 'mine');
  words = await settled(page, 'mine');
  check(words.includes(MINE), "the reader's own private document is theirs to see", words);
  await toggle(page, 'media');
  words = await settled(page, 'media');
  check(/^MEDIA MOCK ITEM 19: .* YOUTUBE · VIDEO .*\[ OPEN \] \[ OPEN ↗ \]/.test(words), 'MEDIA: source, kind, its page and the way out', words);
  check((await post(page, 'media').getByText('[ OPEN ↗ ]').count()) === 1, 'the way out is said once');
  went = await pressed(page, 'media', /\/media/);
  check(went.startsWith('/media?q=MOCK ITEM 19'), 'OPEN finds it on MEDIA', went);
  await board(page);
  await toggle(page, 'lore');
  words = await settled(page, 'lore');
  check(/^LORE THE GLASS CORRIDOR The corridor is glass .* \[ OPEN \]$/.test(words), 'LORE: its first lines and OPEN', words);
  went = await pressed(page, 'lore', /\/lore\//);
  check(went === '/lore/the-glass-corridor', 'OPEN goes to the lore page', went);
  await board(page);
  await toggle(page, 'doc');
  words = await settled(page, 'doc');
  check(/^DOC HOW THE GRID WAS DRAWN Nine blocks .* \[ OPEN \]$/.test(words), 'DOC: its first lines and OPEN', words);
  went = await pressed(page, 'doc', /\/docs\//);
  check(went === '/docs/doc-open', 'OPEN goes to the document', went);
  await context.close();
  return seen.live;
}

async function visitor(browser) {
  console.log('7. Signed out');
  const { context, page, seen } = await open(browser, { signedIn: false });
  await board(page);
  await toggle(page, 'mine');
  const words = await settled(page, 'mine', 'gone');
  check(words === 'DOC GONE, OR NOT OPEN TO YOU.' && !(await page.content()).includes(MINE), "a visitor sees nothing of somebody's private document", words);
  await toggle(page, 'doc');
  check(/Nine blocks/.test(await settled(page, 'doc')), 'and a public one as anybody does');
  await context.close();
  return seen.live;
}

/** Read while signed in, then signed out in the same page: what was kept for the visit was the account's, not the browser's. */
async function signout(browser) {
  console.log('8. Signing out');
  const { context, page, seen } = await open(browser);
  await board(page);
  await toggle(page, 'mine');
  check((await settled(page, 'mine')).includes(MINE), 'read while signed in');
  await page.locator('[data-dock-key="account"]').click();
  await page.locator('[data-account-window-sign-out]').click();
  await page.locator('[data-account-window-who="guest"]').waitFor();
  const words = await settled(page, 'mine', 'gone');
  check(words === 'DOC GONE, OR NOT OPEN TO YOU.' && !(await page.content()).includes(MINE), 'signed out with the post still open: nothing of it is left', words);
  await context.close();
  return seen.live;
}

/** Taken back while the page is open: what could be read a moment ago is not said again when the post is opened again. */
async function takenBack(browser) {
  console.log('8b. A document taken back');
  const { context, page, seen } = await open(browser);
  // The mock store reads the browser's storage once and then answers from memory: what it holds is caught as it is read.
  await page.addInitScript(() => {
    const parse = JSON.parse;
    JSON.parse = function (...given) {
      const made = parse.apply(this, given);
      if (Array.isArray(made?.docs) && Array.isArray(made?.folders)) window.docsHeld = made;
      return made;
    };
  });
  await board(page);
  await toggle(page, 'doc');
  check(/Nine blocks/.test(await settled(page, 'doc')), 'read while it is public');
  await toggle(page, 'doc');
  await card(page, 'doc').waitFor({ state: 'detached' });
  await page.evaluate(() => { window.docsHeld.docs.find((doc) => doc.id === 'doc-open').access = 'private'; });
  await toggle(page, 'doc');
  const words = await settled(page, 'doc', 'gone');
  check(words === 'DOC GONE, OR NOT OPEN TO YOU.', 'made private by its owner: opened again, nothing of it', words);
  await context.close();
  return seen.live;
}

/** A recommendation sent to one person, on a thread made by hand: its sender may read it, and nobody once signed out. */
async function privateRecommendation(browser) {
  console.log("8c. A recommendation for one person");
  const { context, page, seen } = await open(browser);
  // Somebody to send it to, and the thread the site itself never makes for a private one.
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.evaluate((other) => {
    const change = (key, how) => { const store = JSON.parse(localStorage.getItem(key)); how(store); localStorage.setItem(key, JSON.stringify(store)); };
    change('debaser.auth.mock.v1', (store) => store.users.push({ ...store.users[0], id: other, email: 'drive-other@debaser.site', displayName: 'MARMALADE', hidden: false }));
    change('debaser.forum.ugc.v2', (store) => store.threads.unshift({ ...store.threads.find((thread) => thread.id === 'rec-none'), id: 'rec-sent', title: 'FOR ONE PERSON', anchor: { kind: 'board', id: 'recommendation:mock-rec-1', label: 'RECOMMENDATION' } }));
  }, OTHER);
  await recommend(page, 'MARMALADE');
  // In the same page load: the mock keeps what was sent only that long.
  await page.evaluate(() => window.next.router.push('/forum?view=activity'));
  await page.locator('#forum-thread-list article').first().waitFor({ timeout: 45000 });
  await page.locator('#forum-per-page').selectOption('20');
  await page.locator('#thread-rec-sent').waitFor();
  await sleep(1000);
  await toggle(page, 'rec-sent');
  check(/A night train film/.test(await settled(page, 'rec-sent')), 'its sender sees what is in it', await said(page, 'rec-sent'));
  await page.locator('[data-dock-key="account"]').click();
  await page.locator('[data-account-window-sign-out]').click();
  await page.locator('[data-account-window-who="guest"]').waitFor();
  const words = await settled(page, 'rec-sent', 'gone');
  check(words === 'RECOMMENDED GONE, OR NOT OPEN TO YOU.', 'signed out: nothing of it', words);
  await context.close();
  return seen.live;
}

async function slow(browser) {
  console.log('9. A slow answer, and a failed one, move nothing');
  let live = 0;
  for (const [status, name, ends] of [[200, 'slow', 'here'], [502, 'failed', 'failed']]) {
    const { context, page, seen } = await open(browser, { book: { wait: 2500, status } });
    await board(page);
    await toggle(page, 'book');
    await card(page, 'book').waitFor();
    const place = () => page.evaluate(() => ['#comment-book-r1', '#thread-own'].map((id) => Math.round(document.querySelector(id).getBoundingClientRect().top + window.scrollY)).join(','));
    await sleep(300);
    const before = await place();
    const waiting = await said(page, 'book');
    check(/READING\.\.\. \[ READ \]/.test(waiting), `${name}: says READING, and READ already works`, waiting);
    const words = await settled(page, 'book', ends);
    check(status === 200 ? /Bram Stoker/.test(words) : /COULD NOT BE READ JUST NOW\. \[ READ \]$/.test(words), `${name}: the answer in its place`, words);
    await sleep(300);
    const after = await place();
    check(before === after, `${name}: the replies and the next row stand where they stood`, `${before} -> ${after}`);
    live += seen.live;
    await context.close();
  }
  return live;
}

async function narrow(browser) {
  console.log('10. The narrow FORUM window, and 390');
  const { context, page, seen } = await open(browser);
  await page.goto(`${BASE}/media?forum=1`, { waitUntil: 'load', timeout: 60000 });
  const shell = page.locator('[data-dock-window="forum"]');
  await shell.waitFor({ timeout: 45000 });
  await sleep(1200);
  const box = await shell.boundingBox();
  await page.mouse.move(box.x + 1, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 300, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  for (const id of ['wide-book', 'wide-media']) {
    await shell.locator(`[data-forum-window-post="${id}"]`).click();
    const inside = page.locator(`#forum-window-thread-${id} [data-thread-thing]`);
    await inside.waitFor().catch(() => undefined);
    await sleep(900);
    const fits = await inside.evaluate((node) => {
      const out = [...node.querySelectorAll('a')].filter((key) => key.getBoundingClientRect().right > node.getBoundingClientRect().right + 1 || key.getBoundingClientRect().bottom > node.getBoundingClientRect().bottom + 1).length;
      return { width: Math.round(node.getBoundingClientRect().width), over: node.scrollWidth - node.clientWidth, out };
    }).catch(() => null);
    check(fits !== null && fits.over <= 0 && fits.out === 0, `${id}: the card and its keys fit the FORUM window`, JSON.stringify(fits));
  }
  check((await sideways(page)) <= 0, 'no sideways scroll with the window open');
  if (opt('--look', null)) await page.screenshot({ path: join(opt('--look'), 'window.png') });
  await context.close();
  const small = await open(browser, { width: 390, height: 844 });
  await board(small.page);
  await toggle(small.page, 'book');
  await settled(small.page, 'book');
  check((await sideways(small.page)) <= 0, 'no sideways scroll at 390', String(await sideways(small.page)));
  if (opt('--look', null)) await small.page.screenshot({ path: join(opt('--look'), '390.png') });
  await small.context.close();
  return seen.live + small.seen.live;
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  try {
    if (SHOTS !== null) return await shots(browser);
    let live = 0;
    const parts = [closedBoard, kinds, visitor, signout, takenBack, privateRecommendation, slow, narrow].filter((part) => opt('--only', null) === null || opt('--only').split(',').includes(part.name));
    for (const part of parts) {
      live += await part(browser).catch((error) => (check(false, `${part.name} ran to its end`, error.message.split('\n')[0]), 0));
    }
    check(live === 0, 'nothing asked the live site', String(live));
    console.log(`\n${passed} passed, ${failed} failed`);
    process.exitCode = failed === 0 ? 0 : 1;
  } finally {
    await browser.close();
  }
})();
