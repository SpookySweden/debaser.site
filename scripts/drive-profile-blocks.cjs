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
 *   i. the profile song plays by itself (push 4), at 1366, signed in as the owner with their volume turned down, three
 *      profiles with quiet tone songs made here (served for /drive-audio/, never fetched): your own profile stays silent;
 *      a profile that allows it starts its song at the viewer's own volume; 23 s untouched is no listen and no HISTORY line,
 *      and nothing the player, queue, rooms, loops or HISTORY keep has changed; the next profile's song replaces it, and a
 *      6 s song played to its end untouched is one listen and one HISTORY line, then the player stops; leaving gives the bar
 *      back; touched (PAUSE) after 20 s is a listen, plays on when the viewer leaves and reaches HISTORY; over the viewer's
 *      own song the key only glows (PLAY THEIR SONG), and pausing theirs does not start it; the viewer's switch off stops a
 *      song at once; the owner's PRIVACY switch saves; PREFERENCES carries the viewer's switch; a guest's browser keeps its
 *      own switch; a browser that holds sound until a press shows PRESS ANYWHERE TO HEAR and the first press starts it.
 *      Pictures in --pictures <dir> (default Temp/browse/profile-autoplay). Run alone with `--only autoplay`.
 *      At 390 wide on the phone's /m/profile/<id> (ANDROID, 2026-12-06): owner and visitor on, the song plays; the visitor's
 *      switch off, it doesn't. Run that part alone with `--only phone`.
 *   j. TEXT BOX and PICTURE FRAME (push 5a), at 1366: + BLOCK offers both; a new box opens its TITLE and WORDS and shows
 *      them as they are typed; an empty box says visitors don't see it; a new frame lists the owner's pictures (two filed
 *      here, the site's own text icons) and its own [ FILE A PICTURE ] (Luke's 2B, 2026-12-06): a picture filed there goes
 *      into the PICTURE history as P3, the main picture stays P2, and the frame shows it; SAVE LAYOUT draws both boxes and
 *      the frame, the empty box not at all, and stores the words and picture in the layout; a reload keeps them; a visitor
 *      sees the same with no FILE key and no editor, each
 *      box with a report key whose form starts with the box's title and words; at 390 on /m/profile they stack with nothing
 *      scrolling sideways. Run alone with `--only textbox`.
 *   k. SHOWCASE (push 5b), at 1366: + BLOCK offers it and it opens its four slots; the SHOWCASE PICKER lists someone
 *      else's post, file and song (Luke, 2026-12-06: "Anything public") and leaves out a hidden account's; one of each
 *      kind is picked (a book from the MEDIA page's book search when it answers here); picking and saving write nothing
 *      but the owner's own profile (no notice to the maker); the stored picks are kind and id only; the owner's page
 *      draws a card per pick. A moderator then hides the post (the mock moderation store): the owner sees its slot GONE,
 *      a visitor sees the others close up with no GONE and no trace of it. Pictures: showcase-*.png. Run alone with
 *      `--only showcase`.
 *   l. R1206-19, at 1366: leaving the layout editor by an in-site link with an unsaved move asks first (UNSAVED CHANGES,
 *      LEAVING LOSES THEM) and the page stays; KEEP EDITING keeps the move; DISCARD follows the link, nothing stored; SAVE
 *      stores it, then follows; with nothing moved a link just goes. Run alone with `--only leave`.
 *   m. R1206-21, at 1366: a reader who blocked the owner, on a fresh load of the owner's profile with a look, never has the
 *      owner's theme, background, first-paint mark or cross-fade, and the owner's simulation never starts; UNBLOCK brings the
 *      look in. Run alone with `--only blockedlook`.
 * Screenshots in Temp/browse/profile-blocks/.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync, openSync, readFileSync, rmSync } = require('node:fs');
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

/**
 * l. R1206-19, at 1366: leaving the layout editor by a link inside the site with unsaved moves asks first, in the site's own
 * UNSAVED CHANGES window saying LEAVING, and the page does not move; KEEP EDITING keeps the editor and the move; DISCARD
 * follows the link and nothing is stored; SAVE stores the move and then follows the link. With nothing moved, a link just
 * goes. Run alone with `--only leave`.
 */
async function leaveDrive(browser) {
  const { context, page } = await open(browser, { width: 1366, height: 768 });
  const key = (words) => page.getByRole('button', { name: words, exact: true });
  const ownPath = `/profile/${OWNER.id}`;
  const link = () => page.locator('a[href="/forum"]').first();
  const stored = () => page.evaluate((ownerId) => JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].layout ?? null, OWNER.id);
  const editMove = async () => {
    await key('[ EDIT LAYOUT ]').click();
    await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 180000 });
    await page.getByRole('button', { name: '⠿ BIO' }).click();
    await key('[ ▾ ]').click();
    await sleep(300);
  };
  const bioY = () => readCells(page, '[data-profile-editor] .react-grid-layout').then((cells) => cells.bio.y);

  await profile(page, OWNER);
  const savedBefore = await stored();
  await editMove();
  const movedY = await bioY();
  await link().click();
  const asked = await page.getByText('UNSAVED CHANGES', { exact: false }).first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  const words = await page.locator('p.font-bold', { hasText: 'LOSES THEM' }).first().innerText().catch(() => '');
  await sleep(800);
  await page.screenshot({ path: join(SHOTS, 'leave-asks-1366.png') });
  await step('l: an in-site link with an unsaved move asks first, in the site\'s own window, saying LEAVING', () => {
    assert.equal(asked, true);
    assert.match(words, /LEAVING LOSES THEM/);
  });
  await step('l: and the page has not moved: still the profile, the editor still open', async () => {
    assert.equal(new URL(page.url()).pathname, ownPath);
    assert.equal(await page.locator('[data-profile-editor]').count(), 1);
  });
  await key('[ KEEP EDITING ]').click();
  await sleep(500);
  await step('l: KEEP EDITING goes back to the editor with the move still there', async () => {
    assert.equal(new URL(page.url()).pathname, ownPath);
    assert.equal(await bioY(), movedY);
  });

  await link().click();
  await page.getByText('UNSAVED CHANGES', { exact: false }).first().waitFor({ timeout: 15000 });
  await key('[ DISCARD ]').click();
  await page.waitForURL('**/forum', { timeout: 60000 }).catch(() => undefined);
  await step('l: DISCARD follows the link, and nothing was stored', async () => {
    assert.equal(new URL(page.url()).pathname, '/forum');
    assert.deepEqual(await stored(), savedBefore);
  });

  await profile(page, OWNER);
  await editMove();
  const savedY = await bioY();
  await link().click();
  await page.getByText('UNSAVED CHANGES', { exact: false }).first().waitFor({ timeout: 15000 });
  await key('[ SAVE ]').click();
  await page.waitForURL('**/forum', { timeout: 60000 }).catch(() => undefined);
  await step('l: SAVE stores the move, then follows the link', async () => {
    assert.equal(new URL(page.url()).pathname, '/forum');
    const layout = await stored();
    assert.notEqual(layout, null, 'nothing was stored');
    assert.equal(layout.find((block) => block.kind === 'bio')?.y, savedY);
  });

  // Nothing moved: the link just goes. (And the saved layout is put back to the default for the drive's other parts.)
  await profile(page, OWNER);
  await key('[ EDIT LAYOUT ]').click();
  await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 60000 });
  await key('[ START AGAIN ]').click();
  await key('[ SAVE LAYOUT ]').click();
  await page.waitForSelector('[data-profile-blocks]', { timeout: 30000 });
  await key('[ EDIT LAYOUT ]').click();
  await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 60000 });
  await link().click();
  await page.waitForURL('**/forum', { timeout: 60000 }).catch(() => undefined);
  await step('l: with nothing moved, a link just goes, unasked', async () => {
    assert.equal(new URL(page.url()).pathname, '/forum');
    assert.equal(await page.getByText('UNSAVED CHANGES', { exact: false }).count(), 0);
  });
  await context.close();
}

/**
 * m. R1206-21, at 1366: a reader who blocked the owner never sees the owner's look, not even for a frame. The reader (the
 * drive's signed-in owner account) blocked SOMEONE ELSE in the mock moderation store and has been on the site in this
 * browser before (the board), so the browser remembers the block. A fresh load of SOMEONE ELSE's profile, handed their look
 * through the mock-only `?look=` seam: their theme and background never reach <html>, the first-paint mark never appears,
 * no cross-fade runs, their background simulation never starts, and the page shows YOU BLOCKED THIS PERSON. Then UNBLOCK:
 * the look comes in. Run alone with `--only blockedlook`.
 */
