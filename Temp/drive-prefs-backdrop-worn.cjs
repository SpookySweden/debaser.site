/*
 * PREFERENCES' BACKGROUND list while a profile's look is worn (R1206-20), in a real browser on a LOCAL dev server with MOCK data
 * and mock sign-in (no database: the accounts and the profile with a look are seeded into the browser's own storage, as
 * scripts/drive-profile-blocks.cjs does). Run: node Temp/run-mock-drive.cjs Temp/drive-prefs-backdrop-worn.cjs
 *   1. his own background (TILE) saved, SOMEONE ELSE's look (a different theme, material and background) worn on /profile/<id>;
 *   2. PREFERENCES opened (from its saved layout): his own row pressed, the worn row tagged, the other rows' tags kept but
 *      not shown, no row moved by the tag;
 *   3. pressing his own row ends the worn background (<html data-backdrop> is his own); the theme and material stay worn;
 *   4. at 390 wide: nothing scrolls sideways.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../scripts/browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3381').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const OUT = join('Temp', 'browse', 'prefs-backdrop-worn');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const OWNER = { id: 'blocks-owner', name: 'BLOCK OWNER' };
const OTHER = { id: 'blocks-other', name: 'SOMEONE ELSE' };
const OWN_BACKDROP = 'tile';
const THEIR_LOOK = { v: 1, theme: 'sherbet-pink', constitution: 'riso', backdrop: 'mystify' };

/** Before anything else in the page: the mock accounts, the two profiles, his own background, and PREFERENCES open. */
function seed({ owner, other, ownBackdrop, look }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
  const user = (person) => ({ id: person.id, email: `${person.id}@debaser.site`, displayName: person.name, createdAt: at(5000), salt: '', secretHash: '', hidden: true });
  window.localStorage.setItem('debaser.site.backdrop.v3', ownBackdrop);
  window.localStorage.setItem('debaser.moderation.blocked.v1', '[]');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user(owner), user(other)], sessionUserId: owner.id, bannedIds: [] }));
  const profile = (person) => ({
    userId: person.id,
    displayName: person.name,
    bio: '',
    country: 'SE',
    visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true },
    tags: [],
    comments: [],
    updatedAt: at(10),
    privacySeen: true,
  });
  const theirs = { ...profile(other), look };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [owner.id]: profile(owner), [other.id]: theirs } }));
  const w = window.innerWidth;
  const h = window.innerHeight;
  const bucket = w / h < 1.45 ? 'tall' : w / h < 1.95 ? 'standard' : 'wide';
  const rect = { x: Math.max(0, w - 392), y: 60, w: Math.min(384, w), h: 620 };
  const layouts = { [bucket]: { screen: { w, h }, windows: { preferences: { rect, group: null, open: true, restore: null } }, order: ['preferences'] } };
  window.localStorage.setItem('debaser.windows.guest.v1', JSON.stringify(layouts));
  window.localStorage.setItem('debaser.windows.mock.v1', JSON.stringify({ [owner.id]: layouts }));
}

