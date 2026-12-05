/*
 * The profile as blocks over a see-through window (SPEC-profile-pages.md push 1, card R1205-11), in a real browser on a
 * LOCAL dev server running on MOCK data and mock sign-in. It touches no database: the accounts and profiles are seeded into
 * that browser's own storage, and any request to a Supabase host fails the run. Not in `npm run checks`.
 *
 *   node scripts/drive-profile-blocks.cjs --serve [--port 3381] [--headed]
 *   node scripts/drive-profile-blocks.cjs --base http://localhost:<port>   (a mock server already running)
 *
 *   a. the owner's own profile at 1366x768 and 1920x1080: the blocks are on a grid, the NAME CARD first in the page and
 *      carrying [ EDIT PROFILE ]; the page window and its page are clear (the background shows between blocks) while the
 *      title bar, the band of modules and every block keep a fill; no two blocks overlap; the blocks are written in reading
 *      order (top to bottom, then left to right, as they stand on screen); a profile with a bio has a BIO block;
 *   b. someone else's profile (signed in): the NAME CARD carries the red [ ! ] (REPORT and BLOCK), and with no bio there
 *      is no BIO block and nothing is drawn in its place;
 *   c. away from a profile (the board) the window has its fill back;
 *   d. at 390 wide the blocks stack in one column, in reading order, and nothing scrolls sideways;
 *   f. the layout editor (push 2), at 1366: a visitor's page has no [ EDIT LAYOUT ] and downloads no drag library; the
 *      owner's has the key, and the library arrives only when it is pressed; the editor shows every block, empty ones
 *      too; a MOVE key moves the chosen block one row and a refused one says so; a block dragged by its top line moves;
 *      [ x ] takes a block off and + BLOCK offers it back; SAVE LAYOUT stores it, the page draws it, a reload keeps it,
 *      and a visitor sees the same arrangement; CANCEL with unsaved moves asks first (ON THE PAGE), DISCARD leaves the
 *      page as it was; START AGAIN then SAVE puts the default back. Run alone with `--only editor`.
 *   g. whose look (push 3), at 1366: a profile with no look has no THEIR LOOK | MY LOOK key; a new viewer sees a profile
 *      with a look in its owner's theme, material and background; MY LOOK puts their own back and THEIR LOOK wears it
 *      again; a reload keeps it; an in-site link away, the back key, the board, a reload there and the forward key each
 *      leave the viewer's own look on screen with nothing of the owner's left behind, and their own look keys and account
 *      settings are byte for byte as before; the owner's LOOK tab starts from what they wear, picks change nothing on
 *      screen, SAVE LOOK stores the look, NO LOOK OF MY OWN takes it away. Run alone with `--only look`.
 *   h. first paint (push 3b), at 1366, each a fresh load: the owner's theme and background are on <html> before the first
 *      paint, the viewer's own theme never comes back and their own background simulation never starts, no cross-fade;
 *      a MY LOOK viewer never sees the owner's look for a frame; a look with nothing known puts nothing on; an in-site move
 *      still cross-fades. The page gets the look through its mock-only `?look=` seam. Run alone with `--only boot`.
 * Screenshots in Temp/browse/profile-blocks/.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync, openSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const flag = (name) => args.includes(name);
const PORT = Number(opt('--port', '3381'));
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SERVE = flag('--serve');
const ONLY = opt('--only', null);
const SHOTS = join('Temp', 'browse', 'profile-blocks');
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const pageErrors = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
async function step(what, run) {
  try {
    await run();
    pass(what);
  } catch (error) {
    failed.push(what);
    console.log(`  FAIL ${what}\n       ${String(error.message).split('\n')[0]}`);
  }
}

const OWNER = { id: 'blocks-owner', name: 'BLOCK OWNER', bio: 'I draw the comic.\nThis is my page.' };
const OTHER = { id: 'blocks-other', name: 'SOMEONE ELSE', bio: '' };

/** Runs in the page before anything else: the mock stores, filled. */
function seed({ owner, other, backdrop }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  if (backdrop) window.localStorage.setItem('debaser.site.backdrop.v3', backdrop);
  const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
  const user = (person) => ({ id: person.id, email: `${person.id}@debaser.site`, displayName: person.name, createdAt: at(5000), salt: '', secretHash: '', hidden: true });
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  if (window.localStorage.getItem('debaser.auth.mock.v1') === null) {
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user(owner), user(other)], sessionUserId: owner.id, bannedIds: [] }));
  }
  const author = (person) => ({ id: person.id, displayName: person.name });
  const profile = (person, them) => ({
    userId: person.id,
    displayName: person.name,
    bio: person.bio,
    country: 'SE',
    visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true },
    tags: [{ id: `${person.id}-tag`, label: 'LORE KEEPER', givenBy: author(them), givenAt: at(300), hidden: false }],
    comments: [{ id: `${person.id}-c1`, kind: 'profile', author: author(them), body: 'great page', createdAt: at(200) }],
    updatedAt: at(10),
    privacySeen: true,
  });
  // Seeded once per browser, like the accounts: a layout the owner saves must still be there after a reload (f).
  if (window.localStorage.getItem('debaser.profile.mock.v1') === null) {
    window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [owner.id]: profile(owner, other), [other.id]: profile(other, owner) } }));
  }
}

let supabaseHit = false;
async function open(browser, viewport, backdrop = null) {
  const context = await browser.newContext({ viewport });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => {
    supabaseHit = true;
    return route.abort();
  });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
  await context.addInitScript(seed, { owner: OWNER, other: OTHER, backdrop });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.setDefaultNavigationTimeout(180000);
  return { context, page };
}