async function blockedLookDrive(browser) {
  const own = { backdrop: 'sand' };
  const { context, page } = await open(browser, { width: 1366, height: 768 }, own.backdrop);
  await profile(page, OWNER);
  Object.assign(own, await wearing(page));
  const THEIRS = { v: 1, theme: themeIds().find((id) => id !== own.theme), constitution: own.material === 'riso' ? 'bevel' : 'riso', backdrop: 'fluid' };
  await context.addInitScript(storeLook, { otherId: OTHER.id, look: THEIRS });
  // The block, as the BLOCK key stores it in the mock store; then a visit to the board, as a reader who blocked somebody has made.
  await context.addInitScript(({ me, them }) => {
    const key = 'debaser.moderation.mock.v1';
    const state = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    state.blocks = { ...(state.blocks ?? {}), [me]: [them] };
    window.localStorage.setItem(key, JSON.stringify(state));
  }, { me: OWNER.id, them: OTHER.id });
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector("[data-site-window='frame']", { timeout: 180000 });
  await sleep(2500);
  const memory = await page.evaluate(() => window.localStorage.getItem('debaser.moderation.blocked-memory.v1'));
  console.log(`       own look: ${JSON.stringify(own)}; SOMEONE ELSE's: ${JSON.stringify(THEIRS)}; memory: ${memory}`);
  await step('m: a visit to the site leaves this browser remembering whom its reader blocked', () =>
    assert.deepEqual(JSON.parse(memory ?? 'null'), { me: OWNER.id, ids: [OTHER.id] }));

  // The fresh load, watched from before the first paint.
  const fresh = await context.newPage();
  fresh.on('pageerror', (error) => pageErrors.push(error.message));
  await fresh.addInitScript(watchFirstPaint);
  await fresh.goto(`${BASE}/profile/${OTHER.id}?look=${encodeURIComponent(JSON.stringify(THEIRS))}`, { waitUntil: 'domcontentloaded' });
  await fresh.waitForSelector('[data-blocked-card]', { timeout: 180000 }).catch(() => undefined);
  await fresh.waitForSelector('[data-backdrop-scene]:not(.backdrop-stage)', { state: 'attached', timeout: 60000 }).catch(() => undefined);
  await sleep(3000);
  const seen = await fresh.evaluate(() => window.__firstPaint);
  console.log(`       first paint at ${Math.round(seen.fcp ?? -1)} ms; themes ${JSON.stringify(seen.themes.map(([at, id]) => [Math.round(at), id]))}; backdrops ${JSON.stringify(seen.backdrops.map(([at, id]) => [Math.round(at), id]))}; marks ${JSON.stringify(seen.marks)}; scenes ${JSON.stringify(seen.scenes)}; fades ${seen.fades}; now ${JSON.stringify(await wearing(fresh))}`);
  await fresh.screenshot({ path: join(SHOTS, 'blocked-look-1366.png') });
  await step('m: the page shows YOU BLOCKED THIS PERSON', async () => assert.match(await fresh.locator('[data-blocked-card]').innerText(), /YOU BLOCKED THIS PERSON/));
  await step('m: the owner\'s theme never reaches <html>, not even before the first paint', () =>
    assert.deepEqual(seen.themes.filter(([, id]) => id === THEIRS.theme), []));
  await step('m: nor their background, the first-paint mark, or a cross-fade', () => {
    assert.deepEqual(seen.backdrops.filter(([, id]) => id === THEIRS.backdrop), []);
    assert.deepEqual(seen.marks, []);
    assert.equal(seen.fades, 0);
  });
  await step('m: their background simulation never starts; the reader\'s own look is on screen', async () => {
    assert.ok(!seen.scenes.includes(THEIRS.backdrop), `scenes: ${JSON.stringify(seen.scenes)}`);
    assert.deepEqual(await wearing(fresh), { theme: own.theme, material: own.material, backdrop: own.backdrop });
  });

  await fresh.getByRole('button', { name: '[ UNBLOCK ]', exact: true }).click();
  await fresh.waitForFunction((theme) => document.documentElement.dataset.theme === theme, THEIRS.theme, { timeout: 30000 }).catch(() => undefined);
  await step('m: UNBLOCK brings the profile back in its owner\'s look, and the memory forgets the block', async () => {
    assert.equal((await wearing(fresh)).theme, THEIRS.theme);
    assert.deepEqual(JSON.parse(await fresh.evaluate(() => window.localStorage.getItem('debaser.moderation.blocked-memory.v1'))), { me: OWNER.id, ids: [] });
  });
  await context.close();
}

/** Three theme ids from the library itself (the first ids written in themes.ts' THEMES entries). */
/** Two pictures filed on the owner's profile (the site's own text icons, served from public/), for a PICTURE FRAME. */
function seedPictures({ owner }) {
  const store = JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1'));
  if (store === null || store.profiles[owner.id] === undefined) return;
  // An init script runs on every load: only an empty history is filled, so a picture filed during the drive stays.
  if ((store.profiles[owner.id].avatar?.versions ?? []).length > 0) return;
  const at = new Date(Date.now() - 3600000).toISOString();
  store.profiles[owner.id].avatar = {
    versions: [
      { id: 'drive-pic-1', version: 1, src: '/app-icon-192.png', alt: 'the first picture', note: '', createdAt: at },
      { id: 'drive-pic-2', version: 2, src: '/app-icon-512.png', alt: 'the second picture', note: '', createdAt: at },
    ],
    currentVersionId: 'drive-pic-2',
  };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify(store));
}

/** What the TEXT BOXes and the PICTURE FRAME show on a page, read at once. */
function readOwnBlocks(page) {
  return page.evaluate(() => {
    const shown = (el) => el.getClientRects().length > 0;
    const boxes = [...document.querySelectorAll('[data-profile-blocks] [data-profile-block="textbox"]')].filter(shown).map((el) => ({
      // The words alone: a visitor's box also carries the [ ! ] key, which the owner's does not.
      text: el.innerText.replace(/\s*\[ ! \]\s*$/, '').trim(),
      reportKeys: el.querySelectorAll('[data-report-key]').length,
    }));
    const frames = [...document.querySelectorAll('[data-profile-blocks] [data-profile-block="frame"]')].filter(shown).map((el) => {
      const img = el.querySelector('img');
      return { picture: el.querySelector('[data-frame-picture]')?.getAttribute('data-frame-picture') ?? null, src: img?.getAttribute('src') ?? null, loaded: img ? img.complete && img.naturalWidth > 0 : false };
    });
    return { boxes, frames, sideways: document.documentElement.scrollWidth > window.innerWidth };
  });
}

