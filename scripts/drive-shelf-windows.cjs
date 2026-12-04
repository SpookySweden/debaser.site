/*
 * R1204-04: the side panel's shelf windows open beside the panel, never over it, so the key that opened each one stays in
 * sight and can be pressed again (DOWNLOADS' drive run 7, 2026-12-04: QUEUE, HISTORY and DOWNLOADS opened in the top-right
 * corner over the panel and covered their own key). The DESK has opened beside the panel since 2026-11-21; it is driven too.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-shelf-windows.cjs     (starts a mock dev server, runs this, stops it)
 *   node scripts/drive-shelf-windows.cjs --base http://localhost:3362
 *
 * At a small laptop screen (1366 by 768) and a wide one (1920 by 1080), each in a fresh browser (nobody has put a window
 * anywhere yet), on the forum: each shelf key is pressed; its window opens; the window does not reach over the panel; the
 * key is still the thing under its own middle; and a real click on it (which Playwright refuses on a covered key) shuts the
 * window again. A key the panel does not have (DOWNLOADS before it lands) is noted, not failed. Mock data only: the "account"
 * is a made-up one in the browser's mock store, and nothing reaches the live database.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const SHOTS = join('Temp', 'browse', 'shelf-windows');
mkdirSync(SHOTS, { recursive: true });

const SCREENS = [
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1920x1080', width: 1920, height: 1080 },
];
/** The panel's window keys, by the word on them, and the window each opens (its `data-dock-window`). */
const SHELF = [
  { label: 'MUSIC', window: 'music' },
  { label: 'QUEUE', window: 'queue' },
  { label: 'HISTORY', window: 'history' },
  { label: 'DOWNLOADS', window: 'downloads' },
  { label: 'DESK', window: 'desk' },
];

/** The line the docked windows start on (window-layout.ts defaultRect: 64px down). */
const TOP_LINE = 64;

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
  } catch {}
})()`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failures = [];
const notes = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok    ${what}`);
};
const fail = (what) => {
  failures.push(what);
  console.log(`  FAIL  ${what}`);
};
const note = (what) => {
  notes.push(what);
  console.log(`  NOTE  ${what}`);
};

/** The panel's key for `label`: a key in the side panel that opens a window and says `[ <mark> LABEL ]`. */
const shelfKey = (page, label) => page.locator('[data-side-panel] button[aria-haspopup="dialog"]').filter({ hasText: new RegExp(`\\b${label} \\]`) });

const boxOf = (locator) => locator.evaluate((element) => {
  const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
});