async function profile(page, person) {
  await page.goto(`${BASE}/profile/${person.id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction((name) => document.body.innerText.includes(name), person.name, { timeout: 180000 });
  // The name can show (a title, the board) before the profile's blocks have compiled on a cold dev server.
  await page.waitForSelector('[data-profile-block="name"]', { timeout: 180000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await sleep(1500);
}

/** Everything the assertions need, read from the page at once. */
function readPage(page) {
  return page.evaluate(() => {
    const bg = (el) => (el ? getComputedStyle(el).backgroundColor : null);
    const clear = (colour) => colour === 'rgba(0, 0, 0, 0)' || colour === 'transparent';
    const grid = document.querySelector('[data-profile-blocks]');
    const blocks = [...document.querySelectorAll('[data-profile-block]')]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { kind: el.getAttribute('data-profile-block'), x: r.left, y: r.top, w: r.width, h: r.height, fill: bg(el), bare: !el.hasAttribute('data-surface') };
      });
    return {
      hasPage: document.querySelector('[data-profile-page]') !== null,
      display: grid ? getComputedStyle(grid).display : null,
      frameClear: clear(bg(document.querySelector("[data-site-window='frame']"))),
      paneClear: clear(bg(document.querySelector("[data-scroll-pane='page']"))),
      titleClear: clear(bg(document.querySelector("[data-site-window='title']"))),
      bandClear: clear(bg(document.querySelector("[data-surface='band']"))),
      blocks,
      clearBlocks: blocks.filter((b) => !b.bare && clear(b.fill)).map((b) => b.kind),
      nameCard: document.querySelector('[data-profile-block="name"]')?.innerText ?? '',
      backdrop: document.documentElement.getAttribute('data-backdrop'),
      // Every piece of text in a block, and the surface it is read against: the nearest box that paints a solid fill.
      // It must be the block or something in it, never the page, the window or the background behind them.
      textOnBackground: (() => {
        const solid = (el) => {
          const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(el).backgroundColor);
          if (!m) return false;
          const parts = m[1].split(',').map((p) => Number(p.trim()));
          return parts.length < 4 || parts[3] >= 0.9;
        };
        const loose = [];
        let texts = 0;
        for (const block of document.querySelectorAll('[data-profile-block]')) {
          if (block.getClientRects().length === 0) continue;
          for (const el of block.querySelectorAll('*')) {
            const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
            if (!own || el.getClientRects().length === 0) continue;
            texts += 1;
            let surface = el;
            while (surface && !solid(surface)) surface = surface.parentElement;
            if (!surface || surface.closest('[data-profile-block]') === null) loose.push(`${block.getAttribute('data-profile-block')}: ${el.textContent.trim().slice(0, 30)}`);
          }
        }
        return { texts, loose };
      })(),
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  });
}

function overlapping(blocks) {
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      const a = blocks[i];
      const b = blocks[j];
      if (a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) return `${a.kind} and ${b.kind}`;
    }
  }
  return null;
}

/** Written order equals on-screen order: each block is below, or level with and right of, the one before. */
function inReadingOrder(blocks) {
  for (let i = 1; i < blocks.length; i += 1) {
    const a = blocks[i - 1];
    const b = blocks[i];
    if (b.y < a.y - 1 || (Math.abs(b.y - a.y) <= 1 && b.x < a.x)) return `${b.kind} is written after ${a.kind}`;
  }
  return null;
}

/** A literal only the drag library's code carries (its drop preview's class): whether a page has downloaded it. */
const DRAG_LIBRARY_MARK = 'react-grid-placeholder';

/** Every script a page fetched that carries the drag library. */
function watchScripts(page) {
  const carrying = [];
  page.on('response', async (response) => {
    if (!/javascript/.test(response.headers()['content-type'] ?? '')) return;
    const body = await response.text().catch(() => '');
    if (body.includes(DRAG_LIBRARY_MARK)) carrying.push(response.url());
  });
  return carrying;
}

/** Each block's place in grid cells, read off the screen (the grid's left/top, a column with its gap, a row with its gap). */
function readCells(page, selector) {
  return page.evaluate((sel) => {
    const grid = document.querySelector(sel);
    if (!grid) return null;
    const box = grid.getBoundingClientRect();
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:calc(var(--spacing) * 2);height:calc(var(--spacing) * 10)';
    document.body.append(probe);
    const gap = probe.offsetWidth;
    const row = probe.offsetHeight + gap;
    probe.remove();
    const col = (box.width + gap) / 12;
    const out = {};
    for (const el of grid.querySelectorAll('[data-profile-block]')) {
      if (el.getClientRects().length === 0) continue;
      const r = el.getBoundingClientRect();
      out[el.getAttribute('data-profile-block')] = { x: Math.round((r.left - box.left) / col), y: Math.round((r.top - box.top) / row), w: Math.round((r.width + gap) / col), h: Math.round((r.height + gap) / row) };
    }
    return out;
  }, selector);
}

async function editorDrive(browser) {
  const { context, page } = await open(browser, { width: 1366, height: 768 });
  const carrying = watchScripts(page);
  const editor = () => page.locator('[data-profile-editor]');
  const key = (words) => page.getByRole('button', { name: words, exact: true });

  // A visitor first (signed in as the owner, on someone else's page).
  await profile(page, OTHER);
  const visitorCard = await page.locator('[data-profile-block="name"]').innerText();
  await step('f: a visitor\'s page has no [ EDIT LAYOUT ]', () => assert.doesNotMatch(visitorCard, /EDIT LAYOUT/));
  await step('f: and downloads no drag library', () => assert.deepEqual(carrying, []));

  // The owner's page: the key, and still no library until it is pressed.
  await profile(page, OWNER);
  const before = await readCells(page, '[data-profile-blocks]');
  await step('f: the owner\'s page has [ EDIT LAYOUT ]', async () => assert.equal(await key('[ EDIT LAYOUT ]').isVisible(), true));
  await step('f: the owner\'s page has not downloaded the drag library before the key is pressed', () => assert.deepEqual(carrying, []));
  await key('[ EDIT LAYOUT ]').click();
  await editor().waitFor({ timeout: 180000 });
  await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 60000 });
  await sleep(1000);
  await page.screenshot({ path: join(SHOTS, 'editor-1366.png') });
  await step('f: pressing it brings the drag library', () => assert.ok(carrying.length > 0));
  const shown = await page.evaluate(() => [...document.querySelectorAll('[data-profile-editor] [data-profile-block]')].filter((el) => el.getClientRects().length > 0).map((el) => el.getAttribute('data-profile-block')));
  await step(`f: the editor shows every block, empty ones too (${shown.length})`, () => assert.equal(shown.length, 11, shown.join(',')));

  const cells = () => readCells(page, '[data-profile-editor] .react-grid-layout');
  const start = await cells();
  await step('f: the editor starts from the page as drawn', () => {
    for (const kind of Object.keys(before)) assert.deepEqual(start[kind], before[kind], kind);
  });

  // MOVE keys: BIO one row down; BIO one left would cover SONG and is refused.
  await page.getByRole('button', { name: '⠿ BIO' }).click();
  await key('[ ▾ ]').click();
  await sleep(300);
  const movedDown = await cells();
  await step('f: [ ▾ ] moves the chosen block one row down', () => assert.equal(movedDown.bio.y, start.bio.y + 1));
  await key('[ ◂ ]').click();
  await sleep(300);
  const alert = await page.locator('[data-profile-editor] [role="alert"]').innerText().catch(() => '');
  await step('f: a refused step says so and moves nothing', async () => {
    assert.match(alert, /NO ROOM THERE/);
    assert.deepEqual((await cells()).bio, movedDown.bio);
  });

  // Drag TAGS by its top line one row down, into empty space.
  const handle = page.locator('[data-profile-editor] [data-profile-block="tags"] .profile-edit-handle');
  const hb = await handle.boundingBox();
  const rowPx = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;height:calc(var(--spacing) * 12)';
    document.body.append(probe);
    const h = probe.offsetHeight;
    probe.remove();
    return h;
  });
  await page.mouse.move(hb.x + 20, hb.y + hb.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) await page.mouse.move(hb.x + 20, hb.y + hb.height / 2 + (rowPx * i) / 8, { steps: 2 });
  await page.mouse.up();
  await sleep(500);
  const dragged = await cells();
  await step('f: a block dragged by its top line moves (TAGS one row down)', () => assert.deepEqual({ x: dragged.tags.x, y: dragged.tags.y }, { x: start.tags.x, y: start.tags.y + 1 }));

  // [ x ] on BOARD ACTIVITY, and + BLOCK offers it back.
  await page.locator('[data-profile-editor] [data-profile-block="board"] .profile-edit-off').click();
  await sleep(300);
  await step('f: [ x ] takes a block off', async () => assert.equal((await cells()).board, undefined));
  await key('[ + BLOCK ]').click();
  await step('f: + BLOCK offers it back', async () => assert.match(await page.locator('[data-block-list]').innerText(), /BOARD ACTIVITY/));
  await key('[ + BLOCK ]').click();
  const arranged = await cells();

  // SAVE LAYOUT: the page draws it, a reload keeps it.
  await key('[ SAVE LAYOUT ]').click();
  await page.waitForSelector('[data-profile-blocks]', { timeout: 30000 });
  await sleep(800);
  const saved = await readCells(page, '[data-profile-blocks]');
  await page.screenshot({ path: join(SHOTS, 'arranged-1366.png') });
  await step('f: SAVE LAYOUT closes the editor and the page draws the arrangement', () => {
    assert.equal(saved.board, undefined, 'BOARD ACTIVITY off');
    assert.deepEqual(saved.bio, arranged.bio, 'BIO');
    assert.deepEqual(saved.tags, arranged.tags, 'TAGS');
  });
  await profile(page, OWNER);
  const reloaded = await readCells(page, '[data-profile-blocks]');
  await step('f: a reload keeps it', () => assert.deepEqual(reloaded, saved));

  // The same page for a visitor: sign in as the other account in this browser.
  await page.evaluate((otherId) => {
    const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
    auth.sessionUserId = otherId;
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
  }, OTHER.id);
  await profile(page, OWNER);
  const visitorView = await readCells(page, '[data-profile-blocks]');
  const visitorCard2 = await page.locator('[data-profile-block="name"]').innerText();
  // A visitor sees fewer blocks where some draw nothing for them (the owner's private letters hide their block), so
  // the claim is: every block the visitor sees stands exactly where the owner saved it, and what was taken off stays off.
  const hiddenForVisitor = Object.keys(saved).filter((kind) => visitorView[kind] === undefined);
  console.log(`       a visitor does not see (they draw nothing for a visitor): ${hiddenForVisitor.join(', ') || 'none'}`);
  await step('f: a visitor sees the same arrangement, with no EDIT keys', () => {
    assert.ok(Object.keys(visitorView).length >= 5, `the visitor sees blocks: ${Object.keys(visitorView)}`);
    for (const kind of Object.keys(visitorView)) assert.deepEqual(visitorView[kind], saved[kind], kind);
    assert.equal(visitorView.board, undefined, 'BOARD ACTIVITY stays off');
    assert.doesNotMatch(visitorCard2, /EDIT/);
  });
  await page.evaluate((ownerId) => {
    const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
    auth.sessionUserId = ownerId;
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
  }, OWNER.id);

  // CANCEL with an unsaved move asks; DISCARD leaves the page as saved.
  await profile(page, OWNER);
  await key('[ EDIT LAYOUT ]').click();
  await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 60000 });
  await page.getByRole('button', { name: '⠿ BIO' }).click();
  await key('[ ▾ ]').click();
  await key('[ CANCEL ]').click();
  const asked = await page.getByText('UNSAVED CHANGES', { exact: false }).first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  await page.getByRole('button', { name: /WHAT IS UNSAVED/ }).click().catch(() => undefined);
  const askWords = await page.locator('#unsaved-list').innerText().catch(() => '');
  await step('f: CANCEL with an unsaved move asks first, the move listed ON THE PAGE', () => {
    assert.equal(asked, true);
    assert.match(askWords, /LAYOUT[\s\S]*ON THE PAGE/);
  });
  await key('[ DISCARD ]').click();
  await page.waitForSelector('[data-profile-blocks]', { timeout: 30000 });
  await sleep(500);
  await step('f: DISCARD leaves the page as it was saved', async () => assert.deepEqual(await readCells(page, '[data-profile-blocks]'), saved));

  // START AGAIN then SAVE: the default is back (stored as nothing).
  await key('[ EDIT LAYOUT ]').click();
  await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 60000 });
  await key('[ START AGAIN ]').click();
  await key('[ SAVE LAYOUT ]').click();
  await page.waitForSelector('[data-profile-blocks]', { timeout: 30000 });
  await sleep(800);
  const back = await readCells(page, '[data-profile-blocks]');
  const stored = await page.evaluate((ownerId) => JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].layout ?? null, OWNER.id);
  await step('f: START AGAIN then SAVE LAYOUT puts the default back, stored as nothing', () => {
    assert.deepEqual(back, before);
    assert.equal(stored, null);
  });
  await context.close();
}

/** Three theme ids from the library itself (the first ids written in themes.ts' THEMES entries). */
function themeIds() {
  const source = readFileSync(join(__dirname, '..', 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
  return [...new Set([...source.matchAll(/^\s+id: '([a-z0-9-]+)',$/gm)].map((match) => match[1]))];
}

/** What the document wears now. */
const wearing = (page) => page.evaluate(() => ({ theme: document.documentElement.dataset.theme, material: document.documentElement.dataset.constitution, backdrop: document.documentElement.dataset.backdrop }));

/** The viewer's own look keys and the account's settings, as stored: wearing a look must leave every one of them alone. */
const ownLookStorage = (page) =>
  page.evaluate(() =>
    JSON.stringify(
      Object.keys(window.localStorage)
        .filter((key) => /^debaser\.site\.(theme|constitution|backdrop)|^debaser\.site\.aquarium|^debaser\.site\.backdrop\.|^debaser\.aquarium\.mock|^debaser\.user-settings\.mock/.test(key))
        .sort()
        .map((key) => [key, window.localStorage.getItem(key)]),
    ),
  );

/** Which stored keys differ between two `ownLookStorage` readings, each with its value before and after. */
function storageChanges(before, after) {
  // THEIR LOOK | MY LOOK is the viewer's own choice and follows the account by design: every other setting must stay.
  const lean = (pairs) =>
    new Map(
      pairs.map(([key, value]) => {
        if (key !== 'debaser.user-settings.mock.v1' || value === null) return [key, value];
        const rows = JSON.parse(value);
        for (const row of Object.values(rows)) if (row?.settings?.keys) delete row.settings.keys.profileLook;
        return [key, JSON.stringify(rows)];
      }),
    );
  const was = lean(JSON.parse(before));
  const now = lean(JSON.parse(after));
  return [...new Set([...was.keys(), ...now.keys()])]
    .filter((key) => was.get(key) !== now.get(key))
    .map((key) => `${key}: ${String(was.get(key) ?? '(none)').slice(0, 300)} -> ${String(now.get(key) ?? '(none)').slice(0, 300)}`);
}

/**
 * The control for g: the same visit (their profile, a reload, away, back, the board, a reload, back, forward) by a viewer
 * whose choice is MY LOOK, who wears nothing. Whatever it writes to the look keys and account settings is the site's own
 * doing on any visit (the backgrounds' store signing in, saving the viewer's own copy): wearing may write nothing more.
 */
async function controlVisit(browser, look) {
  const { context, page } = await open(browser, { width: 1366, height: 768 });
  await profile(page, OWNER);
  await page.evaluate(({ otherId, look: theirs }) => {
    const store = JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1'));
    store.profiles[otherId].look = theirs;
    window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify(store));
    window.localStorage.setItem('debaser.profile.look.v1', 'mine');
  }, { otherId: OTHER.id, look });
  await sleep(3000);
  const before = await ownLookStorage(page);
  await profile(page, OTHER);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);
  await profile(page, OWNER);
  await page.goBack();
  await sleep(1500);
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await sleep(1500);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);
  await page.goBack();
  await sleep(1500);
  await page.goForward();
  await sleep(3000);
  const changes = storageChanges(before, await ownLookStorage(page));
  await context.close();
  return changes;
}

async function lookDrive(browser) {
  const { context, page } = await open(browser, { width: 1366, height: 768 });
  const key = (words) => page.getByRole('button', { name: words, exact: true });
  const waitWearing = (want, timeout = 15000) =>
    page.waitForFunction((w) => Object.entries(w).every(([part, id]) => document.documentElement.dataset[part === 'material' ? 'constitution' : part] === id), want, { timeout }).then(() => true, () => false);

  await profile(page, OWNER);
  const own = await wearing(page);
  const theme = themeIds().find((id) => id !== own.theme);
  const THEIRS = { theme, material: own.material === 'riso' ? 'bevel' : 'riso', backdrop: own.backdrop === 'tile' ? 'mystify' : 'tile' };
  console.log(`       own look: ${JSON.stringify(own)}; SOMEONE ELSE's: ${JSON.stringify(THEIRS)}`);
  await page.evaluate(({ otherId, look }) => {
    const store = JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1'));
    store.profiles[otherId].look = look;
    window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify(store));
    window.localStorage.removeItem('debaser.profile.look.v1');
  }, { otherId: OTHER.id, look: { v: 1, theme: THEIRS.theme, constitution: THEIRS.material, backdrop: THEIRS.backdrop } });
  await step('g: a profile with no look of its own has no THEIR LOOK | MY LOOK key', async () => assert.equal(await page.locator('[data-profile-look-switch]').count(), 0));
  const control = new Set(await controlVisit(browser, { v: 1, theme: THEIRS.theme, constitution: THEIRS.material, backdrop: THEIRS.backdrop }));
  console.log(`       the control visit (MY LOOK, nothing worn) writes: ${control.size === 0 ? 'nothing' : [...control].join(' | ')}`);
  // The backgrounds' store signs in to the account a moment after a page opens and may save the viewer's own copy then
  // (`setBackdropAccount`): let it finish, so the reading below is of the viewer's settings at rest.
  await sleep(3000);
  const before = await ownLookStorage(page);
  // Nothing but what the same visit without wearing writes (the control above).
  const unchanged = (now) => {
    const changes = storageChanges(before, now).filter((change) => !control.has(change));
    assert.deepEqual(changes, [], changes.join(' | '));
  };

  await profile(page, OTHER);
  await step('g: a new viewer sees a profile in its owner\'s look (theme, material, background)', async () => assert.equal(await waitWearing(THEIRS), true, JSON.stringify(await wearing(page))));
  await page.screenshot({ path: join(SHOTS, 'their-look-1366.png') });
  await step('g: the key shows THEIR LOOK pressed', async () => assert.equal(await key('[ THEIR LOOK ]').getAttribute('aria-pressed'), 'true'));
  await key('[ MY LOOK ]').click();
  await step('g: MY LOOK puts the viewer\'s own look back at once', async () => assert.equal(await waitWearing(own), true, JSON.stringify(await wearing(page))));
  await key('[ THEIR LOOK ]').click();
  await step('g: THEIR LOOK wears theirs again', async () => assert.equal(await waitWearing(THEIRS), true));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await step('g: a reload on their profile still shows it in their look', async () => assert.equal(await waitWearing(THEIRS, 60000), true, JSON.stringify(await wearing(page))));

  // An in-site move to another profile (the comment's author link), then back, then away to the board.
  const ownerLink = page.locator(`a[href="/profile/${OWNER.id}"]`).first();
  // The first such link is in the COMMENT WIRE, which scrolls and never holds still for a pointer: click it in the page.
  await ownerLink.evaluate((link) => link.click());
  await page.waitForURL(`**/profile/${OWNER.id}`, { timeout: 60000 });
  await step('g: moving in the site to a profile with no look puts the viewer\'s own back', async () => assert.equal(await waitWearing(own), true, JSON.stringify(await wearing(page))));
  await page.goBack();
  await step('g: and back to theirs wears it again', async () => assert.equal(await waitWearing(THEIRS, 60000), true));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await step('g: leaving the profile puts the viewer\'s own look back', async () => assert.equal(await waitWearing(own, 60000), true, JSON.stringify(await wearing(page))));
  await step('g: leaving left the viewer\'s own look keys and account settings as they were', async () => unchanged(await ownLookStorage(page)));
  // Nothing of theirs left behind for a reload, or for the browser's back and forward keys.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);
  await step('g: a reload after leaving shows the viewer\'s own look, nothing of theirs left behind', async () => assert.deepEqual(await wearing(page), own));
  await step('g: and the reload left their look keys and account settings as they were', async () => unchanged(await ownLookStorage(page)));
  await page.goBack();
  await step('g: the back key to their profile wears theirs', async () => assert.equal(await waitWearing(THEIRS, 60000), true, JSON.stringify(await wearing(page))));
  await page.goForward();
  await step('g: and the forward key away from it puts the viewer\'s own back', async () => assert.equal(await waitWearing(own, 60000), true, JSON.stringify(await wearing(page))));
  await step('g: and the viewer\'s own look keys and account settings are exactly as they were', async () => unchanged(await ownLookStorage(page)));

  // The owner's LOOK tab: pick, SAVE LOOK, stored on the profile; NO LOOK OF MY OWN takes it away. Their own settings untouched.
  await profile(page, OWNER);
  const PICK = { theme: themeIds().find((id) => id !== own.theme && id !== THEIRS.theme), material: own.material === 'bevel' ? 'phosphor' : 'bevel', backdrop: own.backdrop === 'fluid' ? 'sand' : 'fluid' };
  await page.getByRole('group', { name: 'NAME CARD' }).getByRole('button', { name: '[ EDIT PROFILE ]', exact: true }).click();
  await key('[ LOOK ]').click();
  await page.waitForSelector('[data-profile-look-tab]', { timeout: 30000 });
  await step('g: the LOOK tab starts filled with what the owner wears now', async () => {
    assert.equal(await page.locator(`[data-look-theme="${own.theme}"]`).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator(`[data-look-backdrop="${own.backdrop}"]`).getAttribute('aria-pressed'), 'true');
  });
  await page.locator(`[data-look-theme="${PICK.theme}"]`).click();
  await page.locator(`[data-look-material="${PICK.material}"]`).click();
  await page.locator(`[data-look-backdrop="${PICK.backdrop}"]`).click();
  await step('g: picking fills a draft only: nothing changes on screen', async () => assert.deepEqual(await wearing(page), own));
  await page.locator('[data-look-save]').click();
  const storedLook = () => page.evaluate((ownerId) => JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].look ?? null, OWNER.id);
  await page.waitForFunction((ownerId) => (JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].look ?? null) !== null, OWNER.id, { timeout: 15000 }).catch(() => undefined);
  await step('g: SAVE LOOK stores the look on the profile', async () => {
    const saved = await storedLook();
    assert.equal(saved?.v, 1);
    assert.deepEqual([saved.theme, saved.constitution, saved.backdrop], [PICK.theme, PICK.material, PICK.backdrop]);
  });
  await step('g: and the owner\'s own settings are exactly as they were', async () => unchanged(await ownLookStorage(page)));
  await page.locator('[data-look-clear]').click();
  await page.waitForFunction((ownerId) => (JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].look ?? null) === null, OWNER.id, { timeout: 15000 }).catch(() => undefined);
  await step('g: NO LOOK OF MY OWN takes the profile\'s look away, and the owner\'s own look is on screen', async () => {
    assert.equal(await storedLook(), null);
    assert.equal(await waitWearing(own), true, JSON.stringify(await wearing(page)));
  });
  await context.close();
}