/** j. TEXT BOX and PICTURE FRAME (push 5a): added, filled, saved, kept, seen by a visitor, reported, stacked at 390. */
async function ownBlocksDrive(browser) {
  const { context, page } = await open(browser, { width: 1366, height: 768 });
  await context.addInitScript(seedPictures, { owner: OWNER });
  const key = (words) => page.getByRole('button', { name: words, exact: true });
  const editorBlock = (id) => page.locator(`[data-profile-editor] [data-edit-block="${id}"]`);

  await profile(page, OWNER);
  await key('[ EDIT LAYOUT ]').click();
  await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 180000 });
  await key('[ + BLOCK ]').click();
  const offered = await page.locator('[data-block-list]').innerText();
  await step('j: + BLOCK offers a TEXT BOX and a PICTURE FRAME', () => {
    assert.match(offered, /TEXT BOX/);
    assert.match(offered, /PICTURE FRAME/);
  });

  // The first box: a title and two lines of words, shown in the editor as they are typed.
  await key('[ TEXT BOX ]').click();
  await step('j: a new TEXT BOX opens its TITLE and WORDS', async () => assert.equal(await page.locator('[data-box-editor]').isVisible(), true));
  await sleep(500);
  await step('j: and is scrolled into view, at its starting size (4 x 4), not its smallest', async () => {
    const seen = await editorBlock('textbox-1').evaluate((el) => {
      const r = el.getBoundingClientRect();
      const scrollers = [];
      for (let p = el.parentElement; p; p = p.parentElement) {
        const o = getComputedStyle(p).overflowY;
        if (p.scrollHeight > p.clientHeight + 1) scrollers.push(`${p.tagName}.${String(p.className).slice(0, 40)}:${o}:${p.scrollTop}/${p.scrollHeight - p.clientHeight}`);
      }
      return { top: r.top, bottom: r.bottom, height: window.innerHeight, scrollers, docScroll: document.scrollingElement.scrollTop };
    });
    assert.ok(seen.top >= 0 && seen.bottom <= seen.height, JSON.stringify(seen));
    const cells = await readCells(page, '[data-profile-editor] .react-grid-layout');
    assert.deepEqual({ w: cells.textbox.w, h: cells.textbox.h }, { w: 4, h: 4 });
  });
  await page.locator('[data-box-title]').fill('MY FAVOURITE BANDS');
  await page.locator('[data-box-words]').fill('pixies\nslint');
  await sleep(300);
  await step('j: the box shows its words in the editor as they are typed', async () => {
    const words = await editorBlock('textbox-1').innerText();
    assert.match(words, /MY FAVOURITE BANDS/);
    assert.match(words, /pixies\s+slint/);
  });
  await key('[ DONE ]').click();

  // A second box with words and no title, and a third left empty.
  await key('[ + BLOCK ]').click();
  await key('[ TEXT BOX ]').click();
  await page.locator('[data-box-words]').fill('the second box says this');
  await key('[ DONE ]').click();
  await key('[ + BLOCK ]').click();
  await key('[ TEXT BOX ]').click();
  await key('[ DONE ]').click();
  await step('j: an empty box says visitors do not see it', async () => {
    const empty = await editorBlock('textbox-3').evaluate((el) => getComputedStyle(el.querySelector('[data-block-body]'), '::before').content);
    assert.match(empty, /VISITORS DO NOT SEE/);
  });

  // The frame: one of the owner's filed pictures, then one filed through the frame's own key (Luke's 2B).
  await key('[ + BLOCK ]').click();
  await key('[ PICTURE FRAME ]').click();
  const chooser = await page.locator('[data-frame-chooser]').innerText();
  await step('j: a new PICTURE FRAME lists the owner\'s pictures and its own FILE key', () => {
    assert.match(chooser, /\[ P1 \]/);
    assert.match(chooser, /\[ P2 \]/);
    assert.match(chooser, /\[ FILE A PICTURE \]/);
  });
  await key('[ P1 ]').click();
  await sleep(300);
  await step('j: the frame shows the picture chosen', async () => assert.equal(await editorBlock('frame').locator('[data-frame-picture="drive-pic-1"]').count(), 1));
  const pictureStore = () => page.evaluate((ownerId) => JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].avatar, OWNER.id);
  await page.locator('[data-frame-file] input[type="file"]').setInputFiles(join(__dirname, '..', 'public', 'app-icon-192.png'));
  await page.waitForSelector('[data-frame-chooser] [data-frame-pick="P3"][aria-pressed="true"]', { timeout: 30000 }).catch(() => undefined);
  await sleep(800);
  const afterFile = await pictureStore();
  const framed = afterFile.versions.find((version) => version.version === 3);
  await step('j: FILE A PICTURE files it into the PICTURE history as P3, and the main picture stays P2', () => {
    assert.equal(afterFile.versions.length, 3, JSON.stringify(afterFile.versions.map((v) => v.id)));
    assert.equal(framed?.note, 'FILED FOR A PICTURE FRAME');
    assert.equal(afterFile.currentVersionId, 'drive-pic-2', 'the main picture did not change');
  });
  await step('j: and the frame holds it at once', async () => {
    assert.equal(await page.locator('[data-frame-chooser] [data-frame-pick="P3"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await editorBlock('frame').locator(`[data-frame-picture="${framed?.id}"]`).count(), 1);
  });
  await page.screenshot({ path: join(SHOTS, 'own-blocks-editor-1366.png') });
  await key('[ DONE ]').click();
  await sleep(300);

  await key('[ SAVE LAYOUT ]').click();
  await page.waitForSelector('[data-profile-blocks]', { timeout: 30000 });
  await sleep(1500);
  // The frame's picture is a fresh upload: give it time to arrive before reading the page.
  await page.waitForFunction(() => { const img = document.querySelector('[data-profile-blocks] [data-profile-block="frame"] img'); return img !== null && img.complete && img.naturalWidth > 0; }, null, { timeout: 15000 }).catch(() => undefined);
  const saved = await readOwnBlocks(page);
  await page.screenshot({ path: join(SHOTS, 'own-blocks-1366.png') });
  await step('j: SAVE LAYOUT draws both boxes with their words, the empty one not at all', () => {
    assert.equal(saved.boxes.length, 2, JSON.stringify(saved.boxes));
    assert.match(saved.boxes.map((b) => b.text).join('|'), /MY FAVOURITE BANDS[\s\S]*pixies\s+slint/);
    assert.match(saved.boxes.map((b) => b.text).join('|'), /TEXT BOX[\s\S]*the second box says this/);
  });
  await step('j: and the frame with the picture filed for it', () => {
    assert.equal(saved.frames.length, 1, JSON.stringify({ frames: saved.frames, framed }));
    const seen = JSON.stringify({ frame: saved.frames[0], framed: framed?.src });
    assert.equal(saved.frames[0].picture, framed?.id, seen);
    // The image component may serve the address its own way: the file's name is what must match.
    assert.ok((saved.frames[0].src ?? '').includes(String(framed?.src).split('/').pop()), seen);
    assert.equal(saved.frames[0].loaded, true, seen);
  });
  await step('j: the owner sees no report key on their own boxes', () => assert.deepEqual(saved.boxes.map((b) => b.reportKeys), [0, 0]));
  const stored = await page.evaluate((ownerId) => JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].layout, OWNER.id);
  await step('j: the words and the picture are stored in the layout', () => {
    const first = stored.find((b) => b.id === 'textbox-1');
    assert.deepEqual(first.text, { title: 'MY FAVOURITE BANDS', words: 'pixies\nslint' });
    assert.equal(stored.find((b) => b.kind === 'frame').pictureId, framed?.id);
  });

  await profile(page, OWNER);
  await sleep(1000);
  const reloaded = await readOwnBlocks(page);
  await step('j: a reload keeps them', () => {
    assert.deepEqual(reloaded.boxes.map((b) => b.text), saved.boxes.map((b) => b.text));
    assert.equal(reloaded.frames[0]?.picture, framed?.id, JSON.stringify(reloaded.frames));
  });

  // A visitor: sees the same, and each box carries the red [ ! ] that starts a report with the box's words.
  await page.evaluate((otherId) => {
    const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
    auth.sessionUserId = otherId;
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
  }, OTHER.id);
  await profile(page, OWNER);
  await sleep(1000);
  const visitor = await readOwnBlocks(page);
  await step('j: a visitor sees both boxes and the frame, not the empty box', () => {
    assert.deepEqual(visitor.boxes.map((b) => b.text), saved.boxes.map((b) => b.text));
    assert.equal(visitor.frames[0]?.picture, framed?.id, JSON.stringify(visitor.frames));
    assert.equal(visitor.frames[0]?.loaded, true, 'the picture loaded');
  });
  await step('j: a visitor sees no FILE key and no editor', async () => {
    assert.equal(await page.locator('[data-frame-file], [data-frame-chooser], [data-profile-editor]').count(), 0);
    assert.equal(await key('[ EDIT LAYOUT ]').count(), 0);
  });
  await step('j: each box carries a report key for a visitor', () => assert.deepEqual(visitor.boxes.map((b) => b.reportKeys), [1, 1]));
  await page.locator('[data-profile-blocks] [data-profile-block="textbox"] [data-report-key]').first().click();
  await sleep(800);
  const note = await page.evaluate(() => [...document.querySelectorAll('textarea')].map((t) => t.value).find((v) => v.includes('TEXT BOX')) ?? '');
  await step('j: the report starts with the box\'s title and words (no more than 440 of them)', () => {
    assert.match(note, /^ON THEIR PROFILE, A TEXT BOX:\nMY FAVOURITE BANDS\npixies\nslint$/);
  });
  await page.keyboard.press('Escape');
  const pictures = await pictureStore();
  await context.close();

  // The phone: /m/profile at 390, as the visitor.
  const phone = await open(browser, { width: 390, height: 844 });
  await phone.context.addInitScript(seedPictures, { owner: OWNER });
  await phone.page.addInitScript(
    ({ ownerId, otherId, layout, pictures }) => {
      const store = JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1'));
      store.profiles[ownerId].layout = layout;
      store.profiles[ownerId].avatar = pictures;
      window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify(store));
      const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
      auth.sessionUserId = otherId;
      window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
    },
    { ownerId: OWNER.id, otherId: OTHER.id, layout: stored, pictures },
  );
  await phone.page.goto(`${BASE}/m/profile/${OWNER.id}`, { waitUntil: 'domcontentloaded' });
  await phone.page.waitForSelector('[data-profile-block="textbox"]', { timeout: 180000 });
  await sleep(1500);
  const small = await readOwnBlocks(phone.page);
  await phone.page.screenshot({ path: join(SHOTS, 'own-blocks-390.png'), fullPage: true });
  await step('j 390: on /m/profile the boxes and the frame are there, stacked, with nothing scrolling sideways', () => {
    assert.equal(small.boxes.length, 2, JSON.stringify(small.boxes));
    assert.equal(small.frames.length, 1, JSON.stringify(small.frames));
    assert.equal(small.frames[0].loaded, true, 'the filed picture loaded');
    assert.equal(small.sideways, false);
  });
  // The phone's tap floor (ANDROID, 2026-12-06): anything a block makes pressable is at least 44 px each way.
  const tap = await phone.page.locator('[data-profile-block="textbox"] [data-report-key]').first().boundingBox();
  await step('j 390: a box\'s [ ! ] is at least 44 px each way on the phone', () => assert.ok(tap !== null && tap.height >= 44 && tap.width >= 44, JSON.stringify(tap)));
  await phone.context.close();
  // The mock upload wrote the picture into the project's uploads folder: taken away again, so the drive leaves nothing.
  if (framed !== undefined && framed.src.startsWith('/assets/profiles/uploads/')) rmSync(join(__dirname, '..', framed.src), { force: true });
}

