/*
 * DOWNLOAD MY THINGS push 4 (SPEC-download-my-things.md): the key on ACCOUNT, on a LOCAL mock dev server (mock auth, every
 * data source on mock: the export desk gathers from mock-export.ts).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-download-my-things.cjs
 *   node scripts/drive-download-my-things.cjs --base http://localhost:3362
 *
 * At 1366 x 768, a made-up account in the browser's mock store:
 *   1. Signed out, and as a guest (an account with no email), /account has no key.
 *   2. Signed in: the key and its one line. One press: the job's first answers are held here (the mock job is done in under
 *      a second), so the DOWNLOADS window shows the job's words and bar, and the side panel's DOWNLOADS key shows "…" then
 *      its figure; then the real answers go through, the browser saves debaser-export-<date>.zip, read to its last byte,
 *      holding data/my-things.json, README.txt and OPEN-ME.html; the figure goes.
 *   3. A second press is refused in words (once a day); FETCH AGAIN on the settled export line asks /api/account/export,
 *      never /api/web/download, and its title opens /account.
 *   4. The delete offer: DOWNLOAD YOUR THINGS FIRST? with the key, and [ KEEP MY ACCOUNT ] puts [ DELETE ACCOUNT ] back.
 *   5. At 390 wide, /account scrolls no sideways.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failures = [];
const check = (ok, what) => {
  if (ok) {
    passed += 1;
    console.log(`  ok    ${what}`);
  } else {
    failures.push(what);
    console.log(`  FAIL  ${what}`);
  }
};

const account = (id, email) =>
  JSON.stringify({ users: [{ id, email, displayName: id.toUpperCase(), createdAt: '2026-12-04T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: id, bannedIds: [] });

async function open(browser, { id, email, path = '/account', viewport = { width: 1366, height: 768 }, signedIn = true }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => route.abort());
  const seeded = signedIn ? account(id, email) : null;
  await context.addInitScript((value) => {
    localStorage.setItem('debaser.tour.v2', 'done');
    localStorage.setItem('debaser.desk.auto.v1', '0');
    if (value !== null && sessionStorage.getItem('dmt-seeded') === null) {
      sessionStorage.setItem('dmt-seeded', '1');
      localStorage.setItem('debaser.auth.mock.v1', value);
    }
  }, seeded);
  const page = await context.newPage();
  const asked = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (/^\/api\/(account\/export|web\/download)/.test(url.pathname)) asked.push(`${request.method()} ${url.pathname}${url.search}`);
  });
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('main, [data-side-panel]', { timeout: 120000 });
  const keep = page.getByRole('button', { name: /KEEP THESE SETTINGS|KEEP IT PRIVATE/ });
  await keep.first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
  if (await keep.count()) await keep.first().click().catch(() => undefined);
  return { context, page, asked };
}

const badgeOf = (page) => page.locator('[data-side-panel] [data-shelf-badge]').evaluateAll((spans) => (spans.length === 0 ? null : spans[0].textContent));
async function waitForBadge(page, expected, ms = 9000) {
  const until = Date.now() + ms;
  let seen = await badgeOf(page);
  while (seen !== expected && Date.now() < until) {
    await sleep(150);
    seen = await badgeOf(page);
  }
  return seen;
}

/** The member names of a zip, read from its central directory. */
function zipNames(buffer) {
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end -= 1;
  assert.ok(end >= 0, 'a zip: its end record is found');
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const names = [];
  for (let i = 0; i < count; i += 1) {
    assert.equal(buffer.readUInt32LE(at), 0x02014b50, 'a central directory entry');
    const nameLength = buffer.readUInt16LE(at + 28);
    names.push(buffer.toString('utf8', at + 46, at + 46 + nameLength));
    at += 46 + nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
  }
  return names;
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    console.log('1. signed out, and a guest');
    {
      const out = await open(browser, { signedIn: false });
      check((await out.page.locator('[data-download-my-things]').count()) === 0, 'signed out: no DOWNLOAD MY THINGS key');
      await out.context.close();
      const guest = await open(browser, { id: 'dmt-guest', email: '' });
      await sleep(1500);
      check((await guest.page.locator('[data-download-my-things]').count()) === 0, 'a guest (no email): no key');
      check((await guest.page.locator('#your-things').count()) === 0, 'a guest: no YOUR THINGS section');
      await guest.context.close();
    }

    console.log('2. one press');
    const me = await open(browser, { id: 'dmt-drive', email: 'dmt@drive.test' });
    const { page, asked, context } = me;
    const key = page.locator('[data-download-my-things]').first();
    await key.waitFor({ state: 'visible', timeout: 60000 });
    check(/DOWNLOAD MY THINGS/.test(await key.innerText()), 'the key is shown');
    const section = await page.locator('#your-things').innerText();
    check(/EVERYTHING YOU MADE HERE, AND WHAT THE SITE KEEPS ABOUT YOU, IN ONE ZIP\./.test(section), 'its one line is under YOUR THINGS');

    // The job's first answers are held here (the mock job is done in a second). If this machine has no room for the real desk
    // (it needs 10 GB free beside C:\DEBASER-TOOLS, which the gaming PC may not have), the desk is scripted here instead and
    // the drive says so: then it proves the page's side (press, words, figure, file saved, refusal), not the desk's own.
    let held = { state: 'working', words: 'GATHERING YOUR THINGS...', percent: null };
    let released = false;
    let scripted = false;
    let onceADay = false;
    const json = (route, status, body, headers = {}) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) });
    await context.route(/\/api\/account\/export/, (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      if (method === 'GET' && url.searchParams.has('job')) {
        if (!released) return json(route, 200, held);
        return scripted ? json(route, 200, { state: 'ready', ticket: 'drive-ticket', name: `debaser-export-${new Date().toISOString().slice(0, 10)}.zip` }) : route.continue();
      }
      if (!scripted) return route.continue();
      if (method === 'POST') return onceADay ? json(route, 429, { error: 'ONCE A DAY: YOU CAN MAKE YOUR FILE AGAIN IN ABOUT 24 HOURS.' }) : json(route, 202, { job: 'drive-job' });
      if (method === 'GET' && url.searchParams.has('ticket')) onceADay = true;
      return route.continue();
    });
    // The browser's save is watched through the link the page clicks (recorded by an init script); the real desk's file is
    // read from the download itself, the scripted desk's is never saved (there is no file behind its ticket).
    const downloading = page.waitForEvent('download', { timeout: 60000 });
    downloading.catch(() => undefined);
    await page.evaluate(() => {
      window.__dmtLinks = [];
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function recorded() {
        if (this.download) window.__dmtLinks.push({ href: this.getAttribute('href'), name: this.download });
        if (window.__dmtSuppress && this.download) return undefined;
        return click.call(this);
      };
    });
    await key.click();
    const roomUntil = Date.now() + 8000;
    while (Date.now() < roomUntil && (await badgeOf(page)) === null && !/SHORT OF ROOM/.test(await page.locator('[data-my-things-said]').innerText().catch(() => ''))) await sleep(150);
    if (/SHORT OF ROOM/.test(await page.locator('[data-my-things-said]').innerText().catch(() => ''))) {
      scripted = true;
      await page.evaluate(() => { window.__dmtSuppress = true; });
      console.log('  note  this machine has no room for the real desk: the desk is SCRIPTED from here on (page side only)');
      await key.click();
    }
    check((await waitForBadge(page, '…')) === '…', `while it gathers the side panel's DOWNLOADS key says "…" (${JSON.stringify(await badgeOf(page))})`);
    await page.keyboard.press('Control+j');
    const row = page.locator('[data-dock-window="downloads"] [data-downloads-line][data-downloads-state="working"]').first();
    await row.waitFor({ state: 'visible', timeout: 15000 });
    check(/GATHERING YOUR THINGS\.\.\./.test(await row.locator('[data-downloads-said]').innerText()), "the DOWNLOADS window shows the job's words");
    check((await row.locator('[data-downloads-bar]').count()) === 1, 'and its bar');
    check(/YOUR THINGS/.test(await row.innerText()), 'the line is marked YOUR THINGS');
    held = { state: 'working', words: 'ZIPPING 3 OF 40 UPLOADS...', percent: 42.4 };
    check((await waitForBadge(page, '42%')) === '42%', `then the key shows its figure (${JSON.stringify(await badgeOf(page))})`);
    check(/ZIPPING 3 OF 40 UPLOADS/.test(await row.locator('[data-downloads-said]').innerText()), 'the window follows the words');
    check(/ZIPPING 3 OF 40/.test(await page.locator('[data-my-things-said]').innerText()), "the ACCOUNT page shows the job's words too");
    released = true;
    if (scripted) {
      await page.waitForFunction(() => window.__dmtLinks.length > 0, null, { timeout: 20000 });
      const link = await page.evaluate(() => window.__dmtLinks[0]);
      check(link.href === '/api/account/export?ticket=drive-ticket', `the page hands the browser the ticket at the export route (${link.href})`);
      check(/^debaser-export-\d{4}-\d{2}-\d{2}\.zip$/.test(link.name), `and the file's name from the server (${link.name})`);
      onceADay = true;
      console.log('  note  SCRIPTED desk: the zip itself (members, last byte read) is not proved in this run');
    } else {
      const download = await downloading;
      check(/^debaser-export-\d{4}-\d{2}-\d{2}\.zip$/.test(download.suggestedFilename()), `the file is named by the server (${download.suggestedFilename()})`);
      const names = zipNames(fs.readFileSync(await download.path()));
      for (const member of ['data/my-things.json', 'README.txt', 'OPEN-ME.html']) check(names.includes(member), `the zip holds ${member}`);
    }
    check((await waitForBadge(page, null)) === null, `when it ends the figure goes (${JSON.stringify(await badgeOf(page))})`);
    await page.locator('[data-dock-window="downloads"] [data-downloads-line][data-downloads-state="sent"]').first().waitFor({ state: 'visible', timeout: 15000 });
    check(/SENT TO YOUR BROWSER/.test(await page.locator('[data-my-things-said]').innerText()), 'the page says it was sent');

    console.log('3. a second press, FETCH AGAIN');
    await sleep(500);
    await key.click();
    await page.waitForFunction(() => /ONCE A DAY/.test(document.querySelector('[data-my-things-said]')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => undefined);
    check(/ONCE A DAY/.test(await page.locator('[data-my-things-said]').innerText()), `the second press is refused in words (${await page.locator('[data-my-things-said]').innerText()})`);
    const sent = page.locator('[data-dock-window="downloads"] [data-downloads-line][data-downloads-state="sent"]').last();
    check((await sent.locator('[data-downloads-open]').getAttribute('href')) === '/account', "the settled export line's title opens /account");
    const before = asked.length;
    await sent.locator('[data-downloads-again]').click();
    await page.waitForFunction(() => /ONCE A DAY/.test(document.querySelector('[data-dock-window="downloads"] [data-downloads-line] [data-downloads-said]')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => undefined);
    const afterAgain = asked.slice(before);
    check(afterAgain.includes('POST /api/account/export'), `FETCH AGAIN asks /api/account/export (${afterAgain.join(' | ')})`);
    check(!asked.some((entry) => entry.includes('/api/web/download')), 'and never /api/web/download');
    check(/FAILED: ONCE A DAY/.test(await page.locator('[data-dock-window="downloads"] [data-downloads-line] [data-downloads-said]').first().innerText()), 'its refusal reads as the line, in words');
    await context.close();

    console.log('4. the delete offer');
    {
      const out = await open(browser, { id: 'dmt-delete', email: 'del@drive.test' });
      const danger = out.page.locator('#danger-zone');
      await danger.waitFor({ state: 'visible', timeout: 60000 });
      check((await danger.locator('[data-delete-offer]').count()) === 0, 'no offer before the first press');
      await danger.getByRole('button', { name: '[ DELETE ACCOUNT ]' }).click();
      check(/DOWNLOAD YOUR THINGS FIRST\?/.test(await danger.innerText()), 'the first press offers DOWNLOAD YOUR THINGS FIRST?');
      check((await danger.locator('[data-delete-offer] [data-download-my-things]').count()) === 1, 'with the same key');
      check((await danger.getByRole('button', { name: '[ CONFIRM DELETE ]' }).count()) === 1, 'and the way on to the delete');
      await danger.getByRole('button', { name: '[ KEEP MY ACCOUNT ]' }).click();
      check((await danger.getByRole('button', { name: '[ DELETE ACCOUNT ]' }).count()) === 1 && (await danger.locator('[data-delete-offer]').count()) === 0, '[ KEEP MY ACCOUNT ] puts [ DELETE ACCOUNT ] back');
      await out.context.close();
    }

    console.log('5. 390 wide');
    {
      const narrow = await open(browser, { id: 'dmt-narrow', email: 'n@drive.test', viewport: { width: 390, height: 844 } });
      await narrow.page.locator('[data-download-my-things]').first().waitFor({ state: 'visible', timeout: 60000 });
      const widths = await narrow.page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
      check(widths.scroll <= widths.inner, `no sideways scroll (${widths.scroll} <= ${widths.inner})`);
      await narrow.context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length > 0) {
    for (const failure of failures) console.log(`  FAIL: ${failure}`);
    process.exit(1);
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
