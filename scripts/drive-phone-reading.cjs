/*
 * READING AND MAKING on the phone (SPEC-android-app.md, step 10; android-step10-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-reading.cjs --serve [--port 3379] [--also scripts/drive-phone-people.cjs]
 *   node scripts/drive-phone-reading.cjs --base http://localhost:3379
 * `--also`: after its own steps, runs those drives against the same mock server (each with `--base <it>`). Never point it at
 * the live site: every request to another host is stopped.
 *
 * Seeded in this browser: DRIVE B and DRIVE C (each has seen the phone's PRIVACY first look), signed in as C. Steps (10a):
 *   1. The forward: a phone asking for /recommendations (and ?open=x), /projects, /projects/debaser, /concepts, /notes and
 *      /links is sent (307) to the same address under /m; a computer is not; a window's word (`?music=1`) stays.
 *   2. PROJECTS: /m/projects lists THE PROJECTS; a tap on the project's row opens /m/projects/debaser without loading a
 *      page, its shelves listed; both wholly on the screen, no sideways scroll at 390 and 360.
 *   3. The shelves: the NOTES tile opens /m/notes (no page load) and a note opens under its title; the LINKS chip opens
 *      /m/links (no page load); its FORUM link opens /m/forum (no page load). No sideways scroll on either.
 *   4. CONCEPTS: /m/concepts shows the SHEET INDEX and REQUESTS; no sideways scroll at 390 and 360.
 *   5. RECOMMENDATIONS: /m/recommendations shows PUBLIC, FOR YOU and SENT and MAKE A RECOMMENDATION, which opens its pop-up
 *      wholly on the screen at 390 and 360; no sideways scroll.
 *   6. HOME: the PROJECTS and RECOMMENDATIONS tiles open their phone screens (no DESKTOP tag).
 *   7. DOCS (10b): a phone asking for /docs (?folder= kept), /docs/<id>, /lore and /lore/<slug> goes under /m; a computer,
 *      a window's word and a deeper address do not. /m/docs: FOLDERS, the LORE folder and THE GLASS CORRIDOR each open with
 *      no page load; no sideways scroll at 390 and 360.
 *   8. LORE (10b): /m/lore has the shelf strip and its pages; HEXHAM GRID opens /m/lore/hexham-grid with no page load.
 *   9. A new document (10b): as C, [ + NEW ] opens its pop-up wholly on the screen; MAKE opens /m/docs/<id>, whose editor
 *      takes typed words.
 *  9b. DISCOVER (10b2): a phone asking for /discover (its recipe's words kept) goes to /m/discover; a computer and a
 *      window's word do not. On /m/discover (the mock map, list view) a word in MOST USED WORDS opens it with no page
 *      load and the address stays under /m; [ MAP ] switches the view the same way; no sideways scroll at 390 and 360.
 * 9b2. COPY LINK on /m/discover copies the desktop address (/discover with the same words), not the /m one (R1205-02);
 *      on the desktop /discover (opened with ?layout=desktop) it still copies the page's own address.
 *  9c. FILES (10c): a phone asking for /files (`?kind=`, `?cat=`, `?tag=` kept) goes to /m/files; a computer, a window's
 *      word and a file's own address (/files/x) do not. On /m/files a section's [ ALL n ] opens it with no page load and the
 *      address stays under /m; as C, + UPLOAD opens its pop-up wholly on the screen at 390 and 360; no sideways scroll.
 *  9d. READ (10d): a phone asking for /read, /read/<ref> and /comic, /comic/<c>, /comic/<c>/<p> (their words kept) goes to
 *      /m; a computer, a window's word, /comic/studio and /comic/x do not. Your own file (kept in this browser's IndexedDB)
 *      opens at /m/read?file= with nothing uploaded; the reader fills the room above the foot; at= and h= are kept; BACK
 *      (nothing behind it) and the shelf's BOOK PAGE reach the book's page on the phone (10d2); a bare work's own router.replace lands
 *      on /m/read/<copy> with no page load.
 *  9e. COMIC (10d): /m/comic lists the chapters; /m/comic?panel=<id> lands on /m/comic/1/2 with the panel kept; its WHO
 *      link opens /m/lore/<slug>; no sideways scroll.
 *  9f. BOOK (10d2): a phone asking for /media/book/<ref> (`?show=`, `?at=` kept) goes to /m/media/book/<ref>; a computer and
 *      a window's word do not. The book page draws (the book info stood in); READ YOUR OWN COPY opens /m/read?for=<work>,
 *      BACK TO MEDIA opens /m/media, an old highlight link (`?at=`) lands on /m/read/<ref>, each with no page load.
 *  9g. DESKTOP (R1205-04): on another phone, the top line's DESKTOP on /m/media/book/<ref>?show= and on /m/comic/1/2?panel=
 *      opens /media/book/<ref>?show= and /comic/1/2?panel= on the desktop (the same thing, words kept), not MEDIA or COMIC.
 *  10. Keys 44 px on every screen above, no desktop window on /m, no page errors.
 * FOR YOU (14a), in a phone browser of its own, signed in as C with a play history kept in this browser (the mock site's
 * history), the search and live routes answered by stand-ins (no outside fetch):
 *  F1. /m/discover shows FOR YOU above the map with its MEDIA, SONGS and BOOKS lanes, a why-line under each pick, not the
 *      "nothing to go on" line.
 *  F2. With HISTORY open and every lane's [ MORE ] pressed: no sideways scroll at 390 and 360; a pick's [ ⋯ ] list opens
 *      wholly on the screen.
 *  F3. NOT FOR ME, tapped in that list, takes the pick out of its lane at once, and it stays out on the next visit.
 *  F4. A pick, tapped, stays on the phone: a MEDIA pick stays on /m/discover with no page load; a song plays in the phone's
 *      music bar and the screen stays; a book opens /m/media/book/<id> with no page load.
 *  F5. Keys 44 px in FOR YOU (its [ ⋯ ] list open too), no desktop window, no page errors.
 * `--foryou-only` runs F1-F5 alone.
 *  11. A computer: /projects, /projects/debaser, /concepts, /notes, /links and /recommendations each draw their desktop
 *      window; the window's HTML is kept (Temp/drive-phone-reading/desktop-html.json) so a red-green run can compare it
 *      byte for byte with the code before the change.
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync, execSync } = require('node:child_process');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3379');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
const ALSO = opt('--also', '').split(',').filter(Boolean);
const FORYOU_ONLY = args.includes('--foryou-only');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-reading: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-reading');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const HOUSE = 'debaser-site';
const B = 'drive-b';
const C = 'drive-c';
const DESKTOP_PAGES = ['/projects', '/projects/debaser', '/concepts', '/notes', '/links', '/recommendations'];
/** Step 10b's addresses (the mock store's lore pages; a mock document id's shape). */
const DOCS_PAGES = ['/docs', '/docs?folder=shared', '/docs/doc-abcd1234', '/lore', '/lore/the-glass-corridor'];
const LORE_FOLDER = '00000000-0000-4000-8000-00000000d0c1';
/** Step 10b2's addresses: DISCOVER plain, and with recipe words. */
const DISCOVER_PAGES = ['/discover', '/discover?tag=space&view=list', '/discover?must=calm&must=tape&sort=new'];
/** Step 10c's addresses: FILES plain, a section, a category, a tag. */
const FILES_PAGES = ['/files', '/files?kind=audio', '/files?cat=x', '/files?tag=lo-fi'];
/** Step 10d's book: a bare work, the copy the book route resolves it to (a stand-in), and your own file kept in this browser. */
const BARE_WORK = 'books:OL1W';
const RESOLVED_COPY = 'books:OL1W-pg345';
const OWN_HEX = 'd0'.repeat(32);
const OWN_MARKER = 'DRIVE-OWN-BOOK-MARKER-10D';
const OWN_PDF = Buffer.from(`%PDF-1.4\n%${OWN_MARKER}\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`);
/** Step 10d's addresses: READ (plain, your own file, a copy at a spot with a highlight) and COMIC (home, a panel, a chapter, a page). */
const READ_PAGES = ['/read', `/read?file=${OWN_HEX}&for=${BARE_WORK}`, `/read/${RESOLVED_COPY}?at=spot1&h=h1`, '/comic', '/comic?panel=x', '/comic/1', '/comic/1/2?panel=x'];
/** A panel on chapter 1's page 2 in the mock comic, tagged with a lore page (`comicStore`). */
const COMIC_PANEL = 'mock-p-1-2-b';
/** The mock comic's seed (app/lib/comic/mock-comic-repository.ts) with one tag, as the studio would leave it. */
function comicStore() {
  const at = new Date(Date.now() - 9000 * 60_000).toISOString();
  const page = (id, chapterId, position, releasedAt, isSpread = false) => ({ id, chapterId, position, isSpread, width: isSpread ? 6000 : 3000, height: 4500, readingWidth: 2000, readingHeight: isSpread ? 1500 : 3000, version: 1, hasCopies: true, words: '', releasedAt });
  const pages = [
    page('mock-p-1-1', 'mock-c-1', 0, at),
    page('mock-p-1-2', 'mock-c-1', 1, at),
    page('mock-p-1-3', 'mock-c-1', 2, at, true),
    page('mock-p-1-4', 'mock-c-1', 3, at),
    page('mock-p-2-1', 'mock-c-2', 0, at),
    page('mock-p-2-2', 'mock-c-2', 1, at),
  ];
  const box = [[0.05, 0.04, 0.9, 0.3], [0.05, 0.36, 0.43, 0.3], [0.52, 0.36, 0.43, 0.3], [0.05, 0.68, 0.9, 0.28]];
  return {
    volumes: [{ id: 'mock-v-1', number: 1, title: 'THE FIRST VOLUME' }],
    chapters: [
      { id: 'mock-c-1', volumeId: 'mock-v-1', number: 1, title: 'A TEST CHAPTER', coverPageId: null },
      { id: 'mock-c-2', volumeId: 'mock-v-1', number: 2, title: 'ANOTHER TEST CHAPTER', coverPageId: null },
    ],
    pages,
    panels: pages.filter((each) => !each.isSpread).flatMap((each) => box.map(([x, y, w, h], position) => ({ id: `${each.id}-${'abcd'[position]}`, pageId: each.id, position, x, y, w, h, guessed: true }))),
    tags: [{ panelId: COMIC_PANEL, docId: 'drive-doc', slug: 'hexham-grid', title: 'HEXHAM GRID' }],
    characters: [],
  };
}
/** The phone's book page drew (its screen title and the book's own section), not a "not found". */
const bookPageShows = (page) =>
  page.locator('main.phone-screen h1.phone-title', { hasText: 'BOOK' }).first().waitFor({ timeout: 60000 })
    .then(() => page.locator('main.phone-screen #book-itself').first().waitFor({ timeout: 30000 }))
    .then(() => true, () => false);
