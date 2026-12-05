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
 *  10. Keys 44 px on every screen above, no desktop window on /m, no page errors.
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
      const response = await fetch(`${BASE}/m`);
      if (response.ok) {
        for (const warm of ['/m/projects', '/m/projects/debaser', '/m/notes', '/m/links', '/m/concepts', '/m/recommendations', '/m/forum', '/m/docs', '/m/lore', '/m/lore/the-glass-corridor', ...DESKTOP_PAGES]) await fetch(`${BASE}${warm}`).catch(() => null);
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
  const response = await fetch(`${BASE}${address}`, { redirect: 'manual', headers: { 'user-agent': userAgent } });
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
  const phone = await browser.newContext({ viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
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
      await phoneSteps(browser);
      await desktopSteps(browser);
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
