/*
 * SIGN-IN COPY (extension 0.9.2; Luke, 2026-11-29: "the sign in copy but mass automated by default"; SPEC-seeing-machine decision 84), with
 * real cookies on pretend https sites: the extension as it is, but for debaser.site being a pretend site this script serves (BROWSER's page at
 * https://www.machinesite.test/browser, so the copy is kept for https://machinesite.test), and the pretend sites already let (a browser's own
 * "allow" box can't be pressed by a script). Signs in to nothing real.
 *
 *   S1  a site framed inside BROWSER's page is signed out (its Lax and unmarked cookies stay home), as without the extension;
 *   S2  asked first, the extension copies that site's sign-in, and the frame is signed in; the page is told how many, never a value;
 *   S2b (0.9.4) a copy lasts a day at most (sooner with its original), renewed each time BROWSER shows the site again;
 *   S3  the copy is BROWSER's page's alone: the same site framed inside another site is still signed out, and the site's own tab has its own
 *       cookies, not a second set;
 *   S4  never a never-list page's cookies (accounts.google.com), never a site the extension has no leave for;
 *   S5  the copy follows its original (signed in again in a tab) without being asked again;
 *   S6  [ STOP COPYING ] on the SITES page: every copy gone, the frame signed out again, nothing copied while it is off;
 *   S7  (recorded, the open question) a site that renews its pass from inside the frame: does its own tab stay signed in?
 *   S8  (0.9.4, R1130-17) a site's leave taken away in the browser's own settings: the browser then refuses the extension that site's cookies,
 *       so its copies are remembered as left over and taken away as soon as the leave is given back;
 *   S9  (0.9.4) at the next start, copies the extension may no longer keep (copying off) are taken away.
 *
 *   SKIP=S2b,S8 node scripts/drive-see-signin.cjs   those steps left out, to watch a later one fail on an older extension too
 *
 *   node scripts/drive-see-signin.cjs
 *   node scripts/drive-see-signin.cjs --mutant never          a never-list page's cookies copied (must FAIL)
 *   node scripts/drive-see-signin.cjs --mutant visible        the copied values told to the page (must FAIL)
 *   node scripts/drive-see-signin.cjs --mutant unpartitioned  the copy made for every site, not debaser.site alone (must FAIL)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed += 1;
  console.log(`  ok  ${what}`);
};
const note = (what) => console.log(`  ..  ${what}`);
const SKIP = (process.env.SKIP ?? '').split(',');
const MUTANT = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;
const FAMILIES = ['shoptrial.test', 'machinesite.test', 'othersite.test'];
const HOSTS = ['accounts.google.com', 'www.google.com'];
const LEAVE = ['https://shoptrial.test/*', 'https://*.shoptrial.test/*', 'https://google.com/*', 'https://*.google.com/*'];
const BROWSER = 'https://www.machinesite.test/browser';
const SHOP = 'https://www.shoptrial.test/';

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-signin-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', `subjectAltName=${[...FAMILIES.map((each) => `DNS:*.${each}`), ...HOSTS.map((each) => `DNS:${each}`)].join(',')}`], { stdio: 'ignore' });
  // The shop's pass: one good at a time; renewing it makes the old one useless, as many sites do.
  let pass = 1;
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => {
    const host = request.headers.host.split(':')[0];
    const html = { 'content-type': 'text/html' };
    const cookies = Object.fromEntries((request.headers.cookie ?? '').split(/;\s*/).filter(Boolean).map((each) => each.split('=')));
    if (host === 'www.machinesite.test' || host === 'www.othersite.test') return answer.writeHead(200, html).end(`<title>TOP</title><p>${host}</p><iframe id=f style="width:600px;height:200px"></iframe>`);
    if (host === 'www.google.com') return answer.writeHead(200, { ...html, 'set-cookie': ['pref=GOOGLE-PREF; SameSite=Lax; Secure; Path=/'] }).end('<title>Search</title>');
    if (host === 'accounts.google.com') return answer.writeHead(200, { ...html, 'set-cookie': ['gsid=GOOGLE-SECRET; SameSite=Lax; Secure; Path=/'] }).end('<title>Sign in</title>');
    const secure = 'Secure; Path=/; Max-Age=3600';
    if (request.url === '/signin') {
      pass = 1;
      return answer.writeHead(200, { ...html, 'set-cookie': [`lax=LAX-VALUE-1; SameSite=Lax; ${secure}`, `plain=PLAIN-VALUE-1; ${secure}`, `pass=1; SameSite=Lax; HttpOnly; ${secure}`, `wide=WIDE-VALUE; Domain=shoptrial.test; SameSite=Lax; ${secure}`, 'long=LONG-VALUE; SameSite=Lax; Secure; Path=/; Max-Age=864000'] }).end('in');
    }
    if (request.url === '/again') return answer.writeHead(200, { ...html, 'set-cookie': [`lax=LAX-VALUE-2; SameSite=Lax; ${secure}`] }).end('in again');
    if (request.url.startsWith('/renew')) {
      if (Number(cookies.pass) !== pass) return answer.writeHead(403, html).end('no pass');
      pass += 1;
      const kind = request.url.includes('none') ? 'SameSite=None' : 'SameSite=Lax';
      return answer.writeHead(200, { ...html, 'access-control-allow-origin': 'https://www.shoptrial.test', 'access-control-allow-credentials': 'true', 'set-cookie': [`pass=${pass}; ${kind}; HttpOnly; ${secure}`] }).end('renewed');
    }
    const signed = Number(cookies.pass) === pass ? 'SIGNED IN' : 'SIGNED OUT';
    return answer.writeHead(200, html).end(`<title>Shop</title><p id=state>${signed}</p><p id=cookie>${request.headers.cookie ?? 'none'}</p>`);
  });
  await new Promise((done) => server.listen(443, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
  manifest.host_permissions = LEAVE;
  manifest.externally_connectable.matches = ['https://www.machinesite.test/*'];
  fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
  for (const file of ['sites.js', 'frame.js', 'act.js', 'worker.js', 'signin.js']) {
    let text = fs.readFileSync(path.join(extension, file), 'utf8').replace(/\r\n/g, '\n').replaceAll('https://debaser.site', 'https://www.machinesite.test');
    const mutate = (from, to) => {
      assert.ok(text.includes(from), `the mutant finds what it changes: ${from}`);
      text = text.replace(from, to);
    };
    // The partition is a site (scheme and the last two names): debaser.site is one already; the pretend BROWSER page's is machinesite.test.
    if (file === 'signin.js') mutate('export const PARTITION = { topLevelSite: SITE };', "export const PARTITION = { topLevelSite: 'https://machinesite.test' };");
    if (file === 'signin.js' && MUTANT === 'never') {
      mutate('cookie.partitionKey === undefined && !neverFramed(urlOf(cookie))', 'cookie.partitionKey === undefined');
      mutate("if (neverFramed(read)) return { copied: 0, on: true, why: 'never' };", '');
    }
    if (file === 'signin.js' && MUTANT === 'visible') mutate('return { copied: made.length, on: true };', "return { copied: made.length, on: true, why: originals.map((each) => each.value).join(',') };");
    if (file === 'signin.js' && MUTANT === 'unpartitioned') {
      mutate('    partitionKey: PARTITION,\n', '');
      mutate('made.partitionKey?.topLevelSite !== PARTITION.topLevelSite', 'false');
    }
    fs.writeFileSync(path.join(extension, file), text);
  }
  let context;
  let worker;
  let page;
  /** The browser started (again, S9: the same profile, as a reader's browser starts the next day). */
  const open = async () => {
    context = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
      executablePath: findChrome(),
      headless: false,
      ignoreHTTPSErrors: true,
      viewport: { width: 1280, height: 800 },
      args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, `--host-resolver-rules=${[...FAMILIES.map((each) => `MAP *.${each} 127.0.0.1`), ...HOSTS.map((each) => `MAP ${each} 127.0.0.1`)].join(', ')}`, '--disable-features=DisableLoadExtensionCommandLineSwitch', '--ignore-certificate-errors'],
      ignoreDefaultArgs: ['--disable-extensions'],
    });
    [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
    page = await context.newPage();
    page.on('pageerror', (error) => note(`page error: ${error.message.slice(0, 160)}`));
  };
  await open();
  try {
    const id = new URL(worker.url()).host;
    /** The extension's site access set on the browser's own extensions page, as a reader would there (ON_CLICK: every site's leave taken away). */
    const leave = async (hostAccess) => {
      const settings = await context.newPage();
      await settings.goto(`chrome://extensions/?id=${id}`);
      await settings.evaluate(([extensionId, access]) => chrome.developerPrivate.updateExtensionConfiguration({ extensionId, hostAccess: access }), [id, hostAccess]);
      await settings.close();
    };
    /** What the extension remembers of its copies (address, name, site: never a value). */
    const marks = () => worker.evaluate(async () => (await chrome.storage.local.get('copies')).copies ?? []);
    const waitFor = async (check) => {
      for (let tries = 0; tries < 25; tries += 1) {
        const got = await check();
        if (got) return got;
        await new Promise((done) => setTimeout(done, 200));
      }
      return 0;
    };
    const say = (message, from = page) => from.evaluate(([extensionId, said]) => new Promise((done) => chrome.runtime.sendMessage(extensionId, said, (answer) => done(chrome.runtime.lastError ? null : (answer ?? null)))), [id, message]).catch(() => 'gone');
    /** The shop framed inside the page on top: what it says of itself (signed in or out, and the cookies it was sent). */
    const framed = async (top = page, url = SHOP) => {
      await top.evaluate((src) => new Promise((done) => {
        const frame = document.getElementById('f');
        frame.onload = () => done();
        frame.src = src + '?' + Math.random();
      }), url);
      const frame = top.frames().find((each) => each.url().startsWith(url));
      return { state: await frame.locator('#state').innerText(), cookie: await frame.locator('#cookie').innerText() };
    };
    /** The copies the browser keeps for the pretend debaser.site, as it lists them (names and hosts; their values only to look for them). */
    const copies = () => worker.evaluate(async () => (await chrome.cookies.getAll({ partitionKey: { topLevelSite: 'https://machinesite.test' } })).filter((each) => each.partitionKey !== undefined).map((each) => `${each.domain}|${each.name}|${each.value}`));
    const shopTab = async () => {
      const tab = await context.newPage();
      await tab.goto(SHOP);
      const said = { state: await tab.locator('#state').innerText(), cookie: await tab.locator('#cookie').innerText() };
      await tab.close();
      return said;
    };

    // Signed in on the shop and on Google's sign-in page, in ordinary tabs, as a reader would be.
    await page.goto('https://www.shoptrial.test/signin');
    await page.goto('https://accounts.google.com/');
    await page.goto('https://www.google.com/');
    await page.goto(BROWSER);

    console.log('\nS1: framed inside BROWSER, without the copy');
    let seen = await framed();
    ok(seen.state === 'SIGNED OUT' && !seen.cookie.includes('LAX-VALUE') && !seen.cookie.includes('PLAIN-VALUE'), `signed out: the site's Lax and unmarked cookies stay home (${seen.cookie})`);

    console.log('\nS2: asked first, the sign-in copied for this page alone');
    const told = await say({ see: 'signin', address: SHOP });
    ok(told?.see === 'signin' && told.on === true && told.copied >= 3, `the extension copied the site's sign-in and said how many (${JSON.stringify(told)})`);
    ok(!/VALUE|SECRET|"pass"|lax|plain/i.test(JSON.stringify(told).replace('"copied"', '')) && Object.keys(told).sort().join(' ') === 'copied on see', 'the page is told a count and the switch, never a value or a name');
    seen = await framed();
    ok(seen.state === 'SIGNED IN' && seen.cookie.includes('LAX-VALUE-1') && seen.cookie.includes('PLAIN-VALUE-1') && seen.cookie.includes('WIDE-VALUE'), `the frame is signed in: the copies are sent to it (${seen.cookie})`);
    ok((await page.evaluate(() => document.cookie)) === '', "BROWSER's page itself holds none of them");

    if (!SKIP.includes('S2b')) {
      console.log('\nS2b (0.9.4): a copy lasts a day at most, renewed when BROWSER shows the site again');
      /** When each of the shop's copies ends, as the browser keeps it (seconds). */
      const ends = () => worker.evaluate(async () => Object.fromEntries((await chrome.cookies.getAll({ partitionKey: { topLevelSite: 'https://machinesite.test' } })).filter((each) => each.partitionKey !== undefined && each.domain.includes('shoptrial')).map((each) => [each.name, each.expirationDate ?? null])));
      const first = await ends();
      const madeAt = Date.now() / 1000;
      ok(typeof first.long === 'number' && first.long > madeAt + 86400 - 120 && first.long <= madeAt + 86400 + 5, `a sign-in good for ten days: its copy ends a day after it was made (in ${((first.long - madeAt) / 3600).toFixed(2)} hours)`);
      ok(typeof first.lax === 'number' && first.lax <= madeAt + 3600 + 5, `one whose original ends sooner ends with it (in ${((first.lax - madeAt) / 3600).toFixed(2)} hours)`);
      await page.waitForTimeout(2200);
      await say({ see: 'signin', address: SHOP });
      const second = await ends();
      ok(second.long > first.long, `shown again: renewed for a day from then (${second.long - first.long} seconds later)`);
    }

    console.log('\nS3: the copy is BROWSER\'s page\'s alone');
    const other = await context.newPage();
    await other.goto('https://www.othersite.test/');
    const elsewhere = await framed(other);
    await other.close();
    ok(elsewhere.state === 'SIGNED OUT' && !elsewhere.cookie.includes('LAX-VALUE'), `framed inside another site, still signed out: the copy goes nowhere else (${elsewhere.cookie})`);
    const own = await shopTab();
    ok(own.state === 'SIGNED IN' && (own.cookie.match(/lax=/g) ?? []).length === 1 && (own.cookie.match(/pass=/g) ?? []).length === 1, `the site's own tab: its own cookies, once each, not a second set (${own.cookie})`);

    console.log('\nS4: never a never-list page, never a site without leave');
    const google = await say({ see: 'signin', address: 'https://accounts.google.com/' });
    ok(google?.copied === 0 && !(await copies()).some((each) => each.includes('GOOGLE-SECRET')), `accounts.google.com itself: nothing copied (${JSON.stringify(google)})`);
    const search = await say({ see: 'signin', address: 'https://www.google.com/' });
    const kept = await copies();
    ok(search?.copied >= 1 && kept.some((each) => each.includes('GOOGLE-PREF')) && !kept.some((each) => each.includes('GOOGLE-SECRET')), `an allowed page on the same site: its cookies copied, never the sign-in page's (${JSON.stringify(search)})`);
    const unlet = await say({ see: 'signin', address: 'https://www.othersite.test/' });
    ok(unlet?.copied === 0 && unlet.why === 'not-allowed', `a site the extension may not act on: nothing copied (${JSON.stringify(unlet)})`);

    console.log('\nS5: the copy follows its original');
    const again = await context.newPage();
    await again.goto('https://www.shoptrial.test/again');
    await again.close();
    await page.waitForTimeout(600);
    seen = await framed();
    ok(seen.cookie.includes('LAX-VALUE-2') && !seen.cookie.includes('LAX-VALUE-1'), `signed in again in a tab: the frame has the new one without asking again (${seen.cookie})`);

    console.log('\nS7 (recorded): renewing the pass from inside the frame');
    for (const kind of ['lax', 'none']) {
      await say({ see: 'signin', address: SHOP });
      const frame = page.frames().find((each) => each.url().startsWith(SHOP));
      const renewed = await frame.evaluate((which) => fetch('/renew-' + which, { credentials: 'include' }).then((reply) => reply.status), kind);
      await page.waitForTimeout(600);
      const inside = await framed();
      const tab = await shopTab();
      note(`renewed with a ${kind === 'lax' ? 'Lax (the browsers\' default)' : 'SameSite=None'} pass: renew said ${renewed}; inside BROWSER ${inside.state}; the site's own tab ${tab.state}`);
      // Signed in afresh for the next round, as a reader would after being signed out.
      const fresh = await context.newPage();
      await fresh.goto('https://www.shoptrial.test/signin');
      await fresh.close();
      await page.waitForTimeout(400);
    }

    console.log('\nS6: [ STOP COPYING ] on the SITES page');
    await say({ see: 'signin', address: SHOP });
    const before = await shopTab();
    ok(before.state === 'SIGNED IN' && (await copies()).length > 0, `copies there before the press, and the site's own tab signed in (${before.cookie})`);
    const sites = await context.newPage();
    await sites.goto(`chrome-extension://${id}/machine.html#sites`);
    await sites.locator('#copy button').click();
    await sites.waitForFunction(() => /SIGN-IN COPY: OFF/.test(document.getElementById('copy')?.textContent ?? ''), null, { timeout: 8000 });
    await sites.close();
    ok((await copies()).length === 0, 'every copy gone');
    seen = await framed();
    ok(seen.state === 'SIGNED OUT', `the frame signed out again (${seen.cookie})`);
    const off = await say({ see: 'signin', address: SHOP });
    ok(off?.on === false && off.copied === 0 && (await copies()).length === 0, `while it is off, nothing is copied (${JSON.stringify(off)})`);
    const after = await shopTab();
    ok(after.state === 'SIGNED IN', `the site's own tab still signed in: the originals untouched (${after.cookie})`);

    if (!SKIP.includes('S8')) {
      console.log("\nS8: the site's leave taken away in the browser's own settings, then given back");
      await worker.evaluate(() => chrome.storage.local.set({ copy: true }));
      await say({ see: 'signin', address: SHOP });
      seen = await framed();
      ok(seen.state === 'SIGNED IN', `copying on again: the shop copied, the frame signed in (${seen.cookie})`);
      await leave('ON_CLICK');
      ok(!(await worker.evaluate(() => chrome.permissions.contains({ origins: ['https://www.shoptrial.test/*'] }))), "the shop's leave taken away, as the browser's own site-access setting does");
      const refused = await worker.evaluate(() => chrome.cookies.set({ url: 'https://www.shoptrial.test/', name: 'probe', value: '', secure: true, sameSite: 'no_restriction', expirationDate: 1, partitionKey: { topLevelSite: 'https://machinesite.test' } }).then(() => 'let', (error) => error.message));
      note(`the browser's own limit: the extension may no longer touch that site's cookies (${refused})`);
      const left = await waitFor(async () => {
        const shop = (await marks()).filter((each) => each.site === 'shoptrial.test');
        return shop.length > 0 && shop.every((each) => each.left === true) ? shop.length : 0;
      });
      ok(left > 0, `its copies remembered as left over, not forgotten (${left})`);
      await leave('ON_ALL_SITES');
      ok(await worker.evaluate(() => chrome.permissions.contains({ origins: ['https://www.shoptrial.test/*'] })), 'the leave given back');
      const cleared = await waitFor(async () => ((await marks()).some((each) => each.site === 'shoptrial.test') ? 0 : 1));
      seen = await framed();
      ok(cleared === 1 && seen.state === 'SIGNED OUT', `the left-over copies taken away as soon as the browser allowed it: the frame signed out (${seen.cookie})`);
      ok((await shopTab()).state === 'SIGNED IN', "the site's own tab still signed in: the originals untouched");
    }

    console.log('\nS9: at the next start, copies the extension no longer may keep');
    await worker.evaluate(() => chrome.storage.local.set({ copy: true }));
    await say({ see: 'signin', address: SHOP });
    seen = await framed();
    ok(seen.state === 'SIGNED IN', `copied again: the frame signed in (${seen.cookie})`);
    // Copying switched off without its copies taken away (as if the worker stopped half way): only the next start can tidy them.
    await worker.evaluate(() => chrome.storage.local.set({ copy: false }));
    await context.close();
    await open();
    await page.goto(BROWSER);
    await waitFor(async () => ((await marks()).length === 0 ? 1 : 0));
    seen = await framed();
    ok(seen.state === 'SIGNED OUT', `after the browser started again: the copies gone, the frame signed out (${seen.cookie})`);
    ok((await shopTab()).state === 'SIGNED IN', "the site's own tab still signed in after the start");
  } finally {
    await context.close();
    server.close();
  }
  console.log(`\n${passed} passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