/**
 * Runs before anything in the page (h): every change of <html>'s theme, background and first-paint mark, timed; every
 * background scene that mounts (the page's own, not a room's stage); every cross-fade asked for; the first paint's time.
 */
function watchFirstPaint() {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const w = (window.__firstPaint = { themes: [], backdrops: [], marks: [], scenes: [], fades: 0, fcp: null });
  const NAMES = { 'data-theme': 'themes', 'data-backdrop': 'backdrops', 'data-look-boot': 'marks' };
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target === document.documentElement) {
        w[NAMES[record.attributeName]].push([performance.now(), document.documentElement.getAttribute(record.attributeName)]);
      }
      for (const node of record.addedNodes ?? []) {
        if (node.nodeType !== 1) continue;
        for (const element of [node, ...node.querySelectorAll('[data-backdrop-scene]')]) {
          if (element.matches('[data-backdrop-scene]') && !element.classList.contains('backdrop-stage')) w.scenes.push(element.getAttribute('data-backdrop-scene'));
        }
      }
    }
  }).observe(document, { attributes: true, childList: true, subtree: true, attributeFilter: Object.keys(NAMES) });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (entry.name === 'first-contentful-paint') w.fcp = entry.startTime;
  }).observe({ type: 'paint', buffered: true });
  const start = Document.prototype.startViewTransition;
  if (typeof start === 'function') {
    Document.prototype.startViewTransition = function (...args) {
      w.fades += 1;
      return start.apply(this, args);
    };
  }
}

