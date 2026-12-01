/*
 * REAL PAGE (extension 0.9.0; Luke, 2026-11-28: "Real page, BROWSER bar (Recommended)" and "History yes, words no (Recommended)"; SPEC-seeing-
 * machine decision 81), with real cookies on pretend https sites: the extension as it is, but for debaser.site being a pretend site this script
 * serves (BROWSER's page at https://www.machinesite.test/browser), and the pretend sites already let (a browser's own "allow" box can't be
 * pressed by a script). Signs in to nothing real.
 *
 *   T2  BROWSER's own tab goes to the page itself, signed in with the site's own cookies (Lax and unmarked; Strict recorded), BROWSER's bar
 *       across its top; [ ◄ BROWSER ] comes back to the exact page that sent it; BROWSER is handed the addresses and titles the tab went to,
 *       once, and nothing of the pages' words anywhere.
 *   T3  the bar is over the page's own fixed header; what is typed in it is heard by nothing in the page, and the page can't reach into it;
 *       a page with a strict policy (default-src 'none') still gets it; never on a sign-in page (a host on the never-list, or a page that moves
 *       itself to a never-list path); never in a tab BROWSER didn't send; only BROWSER's own page may send a tab.
 *   T1  (recorded) the tab is the same tab, and the bar's frame loads at the address the browser gives it.
 *
 *   node scripts/drive-see-real.cjs
 *   node scripts/drive-see-real.cjs --mutant neverbar   the bar left on a sign-in, bank or payment page (must FAIL)
 *   node scripts/drive-see-real.cjs --mutant anytab     the bar put in any tab, sent by BROWSER or not (must FAIL)
 *   node scripts/drive-see-real.cjs --mutant words      a page's own words read for its history row (must FAIL)
 *   node scripts/drive-see-real.cjs --mutant lostsight  the trip kept on after a page the extension can't see (must FAIL)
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
const MUTANT = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;
const FAMILIES = ['shoptrial.test', 'machinesite.test'];
const HOSTS = ['accounts.google.com', 'github.com'];
// Leave by site, as the SITES page gives it (google.com and its hosts, not accounts.google.com alone): since 0.9.5 a page counts only on a
// site the reader allowed (`isAllowed`, by `siteOf`), so a narrower leave than the extension ever asks for ended the trip on the sign-in page.
const LEAVE = ['https://shoptrial.test/*', 'https://*.shoptrial.test/*', 'https://google.com/*', 'https://*.google.com/*', 'https://github.com/*'];
const BROWSER = 'https://www.machinesite.test/browser#see=shop';
/** Words on the pages that must never leave them. */
const SECRET = 'BODY-SECRET';

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-real-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', `subjectAltName=${[...FAMILIES.map((each) => `DNS:*.${each}`), ...HOSTS.map((each) => `DNS:${each}`)].join(',')}`], { stdio: 'ignore' });
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => {
    const host = request.headers.host.split(':')[0];
    const html = { 'content-type': 'text/html' };
    if (host === 'www.machinesite.test') return answer.writeHead(200, html).end('<title>BROWSER</title><p>the pretend BROWSER page');
    if (host === 'accounts.google.com') return answer.writeHead(200, html).end(`<title>Sign in</title><p>${SECRET} sign in</p>`);
    if (request.url === '/signin') return answer.writeHead(200, { ...html, 'set-cookie': ['strict=1; SameSite=Strict; Secure; Path=/', 'lax=1; SameSite=Lax; Secure; Path=/', 'plain=1; Secure; Path=/'] }).end('in');
    // A page that hears every key, has its own bar fixed at the top, and allows nothing it didn't write itself.
    const strict = { ...html, 'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'" };
    const page = (title) =>
      `<title>${title}</title><p>${SECRET} at the top of the page, before anything else</p><header id=head style="position:fixed;top:0;left:0;right:0;height:40px;z-index:1000;background:#c00">its own header</header>` +
      `<p id=cookie>${request.headers.cookie ?? 'signed out'}</p><a id=next href="/second">second</a>` +
      "<script>window.heard = []; for (const where of [window, document]) for (const kind of ['keydown', 'keypress', 'keyup', 'input', 'beforeinput']) where.addEventListener(kind, (event) => window.heard.push(kind + ':' + (event.key ?? '')), true);</script>";
    if (host === 'github.com') return answer.writeHead(200, html).end(page('Code home'));
    if (request.url === '/letter') return answer.writeHead(200, strict).end(page('A letter'));
    if (request.url === '/second') return answer.writeHead(200, html).end(page('Second page'));
    return answer.writeHead(200, html).end(page(`Shop ${request.url}`));
  });
  await new Promise((done) => server.listen(443, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
  manifest.host_permissions = LEAVE;
  manifest.externally_connectable.matches = ['https://www.machinesite.test/*'];
  fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
  for (const file of ['sites.js', 'frame.js', 'act.js', 'worker.js']) {
    let text = fs.readFileSync(path.join(extension, file), 'utf8').replaceAll('https://debaser.site', 'https://www.machinesite.test');
    const mutate = (from, to) => {
      assert.ok(text.includes(from), 'the mutant finds what it changes');
      text = text.replace(from, to);
    };
    // (Read whatever the machine does with line ends.)
    if (file === 'worker.js' && MUTANT === 'neverbar') mutate('if (neverFramed(href)) {', 'if (false) {');
    if (file === 'worker.js' && MUTANT === 'anytab') {
      mutate('if (mark === null || mark.ended) return;', 'if (mark?.ended) return;');
      mutate('const left = mark.pages.length > 0;', 'const left = (mark?.pages.length ?? 0) > 0;');
    }
    if (file === 'worker.js' && MUTANT === 'lostsight') mutate("if (left && change.status === 'complete') await changeReal", "if (false) await changeReal");
    if (file === 'worker.js' && MUTANT === 'words') mutate("const title = typeof about.title === 'string' ? about.title.slice(0, 160) : '';", "const [{ result: title = '' } = {}] = await chrome.scripting.executeScript({ target, func: () => document.body.innerText.slice(0, 160) }).catch(() => []);");
    fs.writeFileSync(path.join(extension, file), text);
  }
  const context = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
    executablePath: findChrome(),
    headless: false,
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 800 },
    args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, `--host-resolver-rules=${[...FAMILIES.map((each) => `MAP *.${each} 127.0.0.1`), ...HOSTS.map((each) => `MAP ${each} 127.0.0.1`)].join(', ')}`, '--disable-features=DisableLoadExtensionCommandLineSwitch', '--ignore-certificate-errors'],
    ignoreDefaultArgs: ['--disable-extensions'],
  });
  try {
    let [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
    const id = new URL(worker.url()).host;
    const page = await context.newPage();
    page.on('pageerror', (error) => note(`page error: ${error.message.slice(0, 160)}`));
    /** What a debaser.site page says to the extension; null when it doesn't answer (or the page went before it could). */
    const say = (message, from = page) => from.evaluate(([extensionId, said]) => new Promise((done) => chrome.runtime.sendMessage(extensionId, said, (answer) => done(chrome.runtime.lastError ? null : (answer ?? null)))), [id, message]).catch(() => 'gone');
    const barHost = (on = page) => on.evaluate(() => document.querySelector('debaser-browser-bar') !== null).catch(() => false);
    const barFrame = (on = page) => on.frames().find((each) => /\/bar\.html$/.test(new URL(each.url() || 'about:blank').pathname));
    /** Whether the bar is there after the page settled: asked for a while, so a bar put late is still caught. */
    const barAfter = async (on = page, ms = 2500) => {
      const until = Date.now() + ms;
      while (Date.now() < until) {
        if (await barHost(on)) return true;
        await on.waitForTimeout(200);
      }
      return false;
    };
    const barShown = async (on = page) => {
      await on.waitForSelector('debaser-browser-bar', { state: 'attached', timeout: 8000 });
      for (let tries = 0; tries < 40 && barFrame(on) === undefined; tries += 1) await on.waitForTimeout(150);
      const frame = barFrame(on);
      if (frame === undefined) return null;
      await frame.waitForSelector('#bar:not([hidden])', { timeout: 8000 }).catch(() => undefined);
      return frame;
    };
    const send = async (address, more = {}) => {
      const said = say({ see: 'real', address, house: false, lens: 'standard', ...more });
      await page.waitForURL((url) => url.href === address, { timeout: 8000 }).catch(() => undefined);
      return said;
    };

    // Signed in on the shop, in an ordinary tab, as a reader would be.
    await page.goto('https://www.shoptrial.test/signin');
    await page.goto(BROWSER);

    console.log('\nT2: the real page, signed in, with BROWSER\'s bar');
    const sent = await send('https://www.shoptrial.test/letter');
    ok(page.url() === 'https://www.shoptrial.test/letter', 'BROWSER\'s own tab is at the page itself (the same tab: T1)');
    note(`what the extension said as the tab left: ${JSON.stringify(sent)}`);
    const cookie = await page.locator('#cookie').innerText();
    ok(cookie.includes('lax=1') && cookie.includes('plain=1'), `signed in as in any tab: the site's Lax and unmarked cookies are sent (${cookie})`);
    note(`a Strict cookie on a tab BROWSER sent: ${cookie.includes('strict=1') ? 'sent' : 'not sent'}`);
    const bar = await barShown();
    ok(bar !== null, 'BROWSER\'s bar is across the top, at the address the browser gives its frame (T1), on a page whose policy allows nothing it did not write');
    note(`the bar's frame address: ${bar?.url().replace(/^chrome-extension:\/\/([a-p]{32})\//, (all, host) => (host === id ? 'chrome-extension://<the extension id>/' : 'chrome-extension://<a changing id>/'))}`);
    ok((await bar.locator('#address').inputValue()) === 'https://www.shoptrial.test/letter', 'its address box says where the tab is');

    console.log('\nT3: the bar over the page, and out of its reach');
    const top = await page.evaluate(() => ({ at: document.elementFromPoint(300, 10)?.tagName.toLowerCase(), margin: getComputedStyle(document.documentElement).marginTop, shadow: document.querySelector('debaser-browser-bar').shadowRoot }));
    ok(top.at === 'debaser-browser-bar' && top.margin === '34px', `over the page's own fixed header, and the page moved down under it (${JSON.stringify(top)})`);
    ok(top.shadow === null, "the page can't reach into it (its root is closed)");
    await bar.locator('#address').click();
    await bar.locator('#address').pressSequentially('zq');
    ok((await page.evaluate(() => window.heard.length)) === 0, 'what is typed in its box is heard by nothing in the page');
    await bar.locator('#address').press('Escape');

    await page.locator('#next').click();
    await page.waitForURL('https://www.shoptrial.test/second');
    const again = await barShown();
    ok(again !== null && (await again.locator('#address').inputValue()) === 'https://www.shoptrial.test/second', 'a link followed in the page: the bar is there again, saying the new address');
    // The bar's file is only ever loaded by the extension's own hand: a page asking for it at the extension's lasting address is refused,
    // so no site can tell the extension is there by asking (use_dynamic_url).
    const probed = await page.evaluate(async (extensionId) => {
      try {
        await fetch(`chrome-extension://${extensionId}/bar.html`);
        return 'loaded';
      } catch {
        return 'refused';
      }
    }, id);
    ok(probed === 'refused', `a page asking for the bar's file at the extension's own address is refused (${probed})`);

    // A new address typed in the bar.
    await again.locator('#address').fill('https://github.com/');
    await again.locator('#address').press('Enter');
    await page.waitForURL('https://github.com/', { timeout: 8000 });
    ok((await barShown()) !== null, 'an address typed in the bar takes the tab there, the bar with it');
    // The page moves itself to a never-list path with no new page (a site's own sign-in, drawn by its script).
    await page.evaluate(() => history.pushState(null, '', '/login'));
    await page.waitForTimeout(1500);
    ok(!(await barHost()) && (await page.evaluate(() => getComputedStyle(document.documentElement).marginTop)) === '0px', 'the page moves itself to a sign-in path: the bar comes off and the page is as it was');
    await page.goto('https://accounts.google.com/');
    ok(!(await barAfter()), 'a sign-in host the extension has leave for: no bar, ever');
    await page.goto('https://www.shoptrial.test/third');
    ok((await barShown()) !== null, 'and back on an ordinary page of the trip, it is there again');

    // A tab nobody sent: the same site, another tab.
    const other = await context.newPage();
    await other.goto('https://www.shoptrial.test/second');
    ok(!(await barAfter(other)), 'a tab BROWSER did not send gets no bar');
    await other.close();
    // Only BROWSER's own page sends a tab: another page of the site may not.
    const elsewhere = await context.newPage();
    await elsewhere.goto('https://www.machinesite.test/forum');
    const refused = await say({ see: 'real', address: 'https://www.shoptrial.test/second' }, elsewhere);
    await elsewhere.waitForTimeout(800);
    ok(elsewhere.url() === 'https://www.machinesite.test/forum' && refused?.why === 'not-browser', `another page of the site can't send its tab (${JSON.stringify(refused)})`);
    await elsewhere.close();

    console.log('\nT2: back to BROWSER, and what it is handed');
    const third = await barShown();
    await third.locator('#back').click();
    await page.waitForURL(BROWSER, { timeout: 8000 });
    ok(page.url() === BROWSER, '[ ◄ BROWSER ] comes back to the exact page that sent the tab');
    const back = await say({ see: 'back' });
    const pages = back?.trip?.pages ?? [];
    note(`handed back: ${JSON.stringify(back)}`);
    ok(pages.map((each) => each.href).join(' ') === 'https://www.shoptrial.test/letter https://www.shoptrial.test/second https://github.com/ https://www.shoptrial.test/third', 'the pages the tab went to, in order, and never a sign-in page');
    ok(pages.every((each) => Object.keys(each).sort().join() === 'at,href,title') && pages[0].title === 'A letter' && back.trip.then === null, 'each as its address, its title and when; nothing else');
    ok(!JSON.stringify(back).includes(SECRET), "nothing of the pages' words");
    ok((await say({ see: 'back' }))?.trip === null, 'handed once, then forgotten');
    const session = JSON.stringify(await worker.evaluate(() => chrome.storage.session.get(null)));
    ok(!session.includes(SECRET) && !/"real:/.test(session), "and nothing of the pages' words was ever kept, nor the trip once handed");

    // INSIDE DEBASER from the bar: back to BROWSER, which is told to show the page there.
    await send('https://www.shoptrial.test/second');
    const fourth = await barShown();
    ok((await fourth.locator('#house').isHidden()) && (await fourth.locator('#inside').isVisible()), 'FROM THE HOUSE is on the bar only when BROWSER said the house can show it');
    await fourth.locator('#inside').click();
    await page.waitForURL(BROWSER, { timeout: 8000 });
    const inside = await say({ see: 'back' });
    ok(inside?.trip?.then === 'inside' && inside.trip.pages.length === 1, 'INSIDE DEBASER on the bar: back to BROWSER, told to show the page inside');

    // The tab leaves for a page the extension has no leave for (here another page of debaser.site, which it can't see), then comes to a
    // site it may show: the trip ended where the tab was lost from sight, so no bar, though BROWSER still gets the pages before.
    await send('https://www.shoptrial.test/second');
    await barShown();
    await page.goto('https://www.machinesite.test/forum');
    await page.goto('https://www.shoptrial.test/third');
    ok(!(await barAfter()), 'after a page the extension could not see (debaser.site\'s forum), a site it may show gets no bar: the trip ended there');
    await page.goto(BROWSER);
    const lost = await say({ see: 'back' });
    ok(lost?.trip?.pages.map((each) => each.href).join(' ') === 'https://www.shoptrial.test/second', `and BROWSER is handed the pages up to there, not the one after (${JSON.stringify(lost?.trip?.pages.map((each) => each.href))})`);
  } finally {
    await context.close();
    server.close();
  }
  console.log(`\n${passed} passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