/** k. A third person, someone else un-hidden, and things to pick: someone else's post, file and song, and a hidden account's. */
const VISITOR = { id: 'showcase-visitor', name: 'A VISITOR' };
const HIDDEN = { id: 'showcase-hidden', name: 'A HIDDEN ACCOUNT' };
function seedShowcase({ other, visitor, hidden }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const at = new Date(Date.now() - 3600000).toISOString();
  const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
  if (auth !== null && !auth.users.some((u) => u.id === visitor.id)) {
    const user = (person, isHidden) => ({ id: person.id, email: `${person.id}@debaser.site`, displayName: person.name, createdAt: at, salt: '', secretHash: '', hidden: isHidden });
    // The drive's two people are hidden like the test accounts; the SHOWCASE needs someone else whose things are public.
    auth.users = auth.users.map((u) => (u.id === other.id ? { ...u, hidden: false } : u));
    auth.users.push(user(visitor, false), user(hidden, true));
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
  }
  if (window.localStorage.getItem('debaser.forum.ugc.v2') === null) {
    const board = { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' };
    const thread = (id, title, person) => ({ id, title, body: `${title}: words on the board.`, author: { id: person.id, displayName: person.name }, createdAt: at, anchor: board, tags: [], comments: [], origin: 'user' });
    window.localStorage.setItem(
      'debaser.forum.ugc.v2',
      JSON.stringify({ version: 2, threads: [thread('thread-showcase-other', 'SOMEONE ELSES POST', other), thread('thread-showcase-hidden', 'A HIDDEN ACCOUNTS POST', hidden)], pins: [] }),
    );
  }
  if (window.localStorage.getItem('debaser.media.items.v1') === null) {
    const item = (id, title, person, src) => ({ id, kind: 'image', bucket: '', path: '', src, sha256: id.padEnd(64, '0'), bytes: 1000, mime: 'image/png', width: 192, height: 192, length: '', title, credit: person.name, tags: [], source: 'upload', uploadedBy: person.id, uploadedByLabel: person.name, createdAt: at });
    window.localStorage.setItem('debaser.media.items.v1', JSON.stringify([item('media-showcase-other', 'SOMEONE ELSES PICTURE', other, '/app-icon-192.png'), item('media-showcase-hidden', 'A HIDDEN ACCOUNTS PICTURE', hidden, '/app-icon-512.png')]));
  }
  if (window.localStorage.getItem('debaser.audio.mock.v1') === null) {
    window.localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [{ id: 'showcase-song', title: 'A SONG ANYONE CAN HEAR', credit: other.name, kind: 'upload', src: '/drive-audio/showcase.mp3', length: '0:06', tags: [] }] }));
  }
}