let live = 0;
const errors = [];
async function open(browser, viewport) {
  const context = await browser.newContext({ viewport });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => {
    live += 1;
    return route.abort();
  });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
  await context.addInitScript(seed, { owner: OWNER, other: OTHER, ownBackdrop: OWN_BACKDROP, look: THEIR_LOOK });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultNavigationTimeout(180000);
  await page.goto(`${BASE}/profile/${OTHER.id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-profile-block="name"]', { timeout: 180000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  return { context, page };
}

const html = (page) => page.evaluate(() => ({ theme: document.documentElement.dataset.theme, material: document.documentElement.dataset.constitution, backdrop: document.documentElement.dataset.backdrop }));
const rows = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-backdrop-option]')].map((button) => {
      const id = button.getAttribute('data-backdrop-option');
      const tag = document.querySelector(`[data-backdrop-worn-tag="${id}"]`);
      const box = button.closest('div').getBoundingClientRect();
      return { id, pressed: button.getAttribute('aria-pressed') === 'true', tag: tag !== null, shown: tag !== null && getComputedStyle(tag).visibility === 'visible', top: Math.round(box.top), height: Math.round(box.height) };
    }),
  );

/** Scroll PREFERENCES so the BACKGROUND list (the rows with data-backdrop-option) sits at the top of what is seen. */
async function showBackground(page) {
  await page.evaluate(() => {
    const first = document.querySelector('[data-backdrop-option]');
    if (first) first.scrollIntoView({ block: 'start' });
    const section = first && first.closest('section, fieldset, [data-prefs-section]');
    if (section) section.scrollIntoView({ block: 'start' });
  });
  await sleep(400);
}

let failed = 0;
async function step(what, run) {
  try {
    await run();
    console.log(`  ok  ${what}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${what}\n       ${String(error.message).split('\n')[0]}`);
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader'] });
  try {
    const { context, page } = await open(browser, { width: 1366, height: 768 });
    await page.waitForFunction((want) => document.documentElement.dataset.backdrop === want, THEIR_LOOK.backdrop, { timeout: 60000 });
    const worn = await html(page);
    console.log(`       worn: ${JSON.stringify(worn)}`);
    await page.locator('[data-dock-window="preferences"]').waitFor({ timeout: 60000 });
    await sleep(800);
    const before = await rows(page);

    await step('his own background is the pressed row and the worn one carries the tag', async () => {
      assert.deepEqual(before.filter((r) => r.pressed).map((r) => r.id), [OWN_BACKDROP]);
      assert.deepEqual(before.filter((r) => r.shown).map((r) => r.id), [THEIR_LOOK.backdrop]);
      assert.ok(before.every((r) => r.tag), 'every row has its tag box');
    });
    await showBackground(page);
    await page.screenshot({ path: join(OUT, 'worn-1366.png') });
    await page.locator('[data-dock-window="preferences"]').screenshot({ path: join(OUT, 'worn-1366-window.png') });

    await step('pressing his own row ends the worn background; the theme and material stay worn', async () => {
      await page.locator(`[data-backdrop-option="${OWN_BACKDROP}"]`).click();
      await page.waitForFunction((want) => document.documentElement.dataset.backdrop === want, OWN_BACKDROP, { timeout: 15000 });
      const after = await html(page);
      assert.equal(after.backdrop, OWN_BACKDROP);
      assert.equal(after.theme, worn.theme, 'the worn theme stays');
      assert.equal(after.material, worn.material, 'the worn material stays');
      const list = await rows(page);
      assert.deepEqual(list.filter((r) => r.pressed).map((r) => r.id), [OWN_BACKDROP]);
      assert.deepEqual(list.filter((r) => r.shown), [], 'no tag shown any more');
      const heights = (rowsList) => JSON.stringify(rowsList.map((r) => [r.id, r.height]));
      assert.equal(heights(list), heights(before), `no row changed height: ${heights(before)} then ${heights(list)}`);
    });
    // The second picture: nothing worn in the list any more (his own background pressed, no THEIR LOOK tag), every row's label.
    await showBackground(page);
    await page.screenshot({ path: join(OUT, 'unworn-1366.png') });
    await page.locator('[data-dock-window="preferences"]').screenshot({ path: join(OUT, 'unworn-1366-window.png') });
    await context.close();

    const narrow = await open(browser, { width: 390, height: 800 });
    const prefsOpen = await narrow.page.locator('[data-dock-window="preferences"]').waitFor({ timeout: 20000 }).then(() => true, () => false);
    console.log(`       at 390 wide PREFERENCES ${prefsOpen ? 'is open' : 'did not open from the saved layout (the page alone was judged)'}`);
    await sleep(800);
    await step('at 390 wide nothing scrolls sideways', async () => {
      const wide = await narrow.page.evaluate(() => ({ doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, view: window.innerWidth }));
      assert.ok(wide.doc <= wide.view && wide.body <= wide.view, JSON.stringify(wide));
    });
    await narrow.page.screenshot({ path: join(OUT, 'worn-390.png') });
    await narrow.context.close();

    await step('no request reached a database host, no page error', async () => {
      assert.equal(live, 0);
      assert.deepEqual(errors, []);
    });
  } finally {
    await browser.close();
  }
  console.log(failed === 0 ? 'prefs-backdrop-worn drive: all held' : `${failed} step(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.log(error);
  process.exit(1);
});