async function screen(browser, { name, width, height }) {
  console.log(`\n${name}`);
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(SEED);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-side-panel]', { state: 'visible', timeout: 90000 });
    const notNow = page.getByText('NOT NOW', { exact: false });
    if (await notNow.count()) await notNow.first().click().catch(() => undefined);
    await sleep(2500);
    // A new account's first visit opens PRIVACY over the panel; it is answered as a person would.
    // On a cold server it can come some seconds late, so it is waited for.
    const keep = page.getByRole('button', { name: /KEEP THESE SETTINGS/ });
    await keep.first().waitFor({ state: 'visible', timeout: 12000 }).catch(() => undefined);
    if (await keep.count()) {
      await keep.first().click();
      await sleep(800);
    }
    // Whatever opened by itself (the DESK's own first-visit pop-up) is shut first, by its key.
    for (const { label } of SHELF) {
      const key = shelfKey(page, label);
      if ((await key.count()) === 1 && (await key.getAttribute('aria-pressed')) === 'true') {
        await key.click();
        await sleep(600);
      }
    }
    const panel = await boxOf(page.locator('[data-side-panel]'));
    console.log(`  the side panel: ${Math.round(panel.left)}-${Math.round(panel.right)} across, ${Math.round(panel.top)}-${Math.round(panel.bottom)} down`);

    for (const { label, window: id } of SHELF) {
      const key = shelfKey(page, label);
      if ((await key.count()) === 0) {
        note(`${name} ${label}: the panel has no ${label} key yet`);
        continue;
      }
      await key.click();
      const win = page.locator(`[data-dock-window="${id}"]`);
      await win.waitFor({ state: 'visible', timeout: 15000 });
      // A window that sets itself down beside the panel (the DESK) does it a frame or two after it opens.
      await sleep(900);
      const box = await boxOf(win);
      const keyBox = await boxOf(key);
      const onTop = await key.evaluate((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        return hit === null ? 'nothing' : element.contains(hit) ? 'the key' : `${hit.tagName.toLowerCase()}${hit.closest('[data-dock-window]') ? ` in the ${hit.closest('[data-dock-window]').getAttribute('data-dock-window')} window` : ''}`;
      });
      const where = `window ${Math.round(box.left)}-${Math.round(box.right)} across, ${Math.round(box.top)}-${Math.round(box.bottom)} down; key at ${Math.round(keyBox.left)},${Math.round(keyBox.top)}`;
      if (box.right > panel.left + 1) fail(`${name} ${label}: the window reaches over the side panel (${where})`);
      else pass(`${name} ${label}: the window opens beside the side panel, not over it (${where})`);
      // R1204-05: stepping off the page's main keys (+ NEW POST), a window never goes up over the site's own top lines:
      // its top stays at or below the line the docked windows start on (64px, window-layout.ts defaultRect).
      if (box.top < TOP_LINE - 1) fail(`${name} ${label}: the window rides up over the site's top lines (top at ${Math.round(box.top)}, the docked windows start at ${TOP_LINE})`);
      else pass(`${name} ${label}: its top is under the site's top lines (${Math.round(box.top)})`);
      if (onTop !== 'the key') {
        fail(`${name} ${label}: its key is covered, by ${onTop}`);
        await page.screenshot({ path: join(SHOTS, `${name}-${label.toLowerCase()}-covered.png`) });
        // Shut it some other way so the next key starts clean.
        await page.keyboard.press('Escape');
        await win.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => undefined);
        continue;
      }
      // A real click: Playwright refuses one on a key something else lies over.
      const shut = await key.click({ timeout: 3000 }).then(() => true, () => false);
      const gone = shut && (await win.waitFor({ state: 'hidden', timeout: 5000 }).then(() => true, () => false));
      if (gone) pass(`${name} ${label}: its key is in sight, and pressed again it shuts the window`);
      else fail(`${name} ${label}: its key could not be pressed again to shut the window`);
    }
    // Moved by hand, a window stays where it was put: shut and opened again, it does not jump back beside the panel.
    const queueKey = shelfKey(page, 'QUEUE');
    if ((await queueKey.count()) === 1) {
      await queueKey.click();
      const win = page.locator('[data-dock-window="queue"]');
      await win.waitFor({ state: 'visible', timeout: 15000 });
      await sleep(900);
      const bar = await boxOf(win.locator('.cursor-move').first());
      await page.mouse.move(bar.left + 40, bar.top + bar.height / 2);
      await page.mouse.down();
      await page.mouse.move(bar.left - 60, bar.top + bar.height / 2 + 40, { steps: 8 });
      await page.mouse.up();
      await sleep(900);
      const moved = await boxOf(win);
      await queueKey.click();
      await win.waitFor({ state: 'hidden', timeout: 5000 });
      await queueKey.click();
      await win.waitFor({ state: 'visible', timeout: 15000 });
      await sleep(1200);
      const again = await boxOf(win);
      const near = Math.abs(again.left - moved.left) < 3 && Math.abs(again.top - moved.top) < 3;
      const where = `put at ${Math.round(moved.left)},${Math.round(moved.top)}; opened again at ${Math.round(again.left)},${Math.round(again.top)}`;
      if (near && Math.abs(moved.left - bar.left) > 50) pass(`${name} QUEUE moved by hand stays where it was put (${where})`);
      else fail(`${name} QUEUE moved by hand did not stay where it was put (${where})`);
      await queueKey.click();
      await win.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => undefined);
    }
    if (errors.length) fail(`${name}: page errors: ${errors.slice(0, 3).join(' | ')}`);
    else pass(`${name}: no page errors`);
  } catch (failure) {
    await page.screenshot({ path: join(SHOTS, `${name}-failed.png`) }).catch(() => undefined);
    fail(`${name}: stopped: ${failure.message.split('\n')[0]}`);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    for (const size of SCREENS) await screen(browser, size);
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} passed, ${failures.length} failed${notes.length ? `, ${notes.length} note(s)` : ''}`);
  if (failures.length) {
    console.log(`FAILED:\n  ${failures.join('\n  ')}`);
    process.exitCode = 1;
  }
  assert.ok(true);
})();
