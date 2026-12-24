/*
 * CYCLICAL OMEGA's project in a real browser on mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-project.cjs            (add --built for the built site)
 *
 *   1. PROJECTS lists DEBASER, then CYCLICAL OMEGA, and its row opens its page with REFERENCE and LINKS;
 *   2. REFERENCE: four videos with maker and length; PLAY ALL puts the first on in your own room and the other three next in
 *      your queue, in order; a PLAY puts that one on;
 *   3. LINKS carries the reading link;
 *   4. at 390 wide nothing scrolls sideways.
 *
 * YouTube itself is not reached: its frames are answered with an empty page. Pictures go to Temp/shots/omega-project-*.png.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const SHOTS = 'Temp/shots';
const IDS = ['rENyyRwxpHo', '8Are9dDbW24', '17jymDn0W6U', '08LBltePDZw'];
const pass = (what) => console.log(`  ok   ${what}`);
let session_first = true;
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/omega-project-${name}.png` });

async function at(page, path) {
  await goto(page, `${BASE}${path}`, { settle: 1500, timeout: 120000 });
  // The one-time PRIVACY window a new account is shown would sit over the keys.
  const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if (session_first) await privacy.waitFor({ timeout: 8000 }).catch(() => {});
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => {});
  for (let tries = 0; tries < 3 && (await page.locator('div.fixed.inset-0.z-popout').count()) > 0; tries += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
}

/** Your own room's queue as this browser keeps it: the video on now, then the ones waiting, in their order. */
const queue = (page) =>
  page.evaluate((ids) => {
    const book = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}');
    const room = book.rooms.find((each) => each.hostId === 'drive-a');
    if (room === undefined) return null;
    const mine = book.queue.filter((entry) => entry.roomId === room.id && entry.link !== null);
    const idOf = (entry) => ids.find((id) => entry.link.url.includes(id)) ?? entry.link.url;
    const now = mine.find((entry) => entry.id === room.currentEntryId);
    const waiting = mine.filter((entry) => entry.inQueue && entry.playedAt === null && entry.id !== room.currentEntryId).sort((a, b) => a.position - b.position);
    return { now: now === undefined ? null : idOf(now), waiting: waiting.map(idOf), titles: [now, ...waiting].filter(Boolean).map((entry) => entry.link.title) };
  }, IDS);

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  for (const warm of ['/projects', '/projects/cyclical-omega', '/projects/cyclical-omega/reference', '/projects/cyclical-omega/links']) await fetch(`${BASE}${warm}`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text()).catch(() => {});
  const session = await open({ size: [1366, 900], reducedMotion: true });
  const { page } = session;
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
  await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'document' ? route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }) : route.abort()).catch(() => {}));

  try {
    await at(page, '/projects');
    await page.evaluate(() => localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: 'drive-a', email: 'drive-a@debaser.site', displayName: 'DRIVE A', createdAt: '2026-01-01T00:00:00.000Z', salt: '', secretHash: '' }], sessionUserId: 'drive-a', bannedIds: [] })));
    await at(page, '/projects');
    const rows = page.locator('a[href^="/projects/"]').filter({ hasText: /PROJECT|OMEGA/ });
    await page.locator('a[href="/projects/cyclical-omega"]').first().waitFor({ timeout: 120000 });
    const listed = await rows.allInnerTexts();
    assert.ok(listed.findIndex((text) => text.includes('DEBASER PROJECT')) < listed.findIndex((text) => text.includes('CYCLICAL OMEGA')), 'DEBASER first');
    assert.match(listed.join(' '), /The universe behind the site\. What we look at while we build it\./);
    await shot(page, 'projects');
    await page.locator('a[href="/projects/cyclical-omega"]').first().click();
    await page.waitForURL(`${BASE}/projects/cyclical-omega`, { timeout: 120000 });
    await page.locator('a[href="/projects/cyclical-omega/reference"]').first().waitFor({ timeout: 60000 });
    await shot(page, 'page');
    pass('PROJECTS lists CYCLICAL OMEGA after DEBASER, and its page has REFERENCE and LINKS');

    await at(page, '/projects/cyclical-omega/reference');
    session_first = false;
    const videos = page.locator('[data-omega-video]');
    await videos.first().waitFor({ timeout: 60000 });
    assert.deepEqual(await videos.evaluateAll((items) => items.map((item) => item.getAttribute('data-omega-video'))), IDS);
    assert.match(await videos.nth(0).innerText(), /nature video :: 4:11/);
    assert.match(await videos.nth(3).innerText(), /Berkeley Lab :: 1:50/);
    await shot(page, 'reference');
    // Your own room is found a moment after the page: the press waits for it.
    await page.waitForTimeout(4000);
    await page.locator('[data-omega-play-all]').click();
    await page.locator('[data-omega-said]').filter({ hasText: /PLAYING 4/ }).waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
    const playing = await queue(page);
    assert.ok(playing !== null, 'your own room holds it');
    assert.deepEqual([playing.now, ...playing.waiting], IDS, `PLAY ALL plays them in order (${playing.now} then ${playing.waiting.join(', ')})`);
    assert.equal(playing.titles[1], 'Universe Size Comparison | Cosmic Eye', 'the queue shows names');
    assert.ok((await page.locator('[data-dock-window="stream"]').count()) > 0, 'your own room opened with it');
    await shot(page, 'playing');
    pass('PLAY ALL: the first on in your own room, the other three next, in order');

    await at(page, '/projects/cyclical-omega/reference');
    await page.locator('[data-omega-video="17jymDn0W6U"]').getByRole('button', { name: '[ ▶ PLAY ]' }).click({ timeout: 60000 });
    await page.waitForFunction(() => {
      const book = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}');
      const room = book.rooms.find((each) => each.hostId === 'drive-a');
      return book.queue.some((entry) => entry.id === room?.currentEntryId && entry.link?.url.includes('17jymDn0W6U'));
    }, null, { timeout: 30000 });
    pass('a PLAY puts that one video on');

    await at(page, '/projects/cyclical-omega/links');
    const link = page.locator('a[href^="https://nalum.itch.io/"]').filter({ hasText: 'ONE ZOOM' });
    await link.waitFor({ timeout: 60000 });
    assert.equal(await link.getAttribute('target'), '_blank');
    await shot(page, 'links');
    pass('LINKS carries the reading link');

    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/projects', '/projects/cyclical-omega', '/projects/cyclical-omega/reference', '/projects/cyclical-omega/links']) {
      await at(page, path);
      const over = await page.evaluate(() => {
        const pane = document.querySelector('[data-scroll-pane="page"]') ?? document.documentElement;
        return pane.scrollWidth - pane.clientWidth;
      });
      assert.ok(over <= 0, `${path} scrolls sideways at 390 wide by ${over}px`);
    }
    await shot(page, '390');
    pass('at 390 wide nothing scrolls sideways');

    assert.deepEqual(errors, [], 'no page errors');
    console.log('ok drive-omega-project');
  } finally {
    await shot(page, 'end').catch(() => {});
    await close(session).catch(() => {});
  }
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
