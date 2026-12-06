/*
 * THE MEDIA WINDOW, stage 1: the browsing grid (R1205-10, SPEC-media-window.md; Luke, 2026-12-05: "can we create a new medium
 * sized media tab that will replace it ... the thumbnails and titles can be more prominent without taking over visually, when
 * hovering a video it can follow the design themes of the site and expand a bit and even autoplay", and his answers "All, no
 * switch", "Whole card, YouTube-style", "Load by themselves").
 *
 * On a local mock server (every data source mock), in a real browser:
 *   1. the dock's MEDIA key opens the window at 760 x 620 over the page you were on;
 *   2. a grid of cards, each a 16:9 picture and a title; 3 across at that size, 2 when narrowed, 4 filled on a 1366 screen;
 *   3. a 0.6 s rest grows the whole card (its transform read, nothing at 0.3 s) over its neighbours, and starts ONE muted
 *      preview (the frame's address carries the platform's mute); moving to another card moves both; leaving removes them;
 *   4. UP NEXT and DOWNLOAD on the picture read 0.6 at rest and 1 pointed at; UP NEXT raises the bar's queue count by one;
 *      DOWNLOAD is there signed in, and signed out it asks you to log in (the ACCOUNT window);
 *   5. the one menu key lists DETAILS, OPEN ON THE MEDIA PAGE, OPEN AT THE SOURCE, COPY LINK; Esc shuts it;
 *   6. a press on a card's picture plays it in your room (a video goes on in your room's window: the site's rule since 2026-11-16);
 *   7. the keyboard: `/` to the search box, Esc out of it, arrows between cards, Enter plays, N is UP NEXT, M the menu;
 *   8. more cards load by themselves at the foot, LOAD MORE kept as the fallback;
 *   9. under reduced motion: no grow, no preview;
 *  10. 390 wide: nothing scrolls sideways; and no page errors anywhere;
 *  12. a late source lands while the pointer rests on a card: nothing shown moves (the SPEC's stage 1);
 *  13. stage 2: a press plays the video in your room and the window becomes its WATCHING page (title, PLAYING IN YOUR ROOM,
 *      DETAILS in place, COMMENTS at the source, UP NEXT from your room's queue, RELATED cards that never move, no preview);
 *      BACK and Esc return to the grid with its search, scroll and focus kept;
 *  14. stage 3: one FILTERS key beside SEARCH folds open WHERE FROM, WHAT KIND (with [ ● LIVE ]), SORT and LANGUAGE, moving
 *      nothing above it, every row whole; VIDEO writes type:video and every card is a video; NEWEST FIRST orders by date; the key counts what is on;
 *      in:you offers YOUTUBE and Enter takes it; a misspelling offers DID YOU MEAN; the site's own file comes first; a pasted
 *      address shows that one card, which opens WATCHING; 390 wide with FILTERS open scrolls nothing sideways.
 *  15. the MEDIA page after stage 3 lifted its suggestion list and DID YOU MEAN out into shared pieces: in:you offers
 *      YOUTUBE, the box names the lit row, Esc shuts the list and keeps the words, Enter takes it and searches; DID YOU MEAN puts its words in the box.
 *  16. stage 4: one YOURS key beside FILTERS opens on UP NEXT (your room's queue as cards), then PLAYLISTS (cards with name
 *      and count; a press opens its songs through QUEUE's own playlist list), KEPT (your kept pages), HISTORY (your plays; a
 *      press puts one on again) and YOUR YOUTUBE (the grid's own cards), moving nothing above; Esc and a second press shut it;
 *      FILTERS and YOURS take turns; 390 wide scrolls nothing sideways; signed out UP NEXT and HISTORY still show, and PLAYLISTS,
 *      KEPT and YOUR YOUTUBE say what an account adds, with LOG IN.
 * Frames and files from YouTube, PeerTube, Vimeo, Twitch and the Archive are answered here with a blank page, so the drive
 * never depends on them: what is checked is the address the window asks for.
 *
 *   node Temp/run-media-window-drive.cjs scripts/drive-media-window.cjs   (through heavy-step)
 * The mock stream is one page of about 22 rows: without smaller pages (NEXT_PUBLIC_WEB_MOCK_PAGE=12 on the mock server, which
 * that wrapper of Temp/run-mock-drive.cjs sets) there is no more to load, and step 8 fails.
 *   node scripts/drive-media-window.cjs --base http://localhost:3362 [--shots <folder>] [--only 3,4]
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');
// For heavy-step's lane: www.youtube.com here is data (a link typed into the box, a PLAYER_HOSTS pattern answered by the
// drive's own blank page), never a page the drive opens, so the drive may run away from SERVER.
const LANE_HOSTS_ARE_DATA = ['www.youtube.com'];
void LANE_HOSTS_ARE_DATA;

const args = process.argv.slice(2);
// The mock server's port, said as a number so heavy-step's lane can send this drive to the gaming PC.
const PORT = 3362;
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const ONLY = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',').map(Number)) : null;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIN = '[data-dock-window="media-medium"]';

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

/** A visitor past the first-visit windows. */
function seed() {
  if (window.localStorage.getItem('mw-seeded') !== null) return;
  window.localStorage.setItem('mw-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

function signedIn() {
  const at = new Date().toISOString();
  localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: 'drive-mw-a', email: 'drive-mw-a@debaser.site', displayName: 'DRIVE MW', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-mw-a' }),
  );
}

const PLAYER_HOSTS = /^https:\/\/(www\.youtube-nocookie\.com|www\.youtube\.com|player\.vimeo\.com|player\.twitch\.tv|tilvids\.com|[^/]*peertube[^/]*|archive\.org\/(embed|download))\//;
const pageErrors = [];
const framesAsked = [];
const loadFails = [];
const consoleErrors = [];
let stepNow = 0;
/** The first context's page, which steps 1-7 share. */
let pageNow = null;

async function newContext(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...options });
  await context.addInitScript(seed);
  if (options.signedIn) await context.addInitScript(signedIn);
  await context.route(PLAYER_HOSTS, (route) => {
    // Only a frame's page is answered with the blank page; a script from those hosts (YouTube's iframe_api) is refused, as a
    // browser that can't reach YouTube would see it (the site's player has its fallback for that), never fed HTML.
    if (route.request().resourceType() !== 'document') return route.abort();
    framesAsked.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player</title><body style="background:#123"></body>' });
  });
  return context;
}

async function newPage(context) {
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(`step ${stepNow} ${page.url()} :: ${error.message.split('\n')[0]} @ ${(error.stack ?? '').split('\n').slice(1, 3).join(' ').trim()}`));
  page.on('response', (response) => {
    const type = response.request().resourceType();
    if (response.status() >= 400) loadFails.push(`step ${stepNow} ${response.status()} ${type} ${response.url().slice(0, 160)}`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && !/^Failed to load resource/.test(message.text())) consoleErrors.push(`step ${stepNow} ${message.text().split('\n').slice(0, 3).join(' ').slice(0, 400)}`);
  });
  return page;
}

/** Shuts the PRIVACY first look a signed-in account's first visit shows (other drives' way). */
async function shutFirstLook(page) {
  const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  for (let i = 0; i < 12 && (await privacy.count()) === 0; i += 1) await sleep(250);
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
}

/** The window as it stands: its box, its grid, its cards. */
const windowNow = (page) =>
  page.evaluate((WIN) => {
    const frame = document.querySelector(WIN);
    if (frame === null) return null;
    const box = frame.getBoundingClientRect();
    const cards = [...frame.querySelectorAll('[data-media-card]')];
    const lefts = new Set();
    const firstTop = cards.length > 0 ? Math.round(cards[0].getBoundingClientRect().top) : null;
    for (const card of cards) {
      const b = card.getBoundingClientRect();
      if (Math.abs(Math.round(b.top) - firstTop) <= 2) lefts.add(Math.round(b.left));
    }
    return {
      w: Math.round(box.width),
      h: Math.round(box.height),
      cards: cards.length,
      withPicture: cards.filter((card) => card.querySelector('img') !== null).length,
      withTitle: cards.filter((card) => (card.querySelector('[data-media-card-title]')?.textContent ?? '').trim().length > 0).length,
      across: lefts.size,
      columns: frame.querySelector('[data-media-grid]')?.getAttribute('data-media-grid-columns') ?? null,
      search: frame.querySelector('[data-media-window-search] input')?.getAttribute('placeholder') ?? null,
      more: frame.querySelector('[data-media-window-more]') !== null,
      scroller: (() => {
        const area = frame.querySelector('[data-media-window-scroll]');
        return area === null ? null : { client: area.clientHeight, height: area.scrollHeight };
      })(),
      grown: [...frame.querySelectorAll('[data-media-card-body][data-grown="true"]')].map((body) => body.closest('[data-media-card]').getAttribute('data-media-card')),
      previews: [...document.querySelectorAll('[data-hover-preview]')].map((node) => ({ tag: node.tagName, src: node.getAttribute('src') ?? '', muted: node.tagName === 'VIDEO' ? node.muted : null, card: node.closest('[data-media-card]')?.getAttribute('data-media-card') ?? null })),
      path: location.pathname,
    };
  }, WIN);

async function waitWindow(page, test, what, tries = 80) {
  let now = null;
  for (let i = 0; i < tries; i += 1) {
    now = await windowNow(page);
    if (test(now)) return now;
    await sleep(250);
  }
  check(false, what, JSON.stringify(now)?.slice(0, 400));
  return now;
}

async function openFromDock(page) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 90000 });
  for (let attempt = 0; attempt < 6 && (await windowNow(page)) === null; attempt += 1) {
    await page.click('[data-dock-key][aria-label^="MEDIA"]');
    for (let i = 0; i < 12 && (await windowNow(page)) === null; i += 1) await sleep(250);
  }
  return waitWindow(page, (n) => n !== null && n.cards >= 6, 'the window opens with cards in it');
}

