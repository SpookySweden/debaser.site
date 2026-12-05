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
 *   d. at 390 wide the blocks stack in one column, in reading order, and nothing scrolls sideways.
 * Screenshots in Temp/browse/profile-blocks/.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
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
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [owner.id]: profile(owner, other), [other.id]: profile(other, owner) } }));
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
    server = spawn('node', [join(__dirname, 'dev-mock-live.cjs'), String(PORT)], { stdio: 'ignore', shell: false });
    await waitForServer();
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--use-angle=swiftshader'] });
  try {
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
