/*
 * SWITCHING TOP-BAR PAGES (Luke, 2026-12-23: "look into decreasing the loading delay switching between top bar tabs like from
 * forum to project to media etc"), in a real browser, on the built site with mock data only:
 *
 *   1. Coming back to DOCS and to STREAM shows what was there last at once, with no READING... line, and what changed
 *      meanwhile still arrives.
 *   2. The key you press lights at once, before its page is drawn, and the one you left goes out. A Ctrl+press (a new tab)
 *      lights nothing. DOCS' key says you are on DOCS.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-tab-return.cjs --built
 *
 * The "account" is a made-up one in the browser's mock store, and the live room is one the drive writes there.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3321';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    localStorage.setItem('debaser-modules-v2', JSON.stringify({ on: { home: true, docs: true }, colours: {} }));
    localStorage.setItem('debaser-companion', JSON.stringify({ computer: false, phone: false }));
  } catch {}
})()`;

const HEADING = { '/forum': 'DEBASER.SITE // MESSAGE BOARD', '/projects': 'DEBASER.SITE // PROJECTS', '/docs': 'DEBASER.SITE // DOCS', '/stream': 'DEBASER.SITE // STREAM', '/media': 'DEBASER.SITE // MEDIA' };
const key = (href) => `nav[aria-label="Modules"] a[href="${href}"]`;
const arrived = (page, href) =>
  page.waitForFunction(({ at, heading }) => location.pathname === at && [...document.getElementsByTagName('h1')].some((h) => h.textContent === heading), { at: href, heading: HEADING[href] }, { timeout: 60000 });
const go = async (page, href) => {
  await page.click(key(href));
  await arrived(page, href);
};
/** A live room of somebody else's in the browser's mock store, under `name`, heard from just now. */
const liveRoom = (page, name) =>
  page.evaluate((wanted) => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? 'null') ?? { rooms: [], queue: [], messages: [], crowns: [], members: [], passwords: {}, attempts: [], privateRows: [], links: {} };
    const at = new Date().toISOString();
    tables.rooms = [
      ...tables.rooms.filter((room) => room.id !== 'drive-room'),
      { id: 'drive-room', originalHostId: 'drive-host', originalHostLabel: 'DRIVE HOST', hostId: 'drive-host', forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: at, updatedAt: at, endedAt: null, origin: 'stream', isPublic: true, privacy: 'open', clearedAt: null, name: wanted, topic: null, addMode: 'anyone', guestsCanTalk: true },
    ];
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
  }, name);
/** From here on, notes whether a line saying the page is still reading was ever drawn. */
const watchForReading = (page) =>
  page.evaluate(() => {
    window.__reading = [];
    const look = (node) => {
      const words = node.textContent ?? '';
      for (const line of ['READING...', 'READING THE ROOMS...']) if (node.nodeName !== 'SCRIPT' && words.includes(line)) window.__reading.push(line);
    };
    window.__watch?.disconnect();
    window.__watch = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) look(node);
        if (record.type === 'characterData') look(record.target);
      }
    });
    window.__watch.observe(document.body, { subtree: true, childList: true, characterData: true });
  });
const sawReading = (page) => page.evaluate(() => window.__reading);

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', '--disable-audio-output'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  await context.route(/supabase\.(co|in)|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const step = async (what, run) => {
    try {
      await run();
      passed += 1;
      console.log(`  ok  ${what}`);
    } catch (error) {
      failed += 1;
      console.log(`  FAIL ${what}: ${error.message.split('\n')[0]}`);
    }
  };

  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
    await page.waitForSelector(key('/docs'), { timeout: 60000 });
    for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]', '[ SKIP ]']) {
      const asked = page.getByText(words, { exact: false });
      if (await asked.count()) await asked.first().click({ timeout: 2000 }).catch(() => undefined);
    }
    await sleep(1500);

    console.log('1. COMING BACK SHOWS WHAT WAS THERE');
    await go(page, '/docs');
    await page.waitForSelector('a[href^="/lore/"]', { timeout: 30000 });
    // A new document, made while DOCS is not looking: it opens on its own page.
    await page.locator('button[aria-label="New document"]').click();
    await page.locator('form input').first().fill('DRIVE RETURN DOC');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => location.pathname.startsWith('/docs/'), null, { timeout: 30000 });
    await sleep(1000);
    await go(page, '/forum');
    await step('back on DOCS: no READING... line, and the new document is there', async () => {
      await watchForReading(page);
      await go(page, '/docs');
      await page.getByText('DRIVE RETURN DOC').first().waitFor({ timeout: 30000 });
      assert.deepEqual(await sawReading(page), [], 'DOCS drew a READING... line on the way back');
    });

    await liveRoom(page, 'FIRST NAME');
    await go(page, '/stream');
    await page.getByText('FIRST NAME').first().waitFor({ timeout: 30000 });
    await go(page, '/forum');
    await step('back on STREAM: no READING... line, and what changed meanwhile arrives', async () => {
      await liveRoom(page, 'SECOND NAME');
      await watchForReading(page);
      await go(page, '/stream');
      await page.getByText('SECOND NAME').first().waitFor({ timeout: 30000 });
      assert.deepEqual(await sawReading(page), [], 'STREAM drew a READING... line on the way back');
    });

    console.log('2. THE PRESSED KEY LIGHTS AT ONCE');
    await go(page, '/forum');
    await step('lit before its page is drawn, and FORUM out', async () => {
      await page.evaluate(({ to, from, heading }) => {
        window.__lit = null;
        new MutationObserver((_, self) => {
          if (window.__lit !== null || !document.querySelector(to)?.classList.contains('module-on')) return;
          window.__lit = { pageThere: [...document.getElementsByTagName('h1')].some((h) => h.textContent === heading), leftStillLit: document.querySelector(from)?.classList.contains('module-on') ?? false };
          self.disconnect();
        }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
      }, { to: key('/projects'), from: key('/forum'), heading: HEADING['/projects'] });
      await go(page, '/projects');
      const lit = await page.evaluate(() => window.__lit);
      assert.ok(lit !== null, 'PROJECTS never lit');
      assert.equal(lit.pageThere, false, 'PROJECTS lit only once its page was there');
      assert.equal(lit.leftStillLit, false, 'FORUM stayed lit beside it');
    });
    await step('lit, and saying so, on arrival', async () => {
      assert.equal(await page.locator(key('/projects')).getAttribute('aria-current'), 'page');
      assert.ok(await page.locator(key('/projects')).evaluate((el) => el.classList.contains('module-on')));
    });
    await step("DOCS' key says you are on DOCS", async () => {
      await go(page, '/docs');
      assert.equal(await page.locator(key('/docs')).getAttribute('aria-current'), 'page');
      assert.ok(await page.locator(key('/docs')).evaluate((el) => el.classList.contains('module-on')));
    });
    await step('a Ctrl+press lights nothing', async () => {
      const opened = context.waitForEvent('page', { timeout: 10000 }).catch(() => null);
      await page.click(key('/stream'), { modifiers: ['Control'] });
      const other = await opened;
      await sleep(300);
      assert.ok(!(await page.locator(key('/stream')).evaluate((el) => el.classList.contains('module-on'))), 'STREAM lit for a new tab');
      assert.ok(await page.locator(key('/docs')).evaluate((el) => el.classList.contains('module-on')), 'DOCS went out');
      await other?.close();
    });

    assert.deepEqual(errors, [], `no errors on the page (${errors.join(' | ')})`);
  } finally {
    await browser.close();
  }
  console.log(`\nPASSED ${passed}${failed ? `, FAILED ${failed}` : ''}`);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