/** A card's centre, its body's transform and box, by the card's id. */
const cardNow = (page, id) =>
  page.evaluate(
    ({ WIN, id }) => {
      const card = document.querySelector(`${WIN} [data-media-card="${CSS.escape(id)}"]`);
      if (card === null) return null;
      card.scrollIntoView({ block: 'nearest' });
      const body = card.querySelector('[data-media-card-body]');
      const b = body.getBoundingClientRect();
      const slot = card.getBoundingClientRect();
      const title = card.querySelector('[data-media-card-title]').getBoundingClientRect();
      return {
        x: slot.left + slot.width / 2,
        y: slot.top + slot.height / 3,
        slot: { left: slot.left, top: slot.top, w: slot.width, h: slot.height },
        body: { left: b.left, top: b.top, w: b.width, h: b.height },
        title: { left: title.left, top: title.top, w: title.width },
        transform: getComputedStyle(body).transform,
        z: getComputedStyle(body).zIndex,
        grown: body.getAttribute('data-grown'),
      };
    },
    { WIN, id },
  );

/** The ids of the window's cards by platform, in order. */
const cardIds = (page, platform) =>
  page.$$eval(`${WIN} [data-media-card]${platform ? `[data-media-card-platform="${platform}"]` : ''}`, (cards) => cards.map((card) => card.getAttribute('data-media-card')));