/** Step 10d2's addresses: a copy, an edition with BookEditions' filter, an old highlight link. */
const BOOK_PAGES = [`/media/book/${RESOLVED_COPY}`, '/media/book/edition:OL7247530M?show=readable', `/media/book/${BARE_WORK}?at=p12`];
/** The book info route's answer for a ref (a stand-in: no outside fetch). */
const bookItem = (ref) => ({ id: ref, platform: 'books', externalId: ref.slice('books:'.length), kind: 'text', url: 'https://openlibrary.org/works/OL1W', canonicalUrl: 'https://openlibrary.org/works/OL1W', title: 'DRIVE BOOK', creator: 'DRIVE AUTHOR', publishedAt: '2020-01-01T00:00:00.000Z', fetchedAt: new Date().toISOString() });

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const now = new Date().toISOString();
const person = (id, name) => ({ id, email: `${id}@example.test`, displayName: name, createdAt: now, salt: 'drive', secretHash: 'drive' });
const SEED = {
  'debaser.auth.mock.v1': { users: [person(B, 'DRIVE B'), person(C, 'DRIVE C')], sessionUserId: C, bannedIds: [] },
  'debaser.tour.v2': 'skipped',
  'debaser.lost-account.never.v1': '1',
  'debaser.profile.mock.v1': {
    version: 1,
    profiles: Object.fromEntries(
      [[B, 'DRIVE B'], [C, 'DRIVE C'], [HOUSE, 'DEBASER']].map(([userId, displayName]) => [userId, { userId, displayName, bio: '', tags: [], comments: [], updatedAt: now, privacySeen: true }]),
    ),
  },
};

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/** No sideways scroll at 390 and at 360. */
async function narrowBoth(page) {
  const at390 = await noSideways(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await sleep(250);
  const at360 = await noSideways(page);
  await page.setViewportSize({ width: 390, height: 800 });
  return at390 && at360;
}
const desktopWindow = (page) => page.evaluate(() => [...document.querySelectorAll('[data-dock-window]')].filter((node) => node.getClientRects().length > 0).map((node) => node.getAttribute('data-dock-window')));
const shortKeys = (page, scope) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (root === null) return ['(none)'];
    return [...root.querySelectorAll('a[href], button, input:not([type="hidden"]), textarea, select, summary')]
      // An input inside its label (the reader's file chooser, KEEP's checkbox) is tapped through the label: the label is the key.
      .map((node) => (node.tagName === 'INPUT' && node.closest('label')) || node)
      .filter((node, at, all) => all.indexOf(node) === at)
      .filter((node) => node.getClientRects().length > 0)
      // A hidden picker opened by a key beside it (DocEditor's "Picture to add": sr-only, tabindex -1) is not a key.
      .filter((node) => !(node.getAttribute('tabindex') === '-1' && node.getBoundingClientRect().width <= 1))
      .filter((node) => node.getBoundingClientRect().height < 43.5)
      .map((node) => `${(node.textContent || node.getAttribute('placeholder') || node.getAttribute('aria-label') || node.tagName).trim().slice(0, 24)}=${Math.round(node.getBoundingClientRect().height)} (${node.tagName.toLowerCase()}.${String(node.getAttribute('class') || '').split(' ').slice(0, 3).join('.')} in ${node.parentElement?.tagName.toLowerCase()})`);
  }, scope);
const onScreen = (page, selector) =>
  page.evaluate((sel) => {
    const node = document.querySelector(sel);
    if (node === null) return false;
    const r = node.getBoundingClientRect();
    return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth + 1;
  }, selector);
async function fitsBoth(page, selector) {
  const at390 = await onScreen(page, selector);
  await page.setViewportSize({ width: 360, height: 800 });
  await sleep(300);
  const at360 = await onScreen(page, selector);
  await page.setViewportSize({ width: 390, height: 800 });
  return at390 && at360;
}
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
const words = (page, selector) => page.locator(selector).first().textContent({ timeout: 15000 }).then((text) => (text ?? '').replace(/\s+/g, ' ').trim(), () => '');
/** Until React has taken this element over (its props are on it): a press before that is a plain page load or nothing. */
const hydrated = (page, selector) =>
  page
    .waitForFunction((sel) => {
      const node = document.querySelector(sel);
      return node !== null && Object.keys(node).some((key) => key.startsWith('__reactProps'));
    }, selector, { timeout: 30000 })
    .then(() => true, () => false);