/** Puts `look` on SOMEONE ELSE's mock profile, in every page of the context (after the seed has made the store). */
function storeLook({ otherId, look }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const raw = window.localStorage.getItem('debaser.profile.mock.v1');
  if (raw === null) return;
  const store = JSON.parse(raw);
  if (JSON.stringify(store.profiles[otherId].look ?? null) === JSON.stringify(look)) return;
  store.profiles[otherId].look = look;
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify(store));
}

/**
 * h, push 3b: a profile with a look opens in it from the first frame. The mock profiles live in the browser, where the
 * server can't read them, so the page is handed the same look through its mock-only `?look=` seam (ignored on supabase).
 */
async function bootDrive(browser) {
  const own = { backdrop: 'sand' };
  const THEIRS = { v: 1, theme: null, constitution: 'riso', backdrop: 'fluid' };
  const visit = async ({ choice, look = THEIRS, seam = JSON.stringify(look) }) => {
    const { context, page } = await open(browser, { width: 1366, height: 768 }, own.backdrop);
    await context.addInitScript(storeLook, { otherId: OTHER.id, look });
    if (choice === 'mine') await context.addInitScript(() => window.localStorage.setItem('debaser.profile.look.v1', 'mine'));
    await context.addInitScript(watchFirstPaint);
    await page.goto(`${BASE}/profile/${OTHER.id}?look=${encodeURIComponent(seam)}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-profile-block="name"]', { timeout: 180000 });
    // The blocks come with the server's HTML; the page has only run once a background has mounted (a cold dev server takes
    // its time), and the page's own effects (the slots, the hosts) have had their turn by then.
    await page.waitForSelector('[data-backdrop-scene]:not(.backdrop-stage)', { state: 'attached', timeout: 180000 }).catch(() => undefined);
    await sleep(3000);
    const seen = await page.evaluate(() => window.__firstPaint);
    console.log(`       (${choice}) first paint at ${Math.round(seen.fcp ?? -1)} ms; themes ${JSON.stringify(seen.themes.map(([at, id]) => [Math.round(at), id]))}; backdrops ${JSON.stringify(seen.backdrops.map(([at, id]) => [Math.round(at), id]))}; marks ${JSON.stringify(seen.marks.map(([at, on]) => [Math.round(at), on]))}; scenes ${JSON.stringify(seen.scenes)}; fades ${seen.fades}; now ${JSON.stringify(await wearing(page))}`);
    return { context, page, seen };
  };

  // The viewer's own theme, read from a page with no look: the owner's must differ from it.
  {
    const { context, page } = await open(browser, { width: 1366, height: 768 }, own.backdrop);
    await profile(page, OWNER);
    Object.assign(own, await wearing(page));
    await context.close();
  }
  THEIRS.theme = themeIds().find((id) => id !== own.theme);
  if (own.material === 'riso') THEIRS.constitution = 'bevel';
  console.log(`       own look: ${JSON.stringify(own)}; SOMEONE ELSE's: ${JSON.stringify(THEIRS)}`);

  {
    const { context, page, seen } = await visit({ choice: 'theirs' });
    const ownerAt = seen.themes.find(([, id]) => id === THEIRS.theme)?.[0] ?? null;
    await step('h: the owner\'s theme is on <html> before the first paint', async () => {
      assert.notEqual(seen.fcp, null, 'no first paint was recorded');
      assert.notEqual(ownerAt, null, 'the owner\'s theme was never put on');
      assert.ok(ownerAt <= seen.fcp, `put on at ${ownerAt} ms, painted at ${seen.fcp} ms`);
    });
    await step('h: and the viewer\'s own theme never comes back while the profile is open', async () =>
      assert.deepEqual(seen.themes.filter(([at, id]) => at > ownerAt && id !== THEIRS.theme), []));
    await step('h: the owner\'s background from the first frame, and the viewer\'s own simulation never starts', async () => {
      const backdropAt = seen.backdrops.find(([, id]) => id === THEIRS.backdrop)?.[0] ?? null;
      assert.ok(backdropAt !== null && backdropAt <= seen.fcp, JSON.stringify(seen.backdrops));
      assert.ok(seen.scenes.includes(THEIRS.backdrop), `scenes: ${JSON.stringify(seen.scenes)}`);
      assert.ok(!seen.scenes.includes(own.backdrop), `scenes: ${JSON.stringify(seen.scenes)}`);
    });
    await step('h: no cross-fade on a first load: the look was already there', async () => assert.equal(seen.fades, 0));
    await step('h: the page took the look into its slots and cleared the first-paint mark', async () => {
      assert.deepEqual(await wearing(page), { theme: THEIRS.theme, material: THEIRS.constitution, backdrop: THEIRS.backdrop });
      assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-look-boot')), false);
    });
    await step('h: MY LOOK still takes it off at once', async () => {
      await page.getByRole('button', { name: '[ MY LOOK ]', exact: true }).click();
      await page.waitForFunction((theme) => document.documentElement.dataset.theme === theme, own.theme, { timeout: 15000 });
    });
    await context.close();
  }
  {
    const { context, seen } = await visit({ choice: 'mine' });
    await step('h: a MY LOOK viewer never sees the owner\'s look, not even for a frame', async () => {
      assert.deepEqual(seen.themes.filter(([, id]) => id === THEIRS.theme), []);
      assert.deepEqual(seen.marks, []);
      assert.ok(!seen.scenes.includes(THEIRS.backdrop), `scenes: ${JSON.stringify(seen.scenes)}`);
    });
    await context.close();
  }
  {
    const { context, page, seen } = await visit({ choice: 'theirs', look: null, seam: '{"v":1,"theme":"</script><b>x"}' });
    await step('h: a look with nothing this site knows puts nothing on, and the page is whole', async () => {
      assert.deepEqual(seen.marks, []);
      assert.deepEqual(await wearing(page), { theme: own.theme, material: own.material, backdrop: own.backdrop });
      assert.equal(await page.locator('b', { hasText: /^x$/ }).count(), 0);
    });
    await context.close();
  }
  {
    // An in-site move to a profile with a look still cross-fades (no first-paint script runs on a move inside the site).
    const { context, page } = await open(browser, { width: 1366, height: 768 }, own.backdrop);
    await context.addInitScript(storeLook, { otherId: OTHER.id, look: THEIRS });
    await context.addInitScript(watchFirstPaint);
    await profile(page, OWNER);
    const fadesBefore = await page.evaluate(() => window.__firstPaint.fades);
    await page.locator(`a[href="/profile/${OTHER.id}"]`).first().evaluate((link) => link.click());
    await page.waitForURL(`**/profile/${OTHER.id}`, { timeout: 60000 });
    await page.waitForFunction((theme) => document.documentElement.dataset.theme === theme, THEIRS.theme, { timeout: 30000 }).catch(() => undefined);
    await step('h: moving inside the site to a profile with a look still cross-fades into it', async () => {
      assert.equal((await wearing(page)).theme, THEIRS.theme);
      const after = await page.evaluate(() => window.__firstPaint);
      assert.ok(after.fades > fadesBefore, `fades ${fadesBefore} -> ${after.fades}`);
      assert.deepEqual(after.marks, [], 'the first-paint script ran on an in-site move');
    });
    await context.close();
  }
}

let server = null;
function waitForServer() {
  const until = Date.now() + 240000;
  return new Promise((resolve, reject) => {
    const poll = () =>
      http
        .get(`${BASE}/forum`, (res) => {
          res.resume();
          resolve();
        })
        .on('error', () => (Date.now() > until ? reject(new Error('the dev server never answered')) : setTimeout(poll, 1000)));
    poll();
  });
}

(async () => {
  if (SERVE) {
    // The dev server's own output goes to a file beside the shots, for when a page never comes.
    const log = openSync(join(SHOTS, 'dev-server.log'), 'w');
    server = spawn('node', [join(__dirname, 'dev-mock-live.cjs'), String(PORT)], { stdio: ['ignore', log, log], shell: false });
    await waitForServer();
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--use-angle=swiftshader'] });
  try {
    // f first: the layout editor (push 2); then g: whose look (push 3). `--only editor` / `--only look` runs one alone.
    if (ONLY === null || ONLY === 'editor') await editorDrive(browser);
    if (ONLY === null || ONLY === 'look') await lookDrive(browser);
    if (ONLY === null || ONLY === 'boot') await bootDrive(browser);
    if (ONLY === null) {
    for (const viewport of [
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
    ]) {
      const tag = `${viewport.width}`;
      const { context, page } = await open(browser, viewport);
      await profile(page, OWNER);
      const own = await readPage(page);
      await page.screenshot({ path: join(SHOTS, `owner-${tag}.png`) });
      await page.screenshot({ path: join(SHOTS, `owner-${tag}-full.png`), fullPage: false });

      await step(`a ${tag}: the blocks are on a grid`, () => assert.equal(own.display, 'grid'));
      await step(`a ${tag}: the NAME CARD is the first block, with [ EDIT PROFILE ]`, () => {
        assert.equal(own.blocks[0]?.kind, 'name');
        assert.match(own.nameCard, /\[ EDIT PROFILE \]/);
        assert.match(own.nameCard, /COUNTRY:/);
      });
      await step(`a ${tag}: the window and its page are clear`, () => assert.ok(own.frameClear && own.paneClear, JSON.stringify(own)));
      await step(`a ${tag}: the title bar, the band and every block keep a fill`, () => {
        assert.equal(own.titleClear, false, 'title bar');
        assert.equal(own.bandClear, false, 'band');
        assert.deepEqual(own.clearBlocks, []);
      });
      await step(`a ${tag}: no two blocks overlap`, () => assert.equal(overlapping(own.blocks), null));
      await step(`a ${tag}: the blocks are written in reading order`, () => assert.equal(inReadingOrder(own.blocks), null));
      await step(`a ${tag}: a profile with a bio has its BIO block`, () => assert.ok(own.blocks.some((b) => b.kind === 'bio')));
      console.log(`       blocks on screen: ${own.blocks.map((b) => `${b.kind} ${Math.round(b.w)}x${Math.round(b.h)}`).join(', ')}`);

      if (viewport.width === 1366) {
        await profile(page, OTHER);
        const theirs = await readPage(page);
        await page.screenshot({ path: join(SHOTS, `visitor-${tag}.png`) });
        await step('b: a visitor\'s NAME CARD carries the red [ ! ]', () => assert.match(theirs.nameCard, /\[ ! \]/));
        await step('b: no bio, no BIO block', () => assert.ok(!theirs.blocks.some((b) => b.kind === 'bio')));

        await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector("[data-site-window='frame']", { timeout: 180000 });
        await sleep(1000);
        const board = await readPage(page);
        await step('c: away from a profile the window has its fill back', () => assert.equal(board.frameClear, false));
      }
      await context.close();
    }

    // e. The busiest backgrounds (coordinator-1205, 2026-12-05: "a profile with a heavy background still reads"): every
    //    word in every block is read against a solid fill inside its block, so no background can reach its contrast.
    for (const backdrop of ['fluid', 'aquarium', 'sand', 'starfieldplus']) {
      const { context, page } = await open(browser, { width: 1366, height: 768 }, backdrop);
      await profile(page, OWNER);
      await sleep(2500);
      const busy = await readPage(page);
      await page.screenshot({ path: join(SHOTS, `owner-1366-${backdrop}.png`) });
      await step(`e ${backdrop}: worn, and all ${busy.textOnBackground.texts} pieces of block text sit on a block's own fill`, () => {
        assert.equal(busy.backdrop, backdrop);
        assert.ok(busy.textOnBackground.texts > 10, 'text was found');
        assert.deepEqual(busy.textOnBackground.loose, []);
      });
      await context.close();
    }

    const { context, page } = await open(browser, { width: 390, height: 844 });
    await profile(page, OWNER);
    const phone = await readPage(page);
    await page.screenshot({ path: join(SHOTS, 'owner-390.png'), fullPage: true });
    await step('d 390: the blocks stack in one column', () => {
      assert.equal(phone.display, 'flex');
      const lefts = new Set(phone.blocks.map((b) => Math.round(b.x)));
      assert.equal(lefts.size, 1, `lefts ${[...lefts]}`);
    });
    await step('d 390: in reading order', () => assert.equal(phone.blocks[0]?.kind, 'name'));
    await step('d 390: nothing scrolls sideways', () => assert.equal(phone.sideways, false));
    await context.close();
    }
  } finally {
    await browser.close();
    if (server) {
      try {
        execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' });
      } catch {
        server.kill();
      }
    }
  }
  if (supabaseHit) failed.push('a request went to a Supabase host');
  if (pageErrors.length > 0) console.log(`  NOTE page errors: ${[...new Set(pageErrors)].slice(0, 5).join(' | ')}`);
  console.log(`\nprofile blocks drive: ${passed} passed, ${failed.length} failed${failed.length ? `: ${failed.join('; ')}` : ''}`);
  process.exit(failed.length ? 1 : 0);
})().catch((error) => {
  console.error(error);
  if (server) {
    try {
      execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' });
    } catch {
      server.kill();
    }
  }
  process.exit(1);
});
