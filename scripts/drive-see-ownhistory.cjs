/*
 * YOUR BROWSER'S OWN HISTORY (extension 0.9.10; SPEC-bring-your-history.md step 3), both halves at once: the real extension in a real browser
 * with a real history of pretend sites, and the real site on made-up data (a mock server, its storage this browser's own). The browser reaches
 * nothing else. A browser's own "allow" box can't be pressed by a script, so its answers are played: refused (the page's `permissions.request`
 * answers no), and yes (the browser started again with the leave in the copy's own manifest; such a leave can't be given back, so that the
 * key gives it back is proved in Temp/check-own-history.cjs).
 *
 *   H1  off for everybody: HISTORY says so and where to turn it on; the extension holds no leave and keeps nothing;
 *   H2  [ BRING MY HISTORY ] shows the plain words first, nothing asked yet; [ YES, BRING IT ] asks the browser; refused, it stays off;
 *   H3  the leave there but the switch off (as while IMPORT reads): the site gets nothing (mutant `before` must FAIL here);
 *   H4  on: the pages visited come into HISTORY with address, title and time, a YouTube page as a YOUTUBE line; never the pretend PayPal page
 *       (H5 asks the extension itself: mutant `never`), a key in an address cut; the extension keeps no address;
 *   H5  another account gets nothing (mutant `anybody`), nor does a frame inside the page (mutant `frame`); the site has no word to turn it on;
 *   H6  a new page comes by itself when debaser.site is looked at again; paused, it doesn't;
 *   H7  [ DELETE WHAT IT BROUGHT ] on the extension's page, two presses: still to be done until the site is open, then gone there, all of it;
 *   H8  on again, and [ STOP READING IT ] in HISTORY: off on both sides, what came stays; no sideways scroll at 390 wide. Pictures for the eye.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-see-ownhistory.cjs [--mutant before | never | anybody | frame]     (each mutant must FAIL)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const MUTANT = opt('--mutant');
const BASE = (opt('--base') ?? 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
const PERSON = 'mock-test-account';
const KEY = 'debaser.visits.mock.v1';

let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed += 1;
  console.log(`  ok  ${what}`);
};

function seed(person) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }),
  );
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [person]: { userId: person, displayName: 'TEST ACCOUNT (MOCK)', bio: '', tags: [], comments: [], updatedAt: '2026-11-14T00:00:00.000Z', privacySeen: true } } }));
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-ownhistory-'));
  fs.mkdirSync(SHOTS, { recursive: true });
  const titles = { '/letter': 'A Letter - somebody@example.com - Mail', '/watch': 'Lathe Basics - YouTube', '/myaccount': 'PayPal: Summary', '/page': 'An Ordinary Page', '/later': 'A Later Page', '/paused': 'While Paused', '/again': 'Once Again' };
  // https, as every browser insists on for youtube.com and paypal.com.
  const names = ['www.diary.example', 'mail.letters.example', 'www.youtube.com', 'www.paypal.com'];
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', `subjectAltName=${names.map((each) => `DNS:${each}`).join(',')}`], { stdio: 'ignore' });
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => answer.writeHead(200, { 'content-type': 'text/html' }).end(`<title>${titles[new URL(request.url, 'http://x').pathname] ?? 'Other'}</title><p>THE WORDS OF THE PAGE</p>`));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const port = server.address().port;
  const at = (rest) => `https://${rest.replace('/', `:${port}/`)}`;

  const extension = path.join(dir, 'extension');
  /** The extension as it is, but for debaser.site (the mock server) and, from H3 on, the leave the reader's yes gives. */
  const build = (given) => {
    fs.rmSync(extension, { recursive: true, force: true });
    fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
    manifest.externally_connectable.matches = [`${new URL(BASE).protocol}//${new URL(BASE).hostname}/*`];
    manifest.host_permissions = manifest.externally_connectable.matches;
    if (given) {
      manifest.permissions = [...manifest.permissions, 'history'];
      manifest.optional_permissions = manifest.optional_permissions.filter((each) => each !== 'history');
    }
    fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
    for (const file of fs.readdirSync(extension).filter((name) => name.endsWith('.js'))) {
      let text = fs.readFileSync(path.join(extension, file), 'utf8').replace(/\r\n/g, '\n').replaceAll('https://debaser.site', BASE);
      const mutate = (from, to) => {
        assert.ok(text.includes(from), `the mutant finds what it changes: ${from}`);
        text = text.replace(from, to);
      };
      if (file === 'ownhistory.js' && MUTANT === 'before') {
        mutate('  if ((await held())?.on !== true) return answer({ on: false, ...todo });', "  if ((await held())?.on !== true) await chrome.storage.local.set({ ownHistory: { on: true, name: newName(), at: Date.now() - BACK_MS, reader: null, last: null, out: null, caught: false } });");
      }
      if (file === 'ownhistory.js' && MUTANT === 'never') mutate(' || neverFramed(v)', '');
      if (file === 'ownhistory.js' && MUTANT === 'anybody') mutate("if (state.reader !== null && state.reader !== reader) return answer({ on: true, why: 'other', lines: [] });", '');
      if (file === 'worker.js' && MUTANT === 'frame') mutate("if (sender.frameId !== 0) return answer({ see: 'own-history', on: false });", '');
      fs.writeFileSync(path.join(extension, file), text);
    }
  };

  let context;
  let worker;
  let id;
  const problems = [];
  const open = async () => {
    context = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
      executablePath: findChrome(),
      headless: false,
      viewport: { width: 1280, height: 900 },
      args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, '--host-resolver-rules=MAP *.example 127.0.0.1, MAP www.youtube.com 127.0.0.1, MAP www.paypal.com 127.0.0.1, MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--disable-features=DisableLoadExtensionCommandLineSwitch,HttpsUpgrades,HttpsFirstBalancedModeAutoEnable', '--ignore-certificate-errors'],
      ignoreHTTPSErrors: true,
      ignoreDefaultArgs: ['--disable-extensions'],
    });
    await context.addInitScript({ content: `if (location.origin === ${JSON.stringify(BASE)} && window === window.top) (${seed})(${JSON.stringify(PERSON)});` });
    [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20_000 });
    id = new URL(worker.url()).host;
  };
  const store = (key) => worker.evaluate(async (name) => (await chrome.storage.local.get(name))[name], key);
  const visitPage = async (address) => {
    const tab = await context.newPage();
    await tab.goto(address, { waitUntil: 'load' });
    await tab.waitForTimeout(300);
    await tab.close();
  };
  const sitesPage = async () => {
    const sites = await context.newPage();
    await sites.goto(`chrome-extension://${id}/machine.html#sites`);
    await sites.waitForSelector('#ownhistory', { timeout: 15_000 });
    return sites;
  };
  const key = (sites, words) => sites.locator('#ownhistory button', { hasText: words });
  const says = (sites, words) => sites.waitForFunction((text) => document.getElementById('ownhistory')?.textContent?.includes(text), words, { timeout: 10_000 });
  /** debaser.site with HISTORY's BRING IN part open. */
  const siteHistory = async () => {
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(String(error).slice(0, 200)));
    await page.goto(`${BASE}/forum?history=1`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await page.locator('[data-history-log]').waitFor({ timeout: 120_000 });
    await page.locator('[data-history-bring]').click();
    await page.locator('[data-own-history]').waitFor({ timeout: 20_000 });
    return page;
  };
  /** HISTORY says this state within twenty seconds, or the drive fails on what it says instead. */
  const row = async (page, state) => {
    const shown = () => page.locator('[data-own-history]').getAttribute('data-own-history');
    await page.locator(`[data-own-history="${state}"]`).waitFor({ timeout: 20_000 }).catch(() => undefined);
    assert.equal(await shown(), state, 'what HISTORY says of this browser');
  };
  const visits = (page) => page.evaluate((name) => JSON.parse(window.localStorage.getItem(name) ?? '{"visits":[]}').visits, KEY);
  const until = async (check, tries = 60) => {
    for (let n = 0; n < tries; n += 1) {
      const got = await check();
      if (got) return got;
      await new Promise((done) => setTimeout(done, 250));
    }
    return null;
  };
  const sayIn = (frame, message) => frame.evaluate(([extensionId, said]) => new Promise((done) => chrome.runtime.sendMessage(extensionId, said, (answer) => done(chrome.runtime.lastError ? null : (answer ?? null)))), [id, message]);

  build(false);
  await open();
  try {
    console.log('\nH1: off for everybody');
    let page = await siteHistory();
    await row(page, 'off');
    ok(/IN THIS BROWSER: OFF\. TURN IT ON IN THE DEBASER EXTENSION/.test(await page.locator('[data-own-history-said]').innerText()), 'HISTORY says it is off, and where to turn it on');
    ok((await page.locator('[data-own-history] button').count()) === 0, 'with no key there that would turn it on');
    ok(!(await worker.evaluate(() => chrome.permissions.contains({ permissions: ['history'] }))) && (await store('ownHistory')) === undefined, 'the extension holds no leave for the history, and keeps nothing');

    console.log('\nH2: two presses, the words between them; refused');
    let sites = await sitesPage();
    ok(/OWN HISTORY: OFF\. NOTHING OF IT IS READ\./.test(await sites.locator('#ownhistory').innerText()), 'the SITES page says it is off');
    await sites.evaluate(() => {
      window.askedFor = [];
      Object.defineProperty(chrome.permissions, 'request', { value: (what) => (window.askedFor.push(what), Promise.resolve(false)), configurable: true });
    });
    await key(sites, 'BRING MY HISTORY').click();
    const words = await sites.locator('#ownhistory').innerText();
    ok(/EVERY PAGE THIS BROWSER REMEMBERS VISITING/.test(words) && /THE LAST 90 DAYS FIRST/.test(words) && /KEPT ON THE SITE'S SERVER/.test(words) && /NOTHING LEAVES THIS COMPUTER BEFORE YOU SAY YES/.test(words) && /\[ YES, BRING IT \]/.test(words) && /\[ NO \]/.test(words), 'the plain words: what is read, where it goes; then YES and NO');
    ok((await sites.evaluate(() => window.askedFor.length)) === 0 && (await store('ownHistory')) === undefined, 'nothing asked or kept by the first press');
    await sites.screenshot({ path: path.join(SHOTS, 'own-history-extension.png') });
    await key(sites, 'YES, BRING IT').click();
    await says(sites, 'OFF. NOTHING OF IT IS READ.');
    ok(JSON.stringify(await sites.evaluate(() => window.askedFor)) === '[{"permissions":["history"]}]' && (await store('ownHistory')) === undefined, 'YES asks for the history alone; the box refused: still off');
    await sites.close();
    await page.close();

    console.log('\nH3: the leave there, the switch off');
    for (const each of ['www.diary.example/page?token=abc123&x=1#part', 'www.youtube.com/watch?v=Abcdefghijk&t=5', 'www.paypal.com/myaccount', 'mail.letters.example/letter']) await visitPage(at(each));
    await context.close();
    build(true);
    await open();
    page = await siteHistory();
    await row(page, 'off');
    await page.waitForTimeout(1500);
    ok((await visits(page)).length === 0 && (await store('ownHistory')) === undefined, 'nothing reaches the site, nothing is kept');

    console.log('\nH4: on');
    sites = await sitesPage();
    await key(sites, 'BRING MY HISTORY').click();
    await key(sites, 'YES, BRING IT').click();
    await says(sites, 'OWN HISTORY: ON, AS ');
    await sites.close();
    const name = (await store('ownHistory')).name;
    await page.reload({ waitUntil: 'domcontentloaded' });
    const came = await until(async () => {
      const all = await visits(page);
      return all.length >= 3 ? all : null;
    });
    ok(came !== null, 'the pages visited before are in HISTORY');
    await page.waitForTimeout(1000);
    const all = await visits(page);
    const one = (part) => all.filter((each) => each.address.includes(part));
    ok(one('diary.example').length === 1 && one('diary.example')[0].title === 'An Ordinary Page' && one('diary.example')[0].address === at('www.diary.example/page?x=1') && Math.abs(Date.parse(one('diary.example')[0].visitedAt) - Date.now()) < 600_000, `a page: its title, its time, the key in its address cut (${one('diary.example')[0]?.address})`);
    // (The pretend YouTube has a port in its address, which the site's own rule takes as it takes YouTube's.)
    ok(one('Abcdefghijk').length === 1 && one('Abcdefghijk')[0].source === 'youtube' && one('Abcdefghijk')[0].title === 'Lathe Basics', `a video is a YOUTUBE line (${JSON.stringify(one('Abcdefghijk')[0]?.address)})`);
    ok(one('letters.example')[0]?.title === 'A Letter - ... - Mail', 'a mail address in a title is cut');
    ok(one('paypal').length === 0, 'the payment page never came');
    ok(one('localhost').length === 0 && one('chrome-extension').length === 0, 'nor debaser.site itself, nor the extension');
    ok(all.every((each) => each.browser === name) && !JSON.stringify(all).includes('THE WORDS OF THE PAGE'), `every line says which browser brought it (${name}); no words of a page`);
    const keeps = await worker.evaluate(async () => JSON.stringify(await chrome.storage.local.get(null)));
    ok(!/diary|Abcdefghijk|letters|Ordinary/.test(keeps), 'the extension keeps none of it');
    await page.locator('[data-history-bring]').click();
    await row(page, 'on');
    ok((await page.locator('[data-history-line^="v:"]').count()) === all.length, 'and the log shows them');
    await page.screenshot({ path: path.join(SHOTS, 'own-history-site.png') });

    console.log('\nH5: to that account and page alone');
    await visitPage(at('www.paypal.com/myaccount'));
    await visitPage(at('www.diary.example/later'));
    // What the extension itself hands over, before the site's own second look at it.
    const handed = await sayIn(page.mainFrame(), { see: 'own-history', reader: 'mock' });
    ok(handed?.lines?.some((line) => line.title === 'A Later Page') && !JSON.stringify(handed).includes('paypal'), `the payment page is not even handed over (${JSON.stringify(handed?.lines)})`);
    const other = await sayIn(page.mainFrame(), { see: 'own-history', reader: 'somebody-else' });
    ok(other?.on === true && other.why === 'other' && other.lines.length === 0 && other.name === undefined, `another account gets nothing (${JSON.stringify(other)})`);
    await page.evaluate((src) => new Promise((done) => {
      const frame = document.createElement('iframe');
      frame.name = 'inside';
      frame.onload = done;
      frame.src = src;
      document.body.append(frame);
    }), `${BASE}/robots.txt`);
    const inside = await sayIn(page.frame('inside'), { see: 'own-history', reader: 'mock' });
    ok(inside === null || (inside.on === false && inside.lines === undefined), `a frame inside the page gets nothing (${JSON.stringify(inside)?.slice(0, 120)})`);

    console.log('\nH6: by itself, and PAUSE');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    ok(await until(async () => (await visits(page)).some((each) => each.title === 'A Later Page')), 'a new page comes when the site is looked at again');
    await page.evaluate(() => window.localStorage.setItem('debaser.history.mock-paused.v1', '1'));
    await visitPage(at('www.diary.example/paused'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await row(page, 'paused');
    await page.evaluate(() => window.localStorage.setItem('debaser.history.mock-paused.v1', '0'));
    await page.waitForTimeout(500);
    await visitPage(at('www.diary.example/again'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    ok(await until(async () => (await visits(page)).some((each) => each.title === 'Once Again')), 'running again, the next page comes');
    ok(!(await visits(page)).some((each) => each.title === 'While Paused'), 'the one visited while it was paused never does');

    console.log('\nH7: DELETE on the extension\'s page');
    await page.evaluate((name_) => {
      // A line that came from a file, which must stay.
      const state = JSON.parse(window.localStorage.getItem(name_));
      state.visits.push({ ...state.visits[0], id: 'from-a-file', browser: '', address: 'https://www.youtube.com/watch?v=Fromthefile', title: 'From A File', source: 'youtube' });
      window.localStorage.setItem(name_, JSON.stringify(state));
    }, KEY);
    sites = await sitesPage();
    await key(sites, 'DELETE WHAT IT BROUGHT').click();
    ok((await store('ownHistory')).on === true, 'the first press only asks');
    await key(sites, 'YES, STOP AND DELETE').click();
    await says(sites, 'STILL TO BE DELETED: OPEN DEBASER.SITE');
    ok((await store('ownHistory')) === undefined && (await visits(page)).length > 1, 'stopped at once; the page says the deletion waits for the site');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    ok(await until(async () => JSON.stringify((await visits(page)).map((each) => each.title)) === '["From A File"]'), 'the site looked at: everything this browser brought is gone, the file\'s line stays');
    ok(await until(async () => (await store('ownHistoryWipe')) === undefined), 'and only then the extension forgets it');
    await sites.reload();
    await says(sites, 'OFF. NOTHING OF IT IS READ.');
    ok(!/STILL TO BE DELETED/.test(await sites.locator('#ownhistory').innerText()), 'its page says so no more');

    console.log('\nH8: on again, and STOP in HISTORY');
    await key(sites, 'BRING MY HISTORY').click();
    await key(sites, 'YES, BRING IT').click();
    await says(sites, 'OWN HISTORY: ON, AS ');
    await sites.close();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await row(page, 'on');
    ok(await until(async () => (await visits(page)).length > 1), 'on again');
    const count = (await visits(page)).length;
    await page.locator('[data-own-history-stop]').click();
    await row(page, 'off');
    ok((await store('ownHistory')) === undefined && (await visits(page)).length === count, 'stopped from HISTORY: off in the extension too, and what came stays');
    for (const word of [{ on: true }, { set: 'on' }]) await sayIn(page.mainFrame(), { see: 'own-history', reader: 'mock', ...word });
    await sayIn(page.mainFrame(), { see: 'own-history-set', set: 'on' });
    ok((await store('ownHistory')) === undefined, 'and the site has no word that turns it on');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390 wide');
    await page.screenshot({ path: path.join(SHOTS, 'own-history-phone.png') });
    ok(problems.length === 0, `no page error (${problems.join(' | ')})`);
  } finally {
    await context.close();
    server.close();
  }
  console.log(`\n${passed} passed`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