const scaleOf = (transform) => {
  if (!transform || transform === 'none') return 1;
  const m = /matrix\(([^,]+),/.exec(transform);
  return m ? Number(m[1]) : 1;
};

/**
 * A search in the window's own box. The mock feed's first screen holds no YouTube row (drive-player-tv says the same), so the
 * steps that rest on a video search for the mock rows over real videos: YouTube, PeerTube, the Archive, Openverse, a podcast.
 */
const WORDS = 'fake title over a real';
async function searchFor(page, words = WORDS) {
  // The pointer off the grid: over it, the window holds late answers behind MORE RESULTS (step 12), and the steps want them shown.
  await page.mouse.move(2, 450);
  await page.fill(`${WIN} [data-media-window-search] input`, words);
  await page.press(`${WIN} [data-media-window-search] input`, 'Enter');
  for (let i = 0; i < 120; i += 1) {
    const heading = await page.$eval(`${WIN} [data-media-window-heading]`, (node) => node.textContent ?? '').catch(() => '');
    if (heading.toUpperCase().includes(words.toUpperCase()) && (await cardIds(page, 'youtube')).length > 0) break;
    await sleep(250);
  }
  // Settled: the same cards for a second and a half (later answers re-order the grid under the pointer).
  let seen = '';
  for (let i = 0, still = 0; i < 80 && still < 6; i += 1) {
    const now = (await cardIds(page)).join(' ');
    still = now === seen ? still + 1 : 0;
    seen = now;
    await sleep(250);
  }
  return (await cardIds(page, 'youtube')).length > 0;
}

/** The pointer off every card (top-left of the screen, over no window). */
const pointerAway = (page) => page.mouse.move(2, 450);

/** Whether your room's window (the stream window) opens with `title` in it, within ten seconds. */
async function roomShows(page, title) {
  let text = '';
  for (let i = 0; i < 40; i += 1) {
    text = await page.evaluate(() => document.querySelector('[data-dock-window="stream"]')?.textContent ?? '');
    if (text.toUpperCase().includes(title.toUpperCase())) return { shows: true };
    await sleep(250);
  }
  return { shows: false, room: text.replace(/\s+/g, ' ').slice(0, 200) };
}

/** Everything waiting in the mock's rooms (`debaser.watch.v1`): not yet played, still queued. */
const waitingInRooms = (page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{}').queue ?? []).filter((entry) => entry.inQueue && entry.playedAt === null).length);

const barQueue = (page) => page.evaluate(() => Number(document.querySelector('[data-bar-queue]')?.getAttribute('data-bar-queue') ?? NaN));

const step = async (n, name, run) => {
  if (ONLY !== null && !ONLY.has(n)) return;
  console.log(`${n}. ${name}`);
  stepNow = n;
  // Steps 3-7 rest on videos: when run alone they search for them first.
  if (n >= 4 && n <= 7 && pageNow !== null && (await cardIds(pageNow, 'youtube')).length === 0) await searchFor(pageNow);
  try {
    await run();
  } catch (error) {
    check(false, `${name}: ran to its end`, error.message.split('\n')[0]);
  }
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--autoplay-policy=no-user-gesture-required'] });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const context = await newContext(browser);
  const page = await newPage(context);
  pageNow = page;
  context.on('page', (opened) => console.log(`  (a new tab opened at step ${stepNow}: ${opened.url()})`));
  let opened = null;
  // Step 1 always runs with --only: the window has to be open for the rest.
  if (ONLY !== null) ONLY.add(1);

  await step(1, 'the dock\'s MEDIA key opens the medium window', async () => {
    opened = await openFromDock(page);
    check(opened !== null && Math.abs(opened.w - 760) <= 2 && Math.abs(opened.h - 620) <= 2, 'it opens at 760 x 620', JSON.stringify(opened && { w: opened.w, h: opened.h }));
    check(opened !== null && opened.path === '/forum', 'over the page you were on', opened?.path);
    check(opened !== null && opened.search === 'SEARCH MEDIA, OR PASTE A LINK', 'one search box: SEARCH MEDIA, OR PASTE A LINK', opened?.search);
  });

  await step(2, 'a grid of big pictures: 3 across, 2 narrowed, 4 filled', async () => {
    const now = await windowNow(page);
    check(now !== null && now.cards >= 6 && now.withTitle === now.cards, 'cards, each with a title', JSON.stringify(now && { cards: now.cards, titles: now.withTitle }));
    check(now !== null && now.withPicture >= 3, 'cards with their pictures', String(now?.withPicture));
    check(now !== null && now.across === 3 && now.columns === '3', '3 across at 760 wide', JSON.stringify(now && { across: now.across, columns: now.columns }));
    check(now !== null && now.scroller !== null && now.scroller.client < 620 && now.scroller.height > now.scroller.client, 'the grid scrolls in its own area, under the search box', JSON.stringify(now?.scroller));
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'media-window-1-grid.png') });
    await page.click(`${WIN} [data-window-maximise]`);
    const filled = await waitWindow(page, (n) => n !== null && n.across === 4, 'filled at 1366: 4 across');
    check(filled !== null && filled.across === 4, '4 across filled on a 1366 screen', JSON.stringify(filled && { w: filled.w, across: filled.across }));
    await page.click(`${WIN} [data-window-maximise]`);
    await waitWindow(page, (n) => n !== null && n.across === 3, 'restored: 3 across again');
    // Narrowed by its left edge, then widened back to its first size for the steps after.
    const edge = async (from, to) => {
      const box = await page.$eval(WIN, (node) => node.getBoundingClientRect().toJSON());
      const y = box.top + box.height / 2;
      await page.mouse.move(box.left + from, y);
      await page.mouse.down();
      await page.mouse.move(box.left + from + (to - from) / 2, y, { steps: 4 });
      await page.mouse.move(box.left + to, y, { steps: 4 });
      await page.mouse.up();
    };
    await edge(1, 260);
    const narrow = await waitWindow(page, (n) => n !== null && n.across === 2, 'narrowed under 560: 2 across');
    check(narrow !== null && narrow.across === 2 && narrow.w < 560, '2 across when narrowed', JSON.stringify(narrow && { w: narrow.w, across: narrow.across }));
    await edge(1, -258);
    const back = await waitWindow(page, (n) => n !== null && n.across === 3, 'widened back: 3 across');
    check(back !== null && back.across === 3, 'widened back to 3 across', JSON.stringify(back && { w: back.w, across: back.across }));
  });

  await step(3, 'a 0.6 s rest grows the whole card and starts one muted preview', async () => {
    check(await searchFor(page), `the search box finds: "${WORDS}" brings YouTube cards`, JSON.stringify((await windowNow(page))?.cards));
    check((await windowNow(page)).path === '/forum', 'searching leaves the page\'s address alone', (await windowNow(page)).path);
    const youtube = await cardIds(page, 'youtube');
    const peertube = await cardIds(page, 'peertube');
    check(youtube.length > 0, 'a YouTube card to rest on', String(youtube.length));
    const id = youtube[0];
    // Away first, so nothing is resting.
    const search = await page.$eval(`${WIN} [data-media-window-search] input`, (node) => node.getBoundingClientRect().toJSON());
    await page.mouse.move(search.x + 5, search.y + 5);
    await sleep(800);
    const before = await cardNow(page, id);
    await page.mouse.move(before.x, before.y);
    await sleep(300);
    const early = await cardNow(page, id);
    const earlyWindow = await windowNow(page);
    check(scaleOf(early.transform) === 1 && earlyWindow.previews.length === 0, 'at 0.3 s: not grown yet, no preview', `${early.transform} / ${earlyWindow.previews.length}`);
    await sleep(700);
    const grown = await cardNow(page, id);
    const scale = scaleOf(grown.transform);
    check(grown.grown === 'true' && scale > 1.03 && scale < 1.15, 'at 1 s: the whole card has grown (its transform read)', `${grown.transform}`);
    check(grown.body.w > before.body.w + 4 && grown.title.w > before.title.w, 'the card, its title too, is bigger (YouTube-style)', `${Math.round(before.body.w)} -> ${Math.round(grown.body.w)}`);
    check(Number(grown.z) > 0, 'it stands over its neighbours', grown.z);
    const now = await windowNow(page);
    check(now.previews.length === 1 && now.previews[0].card === id, 'one preview, on that card', JSON.stringify(now.previews));
    const src = now.previews[0]?.src ?? '';
    check(/youtube-nocookie\.com\/embed\//.test(src) && /[?&]mute=1/.test(src) && /[?&]autoplay=1/.test(src) && /[?&]controls=0/.test(src), 'YouTube\'s own player, muted, no controls', src);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'media-window-2-grown.png') });

    // The next card takes them over: one card at a time.
    const other = peertube[0] ?? youtube[1];
    if (other !== undefined) {
      const next = await cardNow(page, other);
      await page.mouse.move(next.x, next.y);
      await sleep(1000);
      const moved = await windowNow(page);
      check(moved.grown.length === 1 && moved.grown[0] === other && moved.previews.length <= 1, 'resting on another card moves the grow there, still one at a time', JSON.stringify({ grown: moved.grown, previews: moved.previews.length }));
      if (peertube[0] === other) check(moved.previews.length === 1 && /[?&]muted=1/.test(moved.previews[0].src) && /[?&]autoplay=1/.test(moved.previews[0].src), 'PeerTube\'s own player, muted', moved.previews[0]?.src ?? 'none');
    }
    // Leaving: gone at once.
    await page.mouse.move(search.x + 5, search.y + 5);
    await sleep(150);
    const left = await windowNow(page);
    check(left.grown.length === 0 && left.previews.length === 0, 'the pointer leaves: grow and preview gone at once', JSON.stringify({ grown: left.grown, previews: left.previews.length }));
    // A card that can't preview (a picture, a song) still grows, with no preview.
    const still = (await cardIds(page, 'openverse'))[0];
    if (still !== undefined) {
      const box = await cardNow(page, still);
      await page.mouse.move(box.x, box.y);
      await sleep(1000);
      const s = await windowNow(page);
      check(s.grown[0] === still && s.previews.length === 0, 'a picture or a song grows, with no preview', JSON.stringify({ grown: s.grown, previews: s.previews.length }));
      await page.mouse.move(search.x + 5, search.y + 5);
    }
  });

  await step(4, 'UP NEXT and DOWNLOAD on the picture: 60% at rest, solid pointed at; UP NEXT +1', async () => {
    const id = (await cardIds(page, 'youtube'))[0];
    const key = (which) => `${WIN} [data-media-card="${id}"] [data-media-card-key="${which}"]`;
    const opacity = (which) => page.$eval(key(which), (node) => Number(getComputedStyle(node).opacity));
    check((await opacity('up-next')) === 0.6 && (await opacity('download')) === 0.6, 'both read 0.6 at rest', `${await opacity('up-next')} / ${await opacity('download')}`);
    const words = await page.$eval(key('up-next'), (node) => node.textContent.trim());
    check(/UP NEXT/.test(words), 'its word: UP NEXT', words);
    await page.hover(key('up-next'));
    check((await opacity('up-next')) === 1, 'pointed at: solid', String(await opacity('up-next')));
    const before = await barQueue(page);
    await page.click(key('up-next'));
    let after = before;
    for (let i = 0; i < 40 && after === before; i += 1) {
      await sleep(250);
      after = await barQueue(page);
    }
    check(after === before + 1, 'UP NEXT: the bar\'s queue count goes up by one', `${before} -> ${after}`);
    // Signed out, DOWNLOAD asks you to log in: the ACCOUNT window opens.
    await page.click(key('download'));
    let account = false;
    for (let i = 0; i < 20 && !account; i += 1) {
      await sleep(250);
      account = (await page.$('[data-dock-window="account-window"]')) !== null;
    }
    check(account, 'signed out, DOWNLOAD asks you to log in (the ACCOUNT window)');
    if (account) await page.locator('[data-dock-window="account-window"]').getByRole('button', { name: /^Close / }).first().click().catch(() => undefined);
  });

  await step(5, 'the one menu key holds the rest', async () => {
    const id = (await cardIds(page, 'youtube'))[0];
    await page.click(`${WIN} [data-media-card="${id}"] [data-media-card-menu-key]`);
    await sleep(300);
    const items = await page.$$eval(`${WIN} [data-media-card-menu] [data-media-menu-item]`, (nodes) => nodes.map((node) => node.getAttribute('data-media-menu-item')));
    for (const wanted of ['details', 'open-on-page', 'open-at-source', 'copy-link']) check(items.includes(wanted), `the menu holds ${wanted.toUpperCase()}`, items.join(' '));
    await page.keyboard.press('Escape');
    await sleep(200);
    check((await page.$(`${WIN} [data-media-card-menu]`)) === null, 'Esc shuts the menu');
    check((await windowNow(page)) !== null, 'and the window stays open');
  });

  // PLAY on a video opens your main room's window with it on screen, not the floating player (SPEC-rooms-perpetual.md, Luke
  // 2026-11-16; MusicRoomKeeper's `playInMainRoom`): the MEDIA page's own rows do the same, and so does the window.
  await step(6, 'a press on the picture plays it in your room', async () => {
    const id = (await cardIds(page, 'youtube'))[0];
    const want = await page.$eval(`${WIN} [data-media-card="${id}"] [data-media-card-title]`, (node) => node.textContent.trim());
    await page.click(`${WIN} [data-media-card="${id}"] [data-media-card-press]`);
    const room = await roomShows(page, want);
    check(room.shows, 'your room\'s window opens with that video on', JSON.stringify(room));
    check((await page.locator('[data-floating-player] iframe, [data-floating-player] video').count()) === 0, 'nothing floats (the site\'s rule since 2026-11-16)');
    check((await windowNow(page)) !== null, 'the MEDIA window stays open beside it');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'media-window-3-played.png') });
    // Stage 2: the window turned into WATCHING (step 13 proves it); BACK, so the grid is there for the steps after.
    if ((await page.$(`${WIN} [data-media-watching-back]`)) !== null) {
      await page.click(`${WIN} [data-media-watching-back]`);
      await sleep(400);
    }
    check((await page.$(`${WIN} [data-media-watching]`)) === null, 'BACK leaves the grid for the steps after');
  });

  await step(7, 'the keyboard: / , Esc, arrows, Enter, N, M', async () => {
    await pointerAway(page);
    await sleep(200);
    const id = (await cardIds(page))[0];
    await page.focus(`${WIN} [data-media-card="${id}"] [data-media-card-title-key]`);
    await page.keyboard.press('/');
    check(await page.evaluate((WIN) => document.activeElement === document.querySelector(`${WIN} [data-media-window-search] input`), WIN), '/ puts the cursor in the search box');
    await page.keyboard.press('Escape');
    const out = await page.evaluate((WIN) => document.activeElement?.closest('[data-media-card]') !== null && document.querySelector(WIN) !== null, WIN);
    check(out, 'Esc leaves the search box, back to the cards, the window open');
    const focused = () => page.evaluate(() => document.activeElement?.closest('[data-media-card]')?.getAttribute('data-media-card') ?? null);
    const ids = await cardIds(page);
    const columns = Number((await windowNow(page)).columns);
    await page.focus(`${WIN} [data-media-card="${ids[0]}"] [data-media-card-title-key]`);
    await page.keyboard.press('ArrowRight');
    check((await focused()) === ids[1], 'ArrowRight: the next card', `${await focused()}`);
    await page.keyboard.press('ArrowDown');
    check((await focused()) === ids[1 + columns], `ArrowDown: the card below (${columns} across)`, `${await focused()}`);
    await page.keyboard.press('ArrowLeft');
    check((await focused()) === ids[columns], 'ArrowLeft: the card before', `${await focused()}`);
    // Keyboard focus grows a card after the same rest.
    await sleep(900);
    const grownByKeys = await windowNow(page);
    check(grownByKeys.grown.length === 1 && grownByKeys.grown[0] === ids[columns], 'keyboard focus grows the card after the same rest', JSON.stringify(grownByKeys.grown));
    const yt = (await cardIds(page, 'youtube'))[1] ?? (await cardIds(page, 'youtube'))[0];
    await page.focus(`${WIN} [data-media-card="${yt}"] [data-media-card-title-key]`);
    // With a video on, the bar shows its screen in place of [ QUEUE ]: the room's own record counts instead.
    const before = await waitingInRooms(page);
    await page.keyboard.press('n');
    let after = before;
    for (let i = 0; i < 40 && after === before; i += 1) {
      await sleep(250);
      after = await waitingInRooms(page);
    }
    check(after === before + 1, 'N: UP NEXT on the focused card', `${before} -> ${after}`);
    await page.keyboard.press('m');
    await sleep(200);
    check((await page.$(`${WIN} [data-media-card="${yt}"] [data-media-card-menu]`)) !== null, 'M: its menu');
    await page.keyboard.press('Escape');
    await sleep(200);
    check((await page.$(`${WIN} [data-media-card-menu]`)) === null, 'Esc shuts it');
    await page.focus(`${WIN} [data-media-card="${yt}"] [data-media-card-title-key]`);
    const want = await page.$eval(`${WIN} [data-media-card="${yt}"] [data-media-card-title]`, (node) => node.textContent.trim());
    await page.keyboard.press('Enter');
    const room = await roomShows(page, want);
    check(room.shows, 'Enter plays the focused card (in your room)', JSON.stringify(room));
  });

  await context.close();
  pageNow = null;

  await step(8, 'more cards load by themselves at the foot; LOAD MORE kept', async () => {
    // The ranked feed's first screen is 48 rows (use-ranked-feed.ts FEED_FIRST_BLOCKS), more than the mock holds, so on a mock
    // site it has no more. The plain stream, newest first (`sort:newest` in the box), reads the mock in pages of 12 (the
    // wrapper's NEXT_PUBLIC_WEB_MOCK_PAGE): LOAD MORE and the auto-load at work, in a fresh window at its first size.
    const fresh = await newContext(browser);
    const p = await newPage(fresh);
    await openFromDock(p);
    await p.fill(`${WIN} [data-media-window-search] input`, 'sort:newest');
    await p.press(`${WIN} [data-media-window-search] input`, 'Enter');
    let start = await waitWindow(p, (n) => n !== null && n.cards > 0 && n.more, 'sort:newest: a first page with LOAD MORE under it');
    await sleep(1500);
    start = await windowNow(p);
    check(start !== null && start.more && start.cards <= 12, 'LOAD MORE is there as the fallback, under the first page', JSON.stringify(start && { cards: start.cards, more: start.more }));
    await p.$eval(`${WIN} [data-media-window-scroll]`, (node) => node.scrollTo(0, node.scrollHeight));
    const more = await waitWindow(p, (n) => n !== null && n.cards > start.cards, 'scrolled to the foot: more cards came by themselves');
    check(more !== null && more.cards > start.cards, 'more cards came with no press', `${start?.cards} -> ${more?.cards}`);
    await fresh.close();

    // LOAD MORE, the fallback: a browser that never says the foot came near (no IntersectionObserver at all).
    const plain = await newContext(browser);
    await plain.addInitScript(() => {
      window.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      };
    });
    const q = await newPage(plain);
    await openFromDock(q);
    await q.fill(`${WIN} [data-media-window-search] input`, 'sort:newest');
    await q.press(`${WIN} [data-media-window-search] input`, 'Enter');
    await waitWindow(q, (n) => n !== null && n.cards > 0 && n.more, 'no observer, sort:newest: LOAD MORE under the first page');
    await q.$eval(`${WIN} [data-media-window-scroll]`, (node) => node.scrollTo(0, node.scrollHeight));
    await sleep(1500);
    const held = await windowNow(q);
    check(held !== null && held.more, 'with no observer, nothing loads by itself; LOAD MORE waits', JSON.stringify(held && { cards: held.cards, more: held.more }));
    await q.click(`${WIN} [data-media-window-more]`);
    const pressed = await waitWindow(q, (n) => n !== null && n.cards > held.cards, 'LOAD MORE pressed: more cards');
    check(pressed !== null && held !== null && pressed.cards > held.cards, 'LOAD MORE pressed adds cards', `${held?.cards} -> ${pressed?.cards}`);
    await plain.close();
  });

  await step(9, 'signed in, DOWNLOAD is the page\'s own download press', async () => {
    const signed = await newContext(browser, { signedIn: true });
    const me = await newPage(signed);
    await me.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
    await shutFirstLook(me);
    await openFromDock(me);
    await searchFor(me);
    const id = (await cardIds(me, 'youtube'))[0];
    check((await me.$(`${WIN} [data-media-card="${id}"] [data-media-card-key="download"] [data-download-key]`)) !== null, 'DOWNLOAD is the MEDIA page\'s own download key');
    await signed.close();
  });

  await step(10, 'reduced motion: no grow, no preview', async () => {
    const calm = await newContext(browser, { reducedMotion: 'reduce' });
    const p = await newPage(calm);
    await openFromDock(p);
    await searchFor(p);
    const id = (await cardIds(p, 'youtube'))[0];
    const box = await cardNow(p, id);
    await p.mouse.move(box.x, box.y);
    await sleep(1200);
    const now = await windowNow(p);
    const after = await cardNow(p, id);
    check(scaleOf(after.transform) === 1 && now.previews.length === 0, 'rested on: no grow and no preview', `${after.transform} / ${now.previews.length}`);
    const opacity = await p.$eval(`${WIN} [data-media-card="${id}"] [data-media-card-key="up-next"]`, (node) => getComputedStyle(node).opacity);
    check(opacity === '1' || opacity === '0.6', 'the keys are all there', opacity);
    await calm.close();
  });

  await step(11, '390 wide: nothing scrolls sideways', async () => {
    const phone = await newContext(browser, { viewport: { width: 390, height: 844 } });
    const p = await newPage(phone);
    await p.goto(`${BASE}/forum?mediawin=1`, { waitUntil: 'load', timeout: 120000 });
    await waitWindow(p, (n) => n !== null && n.cards > 0, 'opened by its address at 390');
    const wide = await p.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
    check(wide.scroll <= wide.inner, 'no sideways scroll at 390', JSON.stringify(wide));
    await phone.close();
  });

  await step(12, 'a late source lands: nothing shown moves under the pointer', async () => {
    // The SPEC's stage 1: "rows join as each source answers, and nothing already shown moves". Every outside source's answer
    // (/api/web/search) is held back 6 s, so the saved stream's rows show first; the pointer rests on the first card; then the
    // late answers land. Each card shown keeps its place, the one under the pointer does not move, and the late rows wait
    // behind MORE RESULTS (or join at the end).
    const late = await newContext(browser);
    const p = await newPage(late);
    let answered = 0;
    await p.route('**/api/web/search?*', async (route) => {
      await sleep(6000);
      await route.continue().catch(() => undefined);
      answered += 1;
    });
    await openFromDock(p);
    await p.fill(`${WIN} [data-media-window-search] input`, WORDS);
    await p.press(`${WIN} [data-media-window-search] input`, 'Enter');
    for (let i = 0; i < 40; i += 1) {
      const heading = await p.$eval(`${WIN} [data-media-window-heading]`, (node) => node.textContent ?? '').catch(() => '');
      if (heading.toUpperCase().includes(WORDS.toUpperCase()) && (await cardIds(p)).length >= 3) break;
      await sleep(250);
    }
    await sleep(800);
    const before = await cardIds(p);
    const at = await cardNow(p, before[0]);
    await p.mouse.move(at.x, at.y, { steps: 3 });
    for (let i = 0; i < 80 && answered === 0; i += 1) await sleep(250);
    // Up to 20 s for the late rows to show or wait behind MORE RESULTS (by date, a source's rows can wait for its next page).
    let after = before;
    let held = '';
    for (let i = 0; i < 80; i += 1) {
      await sleep(250);
      after = await cardIds(p);
      held = await p.$eval(`${WIN} [data-media-window-held]:not(.invisible)`, (node) => node.textContent ?? '').catch(() => '');
      if (after.length > before.length || held !== '') break;
    }
    await sleep(1000);
    after = await cardIds(p);
    const atAfter = await cardNow(p, before[0]);
    check(answered > 0 && (after.length > before.length || held !== ''), 'the late sources brought rows (else this step judges nothing)', `answered ${answered}, cards ${before.length} -> ${after.length}, held "${held}"`);
    const moved = before.filter((id, i) => after[i] !== id);
    check(before.length >= 3 && moved.length === 0, 'every card shown keeps its place', `${moved.length} of ${before.length} moved`);
    check(atAfter !== null && Math.abs(atAfter.slot.top - at.slot.top) < 1 && Math.abs(atAfter.slot.left - at.slot.left) < 1, 'the card under the pointer has not moved', `${JSON.stringify(at.slot)} -> ${JSON.stringify(atAfter && atAfter.slot)}`);
    if (/[1-9]/.test(held)) {
      await p.click(`${WIN} [data-media-window-held]`);
      await sleep(600);
      const shown = await cardIds(p);
      check(shown.length > after.length, `${held.trim()} pressed: the late rows show`, `${after.length} -> ${shown.length}`);
    }
    await late.close();
  });

  // Stage 2 (Luke, 2026-12-05: "Your room + WATCHING (Recommended)"): a press plays the video in your room as before, and the
  // window becomes its WATCHING page; BACK (or Esc) returns to the grid where you were.
  await step(13, 'a press opens WATCHING beside your room; BACK and Esc return to the grid where you were', async () => {
    const watch = await newContext(browser);
    const p = await newPage(watch);
    await openFromDock(p);
    await searchFor(p);
    const youtube = await cardIds(p, 'youtube');
    // Something on your room's queue first, for WATCHING's UP NEXT.
    const queuedId = youtube[1] ?? youtube[0];
    const queuedTitle = await p.$eval(`${WIN} [data-media-card="${queuedId}"] [data-media-card-title]`, (node) => node.textContent.trim());
    const waiting = await waitingInRooms(p);
    await p.click(`${WIN} [data-media-card="${queuedId}"] [data-media-card-key="up-next"]`);
    for (let i = 0; i < 40 && (await waitingInRooms(p)) === waiting; i += 1) await sleep(250);
    // Scrolled a little way down, so BACK has a place to come back to.
    await p.$eval(`${WIN} [data-media-window-scroll]`, (node) => node.scrollTo(0, 160));
    await sleep(300);
    const scrollBefore = await p.$eval(`${WIN} [data-media-window-scroll]`, (node) => node.scrollTop);
    const typed = await p.$eval(`${WIN} [data-media-window-search] input`, (node) => node.value);
    // A video card wholly in sight: a press on one cut by the top edge brings it into view first (the browser, on focus), and
    // that is then where you were.
    const inSight = await p.evaluate(({ WIN, ids }) => {
      const view = document.querySelector(`${WIN} [data-media-window-scroll]`)?.getBoundingClientRect();
      return ids.find((card) => {
        const box = document.querySelector(`${WIN} [data-media-card="${card}"]`)?.getBoundingClientRect();
        return view !== undefined && box !== undefined && box.top >= view.top && box.bottom <= view.bottom;
      }) ?? null;
    }, { WIN, ids: youtube.filter((card) => card !== queuedId) });
    const id = inSight ?? youtube[0];
    const title = await p.$eval(`${WIN} [data-media-card="${id}"] [data-media-card-title]`, (node) => node.textContent.trim());
    const at = await cardNow(p, id);
    await p.mouse.click(at.x, at.y);
    const room = await roomShows(p, title);
    check(room.shows, 'the video plays in your room, as before', JSON.stringify(room));
    let view = null;
    for (let i = 0; i < 40 && view === null; i += 1) {
      view = await p.evaluate((WIN) => {
        const node = document.querySelector(`${WIN} [data-media-watching]`);
        if (node === null) return null;
        return {
          title: node.querySelector('[data-media-watching-title]')?.textContent?.trim() ?? '',
          strip: node.querySelector('[data-media-watching-room]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
          keys: [...node.querySelectorAll('[data-media-watching-key]')].map((key) => key.getAttribute('data-media-watching-key')),
          comments: node.querySelector('[data-media-watching-key="comments"]')?.getAttribute('href') ?? null,
          gridShown: (() => {
            const grid = document.querySelector(`${WIN} [data-media-grid]`);
            return grid !== null && grid.getClientRects().length > 0;
          })(),
        };
      }, WIN);
      if (view === null) await sleep(250);
    }
    check(view !== null && view.title === title, 'the window turns into WATCHING, with that title', JSON.stringify(view));
    check(view !== null && /PLAYING IN YOUR ROOM/.test(view.strip), 'it says the video plays in your room', view?.strip);
    check(view !== null && !view.gridShown, 'the grid steps aside while you watch', JSON.stringify(view?.gridShown));
    for (const wanted of ['details', 'comments', 'show-room']) check(view !== null && view.keys.includes(wanted), `a ${wanted.toUpperCase()} key`, view?.keys.join(' '));
    check(view !== null && typeof view.comments === 'string' && /^https:\/\//.test(view.comments), 'COMMENTS opens the platform\'s own page', String(view?.comments));

    // Beside your room, not under it: the room opens on top, then the two are set side by side and MEDIA comes forward.
    let side = null;
    for (let i = 0; i < 30; i += 1) {
      await sleep(200);
      side = await p.evaluate((WIN) => {
        const media = document.querySelector(WIN)?.getBoundingClientRect();
        const room = document.querySelector('[data-dock-window="stream"]')?.getBoundingClientRect();
        const key = document.querySelector(`${WIN} [data-media-watching-key="details"]`)?.getBoundingClientRect();
        if (media === undefined || room === undefined || key === undefined) return null;
        const hit = document.elementFromPoint(key.x + key.width / 2, key.y + key.height / 2);
        const apart = room.right <= media.left || media.right <= room.left || room.bottom <= media.top || media.bottom <= room.top;
        return { apart, keyShown: hit !== null && hit.closest(WIN) !== null, room: [room.left, room.right], media: [media.left, media.right], width: innerWidth };
      }, WIN);
      if (side !== null && side.apart && side.keyShown) break;
    }
    check(side !== null && side.apart, 'your room and WATCHING sit side by side, neither over the other', JSON.stringify(side));
    check(side !== null && side.keyShown, 'WATCHING\'s keys are in sight, not under the room', JSON.stringify(side));
    check(side !== null && side.room[0] >= 0 && side.media[1] <= side.width && side.room[1] <= side.width, 'both on screen', JSON.stringify(side));

    // DETAILS opens in place; Esc shuts it alone.
    await p.click(`${WIN} [data-media-watching-key="details"]`);
    let details = '';
    for (let i = 0; i < 20 && details === ''; i += 1) {
      await sleep(250);
      details = await p.$eval('[data-details]', (node) => node.textContent ?? '').catch(() => '');
    }
    check(details.includes(title), 'DETAILS opens, about it', details.slice(0, 120));
    await p.keyboard.press('Escape');
    await sleep(300);
    check((await p.$('[data-details]')) === null && (await p.$(`${WIN} [data-media-watching]`)) !== null, 'Esc shuts DETAILS; WATCHING stays');

    // UP NEXT: your room's queue, the card queued above among it.
    let upNext = [];
    for (let i = 0; i < 20 && !upNext.includes(queuedTitle); i += 1) {
      upNext = await p.$$eval(`${WIN} [data-media-watching-up-next] [data-media-watching-queued]`, (nodes) => nodes.map((node) => node.textContent.trim()));
      if (!upNext.includes(queuedTitle)) await sleep(250);
    }
    check(upNext.some((words) => words.includes(queuedTitle)), 'UP NEXT lists your room\'s queue', `${JSON.stringify(upNext.slice(0, 4))} wants "${queuedTitle}"`);

    // RELATED: cards arrive, never the one playing, and those shown keep their places as more come.
    let related = [];
    for (let i = 0; i < 80 && related.length === 0; i += 1) {
      await sleep(250);
      related = await p.$$eval(`${WIN} [data-media-watching-related] [data-media-card]`, (nodes) => nodes.map((node) => node.getAttribute('data-media-card')));
    }
    check(related.length > 0 && !related.includes(id), 'RELATED cards arrive, not the one playing', `${related.length} cards`);
    // Every card shown in RELATED and MORE FROM, where it sits in the page: none moves as later answers arrive.
    const places = () => p.evaluate((WIN) => {
      const scroller = document.querySelector(`${WIN} [data-media-watching-scroll]`);
      const top = scroller?.getBoundingClientRect().top ?? 0;
      const scrolled = scroller?.scrollTop ?? 0;
      const out = {};
      for (const section of document.querySelectorAll(`${WIN} [data-media-watching-related]`)) {
        for (const card of section.querySelectorAll('[data-media-card]')) {
          const box = card.getBoundingClientRect();
          out[`${section.getAttribute('data-media-watching-related')}|${card.getAttribute('data-media-card')}`] = Math.round(box.top - top + scrolled) * 10000 + Math.round(box.left);
        }
      }
      return out;
    }, WIN);
    const placedFirst = await places();
    await sleep(3000);
    const placedLater = await places();
    const moved = Object.keys(placedFirst).filter((key) => placedLater[key] !== placedFirst[key]);
    check(moved.length === 0, 'RELATED and MORE FROM cards keep their places as more arrive', `${moved.length} of ${Object.keys(placedFirst).length} moved; ${Object.keys(placedLater).length} now${moved.length > 0 ? `; first ${moved[0]} ${placedFirst[moved[0]]} -> ${placedLater[moved[0]]} (top*10000+left)` : ''}`);
    if (related.length > 0) {
      const box = await cardNow(p, related[0]);
      await p.mouse.move(box.x, box.y);
      await sleep(1200);
      const previews = await p.$$eval('[data-hover-preview]', (nodes) => nodes.length);
      check(previews === 0, 'no muted preview while a video plays', String(previews));
      await pointerAway(p);
    }
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-4-watching.png') });

    // BACK: the grid as you left it. Each move of its scroll is noted, so a failure says what moved it.
    await p.evaluate((WIN) => {
      const node = document.querySelector(`${WIN} [data-media-window-scroll]`);
      window.__gridScrolls = [];
      const start = performance.now();
      node?.addEventListener('scroll', () => window.__gridScrolls.push(`${Math.round(performance.now() - start)}ms:${node.scrollTop}/${node.scrollHeight}`));
    }, WIN);
    await p.click(`${WIN} [data-media-watching-back]`);
    await sleep(500);
    const back = await p.evaluate((WIN) => ({
      watching: document.querySelector(`${WIN} [data-media-watching]`) !== null,
      scroll: document.querySelector(`${WIN} [data-media-window-scroll]`)?.scrollTop ?? -1,
      most: (() => {
        const node = document.querySelector(`${WIN} [data-media-window-scroll]`);
        return node === null ? -1 : node.scrollHeight - node.clientHeight;
      })(),
      typed: document.querySelector(`${WIN} [data-media-window-search] input`)?.value ?? null,
      focused: document.activeElement?.closest('[data-media-card]')?.getAttribute('data-media-card') ?? null,
    }), WIN);
    check(!back.watching, 'BACK: the grid again');
    check(back.typed === typed, 'the search kept', `${typed} -> ${back.typed}`);
    // Beside your room the window is narrower, so the grid may be shorter than where you were: then as far down as it goes.
    check(Math.abs(back.scroll - Math.min(scrollBefore, back.most)) <= 40, 'the grid where you were (its scroll, or as far as it now goes)', `${scrollBefore} -> ${back.scroll} (most ${back.most}; moves ${(await p.evaluate(() => window.__gridScrolls ?? [])).join(' ')})`);
    check(back.focused === id, 'focus back on the card you pressed', String(back.focused));

    // Enter on the focused card opens WATCHING again; Esc returns, the window still open.
    await p.keyboard.press('Enter');
    let again = false;
    for (let i = 0; i < 20 && !again; i += 1) {
      await sleep(250);
      again = (await p.$(`${WIN} [data-media-watching]`)) !== null;
    }
    check(again, 'Enter on a card opens WATCHING');
    await p.focus(`${WIN} [data-media-watching-back]`);
    await p.keyboard.press('Escape');
    await sleep(400);
    check((await p.$(`${WIN} [data-media-watching]`)) === null && (await windowNow(p)) !== null, 'Esc: back to the grid, the window open');
    await watch.close();
  });

  await step(14, 'stage 3: FILTERS, suggestions, DID YOU MEAN, the site\'s own files first, a pasted address', async () => {
    const ctx = await newContext(browser);
    // One of the site's own files, in the mock catalogue (drive-device-wake's way), for a search to find first.
    await ctx.addInitScript(() => {
      const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]').filter((held) => held.id !== 'mw-site-1');
      items.push({ id: 'mw-site-1', kind: 'video', bucket: '', path: '', src: 'https://drive-media.example.org/marmalade.webm', sha256: 'mw-site-1', bytes: 1, mime: 'video/webm', length: '3:00', title: 'MARMALADE FILM', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
      localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
    });
    // DID YOU MEAN, answered here: "marmalaid" is a misspelling of "marmalade"; every other search has no suggestion.
    await ctx.route('**/api/web/related**', (route) => {
      const q = new URL(route.request().url()).searchParams.get('q') ?? '';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ suggestion: /marmalaid/i.test(q) ? 'marmalade' : null, topics: [] }) });
    });
    const p = await newPage(ctx);
    const shown = await openFromDock(p);
    if (shown === null || shown.cards === 0) return ctx.close();
    const box = `${WIN} [data-media-window-search] input`;
    const boxValue = () => p.$eval(box, (node) => node.value);
    const filtersKey = `${WIN} [data-media-window-filters-key]`;

    // FILTERS beside SEARCH, shut; one press folds the rows open under the box, and nothing above them moves.
    const keyThere = (await p.$(filtersKey)) !== null;
    check(keyThere, 'a FILTERS key beside SEARCH');
    if (!keyThere) return ctx.close();
    const before = await p.evaluate((WIN) => ({ box: document.querySelector(`${WIN} [data-media-window-search]`).getBoundingClientRect().top, expanded: document.querySelector(`${WIN} [data-media-window-filters-key]`).getAttribute('aria-expanded') }), WIN);
    check(before.expanded === 'false', 'FILTERS starts shut', String(before.expanded));
    await p.click(filtersKey);
    await sleep(300);
    const open = await p.evaluate((WIN) => {
      const fold = document.querySelector(`${WIN} [data-media-window-filters]`);
      return {
        box: document.querySelector(`${WIN} [data-media-window-search]`).getBoundingClientRect().top,
        expanded: document.querySelector(`${WIN} [data-media-window-filters-key]`).getAttribute('aria-expanded'),
        rows: fold === null || fold.hidden ? [] : [...fold.querySelectorAll('[data-filter-row]')].map((row) => row.getAttribute('data-filter-row')),
        live: fold?.querySelector('[data-filter-row="WHAT KIND"] [data-media-window-live]') ? 'in WHAT KIND' : 'missing',
      };
    }, WIN);
    check(open.expanded === 'true' && ['WHERE FROM', 'WHAT KIND', 'SORT', 'LANGUAGE'].every((row) => open.rows.includes(row)) && open.live === 'in WHAT KIND', 'one press: WHERE FROM, WHAT KIND with [ ● LIVE ], SORT and LANGUAGE', `${open.rows.join(', ')}; LIVE ${open.live}`);
    check(Math.abs(open.box - before.box) <= 1, 'opening it moves nothing above it (the search box)', `${before.box} -> ${open.box}`);
    // Every row shows whole, none sliced at the fold's foot (coordinator-1206, 2026-12-06), and the cards keep a strip.
    const whole = await p.evaluate((WIN) => {
      const fold = document.querySelector(`${WIN} [data-media-window-filters]`);
      const scroll = document.querySelector(`${WIN} [data-media-window-scroll]`);
      if (fold === null || scroll === null) return null;
      const foot = fold.getBoundingClientRect().bottom;
      const cut = [...fold.querySelectorAll('[data-filter-row]')].filter((row) => row.getBoundingClientRect().bottom > foot + 1).map((row) => row.getAttribute('data-filter-row'));
      return { cut, cards: Math.round(scroll.getBoundingClientRect().height) };
    }, WIN);
    check(whole !== null && whole.cut.length === 0 && whole.cards >= 120, 'every row shows whole, and the cards keep a strip below', JSON.stringify(whole));
    // The keyboard reaches the fold's keys: Tab from FILTERS lands in it.
    await p.focus(filtersKey);
    await p.keyboard.press('Tab');
    const tabbed = await p.evaluate((WIN) => document.activeElement?.closest(`${WIN} [data-media-window-filters]`) !== null, WIN);
    check(tabbed, 'Tab from FILTERS reaches its keys');

    // WHAT KIND: VIDEO writes type:video and searches; every card is a video; the key counts one filter on.
    await pointerAway(p);
    await p.fill(box, 'fake title over a real');
    await p.press(box, 'Enter');
    await sleep(1500);
    await p.click(`${WIN} [data-media-window-type="video"]`);
    let kinds = [];
    for (let i = 0; i < 60; i += 1) {
      await sleep(250);
      kinds = await p.$$eval(`${WIN} [data-media-card]`, (cards) => cards.map((card) => card.getAttribute('data-media-card-kind')));
      if (kinds.length > 0 && kinds.every((kind) => kind === 'video')) break;
    }
    check(/type:video/.test(await boxValue()), 'VIDEO writes type:video into the box', await boxValue());
    check(kinds.length > 0 && kinds.every((kind) => kind === 'video'), 'and every card is a video', kinds.slice(0, 12).join(' '));
    const keyWord = (await p.$eval(filtersKey, (node) => node.textContent ?? '').catch(() => '')).replace(/\s+/g, ' ');
    check(/FILTERS · 1/.test(keyWord), 'the key says one filter is on', keyWord);

    // SORT: NEWEST FIRST writes sort:newest and orders the cards by date, newest first.
    await p.click(`${WIN} [data-media-window-sort="NEWEST FIRST"]`);
    let dates = [];
    for (let i = 0; i < 60; i += 1) {
      await sleep(250);
      dates = await p.$$eval(`${WIN} [data-media-card]`, (cards) => cards.map((card) => Date.parse(card.getAttribute('data-media-card-date') ?? '')).filter((at) => Number.isFinite(at)));
      if (dates.length > 2 && dates.every((at, index) => index === 0 || dates[index - 1] >= at)) break;
    }
    check(/sort:newest/.test(await boxValue()), 'NEWEST FIRST writes sort:newest', await boxValue());
    check(dates.length > 2 && dates.every((at, index) => index === 0 || dates[index - 1] >= at), 'and the cards run newest first', dates.slice(0, 6).map((at) => new Date(at).toISOString().slice(0, 10)).join(' '));
    const twoOn = (await p.$eval(filtersKey, (node) => node.textContent ?? '').catch(() => '')).replace(/\s+/g, ' ');
    check(/FILTERS · 2/.test(twoOn), 'two on: FILTERS · 2', twoOn);
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-5-filters.png') });

    // Suggestions as you type a filter's value: in:you offers YOUTUBE; Enter takes it and searches.
    await p.fill(box, '');
    await p.type(box, 'cats in:you');
    await sleep(300);
    const offered = await p.$$eval(`${WIN} [role="listbox"] [role="option"]`, (options) => options.map((option) => (option.textContent ?? '').toUpperCase()));
    check(offered.some((option) => option.includes('YOUTUBE')), 'in:you offers YOUTUBE', offered.join(' | '));
    // Esc shuts the list and keeps the words (coordinator-1206, 2026-12-06: the browser no longer empties the box).
    await p.press(box, 'Escape');
    await sleep(200);
    const afterEsc = { open: (await p.$$(`${WIN} [role="listbox"] [role="option"]`)).length, words: await boxValue() };
    check(afterEsc.open === 0 && afterEsc.words === 'cats in:you', 'Esc shuts the list and keeps the words', JSON.stringify(afterEsc));
    await p.fill(box, '');
    await p.type(box, 'cats in:you');
    await sleep(300);
    await p.press(box, 'Enter');
    await sleep(800);
    check(/in:youtube/.test(await boxValue()), 'Enter takes it: in:youtube in the box', await boxValue());
    let heading = '';
    for (let i = 0; i < 40 && !/CATS/.test(heading); i += 1) {
      await sleep(250);
      heading = await p.$eval(`${WIN} [data-media-window-heading]`, (node) => node.textContent ?? '').catch(() => '');
    }
    check(/CATS/.test(heading), 'and the search runs', heading);

    // DID YOU MEAN: a misspelling offers the better words; a press searches for them.
    await p.fill(box, 'marmalaid');
    await p.press(box, 'Enter');
    let meant = null;
    for (let i = 0; i < 40 && meant === null; i += 1) {
      await sleep(250);
      meant = await p.$(`${WIN} [data-did-you-mean]`);
    }
    check(meant !== null, 'a misspelling: DID YOU MEAN under the heading');
    if (meant !== null) {
      await p.click(`${WIN} [data-did-you-mean] button`);
      await sleep(800);
      check((await boxValue()).trim().toLowerCase() === 'marmalade', 'its press puts the words in the box and searches', await boxValue());
    } else await p.fill(box, 'marmalade').then(() => p.press(box, 'Enter'));

    // The site's own files first: MARMALADE FILM, above the cards.
    let files = null;
    for (let i = 0; i < 40 && files === null; i += 1) {
      await sleep(250);
      files = await p.evaluate((WIN) => {
        const section = document.querySelector(`${WIN} [data-site-files]`);
        const grid = document.querySelector(`${WIN} [data-media-grid]`);
        if (section === null) return null;
        return { text: section.textContent ?? '', above: grid === null || section.getBoundingClientRect().top < grid.getBoundingClientRect().top };
      }, WIN);
    }
    check(files !== null && /MARMALADE FILM/i.test(files.text) && /DEBASER\.SITE/i.test(files.text) && files.above, 'a search finds the site\'s own file first, marked DEBASER.SITE', JSON.stringify(files)?.slice(0, 200));

    // A pasted YouTube address: that one item, and its press opens WATCHING like any card.
    await p.fill(box, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await p.press(box, 'Enter');
    let link = null;
    for (let i = 0; i < 60; i += 1) {
      await sleep(250);
      link = await p.evaluate((WIN) => ({ heading: document.querySelector(`${WIN} [data-media-window-heading]`)?.textContent ?? '', cards: document.querySelectorAll(`${WIN} [data-media-card]`).length }), WIN);
      if (/FROM THE LINK/.test(link.heading) && link.cards === 1) break;
    }
    check(link !== null && /FROM THE LINK/.test(link.heading) && link.cards === 1, 'a pasted address shows that one card', JSON.stringify(link));
    if (link?.cards === 1) {
      await p.click(`${WIN} [data-media-card] [data-media-card-press]`);
      let watching = false;
      for (let i = 0; i < 20 && !watching; i += 1) {
        await sleep(250);
        watching = (await p.$(`${WIN} [data-media-watching]`)) !== null;
      }
      check(watching, 'its press opens WATCHING');
    }

    // 390 wide with FILTERS open: nothing scrolls sideways.
    await p.setViewportSize({ width: 390, height: 844 });
    await sleep(800);
    const wide = await p.evaluate(() => ({ scroll: document.documentElement.scrollWidth, view: window.innerWidth }));
    check(wide.scroll <= wide.view, '390 wide, FILTERS open: no sideways scroll', `${wide.scroll} in ${wide.view}`);
    await ctx.close();
  });

  await step(15, 'the MEDIA page: its suggestion list and DID YOU MEAN, now the shared pieces', async () => {
    const ctx = await newContext(browser);
    await ctx.route('**/api/web/related**', (route) => {
      const q = new URL(route.request().url()).searchParams.get('q') ?? '';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ suggestion: /marmalaid/i.test(q) ? 'marmalade' : null, topics: [] }) });
    });
    const p = await newPage(ctx);
    await p.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
    const box = '#web-search';
    await p.waitForSelector(box, { timeout: 60000 });
    const list = () => p.$$eval('#web-search-suggestions [role="option"]', (options) => options.map((option) => ({ text: (option.textContent ?? '').toUpperCase(), on: option.getAttribute('aria-selected') })));
    // The box is in the server's markup before the page has hydrated, and keys typed then do nothing: wait as
    // drive-media-search does, and type again (up to three more times) until the list answers.
    await sleep(3000);
    let offered = [];
    for (let tries = 0; tries < 4 && offered.length === 0; tries += 1) {
      if (tries > 0) await sleep(2000);
      await p.fill(box, '');
      await p.click(box);
      await p.type(box, 'cats in:you');
      await sleep(300);
      offered = await list();
    }
    check(offered.some((option) => option.text.includes('YOUTUBE')) && offered[0]?.on === 'true', 'in:you offers YOUTUBE, the first lit', JSON.stringify(offered));
    const combo = await p.$eval(box, (node) => ({ role: node.getAttribute('role'), expanded: node.getAttribute('aria-expanded'), active: node.getAttribute('aria-activedescendant') }));
    check(combo.role === 'combobox' && combo.expanded === 'true' && combo.active === 'web-search-suggestions-0', 'the box names the list and its lit row', JSON.stringify(combo));
    await p.press(box, 'Escape');
    await sleep(200);
    // Esc shuts the list and keeps the words (coordinator-1206, 2026-12-06): the browser no longer empties the box then.
    const pageEsc = { open: (await list()).length, words: await p.$eval(box, (node) => node.value) };
    check(pageEsc.open === 0 && pageEsc.words === 'cats in:you', 'Esc shuts the list and keeps the words', JSON.stringify(pageEsc));
    await p.fill(box, '');
    await p.type(box, 'cats in:you');
    await sleep(300);
    await p.press(box, 'Enter');
    await sleep(800);
    check(/in:youtube/.test(await p.$eval(box, (node) => node.value)), 'Enter takes it: in:youtube in the box', await p.$eval(box, (node) => node.value));
    let address = '';
    for (let i = 0; i < 40 && !/q=/.test(address); i += 1) {
      await sleep(250);
      address = p.url();
    }
    check(/cats/.test(decodeURIComponent(address)) && /in:youtube|youtube/.test(decodeURIComponent(address)), 'and the search runs (the page writes it into its address)', address);
    await p.fill(box, 'marmalaid');
    await p.press(box, 'Enter');
    let meant = null;
    for (let i = 0; i < 40 && meant === null; i += 1) {
      await sleep(250);
      meant = await p.$('[data-did-you-mean] button');
    }
    check(meant !== null, 'a misspelling: DID YOU MEAN');
    if (meant !== null) {
      await meant.click();
      await sleep(800);
      check((await p.$eval(box, (node) => node.value)).trim().toLowerCase() === 'marmalade', 'its press puts the words in the box', await p.$eval(box, (node) => node.value));
    }
    await ctx.close();
  });

  await step(16, 'stage 4: YOURS holds UP NEXT, PLAYLISTS, KEPT, HISTORY and YOUR YOUTUBE; signed out the last three say what an account adds', async () => {
    const yoursKey = `${WIN} [data-media-window-yours-key]`;
    const fold = `${WIN} [data-media-window-yours]`;
    const listKey = (which) => `${fold} [data-media-window-yours-list="${which}"]`;
    const cards = `${WIN} [data-media-window-yours-cards]`;
    /** The YOURS area as it stands: which list key is lit, how many cards, the empty line. */
    const yoursNow = (p) =>
      p.evaluate(
        ({ WIN }) => {
          const key = document.querySelector(`${WIN} [data-media-window-yours-key]`);
          const holder = document.querySelector(`${WIN} [data-media-window-yours]`);
          const area = document.querySelector(`${WIN} [data-media-window-yours-cards]`);
          const grid = document.querySelector(`${WIN} [data-media-window-scroll]`);
          return {
            key: key === null ? null : key.getAttribute('aria-expanded'),
            open: holder !== null && !holder.hidden,
            lists: holder === null ? [] : [...holder.querySelectorAll('[data-media-window-yours-list]')].map((each) => `${each.getAttribute('data-media-window-yours-list')}${each.getAttribute('aria-pressed') === 'true' ? '*' : ''}`),
            cards: area === null ? 0 : area.querySelectorAll('[data-picture-card], [data-media-card], [data-media-window-playlist]').length,
            titles: area === null ? [] : [...area.querySelectorAll('[data-picture-card-title], [data-media-card-title], [data-media-window-playlist]')].map((each) => (each.textContent ?? '').trim().slice(0, 40)),
            empty: area?.querySelector('[data-media-window-yours-empty]')?.textContent?.trim() ?? null,
            account: document.querySelector(`${WIN} [data-media-window-yours-account]`)?.textContent?.trim().slice(0, 120) ?? null,
            gridHidden: grid === null || grid.hidden || grid.offsetParent === null,
            box: document.querySelector(`${WIN} [data-media-window-search]`)?.getBoundingClientRect().top ?? null,
          };
        },
        { WIN },
      );
    const waitYours = async (p, test, what) => {
      let now = null;
      for (let i = 0; i < 40; i += 1) {
        now = await yoursNow(p);
        if (test(now)) break;
        await sleep(250);
      }
      check(test(now), what, JSON.stringify(now).slice(0, 400));
      return now;
    };

    // Signed in, each list given something to show: a playlist (MY MUSIC's mock), two plays (HISTORY's mock), a YouTube copy
    // (YOUR YOUTUBE's mock reads the copy this browser keeps), a kept page (BROWSER's own store), and one thing on the queue.
    const ctx = await newContext(browser, { signedIn: true });
    await ctx.addInitScript(() => {
      if (localStorage.getItem('mw-yours-seeded') !== null) return;
      localStorage.setItem('mw-yours-seeded', '1');
      const me = 'drive-mw-a';
      const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();
      const song = (slug, title) => ({ trackId: `song:${slug}`, addedAt: ago(60), link: { url: `${location.origin}/drive-audio/${slug}.mp3`, kind: 'audio', title } });
      const video = (id, title) => ({ trackId: `yt:${id}`, addedAt: ago(50), link: { url: `https://www.youtube.com/watch?v=${id}`, kind: 'youtube', title } });
      localStorage.setItem(
        'debaser.audio.library.v1',
        JSON.stringify({
          [me]: {
            likes: [],
            playlists: [
              { id: `${me}:late`, ownerId: me, name: 'LATE NIGHT', createdAt: ago(120), isPublic: false, items: [video('dQw4w9WgXcQ', 'Night Drive'), song('harbour-walk', 'Harbour Walk')] },
              { id: `${me}:morning`, ownerId: me, name: 'MORNING', createdAt: ago(110), isPublic: false, items: [song('early-light', 'Early Light')] },
            ],
          },
        }),
      );
      const play = (n, kind, ref, title, maker) => ({ id: `b:mw-${n}`, kind, ref, title, maker, picture: null, how: 'yourself', whereLabel: 'MEDIA', whereHref: null, addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: ago(n * 10), stoppedAt: null, leftAtSeconds: null, lengthSeconds: 200 });
      localStorage.setItem('debaser.plays.mock.v1', JSON.stringify([play(1, 'video', 'https://www.youtube.com/watch?v=M7lc1UVf-VE', 'A Played Video', 'Someone'), play(2, 'song', `${location.origin}/drive-audio/pier-song.mp3`, 'Pier Song', 'A Band')]));
      const upload = (id, title) => ({ id: `youtube:${id}`, platform: 'youtube', externalId: id, kind: 'video', url: `https://www.youtube.com/watch?v=${id}`, canonicalUrl: `https://www.youtube.com/watch?v=${id}`, title, creator: 'A Channel', publishedAt: ago(30), fetchedAt: ago(1) });
      localStorage.setItem('debaser.youtube-mine.v1', JSON.stringify({ user: me, at: Date.now(), uploads: [upload('aqz-KE-bpKQ', 'From Your Channel One'), upload('ScMzIvxBSi4', 'From Your Channel Two')], liked: [], channels: [], topics: [] }));
    });
    const p = await newPage(ctx);
    await p.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
    // A kept page, in BROWSER's own store for this account (IndexedDB), then the page read again so the store lists it.
    await p.evaluate(
      () =>
        new Promise((done) => {
          const request = indexedDB.open('debaser-seeing', 1);
          request.onupgradeneeded = () => {
            for (const name of ['pages', 'copies']) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: 'id' });
          };
          request.onsuccess = () => {
            const db = request.result;
            const t = db.transaction(['pages'], 'readwrite');
            t.objectStore('pages').put({ id: '0e5f9a1c-0000-4000-8000-000000000001', ownerId: 'drive-mw-a', ownerLabel: 'DRIVE MW', address: 'https://example.org/a-kept-page', title: 'A Kept Page', description: '', site: 'example.org', picture: null, language: 'en', date: '', at: Date.now(), tags: [], note: '', quotes: [], hasCopy: false, private: false });
            t.oncomplete = () => {
              db.close();
              done();
            };
          };
        }),
    );
    await openFromDock(p);
    await shutFirstLook(p);
    // One thing on your room's queue: UP NEXT on a card.
    await searchFor(p);
    const firstVideo = (await cardIds(p, 'youtube'))[0];
    if (firstVideo !== undefined) await p.click(`${WIN} [data-media-card="${firstVideo}"] [data-media-card-key="up-next"]`).catch(() => undefined);
    await sleep(1500);
    await pointerAway(p);

    const before = await yoursNow(p);
    check(before.key === 'false' && !before.open, 'a YOURS key beside FILTERS, shut', JSON.stringify(before));
    if (before.key === null) {
      await ctx.close();
      return;
    }
    await p.click(yoursKey);
    const first = await waitYours(p, (n) => n.open && n.cards >= 1, 'one press: YOURS opens on UP NEXT with your queue as cards');
    check(first.lists.join(' ') === 'up-next* playlists kept history youtube', 'its keys: UP NEXT (lit), PLAYLISTS, KEPT, HISTORY, YOUR YOUTUBE', first.lists.join(' '));
    check(first.key === 'true' && first.gridHidden, 'the key is pressed and the feed steps aside (kept underneath)', JSON.stringify({ key: first.key, gridHidden: first.gridHidden }));
    check(before.box !== null && Math.abs(first.box - before.box) <= 1, 'nothing above moves (the search box)', `${before.box} -> ${first.box}`);
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-6-yours-up-next.png') });

    await p.click(listKey('playlists'));
    const lists = await waitYours(p, (n) => n.lists.includes('playlists*') && n.cards >= 2, 'PLAYLISTS: your playlists as cards (name, count)');
    check(lists.titles.some((title) => /LATE NIGHT/.test(title) && /2/.test(title)), 'a card says its name and how many', lists.titles.join(' | '));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-7-yours-playlists.png') });
    await p.click(`${cards} [data-media-window-playlist="LATE NIGHT"]`).catch(() => undefined);
    let songs = [];
    for (let i = 0; i < 20 && songs.length === 0; i += 1) {
      await sleep(250);
      songs = await p.$$eval(`${cards} [data-media-window-playlist-songs] [data-playlist-item]`, (rows) => rows.map((row) => (row.textContent ?? '').trim())).catch(() => []);
    }
    check(songs.some((song) => /Harbour Walk/.test(song)) && songs.some((song) => /Night Drive/.test(song)), "a press opens it: its songs, through QUEUE's own playlist list", songs.join(' | '));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-8-yours-playlist-open.png') });

    await p.click(listKey('kept'));
    const kept = await waitYours(p, (n) => n.lists.includes('kept*') && n.cards >= 1, 'KEPT: the pages you kept in BROWSER as cards');
    check(kept.titles.some((title) => /A Kept Page/.test(title)), 'your kept page is there', kept.titles.join(' | '));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-9-yours-kept.png') });

    await p.click(listKey('history'));
    const history = await waitYours(p, (n) => n.lists.includes('history*') && n.cards >= 2, 'HISTORY: what you played, as cards');
    check(history.titles.some((title) => /A Played Video/.test(title)) && history.titles.some((title) => /Pier Song/.test(title)), 'both plays are there, newest first', history.titles.join(' | '));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-10-yours-history.png') });
    // A press plays it again, as HISTORY's own [ ▶ ] does: the video goes on in your room, and the two windows are set side by
    // side with MEDIA in front (WATCHING's way), so YOURS is still there to press.
    await p.click(`${cards} [data-picture-card="b:mw-1"] [data-picture-card-press]`).catch(() => undefined);
    const replayed = await roomShows(p, 'A Played Video');
    check(replayed.shows, 'a press on a play puts it on again in your room', JSON.stringify(replayed));
    let beside = null;
    for (let i = 0; i < 40; i += 1) {
      beside = await p.evaluate(({ WIN }) => {
        const media = document.querySelector(WIN)?.getBoundingClientRect();
        const room = document.querySelector('[data-dock-window="stream"]')?.getBoundingClientRect();
        if (!media || !room) return null;
        const key = document.querySelector(`${WIN} [data-media-window-yours-list="youtube"]`)?.getBoundingClientRect();
        const top = key ? document.elementFromPoint(key.left + key.width / 2, key.top + key.height / 2) : null;
        return { apart: media.right <= room.left + 1 || room.right <= media.left + 1, reachable: top !== null && top.closest('[data-media-window-yours-list]') !== null };
      }, { WIN });
      if (beside?.apart && beside?.reachable) break;
      await sleep(250);
    }
    check(beside?.apart === true && beside?.reachable === true, 'your room and MEDIA side by side, YOURS still in reach', JSON.stringify(beside));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-10b-yours-history-played.png') });

    await p.click(listKey('youtube'));
    const tube = await waitYours(p, (n) => n.lists.includes('youtube*') && n.cards >= 1, "YOUR YOUTUBE: your channels' videos as the grid's own cards");
    check(tube.titles.some((title) => /From Your Channel/.test(title)), 'the kept copy\'s videos are there', tube.titles.join(' | '));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-11-yours-youtube.png') });

    // Esc shuts it from inside, and the feed is back; the key opens it again, and a second press shuts it.
    await p.focus(listKey('up-next'));
    await p.keyboard.press('Escape');
    await waitYours(p, (n) => !n.open && n.key === 'false' && !n.gridHidden, 'Esc shuts YOURS and the feed is back');
    check((await p.$(WIN)) !== null, 'and the window stays open');
    await p.click(yoursKey);
    await waitYours(p, (n) => n.open, 'the key opens it again');
    await p.click(`${WIN} [data-media-window-filters-key]`);
    await waitYours(p, (n) => !n.open, 'FILTERS shuts YOURS (one fold at a time)');
    await p.click(yoursKey);
    const again = await p.$eval(`${WIN} [data-media-window-filters]`, (node) => node.hidden).catch(() => null);
    check(again === true, 'and YOURS shuts FILTERS', String(again));
    await p.click(yoursKey);
    await waitYours(p, (n) => !n.open && n.key === 'false', 'a second press shuts it');


    // 390 wide with YOURS open: nothing scrolls sideways.
    await p.click(yoursKey);
    await p.setViewportSize({ width: 390, height: 844 });
    await sleep(800);
    const wide = await p.evaluate(() => ({ scroll: document.documentElement.scrollWidth, view: window.innerWidth }));
    check(wide.scroll <= wide.view, '390 wide, YOURS open: no sideways scroll', `${wide.scroll} in ${wide.view}`);

    // QUEUE's own PLAYLISTS tab, which YOURS borrows with `only`, draws as it did without it: every playlist, each shut. The QUEUE
    // window is opened by its own address (the room's [ QUEUE ] key is the room's queue pop-up, not this window).
    await p.setViewportSize({ width: 1366, height: 900 });
    await p.goto(`${BASE}/forum?queues=playlists`, { waitUntil: 'load', timeout: 120000 });
    const queueWin = '[data-dock-window="queue"]';
    let queueLists = [];
    for (let i = 0; i < 60 && queueLists.length < 2; i += 1) {
      await sleep(250);
      queueLists = await p.$$eval(`${queueWin} [data-queue-playlists] [data-playlist]`, (rows) => rows.map((row) => `${row.getAttribute('data-playlist')}:${row.querySelector('[data-playlist-open]')?.getAttribute('aria-expanded')}`)).catch(() => []);
    }
    const queueTabs = await p.$$eval(`${queueWin} [role="tab"]`, (tabs) => tabs.map((each) => `${(each.textContent ?? '').trim()}${each.getAttribute('aria-selected') === 'true' ? '*' : ''}`)).catch(() => []);
    check(queueLists.join(' ') === 'LATE NIGHT:false MORNING:false', "QUEUE's PLAYLISTS tab without `only`: every playlist, each shut, as before", `${queueLists.join(' ')} tabs: ${queueTabs.join(' ')}`);
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'media-window-12q-queue-playlists.png') });
    await ctx.close();

    // Signed out (coordinator-1206, (C)): UP NEXT and HISTORY work in the browser without an account, so they show; PLAYLISTS,
    // KEPT and YOUR YOUTUBE say what an account adds, with LOG IN, in their place.
    const out = await newContext(browser);
    await out.addInitScript(() => {
      if (localStorage.getItem('mw-yours-out-seeded') !== null) return;
      localStorage.setItem('mw-yours-out-seeded', '1');
      const at = new Date(Date.now() - 5 * 60_000).toISOString();
      const play = { id: 'b:mw-out-1', kind: 'song', ref: `${location.origin}/drive-audio/visitor-song.mp3`, title: 'A Visitor Song', maker: 'A Band', picture: null, how: 'yourself', whereLabel: 'MEDIA', whereHref: null, addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: at, stoppedAt: null, leftAtSeconds: null, lengthSeconds: 200 };
      localStorage.setItem('debaser.plays.mock.v1', JSON.stringify([play]));
    });
    const q = await newPage(out);
    await openFromDock(q);
    await shutFirstLook(q);
    await q.click(yoursKey).catch(() => undefined);
    const guest = await waitYours(q, (n) => n.open && n.lists.length > 0 && (n.cards >= 1 || n.empty !== null), 'signed out: YOURS opens on UP NEXT with its own list (cards or its empty words)');
    check(guest.lists.join(' ') === 'up-next* playlists kept history youtube', 'signed out: the same five keys, UP NEXT lit', guest.lists.join(' '));
    check(guest.account === null, 'signed out: UP NEXT is not swapped for the account words', guest.account ?? '');
    if (SHOTS) await q.screenshot({ path: join(SHOTS, 'media-window-12-yours-signed-out.png') });
    await q.click(listKey('history')).catch(() => undefined);
    const visitorHistory = await waitYours(q, (n) => n.lists.includes('history*') && n.cards >= 1, 'signed out: HISTORY shows what this browser played');
    check(visitorHistory.titles.some((title) => /A Visitor Song/.test(title)) && visitorHistory.account === null, "signed out: the browser's play is there", visitorHistory.titles.join(' | '));
    for (const which of ['playlists', 'kept', 'youtube']) {
      await q.click(listKey(which)).catch(() => undefined);
      const shown = await waitYours(q, (n) => n.lists.includes(`${which}*`) && n.account !== null, `signed out: ${which.toUpperCase()} says what an account adds`);
      check(shown.cards === 0 && /LOG IN/.test(shown.account ?? ''), `signed out: ${which.toUpperCase()} lists nothing and has LOG IN`, JSON.stringify({ cards: shown.cards, account: shown.account }));
      if (SHOTS && which === 'playlists') await q.screenshot({ path: join(SHOTS, 'media-window-12b-yours-signed-out-playlists.png') });
    }
    await out.close();
  });

  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  if (loadFails.length > 0) console.log(`  (loads refused: ${loadFails.slice(0, 8).join(' | ')})`);
  if (consoleErrors.length > 0) console.log(`  (console errors: ${consoleErrors.slice(0, 8).join(' | ')})`);
  console.log(`\n${passed} passed, ${failed} failed (players asked for: ${framesAsked.length})`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