const waitPath = (page, path) => page.waitForURL((url) => url.pathname === path, { timeout: 30000 }).then(() => true, () => false);

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MODERATION MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}
function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}
async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/m`, { headers: { cookie: 'debaser-layout=phone-always' } });
      if (response.ok) {
        for (const warm of ['/m/projects', '/m/projects/debaser', '/m/notes', '/m/links', '/m/concepts', '/m/recommendations', '/m/forum', '/m/docs', '/m/lore', '/m/lore/the-glass-corridor', '/m/discover', '/m/media/book/books:OL1W', ...DESKTOP_PAGES]) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

/** Where the server sends this address for this browser: the 307's target, or null when it answers the page itself. */
async function forwardOf(address, userAgent) {
  const response = await fetch(`${BASE}${address}`, { redirect: 'manual', headers: { 'user-agent': userAgent, ...(userAgent === PHONE_UA ? { cookie: 'debaser-layout=phone-always' } : {}) } });
  if (response.status !== 307) return null;
  const to = new URL(response.headers.get('location'), BASE);
  return to.pathname + to.search;
}

async function phoneSteps(browser) {
  /* 1. The forward. */
  const asked = {};
  for (const address of DESKTOP_PAGES) {
    asked[address] = await forwardOf(address, PHONE_UA);
    asked[`computer ${address}`] = await forwardOf(address, DESKTOP_UA);
  }
  asked.open = await forwardOf('/recommendations?open=x', PHONE_UA);
  asked.windowWord = await forwardOf('/projects?music=1', PHONE_UA);
  asked.recWord = await forwardOf('/recommendations?arcade=1', PHONE_UA);
  const forwarded = DESKTOP_PAGES.every((address) => asked[address] === `/m${address}` && asked[`computer ${address}`] === null);
  ok(
    '1 a phone asking for /recommendations, /projects, /projects/debaser, /concepts, /notes and /links goes to the same address under /m (?open= kept); a computer and a window\'s word do not',
    forwarded && asked.open === '/m/recommendations?open=x' && asked.windowWord === null && asked.recWord === null,
    JSON.stringify(asked),
  );

  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.route(outside, (route) => route.abort());
  // Next's dev badge sits over bottom-left keys in dev; the live site has none.
  await phone.addInitScript(() => {
    const style = document.createElement('style');
    style.textContent = 'nextjs-portal { display: none !important; }';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style));
  });
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
  await page.evaluate((seed) => {
    window.localStorage.clear();
    for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }, SEED);
  const short = {};

  /* 2. PROJECTS and the project. */
  let projects = false;
  let project = false;
  try {
    await page.goto(`${BASE}/m/projects`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-projects').getByText('THE PROJECTS').first().waitFor({ timeout: 30000 });
    const fits = await narrowBoth(page);
    short.projects = await shortKeys(page, 'main.phone-screen');
    projects = fits && (await page.locator('.phone-projects li a').count()) >= 1;
    await hydrated(page, 'main.phone-screen');
    await mark(page);
    await page.locator('.phone-projects li a').first().click();
    const arrived = await waitPath(page, '/m/projects/debaser');
    await page.locator('.phone-projects a[href="/notes"]').first().waitFor({ timeout: 30000 });
    const kept = await marked(page);
    const fitsHere = await narrowBoth(page);
    project = arrived && kept && fitsHere;
    if (!project) console.log(`      project: arrived=${arrived} kept=${kept} fits=${fitsHere}`);
    short.project = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'project-390.png') });
  } catch (error) {
    console.log(`      projects: ${error.message.split('\n')[0]}`);
  }
  ok('2 /m/projects lists THE PROJECTS; its row opens /m/projects/debaser with its shelves, no page load, no sideways scroll at 390/360', projects && project, `projects=${projects} project=${project} at ${pathOf(page)}`);

  /* 3. The shelves. */
  let notes = false;
  let links = false;
  let forum = false;
  try {
    await mark(page);
    await page.locator('.phone-projects a[href="/notes"]').last().click();
    const atNotes = await waitPath(page, '/m/notes');
    const summary = page.locator('.phone-projects details summary').first();
    await summary.waitFor({ timeout: 30000 });
    await summary.click();
    const opened = await page.locator('.phone-projects details').first().evaluate((node) => node.open);
    notes = atNotes && (await marked(page)) && opened && (await narrowBoth(page));
    short.notes = await shortKeys(page, 'main.phone-screen');
    await page.locator('.phone-projects a[href="/links"]').first().click();
    const atLinks = await waitPath(page, '/m/links');
    await page.locator('.phone-projects').getByText('THE ARCHIVE').first().waitFor({ timeout: 30000 });
    links = atLinks && (await marked(page)) && (await narrowBoth(page));
    short.links = await shortKeys(page, 'main.phone-screen');
    await page.locator('.phone-projects li a[href="/forum"]').first().click();
    forum = (await waitPath(page, '/m/forum')) && (await marked(page));
  } catch (error) {
    console.log(`      shelves: ${error.message.split('\n')[0]}`);
  }
  ok('3 NOTES opens /m/notes and a note opens; LINKS opens /m/links; its FORUM opens /m/forum; no page loads, no sideways scroll', notes && links && forum, `notes=${notes} links=${links} forum=${forum} at ${pathOf(page)}`);

  /* 4. CONCEPTS. */
  let concepts = false;
  try {
    await page.goto(`${BASE}/m/concepts`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-projects').getByText('SHEET INDEX:').first().waitFor({ timeout: 30000 });
    const said = await words(page, '.phone-projects');
    concepts = said.includes('REQUESTS') && (await narrowBoth(page));
    short.concepts = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'concepts-390.png') });
  } catch (error) {
    console.log(`      concepts: ${error.message.split('\n')[0]}`);
  }
  ok('4 /m/concepts shows the SHEET INDEX and REQUESTS, no sideways scroll at 390/360', concepts);

  /* 5. RECOMMENDATIONS. */
  let recs = false;
  let composer = false;
  try {
    await page.goto(`${BASE}/m/recommendations`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-recommendations [role="tablist"]').first().waitFor({ timeout: 30000 });
    await page.locator('.phone-recommendations').getByRole('button', { name: 'MAKE A RECOMMENDATION' }).waitFor({ timeout: 30000 });
    const tabs = await page.locator('.phone-recommendations [role="tab"]').allTextContents();
    recs = ['PUBLIC', 'FOR YOU', 'SENT'].every((tab) => tabs.some((said) => said.includes(tab))) && (await narrowBoth(page));
    short.recommendations = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'recommendations-390.png') });
    await page.locator('.phone-recommendations').getByRole('button', { name: 'MAKE A RECOMMENDATION' }).click();
    const pop = '[role="dialog"][data-popout-window]';
    await page.locator(pop).first().waitFor({ timeout: 15000 });
    composer = await fitsBoth(page, pop);
    await page.screenshot({ path: join(SHOTS, 'composer-390.png') });
    await page.keyboard.press('Escape');
  } catch (error) {
    console.log(`      recommendations: ${error.message.split('\n')[0]}`);
  }
  ok('5 /m/recommendations shows PUBLIC, FOR YOU, SENT and MAKE A RECOMMENDATION, whose pop-up is wholly on the screen at 390/360', recs && composer, `recs=${recs} composer=${composer}`);

  /* 6. HOME's tiles. */
  let tiles = false;
  try {
    await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-tile').first().waitFor({ timeout: 30000 });
    const more = page.locator('button.phone-fold-key');
    if ((await more.count()) > 0) {
      await hydrated(page, 'button.phone-fold-key');
      if ((await more.first().getAttribute('aria-expanded')) === 'false') await more.first().click();
    }
    const said = {};
    const tile = async (href) => {
      const node = page.locator(`a.phone-tile[href="${href}"]`).first();
      await node.waitFor({ timeout: 15000 }).catch(() => null);
      if ((await node.count()) === 0) {
        said[href] = 'none';
        return false;
      }
      const built = await node.getAttribute('data-built');
      const text = (await node.textContent()) ?? '';
      said[href] = `built=${built} text=${text.replace(/\s+/g, ' ').trim()}`;
      return built !== null && !text.includes('DESKTOP');
    };
    tiles = (await tile('/m/projects')) && (await tile('/m/recommendations'));
    if (!tiles) console.log(`      home: ${JSON.stringify(said)}`);
  } catch (error) {
    console.log(`      home: ${error.message.split('\n')[0]}`);
  }
  ok('6 HOME: the PROJECTS and RECOMMENDATIONS tiles open their phone screens, no DESKTOP tag', tiles);

  /* 7. DOCS (step 10b): the forward, then FOLDERS, the LORE folder and a lore page, each without a page load. */
  const docsAsked = {};
  for (const address of DOCS_PAGES) {
    docsAsked[address] = await forwardOf(address, PHONE_UA);
    docsAsked[`computer ${address}`] = await forwardOf(address, DESKTOP_UA);
  }
  docsAsked.windowWord = await forwardOf('/docs?music=1', PHONE_UA);
  docsAsked.deeper = await forwardOf('/lore/a/b', PHONE_UA);
  const docsForwarded = DOCS_PAGES.every((address) => docsAsked[address] === `/m${address}` && docsAsked[`computer ${address}`] === null) && docsAsked.windowWord === null && docsAsked.deeper === null;
  let docs = false;
  try {
    await page.goto(`${BASE}/m/docs`, { waitUntil: 'domcontentloaded' });
    const folders = page.locator('.phone-docs a[href="/docs?folder=shared"]').first();
    await folders.waitFor({ timeout: 30000 });
    await hydrated(page, '.phone-docs a[href="/docs?folder=shared"]');
    const fits = await narrowBoth(page);
    short.docs = await shortKeys(page, 'main.phone-screen');
    await mark(page);
    await folders.click();
    const atFolders = await waitPath(page, '/m/docs');
    const lore = page.locator(`.phone-docs a[href="/docs?folder=${LORE_FOLDER}"]`).first();
    await lore.waitFor({ timeout: 30000 });
    await lore.click();
    await page.waitForURL((url) => url.searchParams.get('folder') === LORE_FOLDER, { timeout: 30000 });
    const row = page.locator('.phone-docs a[href="/lore/the-glass-corridor"]').first();
    await row.waitFor({ timeout: 30000 });
    await row.click();
    const atPage = await waitPath(page, '/m/lore/the-glass-corridor');
    await page.locator('.phone-docs .docs-title').getByText('THE GLASS CORRIDOR').first().waitFor({ timeout: 30000 });
    const kept = await marked(page);
    const fitsPage = await narrowBoth(page);
    short.lorePage = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'lore-page-390.png') });
    docs = fits && atFolders && atPage && kept && fitsPage;
    if (!docs) console.log(`      docs: fits=${fits} folders=${atFolders} page=${atPage} kept=${kept} fitsPage=${fitsPage}`);
  } catch (error) {
    console.log(`      docs: ${error.message.split('\n')[0]}`);
  }
  ok('7 a phone asking for /docs (?folder= kept), a document, /lore and a lore page goes under /m (a computer, a window\'s word and a deeper address do not); FOLDERS, LORE and THE GLASS CORRIDOR open with no page load, no sideways scroll', docsForwarded && docs, JSON.stringify(docsAsked));

  /* 8. The lore shelf. */
  let loreShelf = false;
  try {
    await page.goto(`${BASE}/m/lore`, { waitUntil: 'domcontentloaded' });
    const row = page.locator('.phone-docs a[href="/lore/hexham-grid"]').first();
    await row.waitFor({ timeout: 30000 });
    await hydrated(page, '.phone-docs a[href="/lore/hexham-grid"]');
    const strip = (await page.locator('.phone-docs a[href="/notes"]').count()) > 0;
    const fits = await narrowBoth(page);
    short.lore = await shortKeys(page, 'main.phone-screen');
    await mark(page);
    await row.click();
    const arrived = await waitPath(page, '/m/lore/hexham-grid');
    await page.locator('.phone-docs .docs-title').getByText('HEXHAM GRID').first().waitFor({ timeout: 30000 });
    loreShelf = strip && fits && arrived && (await marked(page));
    if (!loreShelf) console.log(`      lore: strip=${strip} fits=${fits} arrived=${arrived}`);
  } catch (error) {
    console.log(`      lore: ${error.message.split('\n')[0]}`);
  }
  ok('8 /m/lore: the shelf strip and its pages; HEXHAM GRID opens /m/lore/hexham-grid with no page load, no sideways scroll', loreShelf);

  /* 9. A new document: [ + NEW ]'s pop-up on the screen, MAKE opens /m/docs/<id>, and the editor takes words. */
  let made = false;
  try {
    await page.goto(`${BASE}/m/docs`, { waitUntil: 'domcontentloaded' });
    const key = page.locator('.phone-docs').getByRole('button', { name: 'New document' });
    await key.waitFor({ timeout: 30000 });
    await hydrated(page, '.phone-docs button[aria-label="New document"]');
    await key.click();
    const pop = '[role="dialog"][data-popout-window]';
    await page.locator(pop).first().waitFor({ timeout: 15000 });
    const fitsPop = await fitsBoth(page, pop);
    await page.locator(`${pop} input`).first().fill('DRIVE NOTE');
    await page.locator(`${pop} button[type="submit"]`).first().click();
    await page.waitForURL((url) => /^\/m\/docs\/[^/]+$/.test(url.pathname), { timeout: 30000 });
    const editor = page.locator('.phone-docs .ProseMirror[contenteditable="true"]').first();
    await editor.waitFor({ timeout: 30000 });
    await editor.click();
    await page.keyboard.type('words from a phone');
    await sleep(500);
    const typed = ((await editor.textContent()) ?? '').includes('words from a phone');
    const fits = await narrowBoth(page);
    short.doc = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'doc-390.png') });
    made = fitsPop && typed && fits;
    if (!made) console.log(`      new doc: pop=${fitsPop} typed=${typed} fits=${fits} at ${pathOf(page)}`);
  } catch (error) {
    console.log(`      new doc: ${error.message.split('\n')[0]}`);
  }
  ok('9 as C, [ + NEW ] opens its pop-up wholly on the screen at 390/360; MAKE opens /m/docs/<id>, whose editor takes typed words; no sideways scroll', made, `at ${pathOf(page)}`);

  /* 9b. DISCOVER: the forward, a word picked and the view switched, each with no page load and under /m. */
  const discoverAsked = {};
  for (const address of DISCOVER_PAGES) {
    discoverAsked[address] = await forwardOf(address, PHONE_UA);
    discoverAsked[`computer ${address}`] = await forwardOf(address, DESKTOP_UA);
  }
  discoverAsked.windowWord = await forwardOf('/discover?tag=space&music=1', PHONE_UA);
  const discoverForwarded = DISCOVER_PAGES.every((address) => discoverAsked[address] === `/m${address}` && discoverAsked[`computer ${address}`] === null) && discoverAsked.windowWord === null;
  let discover = false;
  let copiedLink = null;
  let copyDesktop = false;
  let copiedOnDesktop = null;
  try {
    await page.goto(`${BASE}/m/discover?view=list`, { waitUntil: 'domcontentloaded' });
    // A word chip: its [ + ] key (Add <word> to the recipe) is beside it; an item's own key is not one.
    const chip = '.phone-discover span:has(> button[aria-label$=" to the recipe"]) > button[aria-label^="Go to "]';
    await page.locator(chip).first().waitFor({ timeout: 60000 });
    await hydrated(page, chip);
    const fits = await narrowBoth(page);
    short.discover = await shortKeys(page, 'main.phone-screen');
    await mark(page);
    const word = ((await page.locator(chip).first().textContent()) ?? '').trim();
    await page.locator(chip).first().click();
    const picked = await page.waitForURL((url) => url.pathname === '/m/discover' && url.searchParams.get('tag') !== null, { timeout: 30000 }).then(() => true, () => false);
    const map = page.locator('.phone-discover [role="group"][aria-label="Show words as"] button').first();
    await map.click();
    const mapped = await page.waitForURL((url) => url.pathname === '/m/discover' && url.searchParams.get('view') === null && url.searchParams.get('tag') !== null, { timeout: 30000 }).then(() => true, () => false);
    const kept = await marked(page);
    const fitsMap = await narrowBoth(page);
    await page.screenshot({ path: join(SHOTS, 'discover-390.png') });
    discover = fits && picked && mapped && kept && fitsMap;
    if (!discover) console.log(`      discover: fits=${fits} picked=${picked} mapped=${mapped} kept=${kept} fitsMap=${fitsMap} word=${word} at ${page.url()}`);
    // COPY LINK (R1205-02): what it hands the clipboard, caught by a stand-in writeText.
    await page.evaluate(() => {
      window.__copied = null;
      navigator.clipboard.writeText = async (text) => { window.__copied = text; };
    });
    await page.locator('.phone-discover button', { hasText: 'COPY LINK' }).first().click();
    await page.waitForFunction(() => window.__copied !== null, null, { timeout: 10000 }).catch(() => {});
    copiedLink = await page.evaluate(() => window.__copied);
    const here = new URL(page.url());
    const link = copiedLink ? new URL(copiedLink) : null;
    const fromPhone = link !== null && link.origin === here.origin && link.pathname === '/discover' && link.searchParams.toString() === here.searchParams.toString();
    // The desktop page (opened for this visit with ?layout=desktop) still copies its own address exactly.
    await page.goto(`${BASE}/discover?tag=space&view=list&layout=desktop`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const copyKey = page.locator('button', { hasText: 'COPY LINK' }).first();
    await copyKey.waitFor({ timeout: 60000 });
    await hydrated(page, 'button');
    await page.evaluate(() => {
      window.__copied = null;
      navigator.clipboard.writeText = async (text) => { window.__copied = text; window.__hrefAtCopy = window.location.href; };
    });
    await copyKey.click();
    await page.waitForFunction(() => window.__copied !== null, null, { timeout: 10000 }).catch(() => {});
    copiedOnDesktop = await page.evaluate(() => window.__copied);
    // The address in the bar at the moment of the copy (the page may settle its words afterwards).
    const hrefAtCopy = await page.evaluate(() => window.__hrefAtCopy ?? null);
    copyDesktop = fromPhone && hrefAtCopy !== null && new URL(hrefAtCopy).pathname === '/discover' && copiedOnDesktop === hrefAtCopy;
    if (!copyDesktop) console.log(`      copy link: fromPhone=${fromPhone} hrefAtCopy=${hrefAtCopy} now=${page.url()}`);
  } catch (error) {
    console.log(`      discover: ${error.message.split('\n')[0]} at ${page.url()}`);
  }
  ok('9b a phone asking for /discover (recipe words kept) goes to /m/discover (a computer and a window\'s word do not); a word picked and [ MAP ] each stay on /m/discover with no page load; no sideways scroll', discoverForwarded && discover, JSON.stringify(discoverAsked));
  ok('9b2 on /m/discover, COPY LINK copies the desktop address (/discover, the same recipe words): a computer opens the desktop page, a phone is forwarded back; the desktop /discover still copies its own address', copyDesktop, `copied ${copiedLink}; on the desktop page ${copiedOnDesktop}`);

  /* 9c. FILES: the forward, a section opened with no page load and under /m, + UPLOAD's pop-up on the screen. */
  const filesAsked = {};
  for (const address of FILES_PAGES) {
    filesAsked[address] = await forwardOf(address, PHONE_UA);
    filesAsked[`computer ${address}`] = await forwardOf(address, DESKTOP_UA);
  }
  filesAsked.windowWord = await forwardOf('/files?music=1', PHONE_UA);
  filesAsked.aFile = await forwardOf('/files/x', PHONE_UA);
  const filesForwarded = FILES_PAGES.every((address) => filesAsked[address] === `/m${address}` && filesAsked[`computer ${address}`] === null) && filesAsked.windowWord === null && filesAsked.aFile === null;
  let files = false;
  try {
    // A dev server compiles /m/files on its first visit: a fresh copy can take more than the usual 30 s.
    await page.goto(`${BASE}/m/files`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const section = '.phone-files a[href^="/m/files?kind="]';
    await page.locator(section).first().waitFor({ timeout: 60000 });
    await hydrated(page, section);
    const fits = await narrowBoth(page);
    short.files = await shortKeys(page, 'main.phone-screen');
    await mark(page);
    const href = await page.locator(section).first().getAttribute('href');
    const kind = new URL(href, BASE).searchParams.get('kind');
    await page.locator(section).first().click();
    const opened = await page.waitForURL((url) => url.pathname === '/m/files' && url.searchParams.get('kind') === kind, { timeout: 30000 }).then(() => true, () => false);
    const kept = await marked(page);
    const fitsSection = await narrowBoth(page);
    short.filesSection = await shortKeys(page, 'main.phone-screen');
    const upload = page.locator('.phone-files button[data-main-key]').filter({ hasText: 'UPLOAD' }).first();
    let fitsPop = false;
    if ((await upload.count()) > 0) {
      await upload.click();
      const pop = '[role="dialog"][data-popout-window]';
      await page.locator(pop).first().waitFor({ timeout: 15000 });
      fitsPop = await fitsBoth(page, pop);
      await page.keyboard.press('Escape');
    } else {
      // A section of audio offers + NEW FILE instead (the shelf): back to the front page, where + UPLOAD is.
      await page.goto(`${BASE}/m/files`, { waitUntil: 'domcontentloaded' });
      await hydrated(page, '.phone-files button[data-main-key]');
      await page.locator('.phone-files button[data-main-key]').filter({ hasText: 'UPLOAD' }).first().click();
      const pop = '[role="dialog"][data-popout-window]';
      await page.locator(pop).first().waitFor({ timeout: 15000 });
      fitsPop = await fitsBoth(page, pop);
      await page.keyboard.press('Escape');
    }
    await page.screenshot({ path: join(SHOTS, 'files-390.png') });
    files = fits && opened && kept && fitsSection && fitsPop;
    if (!files) console.log(`      files: fits=${fits} opened=${opened} kept=${kept} fitsSection=${fitsSection} pop=${fitsPop} kind=${kind} at ${page.url()}`);
  } catch (error) {
    console.log(`      files: ${error.message.split('\n')[0]} at ${page.url()}`);
  }
  ok('9c a phone asking for /files (?kind=, ?cat=, ?tag= kept) goes to /m/files (a computer, a window\'s word and /files/x do not); a section opens with no page load under /m; as C, + UPLOAD\'s pop-up wholly on the screen at 390/360; no sideways scroll', filesForwarded && files, JSON.stringify(filesAsked));

  /* 9d. READ and COMIC (10d): the forward, and the reader's and the comic's own moves landing under /m with their words. */
  const readAsked = {};
  for (const address of READ_PAGES) {
    readAsked[address] = await forwardOf(address, PHONE_UA);
    readAsked[`computer ${address}`] = await forwardOf(address, DESKTOP_UA);
  }
  readAsked.windowWord = await forwardOf('/read?music=1', PHONE_UA);
  readAsked.studio = await forwardOf('/comic/studio', PHONE_UA);
  readAsked.notANumber = await forwardOf('/comic/x', PHONE_UA);
  const readForwarded = READ_PAGES.every((address) => readAsked[address] !== null && decodeURIComponent(readAsked[address]) === `/m${address}` && readAsked[`computer ${address}`] === null) && readAsked.windowWord === null && readAsked.studio === null && readAsked.notANumber === null;

  // The book route answers from stand-ins: a bare work resolves to a copy; a copy is "not found" (no outside fetch).
  await phone.route('**/api/web/book/epub?**', (route) => {
    const ref = new URL(route.request().url()).searchParams.get('ref');
    if (ref === BARE_WORK) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ redirect: `/read/${RESOLVED_COPY}` }) });
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'NOT FOUND (DRIVE STAND-IN)' }) });
  });
  await phone.route('**/api/web/book/info?**', (route) => {
    const ref = new URL(route.request().url()).searchParams.get('ref') ?? '';
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item: bookItem(ref) }) });
  });
  const read = { own: false, height: false, uploaded: null, shelf: false, words: false, back: false, bare: false };
  let readDetail = '';
  try {
    // Your own file, kept in this browser's IndexedDB as the reader keeps one (own-library.ts), opened by `?file=`.
    await page.goto(`${BASE}/m/read`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.evaluate(async ({ hex, bytes, work }) => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('debaser-own-books', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('files', { keyPath: 'ref' });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const file = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      await new Promise((resolve, reject) => {
        const transaction = db.transaction('files', 'readwrite');
        transaction.objectStore('files').put({ ref: `own:${hex}`, name: 'DRIVE BOOK.pdf', size: file.size, keptAt: new Date().toISOString(), match: { work, title: 'DRIVE BOOK', author: 'DRIVE', cover: null, editions: null }, file });
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
      db.close();
    }, { hex: OWN_HEX, bytes: [...OWN_PDF], work: BARE_WORK });
    const sent = [];
    const listen = (request) => {
      const body = request.postDataBuffer();
      if (body && (body.length >= OWN_PDF.length || body.includes(OWN_MARKER))) sent.push(`${request.method()} ${request.url()} ${body.length}`);
    };
    page.on('request', listen);
    await page.goto(`${BASE}/m/read?file=${OWN_HEX}`, { waitUntil: 'domcontentloaded' });
    read.own = await page.getByText('DRIVE BOOK', { exact: false }).first().waitFor({ timeout: 60000 }).then(() => true, () => false);
    await sleep(3000);
    page.off('request', listen);
    read.uploaded = sent;
    // The reader fills the room between the title line and the foot: not 0, not under the foot.
    const box = await page.evaluate(() => {
      const reader = document.querySelector('.phone-read > *');
      const title = document.querySelector('.phone-screen-fill > .phone-title-line');
      const foot = document.querySelector('.phone-foot');
      if (!reader || !title) return null;
      const r = reader.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), titleBottom: Math.round(title.getBoundingClientRect().bottom), footTop: foot ? Math.round(foot.getBoundingClientRect().top) : window.innerHeight };
    });
    read.height = box !== null && box.height >= 300 && box.top >= box.titleBottom - 1 && box.bottom <= box.footTop + 1;
    const fitsOwn = await narrowBoth(page);
    short.readOwn = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'read-own-390.png') });
    // The shelf (YOUR FILES): its BOOK PAGE link reaches the book's page on the phone (10d2), never a dead end.
    await page.goto(`${BASE}/m/read`, { waitUntil: 'domcontentloaded' });
    const bookPage = page.locator('.phone-read a[aria-label^="BOOK PAGE"]').first();
    await bookPage.waitFor({ timeout: 60000 });
    await hydrated(page, '.phone-read a[aria-label^="BOOK PAGE"]');
    short.readShelf = await shortKeys(page, 'main.phone-screen');
    const fitsShelf = await narrowBoth(page);
    await bookPage.click();
    read.shelf = (await page.waitForURL((url) => decodeURIComponent(url.pathname) === `/m/media/book/${BARE_WORK}`, { timeout: 60000 }).then(() => true, () => false)) && (await bookPageShows(page));
    // A book with a spot and a highlight keeps both words; [ ◀ BACK ] from a tab with nothing behind it reaches the book page.
    // Opened the way a link to a new tab opens it (window.open), so nothing is behind it (history.length 1).
    const [fresh] = await Promise.all([phone.waitForEvent('page'), page.evaluate((url) => { window.open(url, '_blank', 'noopener'); }, `${BASE}/m/read/${RESOLVED_COPY}?at=spot1&h=h1`)]);
    fresh.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
    await fresh.waitForLoadState('domcontentloaded');
    read.alone = await fresh.evaluate(() => window.history.length);
    const backKey = fresh.locator('.phone-read button', { hasText: '◀ BACK' }).first();
    await backKey.waitFor({ timeout: 60000 });
    await hydrated(fresh, '.phone-read button');
    await sleep(2000);
    const there = new URL(fresh.url());
    read.words = decodeURIComponent(there.pathname) === `/m/read/${RESOLVED_COPY}` && there.searchParams.get('at') === 'spot1' && there.searchParams.get('h') === 'h1';
    const fitsBook = await narrowBoth(fresh);
    await backKey.click();
    read.back = read.alone === 1 && (await fresh.waitForURL((url) => decodeURIComponent(url.pathname) === `/m/media/book/${RESOLVED_COPY}`, { timeout: 60000 }).then(() => true, () => false)) && (await bookPageShows(fresh));
    await fresh.close();
    // A bare work: the reader's own router.replace to /read/<copy> lands on /m/read/<copy>, with no page load.
    await page.goto(`${BASE}/m/read/${BARE_WORK}`, { waitUntil: 'domcontentloaded' });
    await mark(page);
    read.bare = (await page.waitForURL((url) => decodeURIComponent(url.pathname) === `/m/read/${RESOLVED_COPY}`, { timeout: 60000 }).then(() => true, () => false)) && (await marked(page));
    readDetail = `box=${JSON.stringify(box)} fits=${fitsOwn}/${fitsShelf}/${fitsBook} at ${page.url()}`;
    read.height = read.height && fitsOwn && fitsShelf && fitsBook;
  } catch (error) {
    readDetail = `${error.message.split('\n')[0]} at ${page.url()}`;
  }
  const readPass = read.own && read.height && Array.isArray(read.uploaded) && read.uploaded.length === 0 && read.shelf && read.words && read.back && read.bare;
  if (!readPass) console.log(`      read: ${JSON.stringify(read)} ${readDetail}`);
  ok('9d a phone asking for /read and /comic (their words kept) goes to /m (a computer, a window\'s word, /comic/studio and /comic/x do not); your own file opens from this browser with nothing uploaded; the reader fills the room above the foot; at= and h= kept; BACK and the shelf\'s BOOK PAGE reach the book\'s page on the phone; a bare work lands on /m/read/<copy> with no page load', readForwarded && readPass, JSON.stringify(readAsked));

  // COMIC: a panel tagged with a lore page (the mock store, seeded as the studio would leave it).
  let comic = false;
  let comicDetail = '';
  try {
    await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((store) => window.localStorage.setItem('debaser.site.comic.mock.v1', JSON.stringify(store)), comicStore());
    await page.goto(`${BASE}/m/comic`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.getByText('A TEST CHAPTER').first().waitFor({ timeout: 60000 });
    const fitsHome = await narrowBoth(page);
    short.comic = await shortKeys(page, 'main.phone-screen');
    // A board thread's panel: ComicHome's router.replace to /comic/1/2?panel=... lands on the phone's chapter screen.
    await page.goto(`${BASE}/m/comic?panel=${COMIC_PANEL}`, { waitUntil: 'domcontentloaded' });
    const landed = await page.waitForURL((url) => url.pathname === '/m/comic/1/2' && url.searchParams.get('panel') === COMIC_PANEL, { timeout: 60000 }).then(() => true, () => false);
    // Its pane at the foot names the lore page; the link opens /m/lore/<slug>.
    const who = page.locator('.phone-comic a[href="/lore/hexham-grid"]:visible').first();
    await who.waitFor({ timeout: 30000 });
    const fitsChapter = await narrowBoth(page);
    short.comicChapter = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'comic-390.png') });
    await who.click();
    const lore = await page.waitForURL((url) => url.pathname === '/m/lore/hexham-grid', { timeout: 30000 }).then(() => true, () => false);
    comic = fitsHome && landed && fitsChapter && lore;
    comicDetail = `fitsHome=${fitsHome} landed=${landed} fitsChapter=${fitsChapter} lore=${lore} at ${page.url()}`;
  } catch (error) {
    comicDetail = `${error.message.split('\n')[0]} at ${page.url()}`;
  }
  if (!comic) console.log(`      comic: ${comicDetail}`);
  ok('9e /m/comic lists the chapters; /m/comic?panel=<id> lands on /m/comic/<c>/<p> with the panel kept; its WHO link opens /m/lore/<slug>; no sideways scroll', comic, comicDetail);

  /* 9f. BOOK (10d2): a book's page under /m/media, and its own links and moves staying on the phone. */
  const bookAsked = {};
  for (const address of BOOK_PAGES) {
    bookAsked[address] = await forwardOf(address, PHONE_UA);
    bookAsked[`computer ${address}`] = await forwardOf(address, DESKTOP_UA);
  }
  bookAsked.windowWord = await forwardOf(`/media/book/${RESOLVED_COPY}?music=1`, PHONE_UA);
  bookAsked.deeper = await forwardOf(`/media/book/${RESOLVED_COPY}/x`, PHONE_UA);
  const bookForwarded = BOOK_PAGES.every((address) => bookAsked[address] !== null && decodeURIComponent(bookAsked[address]) === `/m${address}` && bookAsked[`computer ${address}`] === null) && bookAsked.windowWord === null && bookAsked.deeper === null;
  const book = { shows: false, fits: false, own: false, media: false, highlight: false };
  let bookDetail = '';
  try {
    await page.goto(`${BASE}/m/media/book/${RESOLVED_COPY}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    book.shows = (await bookPageShows(page)) && (await page.getByText('DRIVE BOOK').first().waitFor({ timeout: 30000 }).then(() => true, () => false));
    const ownCopy = page.locator('.phone-book a', { hasText: 'READ YOUR OWN COPY' }).first();
    await ownCopy.waitFor({ timeout: 30000 });
    await hydrated(page, '.phone-book a');
    book.fits = await narrowBoth(page);
    short.book = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'book-390.png') });
    await mark(page);
    await ownCopy.click();
    book.own = (await page.waitForURL((url) => url.pathname === '/m/read' && url.searchParams.get('for') === BARE_WORK, { timeout: 30000 }).then(() => true, () => false)) && (await marked(page));
    await page.goto(`${BASE}/m/media/book/${RESOLVED_COPY}`, { waitUntil: 'domcontentloaded' });
    const toMedia = page.locator('.phone-book a', { hasText: 'BACK TO MEDIA' }).first();
    await toMedia.waitFor({ timeout: 30000 });
    await hydrated(page, '.phone-book a');
    await mark(page);
    await toMedia.click();
    book.media = (await waitPath(page, '/m/media')) && (await marked(page));
    // An old highlight link: BookPage's own router.replace to /read/<ref> lands on /m/read/<ref>.
    await page.goto(`${BASE}/m/media/book/${RESOLVED_COPY}?at=p12`, { waitUntil: 'domcontentloaded' });
    await mark(page);
    book.highlight = (await page.waitForURL((url) => decodeURIComponent(url.pathname) === `/m/read/${RESOLVED_COPY}`, { timeout: 60000 }).then(() => true, () => false)) && (await marked(page));
    bookDetail = `${JSON.stringify(book)} at ${page.url()}`;
  } catch (error) {
    bookDetail = `${JSON.stringify(book)} ${error.message.split('\n')[0]} at ${page.url()}`;
  }
  const bookPass = Object.values(book).every(Boolean);
  if (!bookPass) console.log(`      book: ${bookDetail}`);
  ok('9f a phone asking for /media/book/<ref> (?show=, ?at= kept) goes to /m/media/book/<ref> (a computer, a window\'s word and a deeper address do not); the book page draws; READ YOUR OWN COPY opens /m/read?for=<work>, BACK TO MEDIA /m/media, an old highlight link /m/read/<ref>, each with no page load; no sideways scroll', bookForwarded && bookPass, JSON.stringify(bookAsked));

  /* 9g. DESKTOP carries the thing (R1205-04): on a book's page and on a comic page, the top line's DESKTOP opens that same
     book and that same page on the desktop, words kept, not its area. Its own phone, so the saved DESKTOP choice stays there. */
  const carry = {};
  const other = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  try {
    const press = await other.newPage();
    for (const [phoneAt, desktopAt] of [[`/m/media/book/${RESOLVED_COPY}?show=readable`, `/media/book/${RESOLVED_COPY}?show=readable`], ['/m/comic/1/2?panel=' + COMIC_PANEL, '/comic/1/2?panel=' + COMIC_PANEL]]) {
      await other.clearCookies();
      await press.goto(`${BASE}${phoneAt}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      const key = press.locator('header.phone-top-line a[data-desktop-key]').first();
      await key.waitFor({ timeout: 30000 });
      // The words go along at the press (the key's plain link, before the page's script runs, carries the part only).
      await hydrated(press, 'header.phone-top-line a[data-desktop-key]');
      await Promise.all([press.waitForURL((url) => !url.pathname.startsWith('/m'), { timeout: 60000 }).catch(() => null), key.click()]);
      const url = new URL(press.url());
      carry[phoneAt] = `${decodeURIComponent(url.pathname)}${decodeURIComponent(url.search)}`;
      carry[`${phoneAt} ok`] = carry[phoneAt] === desktopAt;
    }
  } catch (error) {
    carry.error = error.message.split('\n')[0];
  }
  await other.close();
  const carried = Object.keys(carry).filter((k) => k.endsWith(' ok')).length === 2 && Object.entries(carry).every(([k, v]) => !k.endsWith(' ok') || v === true);
  ok('9g DESKTOP on a book\'s page and on a comic page opens that same book and that same page on the desktop (words kept)', carried, JSON.stringify(carry));

  const windowsHere = await desktopWindow(page);
  const anyShort = Object.entries(short).filter(([, list]) => list.length > 0);
  ok('10 keys 44 px on every screen, no desktop window on /m, no page errors', anyShort.length === 0 && windowsHere.length === 0 && errors.length === 0, `short=${JSON.stringify(Object.fromEntries(anyShort))} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`);
  await phone.close();
}

/** 8. A computer: each desktop page draws its window; its HTML is kept for a red-green comparison. */
async function desktopSteps(browser) {
  const computer = await browser.newContext({ viewport: { width: 1366, height: 768 }, userAgent: DESKTOP_UA, reducedMotion: 'reduce' });
  const page = await computer.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.evaluate((seed) => {
    window.localStorage.clear();
    for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }, SEED);
  const kept = {};
  const drawn = [];
  for (const address of DESKTOP_PAGES) {
    try {
      await page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded' });
      const frame = page.locator('main[data-site-window="desk"] [data-site-window="frame"]').first();
      await frame.waitFor({ timeout: 30000 });
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => null);
      await sleep(500);
      const html = await frame.evaluate((node) => node.outerHTML);
      // React's own ids (useId) follow the tree's shape, not what is drawn.
      kept[address] = html.replace(/«[^»]*»|:r[0-9a-z]+:|:R[0-9a-zA-Z]+:/g, 'ID');
      if (new URL(page.url()).pathname === address) drawn.push(address);
    } catch (error) {
      console.log(`      desktop ${address}: ${error.message.split('\n')[0]}`);
    }
  }
  writeFileSync(join(SHOTS, 'desktop-html.json'), JSON.stringify(kept, null, 1));
  ok('11 a computer: the six desktop pages draw their windows (HTML kept for the red-green comparison)', drawn.length === DESKTOP_PAGES.length && errors.length === 0, `drawn=${drawn.length}/${DESKTOP_PAGES.length} errors=${JSON.stringify(errors.slice(0, 3))}`);
  await computer.close();
}

/** Step 14a's books: what the search route answers for BOOKS (a stand-in), one per ask. */
const FY_BOOK = (query, at) => ({ id: `books:OL9${at}W`, platform: 'books', externalId: `OL9${at}W`, kind: 'text', url: 'https://openlibrary.org/works/OL1W', canonicalUrl: 'https://openlibrary.org/works/OL1W', title: `FY BOOK ${at} ${query.toUpperCase()}`, creator: 'DRIVE AUTHOR', tags: ['space', 'calm'], publishedAt: '2020-01-01T00:00:00.000Z', fetchedAt: new Date().toISOString() });
/** A play history in the mock site's copy (history.ts MOCK_KEY): plays and reads leaning to space, calm and tape. */
/** Two songs on the mock site's shelf (mock-music-repository.ts STORAGE_KEY), their kinds in the history's words. */
const FY_TRACKS = [
  { id: 'fy-song-1', title: 'FY SONG SPACE', credit: 'DRIVE BAND', kind: 'space', src: '/drive-fy/space.wav', length: '0:01', tags: [], folderPath: null, shelf: 'bucket' },
  { id: 'fy-song-2', title: 'FY SONG CALM', credit: 'DRIVE BAND', kind: 'calm', src: '/drive-fy/calm.wav', length: '0:01', tags: [], folderPath: null, shelf: 'bucket' },
];
/** A second of 8 kHz mono silence as a WAV file. */
function silentWav() {
  const samples = 8000;
  const out = Buffer.alloc(44 + samples);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + samples, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(8000, 24);
  out.writeUInt32LE(8000, 28);
  out.writeUInt16LE(1, 32);
  out.writeUInt16LE(8, 34);
  out.write('data', 36);
  out.writeUInt32LE(samples, 40);
  out.fill(128, 44);
  return out;
}
function fyHistory() {
  const at = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();
  const row = (kind, ref, title, maker, words, action, minutes) => ({ kind, ref, title, maker, words, action, firstAt: at(minutes), lastAt: at(minutes) });
  return [
    row('media', 'drive:fy-1', 'FY PLAYED ONE', 'DRIVE MAKER', ['space', 'calm'], 'played', 30),
    row('media', 'drive:fy-2', 'FY PLAYED TWO', 'DRIVE MAKER', ['space', 'tape'], 'finished', 60),
    row('media', 'drive:fy-3', 'FY OPENED', 'DRIVE OTHER', ['calm', 'tape'], 'opened', 90),
    row('book', 'books:OL90W', 'FY READ', 'DRIVE AUTHOR', ['space'], 'read', 120),
  ];
}
const FY = 'main.phone-screen [data-for-you]';
const fyLane = (id) => `${FY} section[data-for-you-lane="${id}"]`;
/** The titles a lane shows now (its pick keys' own words). */
const fyTitles = (page, id, key) => page.locator(`${fyLane(id)} li ${key}`).allTextContents().then((all) => all.map((each) => each.replace(/^▶\s*/, '').trim()), () => []);

async function foryouSteps(browser) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.route(outside, (route) => route.abort());
  await phone.route('**/api/web/search?**', (route) => {
    const ask = new URL(route.request().url()).searchParams;
    const query = ask.get('q') ?? '';
    const items = ask.get('provider') === 'books' ? [0, 1, 2].map((n) => FY_BOOK(query, `${query.length}${n}`)) : [];
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items, statuses: [], nextCursor: null }) });
  });
  await phone.route('**/api/web/live**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [] }) }));
  // The seeded songs' sound: a second of silence (no file on the mock site).
  await phone.route('**/drive-fy/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav() }));
  await phone.route('**/api/web/book/info?**', (route) => {
    const ref = new URL(route.request().url()).searchParams.get('ref') ?? '';
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item: bookItem(ref) }) });
  });
  await phone.addInitScript(() => {
    const style = document.createElement('style');
    style.textContent = 'nextjs-portal { display: none !important; }';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style));
  });
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ seed, history, tracks }) => {
    window.localStorage.clear();
    for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    window.localStorage.setItem('debaser.history.mock.v1', JSON.stringify(history));
    window.localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks }));
  }, { seed: SEED, history: fyHistory(), tracks: FY_TRACKS });

  const open = async () => {
    await page.goto(`${BASE}/m/discover?view=list`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.locator(`${fyLane('for-you-media')} li`).first().waitFor({ timeout: 60000 });
    await hydrated(page, `${fyLane('for-you-media')} li button`);
  };

  /* F1. The lanes, each pick with its why-line. */
  let lanes = {};
  let f1 = false;
  try {
    await open();
    await page.locator(`${fyLane('for-you-books')} li`).first().waitFor({ timeout: 30000 }).catch(() => {});
    await page.locator(`${fyLane('for-you-songs')} li`).first().waitFor({ timeout: 30000 }).catch(() => {});
    lanes = await page.evaluate((root) => {
      const out = {};
      for (const lane of document.querySelectorAll(`${root} section[data-for-you-lane]`)) {
        const picks = [...lane.querySelectorAll('li')];
        out[lane.getAttribute('data-for-you-lane')] = { picks: picks.length, whys: picks.filter((li) => (li.querySelector('p[data-why]')?.textContent ?? '').trim() !== '').length };
      }
      out.title = document.querySelector(`${root} h2#for-you-title`)?.textContent?.trim() ?? null;
      out.cold = document.querySelector(`${root} [data-for-you-cold]`) !== null;
      // Above the map: FOR YOU comes before the map's own SHOW WORDS AS switch in the page.
      const map = document.querySelector('main.phone-screen [role="group"][aria-label="Show words as"]');
      const fy = document.querySelector(root);
      out.above = fy !== null && map !== null && Boolean(fy.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING);
      return out;
    }, FY);
    const each = ['for-you-media', 'for-you-songs', 'for-you-books'];
    f1 = lanes.title === 'FOR YOU' && !lanes.cold && lanes.above && each.every((id) => lanes[id] && lanes[id].picks > 0 && lanes[id].whys === lanes[id].picks);
  } catch (error) {
    console.log(`      for you: ${error.message.split('\n')[0]} at ${page.url()}`);
  }
  ok('F1 /m/discover shows FOR YOU above the map: MEDIA, SONGS and BOOKS lanes, a why-line under every pick, not the "nothing to go on" line', f1, JSON.stringify(lanes));

  /* F2. Everything open: no sideways scroll; the [ ⋯ ] list on the screen. */
  let f2 = false;
  let f2Detail = '';
  const short = {};
  try {
    await page.locator(`${FY} button[aria-controls="for-you-history"]`).click();
    for (let round = 0; round < 5; round += 1) {
      const more = page.locator(`${FY} section[data-for-you-lane] > button`, { hasText: '[ MORE ]' });
      if ((await more.count()) === 0) break;
      await more.first().click();
      await sleep(200);
    }
    const fits = await narrowBoth(page);
    short.open = await shortKeys(page, FY);
    // The pick is MEDIA's own card since 2026-12-22 (ONE CARD): its [ ⋯ ] waits behind the card's three dots.
    await page.locator(`${fyLane('for-you-media')} li [data-card-dots]`).first().click();
    await page.locator(`${fyLane('for-you-media')} li [data-feedback-key] > button`).first().click();
    await page.locator('[data-feedback-menu]').first().waitFor({ timeout: 10000 });
    await sleep(300);
    const menuFits = await fitsBoth(page, '[data-feedback-menu]');
    short.menu = await shortKeys(page, '[data-feedback-menu]');
    await page.keyboard.press('Escape');
    await page.locator(`${FY} button[aria-controls="for-you-history"]`).click();
    await page.screenshot({ path: join(SHOTS, 'foryou-390.png') });
    f2 = fits && menuFits;
    f2Detail = `fits=${fits} menuFits=${menuFits}`;
  } catch (error) {
    f2Detail = error.message.split('\n')[0];
  }
  ok('F2 with HISTORY open and every lane\'s [ MORE ] pressed, no sideways scroll at 390 and 360; a pick\'s [ ⋯ ] list opens wholly on the screen', f2, f2Detail);

  /* F3. NOT FOR ME: out at once, and still out on the next visit. */
  let f3 = false;
  let f3Detail = '';
  try {
    await open();
    const media = 'button[aria-label^="Go to "]';
    const before = await fyTitles(page, 'for-you-media', media);
    const gone = before[0];
    await page.locator(`${fyLane('for-you-media')} li`).first().locator('[data-card-dots]').click();
    await page.locator(`${fyLane('for-you-media')} li`).first().locator('[data-feedback-key] > button').click();
    await page.locator('[data-feedback-menu] button', { hasText: 'NOT FOR ME' }).first().click();
    const outNow = await page
      .waitForFunction(({ lane, title }) => ![...document.querySelectorAll(`${lane} li button[aria-label^="Go to "]`)].some((node) => node.textContent.trim() === title), { lane: fyLane('for-you-media'), title: gone }, { timeout: 10000 })
      .then(() => true, () => false);
    const kept = await page.evaluate((title) => JSON.parse(window.localStorage.getItem('debaser.history.mock.v1') ?? '[]').some((row) => row.title === title && row.action === 'not_for_me'), gone);
    await open();
    const after = await fyTitles(page, 'for-you-media', media);
    const outLater = after.length > 0 && !after.includes(gone);
    f3 = Boolean(gone) && outNow && kept && outLater;
    f3Detail = `pick=${gone} outNow=${outNow} kept=${kept} outLater=${outLater} before=${before.length} after=${after.length}`;
  } catch (error) {
    f3Detail = error.message.split('\n')[0];
  }
  ok('F3 NOT FOR ME, tapped in a pick\'s [ ⋯ ] list, takes the pick out of its lane at once, and it stays out on the next visit', f3, f3Detail);

  /* F4. A pick stays on the phone. */
  const f4 = { media: false, song: false, book: false };
  const f4Notes = [];
  // Each tap on its own, so one that fails does not hide the others.
  const tap = async (name, run) => {
    try {
      await run();
    } catch (error) {
      f4Notes.push(`${name}: ${error.message.split('\n')[0]} at ${pathOf(page)}`);
    }
  };
  await tap('media', async () => {
    await open();
    await mark(page);
    // A MEDIA pick goes to it on the map: DISCOVER's own ?item= on the same screen.
    await page.locator(`${fyLane('for-you-media')} li button[aria-label^="Go to "]`).first().click();
    const went = await page.waitForURL((url) => url.pathname === '/m/discover' && url.searchParams.get('item') !== null, { timeout: 15000 }).then(() => true, () => false);
    f4.media = went && (await marked(page)) && (await desktopWindow(page)).length === 0;
    f4Notes.push(`media at ${pathOf(page)}`);
  });
  await tap('song', async () => {
    await open();
    await mark(page);
    const songKey = page.locator(`${fyLane('for-you-songs')} li button[aria-label^="Play "]`).first();
    const song = ((await songKey.textContent({ timeout: 15000 })) ?? '').replace(/^▶\s*/, '').trim();
    await songKey.click();
    const bar = await page.locator('.phone-mini-player .phone-mini-name').first().textContent({ timeout: 15000 }).then((t) => (t ?? '').trim(), () => '');
    f4.song = song !== '' && bar === song && new URL(page.url()).pathname === '/m/discover' && (await marked(page));
    f4Notes.push(`song=${song} bar=${bar}`);
  });
  await tap('book', async () => {
    await open();
    await mark(page);
    const bookLink = page.locator(`${fyLane('for-you-books')} li a[href]`).first();
    const bookHref = await bookLink.getAttribute('href', { timeout: 15000 });
    await bookLink.click();
    const id = (bookHref ?? '').replace(/^.*\/media\/book\//, '');
    const landed = await page.waitForURL((url) => decodeURIComponent(url.pathname) === `/m/media/book/${decodeURIComponent(id)}`, { timeout: 30000 }).then(() => true, () => false);
    const stayed = await marked(page);
    const shows = await bookPageShows(page);
    f4.book = landed && stayed && shows;
    const screen = shows ? '' : ` screen="${(await words(page, 'body')).slice(0, 400)}"`;
    if (!shows) await page.screenshot({ path: join(SHOTS, 'foryou-book.png') });
    f4Notes.push(`book=${bookHref} at ${pathOf(page)} landed=${landed} stayed=${stayed} shows=${shows}${screen}`);
  });
  const f4Detail = `${JSON.stringify(f4)} ${f4Notes.join('; ')}`;
  ok('F4 a pick, tapped, stays on the phone: a MEDIA pick stays on /m/discover with no page load; a song plays in the phone\'s music bar; a book opens /m/media/book/<id> with no page load', f4.media && f4.song && f4.book, f4Detail);

  /* F5. Keys, desktop windows, errors. */
  const bad = Object.entries(short).filter(([, list]) => list.length > 0);
  const windows = await desktopWindow(page).catch(() => ['(gone)']);
  ok('F5 keys 44 px in FOR YOU (its [ ⋯ ] list too), no desktop window, no page errors', bad.length === 0 && windows.length === 0 && errors.length === 0, `short=${JSON.stringify(bad)} windows=${JSON.stringify(windows)} errors=${JSON.stringify(errors.slice(0, 3))}`);
  await phone.close();
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-reading: no dev server at ${BASE}`);
    process.exit(2);
  }
  const alsoFailed = [];
  try {
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
    try {
      if (!FORYOU_ONLY) await phoneSteps(browser);
      await foryouSteps(browser);
      if (!FORYOU_ONLY) await desktopSteps(browser);
    } finally {
      await browser.close();
    }
    for (const script of ALSO) {
      console.log(`\n--- ${script} --base ${BASE}`);
      const run = spawnSync(process.execPath, [script, '--base', BASE], { stdio: 'inherit' });
      if (run.status !== 0) alsoFailed.push(`${script} (exit ${run.status})`);
    }
  } finally {
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-reading: ${results.length - failed}/${results.length} passed${ALSO.length > 0 ? `; other drives: ${alsoFailed.length === 0 ? 'all green' : `FAILED ${alsoFailed.join(', ')}`}` : ''}`);
  process.exit(failed > 0 || alsoFailed.length > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