/** What the SHOWCASE block shows on a page, read at once. */
function readShowcase(page) {
  return page.evaluate(() => {
    const block = [...document.querySelectorAll('[data-profile-blocks] [data-profile-block="showcase"]')].find((el) => el.getClientRects().length > 0);
    if (block === undefined) return { shown: false, slots: [], text: '', sideways: document.documentElement.scrollWidth > window.innerWidth };
    return {
      shown: true,
      slots: [...block.querySelectorAll('[data-showcase-slot]')].map((el) => ({ kind: el.getAttribute('data-showcase-slot'), gone: el.getAttribute('data-showcase-gone') === 'true', text: el.innerText.trim().slice(0, 120) })),
      text: block.innerText,
      sideways: document.documentElement.scrollWidth > window.innerWidth,
      clipped: (() => {
        const body = block.querySelector('[data-block-body]') ?? block;
        const edge = body.getBoundingClientRect();
        const cut = [...block.querySelectorAll('[data-showcase-slot]')]
          .map((el) => ({ kind: el.getAttribute('data-showcase-slot'), r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.top < edge.top - 1 || r.left < edge.left - 1 || r.bottom > edge.bottom + 1 || r.right > edge.right + 1)
          .map(({ kind, r }) => `${kind} ${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)} past ${Math.round(edge.right)},${Math.round(edge.bottom)}`);
        if (body.scrollHeight > body.clientHeight + 1) cut.push(`the block scrolls (${body.scrollHeight} of ${body.clientHeight})`);
        return cut;
      })(),
    };
  });
}

/** Every stored key, for a before-and-after. */
const allStorage = (page) => page.evaluate(() => JSON.stringify(Object.keys(window.localStorage).sort().map((key) => [key, window.localStorage.getItem(key)])));

/** k. SHOWCASE (push 5b). */
async function showcaseDrive(browser) {
  const { context, page } = await open(browser, { width: 1366, height: 768 });
  await context.addInitScript(seedShowcase, { other: OTHER, visitor: VISITOR, hidden: HIDDEN });
  const key = (words) => page.getByRole('button', { name: words, exact: true });
  const editor = page.locator('[data-showcase-editor]');
  const picker = page.locator('[data-showcase-picker]');

  await profile(page, OWNER);
  // The init script fills the stores before the page's own code reads them; a second load makes sure every store saw them.
  await profile(page, OWNER);
  await key('[ EDIT LAYOUT ]').click();
  await page.waitForSelector('[data-profile-editor] .react-grid-item', { timeout: 180000 });
  await key('[ + BLOCK ]').click();
  await step('k: + BLOCK offers a SHOWCASE', async () => assert.match(await page.locator('[data-block-list]').innerText(), /SHOWCASE/));
  await key('[ SHOWCASE ]').click();
  await step('k: a new SHOWCASE opens its four slots', async () => {
    assert.equal(await editor.isVisible(), true);
    assert.equal(await editor.locator('[data-showcase-empty-slot]').count(), 4);
  });

  const beforePicks = await allStorage(page);
  const choose = async (tab, choice) => {
    await editor.locator('[data-showcase-pick-key]').click();
    await picker.waitFor({ timeout: 30000 });
    await picker.locator(`[data-picker-tab="${tab}"]`).click();
    const row = picker.locator(`[data-picker-choice="${choice}"]`);
    await row.waitFor({ timeout: 30000 });
    await row.getByRole('button').click();
    await editor.locator(`[data-showcase-held="${choice}"]`).waitFor({ timeout: 30000 });
  };

  // The picker: someone else's things are offered; the hidden account's are not.
  await editor.locator('[data-showcase-pick-key]').click();
  await picker.waitFor({ timeout: 30000 });
  await picker.locator('[data-picker-tab="post"]').click();
  await picker.locator('[data-picker-choice="post:thread-showcase-other"]').waitFor({ timeout: 30000 });
  const posts = await picker.locator('[data-picker-choice]').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-picker-choice')));
  await picker.locator('[data-picker-tab="file"]').click();
  await picker.locator('[data-picker-choice="file:media-showcase-other"]').waitFor({ timeout: 30000 });
  const files = await picker.locator('[data-picker-choice]').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-picker-choice')));
  await page.screenshot({ path: join(SHOTS, 'showcase-picker-1366.png') });
  await step('k: the picker offers someone else\'s post and file, and leaves out a hidden account\'s', () => {
    assert.ok(posts.includes('post:thread-showcase-other'), JSON.stringify(posts));
    assert.ok(!posts.includes('post:thread-showcase-hidden'), JSON.stringify(posts));
    assert.ok(files.includes('file:media-showcase-other'), JSON.stringify(files));
    assert.ok(!files.includes('file:media-showcase-hidden'), JSON.stringify(files));
  });
  await page.keyboard.press('Escape');
  if (await picker.count()) await picker.locator('xpath=ancestor::*[@data-surface="window"][1]').getByRole('button', { name: /close/i }).first().click().catch(() => undefined);
  await picker.waitFor({ state: 'detached', timeout: 10000 }).catch(() => undefined);

  await choose('post', 'post:thread-showcase-other');
  await choose('file', 'file:media-showcase-other');
  await choose('song', 'song:showcase-song');
  // A book from the MEDIA page's book search, when it answers on this computer.
  let book = null;
  await editor.locator('[data-showcase-pick-key]').click();
  await picker.waitFor({ timeout: 30000 });
  await picker.locator('[data-picker-tab="book"]').click();
  await picker.locator('[data-picker-search]').fill('frankenstein');
  await picker.locator('[data-picker-search]').press('Enter');
  const firstBook = picker.locator('[data-picker-choice^="book:"]').first();
  if (await firstBook.waitFor({ timeout: 45000 }).then(() => true, () => false)) {
    book = await firstBook.getAttribute('data-picker-choice');
    await firstBook.getByRole('button').click();
    await editor.locator(`[data-showcase-held="${book}"]`).waitFor({ timeout: 30000 });
  } else {
    console.log('       NOTE the book search did not answer here: the SHOWCASE goes on with three picks');
    await page.keyboard.press('Escape');
    await picker.waitFor({ state: 'detached', timeout: 10000 }).catch(() => undefined);
  }
  const picked = ['post:thread-showcase-other', 'file:media-showcase-other', 'song:showcase-song', ...(book === null ? [] : [book])];
  await step(`k: ${picked.length} picks sit in the slots, in order`, async () => {
    const held = await editor.locator('[data-showcase-held]').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-showcase-held')));
    assert.deepEqual(held, picked);
    assert.equal(await editor.locator('[data-showcase-held-gone]').count(), 0);
  });
  await page.screenshot({ path: join(SHOTS, 'showcase-editor-1366.png') });
  const afterPicks = await allStorage(page);
  await step('k: picking writes nothing at all', () => assert.deepEqual(storageDiff(beforePicks, afterPicks), []));
  await key('[ DONE ]').click();

  const beforeSave = await allStorage(page);
  await key('[ SAVE LAYOUT ]').click();
  await page.waitForSelector('[data-profile-blocks]', { timeout: 30000 });
  await page.waitForSelector('[data-profile-blocks] [data-showcase-slot]', { timeout: 30000 }).catch(() => undefined);
  await sleep(1500);
  const afterSave = await allStorage(page);
  const changed = storageDiff(beforeSave, afterSave).map((line) => line.split(':')[0]);
  await step('k: saving writes the owner\'s own profile and nothing else (no notice to the maker)', () => assert.deepEqual(changed, ['debaser.profile.mock.v1'], JSON.stringify(storageDiff(beforeSave, afterSave))));
  const stored = await page.evaluate((ownerId) => JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].layout, OWNER.id);
  await step('k: the stored picks are kind and id, nothing else', () => {
    const block = stored.find((b) => b.kind === 'showcase');
    assert.deepEqual(block.picks.map((p) => `${p.kind}:${p.id}`), picked);
    for (const p of block.picks) assert.deepEqual(Object.keys(p).sort(), ['id', 'kind']);
    const was = JSON.parse(new Map(JSON.parse(beforeSave)).get('debaser.profile.mock.v1')).profiles[OTHER.id] ?? {};
    const now = JSON.parse(new Map(JSON.parse(afterSave)).get('debaser.profile.mock.v1')).profiles[OTHER.id] ?? {};
    // The mock store writes every profile back whole and fills a record's missing fields with their empty defaults (the
    // drive seeds thin records). Allowed: a field that was missing, now empty; old visibility switches kept as they were.
    const EMPTY = new Set(['""', 'null', 'false', '{"versions":[],"currentVersionId":null}', '{"on":true,"x":50,"y":50}']);
    const moved = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((field) => {
      if (JSON.stringify(was[field]) === JSON.stringify(now[field])) return false;
      if (was[field] === undefined && EMPTY.has(JSON.stringify(now[field]))) return false;
      if (field === 'visibility') return Object.keys(was.visibility ?? {}).some((sw) => was.visibility[sw] !== now.visibility?.[sw]);
      return true;
    });
    assert.deepEqual(moved, [], `the maker's own profile is untouched (${moved.map((field) => `${field}: ${JSON.stringify(was[field])?.slice(0, 60)} -> ${JSON.stringify(now[field])?.slice(0, 60)}`).join('; ')})`);
  });

  const fileLoaded = () => page.waitForFunction(() => { const img = document.querySelector('[data-profile-blocks] [data-showcase-slot="file"] img'); return img !== null && img.complete && img.naturalWidth > 0; }, null, { timeout: 20000 }).then(async () => { await page.evaluate(() => document.querySelector('[data-profile-blocks] [data-showcase-slot="file"] img')?.decode().catch(() => undefined)); await sleep(500); return true; }, () => false);
  const ownedPicture = await fileLoaded();
  const owned = await readShowcase(page);
  await page.locator('[data-profile-blocks] [data-profile-block="showcase"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'showcase-owner-1366.png') });
  await step('k: the owner\'s page draws a card per pick, none GONE', () => {
    assert.equal(owned.shown, true);
    assert.deepEqual(owned.slots.map((slot) => slot.kind), picked.map((p) => p.split(':')[0]), JSON.stringify(owned.slots));
    assert.ok(owned.slots.every((slot) => !slot.gone), JSON.stringify(owned.slots));
    assert.match(owned.text, /SOMEONE ELSES POST/);
    assert.match(owned.text, /SOMEONE ELSES PICTURE/);
    assert.match(owned.text, /A SONG ANYONE CAN HEAR/);
  });
  await step('k: the FILES card\'s picture loads', () => assert.equal(ownedPicture, true));
  await step(`k: with ${picked.length} picks every card shows whole, none cut off by the block`, () => assert.deepEqual(owned.clipped, []));

  // The phone's profile (/m/profile/<id>, PhoneProfile draws this same window) at 390 wide: the house rule's one look
  // (coordinator-1206, 2026-12-06: "no sideways scroll, cards stacked, nothing cut").
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/m/profile/${OWNER.id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-profile-blocks] [data-showcase-slot]', { timeout: 30000 }).catch(() => undefined);
  await fileLoaded();
  const narrow = await readShowcase(page);
  const narrowBox = await page.evaluate(() => {
    const slots = [...document.querySelectorAll('[data-profile-blocks] [data-profile-block="showcase"] [data-showcase-slot]')].map((el) => el.getBoundingClientRect());
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      rows: [...new Set(slots.map((r) => Math.round(r.top)))].length,
      slots: slots.map((r) => `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`),
    };
  });
  console.log(`       390 phone: ${JSON.stringify(narrowBox)}`);
  for (const [end, name] of [['start', 'showcase-phone-390-top.png'], ['end', 'showcase-phone-390-bottom.png']]) {
    await page.evaluate((at) => document.querySelector('[data-profile-blocks] [data-profile-block="showcase"]')?.scrollIntoView({ block: at }), end);
    await sleep(400);
    await page.screenshot({ path: join(SHOTS, name) });
  }
  await step(`k 390: on /m/profile at 390 wide the ${picked.length} cards show, whole, and nothing scrolls sideways`, () => {
    assert.equal(narrow.shown, true);
    assert.equal(narrow.slots.length, picked.length, JSON.stringify(narrow.slots));
    assert.equal(narrow.sideways, false, `scrollWidth ${narrowBox.scrollWidth} at ${narrowBox.innerWidth}`);
    assert.deepEqual(narrow.clipped, []);
  });
  await page.setViewportSize({ width: 1366, height: 768 });

  // A moderator hides the post (what the mock moderation store keeps when one does).
  await page.evaluate((otherId) => {
    const key = 'debaser.moderation.mock.v1';
    const state = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    state.hidden = { ...(state.hidden ?? {}), 'thread:thread-showcase-other': { reason: 'HIDDEN IN THE DRIVE', authorId: otherId } };
    window.localStorage.setItem(key, JSON.stringify(state));
  }, OTHER.id);
  await profile(page, OWNER);
  await page.waitForSelector('[data-profile-blocks] [data-showcase-slot]', { timeout: 30000 }).catch(() => undefined);
  await sleep(1000);
  await fileLoaded();
  const ownerGone = await readShowcase(page);
  await page.locator('[data-profile-blocks] [data-profile-block="showcase"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'showcase-owner-gone-1366.png') });
  await step('k: once hidden, the owner sees the post\'s slot GONE and the rest as they were', () => {
    assert.deepEqual(ownerGone.slots.map((slot) => [slot.kind, slot.gone]), picked.map((p) => [p.split(':')[0], p.startsWith('post:')]), JSON.stringify(ownerGone.slots));
    assert.match(ownerGone.slots[0].text, /GONE/);
    assert.deepEqual(ownerGone.clipped, [], 'every card whole');
    assert.doesNotMatch(ownerGone.text, /SOMEONE ELSES POST/);
  });

  // A visitor (neither the owner nor the post's maker): the others close up, nothing says GONE.
  await page.evaluate((visitorId) => {
    const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
    auth.sessionUserId = visitorId;
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
  }, VISITOR.id);
  await profile(page, OWNER);
  await page.waitForSelector('[data-profile-blocks] [data-showcase-slot]', { timeout: 30000 }).catch(() => undefined);
  await sleep(1000);
  await fileLoaded();
  const visitor = await readShowcase(page);
  await page.locator('[data-profile-blocks] [data-profile-block="showcase"]').scrollIntoViewIfNeeded().catch(() => undefined);
  await page.screenshot({ path: join(SHOTS, 'showcase-visitor-closed-1366.png') });
  await step('k: a visitor sees the others close up, with no GONE and no trace of the hidden post', async () => {
    assert.equal(visitor.shown, true);
    assert.deepEqual(visitor.slots.map((slot) => slot.kind), picked.filter((p) => !p.startsWith('post:')).map((p) => p.split(':')[0]), JSON.stringify(visitor.slots));
    assert.ok(visitor.slots.every((slot) => !slot.gone));
    assert.doesNotMatch(visitor.text, /GONE|SOMEONE ELSES POST/);
    assert.equal(await page.locator('[data-showcase-editor], [data-profile-editor]').count(), 0);
  });
  await context.close();
}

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

// ---- i. the profile song plays by itself (push 4) ----------------------------------------------------------------------

/** A quiet tone as a WAV file, `seconds` long, made here: the drive's songs never leave this machine. */
function toneWav(seconds) {
  const rate = 8000;
  const samples = Math.round(seconds * rate);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 220 * i) / rate) * 800), 44 + i * 2);
  return buffer;
}

/** The songs: A plays past the 20 s a 40 s file counts at, B is 6 s and ends, C is the owner's own. */
const SONGS = { 'a.wav': toneWav(40), 'b.wav': toneWav(6), 'c.wav': toneWav(40) };
const THIRD = { id: 'blocks-third', name: 'A THIRD PERSON', bio: '' };

/** Served for /drive-audio/<name>, ranges included (the browser asks for parts of a song). */
function serveSongs(context) {
  return context.route(/\/drive-audio\/[abc]\.wav$/, (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    const body = SONGS[name];
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    if (!range) return route.fulfill({ status: 200, body, headers: { 'content-type': 'audio/wav', 'accept-ranges': 'bytes' } });
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
    return route.fulfill({
      status: 206,
      body: body.subarray(start, end + 1),
      headers: { 'content-type': 'audio/wav', 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${body.length}` },
    });
  });
}

/** Runs in the page first: notes the player's own audio element when it plays one of the drive's songs. */
function watchPlayer() {
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function watched(...rest) {
    if (/\/drive-audio\//.test(this.currentSrc || this.src)) {
      window.__player = this;
      (window.__plays ??= []).push((this.currentSrc || this.src).split('/').pop());
    }
    return play.apply(this, rest);
  };
}

/** The songs on three profiles (a third person added), who allows what, and the comments that link them in the site. */
function seedSongs({ owner, other, third, allow }) {
  const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
  const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
  if (!auth.users.some((user) => user.id === third.id)) {
    auth.users.push({ id: third.id, email: `${third.id}@debaser.site`, displayName: third.name, createdAt: at(5000), salt: '', secretHash: '', hidden: true });
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
  }
  const store = JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1'));
  const song = (file, title) => ({
    versions: [{ id: `song-${file}`, version: 1, src: `/drive-audio/${file}`, title, credit: '', note: '', createdAt: at(100) }],
    currentVersionId: `song-${file}`,
  });
  const comment = (id, author) => ({ id, kind: 'profile', author: { id: author.id, displayName: author.name }, body: 'hello', createdAt: at(50) });
  store.profiles[third.id] ??= JSON.parse(JSON.stringify({ ...store.profiles[other.id], userId: third.id, displayName: third.name }));
  store.profiles[owner.id].song = song('c.wav', 'DRIVE SONG C');
  store.profiles[other.id].song = song('a.wav', 'DRIVE SONG A');
  store.profiles[third.id].song = song('b.wav', 'DRIVE SONG B');
  store.profiles[owner.id].songAutoplay = allow.owner;
  store.profiles[other.id].songAutoplay = allow.other;
  store.profiles[third.id].songAutoplay = allow.third;
  store.profiles[owner.id].comments = [comment('c-own-1', other)];
  store.profiles[other.id].comments = [comment('c-oth-1', owner), comment('c-oth-2', third)];
  store.profiles[third.id].comments = [comment('c-thi-1', owner), comment('c-thi-2', other)];
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify(store));
}

/** What the player's element is doing, and what the counts hold, read at once. */
function playerState(page) {
  return page.evaluate(() => {
    const el = window.__player ?? null;
    const read = (key) => {
      try {
        return JSON.parse(window.localStorage.getItem(key) ?? '[]');
      } catch {
        return [];
      }
    };
    const file = (src) => String(src ?? '').split('/').pop();
    const listens = read('debaser.audio.listens.v1');
    const plays = read('debaser.plays.mock.v1');
    return {
      src: el ? file(el.currentSrc || el.src) : null,
      paused: el ? el.paused : true,
      volume: el ? el.volume : null,
      muted: el ? el.muted : null,
      plays: [...(window.__plays ?? [])],
      listens: Object.fromEntries(['a.wav', 'b.wav', 'c.wav'].map((name) => [name, listens.filter((l) => file(l.src) === name).length])),
      history: Object.fromEntries(['a.wav', 'b.wav', 'c.wav'].map((name) => [name, plays.filter((p) => file(p.ref) === name).map((p) => p.how)])),
      bar: document.querySelector('[data-tour="music"]')?.innerText ?? '',
      key: document.querySelector('[data-profile-song-key]')?.getAttribute('data-profile-song-key') ?? null,
      waiting: document.querySelector('[data-profile-song-waiting]') !== null,
      viewerKey: document.querySelector('[data-profile-autoplay-key]')?.getAttribute('data-profile-autoplay-key') ?? null,
      choice: window.localStorage.getItem('debaser.profile.autoplay.v1'),
    };
  });
}

/** Every stored key the player, the queue, a room, the loops, HISTORY or the listens keep, for a before-and-after. */
const playerStorage = (page) =>
  page.evaluate(() =>
    JSON.stringify(
      Object.keys(window.localStorage)
        .filter((key) => /audio|queue|upnext|up-next|room|loop|plays|listen|history|radio|shelf/i.test(key) && !/visits/.test(key))
        .sort()
        .map((key) => [key, window.localStorage.getItem(key)]),
    ),
  );

function storageDiff(before, after) {
  const was = new Map(JSON.parse(before));
  const now = new Map(JSON.parse(after));
  return [...new Set([...was.keys(), ...now.keys()])]
    .filter((key) => was.get(key) !== now.get(key))
    .map((key) => `${key}: ${String(was.get(key) ?? '(none)').slice(0, 160)} -> ${String(now.get(key) ?? '(none)').slice(0, 160)}`);
}

/** Moves in the site (no reload, so the player plays on) by the comment link to a profile. */
async function goTo(page, person) {
  await page.locator(`a[href="/profile/${person.id}"]`).first().evaluate((link) => link.click());
  await page.waitForURL(`**/profile/${person.id}`, { timeout: 60000 });
  await page.waitForFunction((name) => document.querySelector('[data-profile-block="name"]')?.innerText.includes(name), person.name, { timeout: 60000 });
  await sleep(1500);
}

const waitFor = (page, test, arg, timeout = 15000) => page.waitForFunction(test, arg, { timeout }).then(() => true, () => false);
const playing = (page, name, timeout) => waitFor(page, (n) => window.__player && !window.__player.paused && (window.__player.currentSrc || window.__player.src).endsWith(`/${n}`), name, timeout);
const stopped = (page, timeout) => waitFor(page, () => !window.__player || window.__player.paused, null, timeout);

/** The rows of the QUEUE window (the visitor's own queue), opened from the bar's [ QUEUE ] key if it is shut. */
async function queueRows(page) {
  if ((await page.locator('section[aria-label="Your queue"]').count()) === 0) {
    await page.getByRole('button', { name: '[ QUEUE ]', exact: true }).last().click();
  }
  await page.waitForSelector('section[aria-label="Your queue"]', { timeout: 30000 });
  await sleep(1500);
  return page.evaluate(() =>
    [...document.querySelectorAll('section[aria-label="Your queue"] [data-queue-state]')].map((row) => `${row.getAttribute('data-queue-state')}: ${row.innerText.replace(/\s+/g, ' ').trim()}`),
  );
}

async function closeQueue(page) {
  if ((await page.locator('section[aria-label="Your queue"]').count()) > 0) await page.getByRole('button', { name: '[ QUEUE ]', exact: true }).last().click();
  await sleep(500);
}

async function autoplayDrive() {
  // A browser that lets a page start sound by itself (as an installed app, or a site the viewer plays often, does). The
  // other kind, which holds sound until a press, is the last part.
  const browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    if (ONLY !== 'phone') await soundOpenParts(browser);
    await phonePart(browser);
  } finally {
    await browser.close();
  }
  if (ONLY !== 'phone') await soundHeldPart();
}

async function soundOpenParts(browser) {
  const PICS = opt('--pictures', join('Temp', 'browse', 'profile-autoplay'));
  mkdirSync(PICS, { recursive: true });
  const { context, page } = await open(browser, { width: 1366, height: 768 });
  await serveSongs(context);
  await context.addInitScript(watchPlayer);
  // The viewer (signed in as the owner) has turned their own volume down: autoplay must leave it as it is.
  await context.addInitScript(() => {
    if (window.localStorage.getItem('debaser.audio.player.v1') === null) window.localStorage.setItem('debaser.audio.player.v1', JSON.stringify({ volume: 0.35, loop: true, src: null, playByDefault: false, promptDismissed: true }));
  });
  await profile(page, OWNER);
  await page.evaluate(seedSongs, { owner: OWNER, other: OTHER, third: THIRD, allow: { owner: true, other: true, third: true } });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-profile-block="name"]', { timeout: 180000 });
  await sleep(3000);

  // 1. Your own profile never plays itself, even with your own switch on.
  await step('i: your own profile, its song allowed, stays silent', async () => {
    await sleep(2500);
    const now = await playerState(page);
    assert.deepEqual(now.plays, [], JSON.stringify(now));
    assert.equal(now.viewerKey, null, 'no viewer key on your own profile');
  });
  const queueBefore = await queueRows(page);
  await closeQueue(page);
  console.log(`       the QUEUE window before: ${JSON.stringify(queueBefore)}`);
  const before = await playerStorage(page);

  // 2. A visit to a profile that allows it: the song starts, at the viewer's own volume, outside their queue.
  await goTo(page, OTHER);
  await step('i: a profile that allows it starts its song by itself', async () => assert.equal(await playing(page, 'a.wav'), true, JSON.stringify(await playerState(page))));
  await step('i: at the viewer\'s own volume, not muted', async () => {
    const now = await playerState(page);
    assert.equal(now.volume, 0.35);
    assert.equal(now.muted, false);
  });
  await step('i: and the SONG key reads PAUSE', async () => assert.equal((await playerState(page)).key, 'pause'));
  await step('i: the QUEUE window\'s rows are the same while it plays untouched', async () => {
    const now = await queueRows(page);
    await closeQueue(page);
    assert.deepEqual(now, queueBefore, JSON.stringify({ before: queueBefore, now }));
  });

  // 3. Untouched past where a 40 s song counts: no listen, no HISTORY line, nothing stored for the queue, a room or RADI-OH.
  await sleep(23000);
  await step('i: 23 s untouched is not a listen, nor a HISTORY line', async () => {
    const now = await playerState(page);
    assert.equal(now.listens['a.wav'], 0, JSON.stringify(now.listens));
    assert.deepEqual(now.history['a.wav'], []);
  });
  await step('i: and nothing the player, queue, rooms, loops or HISTORY keep has changed', async () => {
    const changes = storageDiff(before, await playerStorage(page));
    assert.deepEqual(changes, [], changes.join(' | '));
  });

  // 4. The next profile replaces it; its 6 s song plays to its end untouched: a listen and a HISTORY line, then it stops.
  await goTo(page, THIRD);
  await step('i: the next profile\'s song replaces it', async () => assert.equal(await playing(page, 'b.wav'), true, JSON.stringify(await playerState(page))));
  await sleep(2000);
  console.log(`       RADI-OH's list while B plays by itself: ${await page.evaluate(() => (window.localStorage.getItem('debaser.audio.loops.v1') ?? '(none)').slice(0, 200))}`);
  await sleep(7000);
  const ended = await playerState(page);
  console.log(`       after B's end: ${JSON.stringify({ ...ended, bar: ended.bar.slice(0, 80) })}`);
  await step('i: played to its end untouched it is a listen', async () => assert.equal(ended.listens['b.wav'], 1, JSON.stringify(ended.listens)));
  await step('i: and a HISTORY line', async () => assert.deepEqual(ended.history['b.wav'], ['profile'], JSON.stringify(ended.history)));
  await step('i: and the player stops there', async () => assert.equal(ended.paused, true, `playing ${ended.src}`));
  const afterEnd = await playerStorage(page);

  // 5. Leaving: the bar is given back as it was (nothing on it), and nothing more is stored.
  await goTo(page, OWNER);
  await step('i: leaving gives the bar back as it was', async () => {
    const ok = await stopped(page);
    const now = await playerState(page);
    assert.equal(ok, true, JSON.stringify({ ...now, bar: now.bar.slice(0, 80) }));
    assert.doesNotMatch(now.bar, /DRIVE SONG/, now.bar);
  });
  await step('i: and leaving stored nothing for the queue, a room or RADI-OH', async () => {
    const changes = storageDiff(afterEnd, await playerStorage(page));
    assert.deepEqual(changes, [], changes.join(' | '));
  });

  // 6. Touched (PAUSE, then PLAY) after the 20 s: a listen, and it plays on when the viewer leaves.
  await goTo(page, OTHER);
  await step('i: a new visit starts it again', async () => assert.equal(await playing(page, 'a.wav'), true, JSON.stringify(await playerState(page))));
  await sleep(22000);
  await page.locator('[data-profile-song-key]').click();
  await step('i: touching it (PAUSE) after 20 s makes it a listen', async () => {
    await sleep(800);
    const now = await playerState(page);
    assert.equal(now.listens['a.wav'], 1, JSON.stringify(now));
  });
  await page.locator('[data-profile-song-key]').click();
  await step('i: PLAY carries on from there', async () => assert.equal(await playing(page, 'a.wav'), true));
  await step('i: touched, it shows in the QUEUE window like any song pressed', async () => {
    const now = await queueRows(page);
    await closeQueue(page);
    assert.ok(now.length > queueBefore.length && now.some((row) => /DRIVE SONG A/.test(row)), JSON.stringify({ before: queueBefore, now }));
  });
  await goTo(page, OWNER);
  await step('i: a touched song plays on when the viewer leaves', async () => {
    await sleep(1500);
    assert.equal(await playing(page, 'a.wav', 3000), true);
  });
  await step('i: and reaches HISTORY like any song', async () => {
    const ok = await waitFor(page, () => JSON.parse(window.localStorage.getItem('debaser.plays.mock.v1') ?? '[]').some((p) => String(p.ref).endsWith('/a.wav')), null, 10000);
    assert.equal(ok, true, JSON.stringify((await playerState(page)).history));
  });

  // 7. The viewer's own song on: the next profile only glows, and does not start later in that visit.
  await goTo(page, OTHER);
  await goTo(page, THIRD);
  await step('i: with the viewer\'s song on, a profile\'s song does not start: its key glows', async () => {
    const ok = await waitFor(page, () => document.querySelector('[data-profile-song-key]')?.getAttribute('data-profile-song-key') === 'glow', null);
    assert.equal(ok, true, JSON.stringify(await playerState(page)));
    assert.equal(await playing(page, 'a.wav', 2000), true);
  });
  await page.locator('[data-profile-block="song"]').first().screenshot({ path: join(PICS, 'song-glow-1366.png') }).catch(() => undefined);
  await page.screenshot({ path: join(PICS, 'profile-glow-1366.png') });
  await page.locator('[data-profile-song-key]').click();
  await step('i: PLAY THEIR SONG plays it', async () => assert.equal(await playing(page, 'b.wav'), true));
  await page.locator('[data-profile-song-key]').click();
  await sleep(2500);
  await step('i: paused there, it is not started again by itself', async () => assert.equal((await playerState(page)).paused, true));

  // 8. The viewer turns their switch off while a song plays by itself: it stops at once, and the bar is given back.
  await goTo(page, OTHER);
  await step('i: the next visit, nothing on, starts it', async () => assert.equal(await playing(page, 'a.wav'), true));
  await page.locator('[data-profile-autoplay-key]').click();
  await step('i: turning SONGS PLAY WHEN I VISIT off stops it at once', async () => {
    assert.equal(await stopped(page, 5000), true);
    const now = await playerState(page);
    assert.equal(now.choice, 'off');
    assert.equal(now.viewerKey, 'off');
  });
  await goTo(page, THIRD);
  await goTo(page, OTHER);
  await step('i: switched off, a visit plays nothing', async () => {
    await sleep(2500);
    assert.equal((await playerState(page)).paused, true);
  });
  await page.locator('[data-profile-autoplay-key]').click();
  await step('i: and on again it is stored on', async () => assert.equal((await playerState(page)).choice, 'on'));

  // 9. The owner's PRIVACY switch saves, and PREFERENCES carries the viewer's switch.
  // The owner's switch is ON from the seeding (the store keeps its own copy, so it is changed only by pressing): OFF, then ON.
  await goTo(page, OWNER);
  await page.getByRole('group', { name: 'NAME CARD' }).getByRole('button', { name: '[ EDIT PROFILE ]', exact: true }).click();
  await page.getByRole('button', { name: '[ PRIVACY ]', exact: true }).click();
  const songSwitch = page.locator('[data-privacy-song-autoplay]');
  await songSwitch.waitFor({ timeout: 30000 });
  await songSwitch.scrollIntoViewIfNeeded();
  const savedAs = (want) => waitFor(page, ({ ownerId, on }) => JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1')).profiles[ownerId].songAutoplay === on, { ownerId: OWNER.id, on: want });
  await songSwitch.locator('button').first().click();
  await step('i: PLAY MY SONG TO VISITORS pressed saves OFF on the profile', async () => {
    assert.equal(await savedAs(false), true);
    assert.equal(await songSwitch.getAttribute('data-privacy-song-autoplay'), 'off');
  });
  await sleep(800);
  await page.screenshot({ path: join(PICS, 'privacy-switch-off-1366.png') });
  await songSwitch.locator('button').first().click();
  await step('i: and pressed again saves ON', async () => {
    assert.equal(await savedAs(true), true);
    assert.equal(await songSwitch.getAttribute('data-privacy-song-autoplay'), 'on');
  });
  await sleep(800);
  await page.screenshot({ path: join(PICS, 'privacy-switch-on-1366.png') });
  await page.keyboard.press('Escape');
  await page.click('button[aria-label="Profile settings"]', { force: true });
  await page.waitForSelector('[role="menu"][aria-label="Profile settings"]', { timeout: 10000 });
  await page.click('[role="menu"][aria-label="Profile settings"] button:has-text("PREFERENCES")', { force: true });
  const row = page.locator('[data-preferences-profile-autoplay]');
  await row.waitFor({ timeout: 30000 });
  await row.scrollIntoViewIfNeeded();
  await step('i: PREFERENCES shows the viewer\'s switch ON', async () => assert.equal(await row.getAttribute('data-preferences-profile-autoplay'), 'on'));
  await page.screenshot({ path: join(PICS, 'preferences-row-1366.png') });
  await page.keyboard.press('Escape');
  await sleep(500);
  await page.getByRole('button', { name: '[ OPTIONS ]', exact: true }).last().click();
  const gear = page.locator('[data-player-options-autoplay]');
  await step('i: the player\'s OPTIONS show the same switch, ON', async () => {
    assert.equal(await gear.waitFor({ timeout: 10000 }).then(() => true, () => false), true, 'a key that is the visitor switch');
    assert.equal(await gear.getAttribute('data-player-options-autoplay'), 'on');
  });
  await sleep(500);
  await page.screenshot({ path: join(PICS, 'player-options-1366.png') });
  await page.getByRole('button', { name: /PROFILE SONGS PLAY WHEN I VISIT|AUTOPLAY PROFILES/ }).first().click();
  await step('i: pressed there, the visitor switch is stored off', async () => {
    const off = await waitFor(page, () => window.localStorage.getItem('debaser.profile.autoplay.v1') === 'off', null, 5000);
    assert.equal(off, true, `stored: ${(await playerState(page)).choice}`);
  });
  await page.getByRole('button', { name: /PROFILE SONGS PLAY WHEN I VISIT|AUTOPLAY PROFILES/ }).first().click();
  await step('i: and pressed again, on', async () => assert.equal(await waitFor(page, () => window.localStorage.getItem('debaser.profile.autoplay.v1') === 'on', null, 5000), true));
  await context.close();

  // 10. A guest (signed out): their own browser keeps the switch, and an allowing profile plays.
  const guest = await open(browser, { width: 1366, height: 768 });
  await serveSongs(guest.context);
  await guest.context.addInitScript(watchPlayer);
  await profile(guest.page, OWNER);
  await guest.page.evaluate(seedSongs, { owner: OWNER, other: OTHER, third: THIRD, allow: { owner: false, other: true, third: true } });
  await guest.page.evaluate(() => {
    const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
    auth.sessionUserId = null;
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(auth));
    // This browser had pressed the gear's old [ AUTOPLAY PROFILES: ON ] before the visitor switch existed.
    window.localStorage.setItem('debaser.audio.player.v1', JSON.stringify({ volume: 0.8, loop: true, src: null, playByDefault: true, promptDismissed: true }));
    window.localStorage.removeItem('debaser.profile.autoplay.v1');
  });
  await profile(guest.page, OTHER);
  await step('i guest: an old AUTOPLAY PROFILES: ON is carried over as the visitor switch ON', async () => {
    const kept = await waitFor(guest.page, () => window.localStorage.getItem('debaser.profile.autoplay.v1') === 'on', null, 10000);
    assert.equal(kept, true, `stored: ${(await playerState(guest.page)).choice}`);
  });
  await step('i guest: an allowing profile plays for a guest', async () => assert.equal(await playing(guest.page, 'a.wav', 20000), true, JSON.stringify(await playerState(guest.page))));
  await guest.page.locator('[data-profile-autoplay-key]').click();
  await step('i guest: the switch is kept in the guest\'s own browser, and stops the song', async () => {
    assert.equal(await stopped(guest.page, 5000), true);
    assert.equal((await playerState(guest.page)).choice, 'off');
  });
  await guest.context.close();
}

/** The phone's profile screen, /m/profile/<id> at 390 wide (ANDROID, 2026-12-06): the same two switches decide there. */
async function phonePart(browser) {
  const phone = await open(browser, { width: 390, height: 844 });
  await serveSongs(phone.context);
  await phone.context.addInitScript(watchPlayer);
  await phone.context.addInitScript(seedSongs, { owner: OWNER, other: OTHER, third: THIRD, allow: { owner: false, other: true, third: true } });
  const visit = async () => {
    await phone.page.goto(`${BASE}/m/profile/${OTHER.id}`, { waitUntil: 'domcontentloaded' });
    await phone.page.waitForFunction((name) => document.body.innerText.includes(name), OTHER.name, { timeout: 180000 });
    await phone.page.waitForSelector('[data-profile-block="song"]', { timeout: 180000 });
  };
  await visit();
  await step('i phone: at 390 wide on /m/profile, the owner on and the visitor on, the song plays', async () => {
    assert.equal(await playing(phone.page, 'a.wav', 20000), true, JSON.stringify(await playerState(phone.page)));
  });
  await phone.page.evaluate(() => window.localStorage.setItem('debaser.profile.autoplay.v1', 'off'));
  await visit();
  await step('i phone: the visitor\'s switch off, the same profile plays nothing', async () => {
    await sleep(5000);
    const now = await playerState(phone.page);
    assert.equal(now.choice, 'off', JSON.stringify(now));
    assert.deepEqual(now.plays, [], JSON.stringify(now));
    assert.equal(now.paused, true, JSON.stringify(now));
  });
  await phone.context.close();
}

async function soundHeldPart() {
  const PICS = opt('--pictures', join('Temp', 'browse', 'profile-autoplay'));
  // 11. A browser that holds sound until a press: PRESS ANYWHERE TO HEAR, and the first press starts the song.
  const held = await chromium.launch({
    executablePath: findChrome(),
    headless: !flag('--headed'),
    args: ['--use-angle=swiftshader', '--autoplay-policy=document-user-activation-required'],
  });
  try {
    const waiting = await open(held, { width: 1366, height: 768 });
    await serveSongs(waiting.context);
    await waiting.context.addInitScript(watchPlayer);
    // Seeded as the page loads, not by an evaluate: Playwright's evaluate counts as a press, and Chrome carries a press on a
    // site over to its next page. Read through CDP with no gesture, as drive-device-wake.cjs does.
    await waiting.context.addInitScript(seedSongs, { owner: OWNER, other: OTHER, third: THIRD, allow: { owner: false, other: true, third: true } });
    const cdp = await waiting.context.newCDPSession(waiting.page);
    const run = async (expression) => {
      const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', { expression, userGesture: false, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    await waiting.page.goto(`${BASE}/profile/${OTHER.id}`, { waitUntil: 'domcontentloaded' });
    const until = Date.now() + 180000;
    while (Date.now() < until && !(await run("document.querySelector('[data-profile-song-waiting]') !== null").catch(() => false))) await sleep(500);
    await sleep(3000);
    const untouched = await run("({ pressed: navigator.userActivation.hasBeenActive, waiting: document.querySelector('[data-profile-song-waiting]') !== null, plays: [...(window.__plays ?? [])], paused: window.__player ? window.__player.paused : true })");
    await step('i held: with no press yet, nothing plays and the SONG block says PRESS ANYWHERE TO HEAR', async () => {
      assert.equal(untouched.pressed, false, 'the page counts as pressed: the test is void');
      assert.equal(untouched.waiting, true, JSON.stringify(untouched));
      assert.equal(untouched.paused, true, JSON.stringify(untouched));
    });
    await waiting.page.locator('[data-profile-block="song"]').first().screenshot({ path: join(PICS, 'song-waiting-1366.png') }).catch(() => undefined);
    await waiting.page.screenshot({ path: join(PICS, 'profile-waiting-1366.png') });
    // A press on words that do nothing (the SONG block's heading): only the browser's word on sound changes.
    await waiting.page.getByText('their track', { exact: true }).click();
    await step('i held: the first press anywhere starts the song', async () => assert.equal(await playing(waiting.page, 'a.wav', 10000), true, JSON.stringify(await playerState(waiting.page))));
    await waiting.context.close();
  } finally {
    await held.close();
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
    if (ONLY === null || ONLY === 'textbox') await ownBlocksDrive(browser);
    if (ONLY === null || ONLY === 'showcase') await showcaseDrive(browser);
    if (ONLY === null || ONLY === 'look') await lookDrive(browser);
    if (ONLY === null || ONLY === 'boot') await bootDrive(browser);
    if (ONLY === null || ONLY === 'leave') await leaveDrive(browser);
    if (ONLY === null || ONLY === 'blockedlook') await blockedLookDrive(browser);
    if (ONLY === null || ONLY === 'autoplay' || ONLY === 'phone') await autoplayDrive();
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
