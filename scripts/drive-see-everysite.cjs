/*
 * EVERY SITE FROM INSTALL (extension 0.9.7, R1201-26; Luke, 2026-12-01: "Every site from the start", then "Yes, everywhere"), with real cookies on
 * pretend https sites. The extension AS SHIPPED: its manifest's own host_permissions, never a leave given by this script (drive-see-real and
 * drive-see-signin give their own). Only debaser.site is a pretend site this script serves (BROWSER's page at https://www.machinesite.test/browser).
 * Signs in to nothing real.
 *
 *   T0  a first install opens the first-run page once: the two lines and the SIGN-IN COPY switch, which works;
 *   T4  BROWSER's tab goes to a site never added, through a sign-in hop (accounts.google.com) and back: no bar on the sign-in page, the bar
 *       back after it, the pages handed to BROWSER (the sign-in page never among them);
 *   T5  a site never added: the extension says it may be shown, copies its sign-in with nothing asking, and the frame is signed in;
 *   T6  the never-list: no copy of a sign-in or payment site's cookies (accounts.google.com, www.paypal.com), never shown;
 *   T7  REMOVE on the SITES page sets a site aside (not shown, not copied, no trip); [ ADD ] under SET ASIDE brings it back, no box;
 *   T8  [ TAKE IT BACK ]: a site never added is back behind ADD and its copies go; a site added by name still shows; [ ALLOW EVERY SITE ]
 *       turns it on again with no box;
 *   T9  (0.9.8, R1201-39) SITES from debaser.site, pressed twice, and the panel's machine key bring the one open SEEING MACHINE tab forward,
 *       loaded afresh at the part asked for; an open first-run page counts; never a second tab;
 *   T10 (0.9.9, R1202-11) five machine tabs and two ordinary tabs: one press of SITES leaves one machine tab and both ordinary tabs;
 *   F  a browser that withholds the leave (site access "on click"): the SITES page says so and offers the one key that asks;
 *   U   a profile with 0.9.6 updated to this folder's version: still enabled, every site held, no box, no first-run page; (0.9.9) the
 *       machine tabs it piled up not left more than one, an ordinary tab left open. (Measured 2026-12-02: the browser's ↻ itself
 *       closes every page of the extension, so the update's own close has nothing left to do here; it stays for a browser that
 *       keeps them, and can't be shown failing, so it has no mutant.)
 *
 *   node scripts/drive-see-everysite.cjs
 *   node scripts/drive-see-everysite.cjs --ref <commit>     the extension as it was at that commit (red: 0.9.6 must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant noleave   the manifest without every site's leave, as 0.9.6 (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant never     the never-list check gone (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant aside     a set-aside site still allowed (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant everyoff  TAKE IT BACK's switch ignored (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant welcome   no first-run page (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant again     the first-run page on an update too (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant frame     frame.js still on a set-aside site (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant media     MEDIA IN ORDINARY TABS still on a set-aside site (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant pile      a new SEEING MACHINE tab at every press, as before R1201-39 (must FAIL)
 *   node scripts/drive-see-everysite.cjs --mutant keepall   the piled-up machine tabs never closed, as before R1202-11 (must FAIL)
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
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const MUTANT = arg('--mutant');
const REF = arg('--ref');
const ROOT = path.join(__dirname, '..');
const FAMILIES = ['shoptrial.test', 'othersite.test', 'machinesite.test'];
const HOSTS = ['accounts.google.com', 'www.paypal.com'];
const BROWSER = 'https://www.machinesite.test/browser';
const SHOP = 'https://www.shoptrial.test/';
const OTHER = 'https://www.othersite.test/';

/** The extension folder as the browser loads it: from this checkout or a commit, with debaser.site as the pretend site. */
function prepare(into, ref) {
  fs.rmSync(into, { recursive: true, force: true });
  if (ref === null) fs.cpSync(path.join(ROOT, 'extension'), into, { recursive: true });
  else {
    const holder = into + '-ref';
    fs.rmSync(holder, { recursive: true, force: true });
    fs.mkdirSync(holder, { recursive: true });
    execFileSync('tar', ['-x', '-C', holder], { input: execFileSync('git', ['archive', '--format=tar', ref, 'extension'], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }) });
    fs.cpSync(path.join(holder, 'extension'), into, { recursive: true });
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(into, 'manifest.json'), 'utf8'));
  // The pretend debaser.site may talk to it. Its host_permissions stay as shipped.
  manifest.externally_connectable.matches = ['https://www.machinesite.test/*'];
  const mutant = ref === REF ? MUTANT : null;
  if (mutant === 'noleave') manifest.host_permissions = ['https://www.machinesite.test/*'];
  fs.writeFileSync(path.join(into, 'manifest.json'), JSON.stringify(manifest));
  for (const file of ['sites.js', 'frame.js', 'act.js', 'worker.js', 'signin.js', 'tabwatch.js']) {
    let text = fs.readFileSync(path.join(into, file), 'utf8').replace(/\r\n/g, '\n').replaceAll('https://debaser.site', 'https://www.machinesite.test');
    const mutate = (from, to) => {
      assert.ok(text.includes(from), `the mutant finds what it changes: ${from}`);
      text = text.replace(from, to);
    };
    // The partition is a site: the pretend BROWSER page's is machinesite.test.
    if (file === 'signin.js') mutate('export const PARTITION = { topLevelSite: SITE };', "export const PARTITION = { topLevelSite: 'https://machinesite.test' };");
    if (file === 'act.js' && mutant === 'pile') mutate('  if (found !== undefined) {\n', '  if (false) {\n');
    if (file === 'act.js' && mutant === 'keepall') mutate('  await Promise.all(others.map(', '  await Promise.all([].map(');
    if (file === 'tabwatch.js' && mutant === 'media') mutate('  const aside = await asideSites();\n  const granted', '  const aside = [];\n  const granted');
    if (file === 'sites.js' && mutant === 'never') mutate('export function neverFramed(address) {\n', 'export function neverFramed(address) {\n  return false;\n');
    if (file === 'sites.js' && mutant === 'aside') mutate("  if ((await keptList('aside')).includes(site)) return false;\n", '');
    if (file === 'sites.js' && mutant === 'everyoff') mutate(" && (await chrome.storage.local.get('everyOff')).everyOff !== true;", ';');
    if (file === 'worker.js' && mutant === 'welcome') mutate("  if (reason === 'install') void chrome.tabs.create(", "  if (false) void chrome.tabs.create(");
    if (file === 'worker.js' && mutant === 'frame') mutate('  const excludeMatches = every ? aside.flatMap(originsOf) : [];', '  const excludeMatches = [];');
    if (file === 'worker.js' && mutant === 'again') mutate("  if (reason === 'install') void chrome.tabs.create(", "  if (reason) void chrome.tabs.create(");
    fs.writeFileSync(path.join(into, file), text);
  }
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-every-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', `subjectAltName=${[...FAMILIES.map((each) => `DNS:*.${each}`), ...HOSTS.map((each) => `DNS:${each}`)].join(',')}`], { stdio: 'ignore' });
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => {
    const host = request.headers.host.split(':')[0];
    const html = { 'content-type': 'text/html' };
    const secure = 'Secure; Path=/; Max-Age=3600';
    if (host === 'www.machinesite.test') return answer.writeHead(200, html).end(`<title>TOP</title><p>${request.url}</p><iframe id=f style="width:600px;height:200px"></iframe>`);
    if (host === 'accounts.google.com') return answer.writeHead(200, { ...html, 'set-cookie': [`gsid=GOOGLE-SECRET; SameSite=Lax; ${secure}`] }).end('<title>Sign in</title><p>sign in</p>');
    if (host === 'www.paypal.com') return answer.writeHead(200, { ...html, 'set-cookie': [`pp=PAY-SECRET; SameSite=Lax; ${secure}`] }).end('<title>Pay</title>');
    if (request.url === '/signin') return answer.writeHead(200, { ...html, 'set-cookie': [`lax=LAX-${host}; SameSite=Lax; ${secure}`, `plain=PLAIN-${host}; ${secure}`] }).end('in');
    const cookie = request.headers.cookie ?? 'none';
    return answer.writeHead(200, html).end(`<title>Page ${request.url}</title><p id=state>${cookie.includes('lax=LAX') ? 'SIGNED IN' : 'SIGNED OUT'}</p><p id=cookie>${cookie}</p>`);
  });
  await new Promise((done) => server.listen(443, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  let context;
  let worker;
  const launch = async (profile) => {
    context = await chromium.launchPersistentContext(path.join(dir, profile), {
      executablePath: findChrome(),
      headless: false,
      ignoreHTTPSErrors: true,
      viewport: { width: 1280, height: 800 },
      args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, `--host-resolver-rules=${[...FAMILIES.map((each) => `MAP *.${each} 127.0.0.1`), ...HOSTS.map((each) => `MAP ${each} 127.0.0.1`)].join(', ')}`, '--disable-features=DisableLoadExtensionCommandLineSwitch', '--ignore-certificate-errors'],
      ignoreDefaultArgs: ['--disable-extensions'],
    });
    [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
    return new URL(worker.url()).host;
  };
  /** The extension's first-run page, if the browser opened it (looked for a few seconds). */
  const welcomeTab = async (id) => {
    for (let tries = 0; tries < 25; tries += 1) {
      const found = context.pages().find((each) => each.url() === `chrome-extension://${id}/welcome.html`);
      if (found) return found;
      await new Promise((done) => setTimeout(done, 200));
    }
    return null;
  };

  prepare(extension, REF);
  try {
    const id = await launch('profile');
    note(`the extension as loaded: ${await worker.evaluate(() => chrome.runtime.getManifest().version)}`);

    console.log('\nT0: a first install opens the first-run page, once');
    const welcome = fs.existsSync(path.join(extension, 'welcome.html')) ? await welcomeTab(id) : (note('this extension has no first-run page: T0 left out'), undefined);
    if (welcome !== undefined) {
    ok(welcome !== null, 'the first-run page opened by itself on install');
    await welcome.waitForSelector('#copy button');
    const words = await welcome.locator('main').innerText();
    ok(words.includes('YOUR BROWSER\'S BOX SAYS "ALL WEBSITES"') && words.includes('NEVER ON THE SIGN-IN, BANK AND PAYMENT SITES ON ITS LIST, NEVER YOUR PASSWORD, NEVER WHAT YOU TYPE INTO A PAGE'), 'it says the two lines');
    ok(words.includes('SIGN-IN COPY: ON') && (await welcome.locator('#copy button').innerText()) === '[ STOP COPYING ]', 'SIGN-IN COPY is on from install, with its switch');
    await welcome.locator('#copy button').click();
    await welcome.waitForFunction(() => document.querySelector('#copy button')?.textContent === '[ COPY SIGN-INS ]');
    ok((await worker.evaluate(async () => (await chrome.storage.local.get('copy')).copy)) === false, 'its switch is the SITES page\'s own: off, stored');
    await welcome.locator('#copy button').click();
    await welcome.waitForFunction(() => document.querySelector('#copy button')?.textContent === '[ STOP COPYING ]');
    ok((await worker.evaluate(async () => (await chrome.storage.local.get('copy')).copy)) === true, 'and on again');
    await welcome.close();
    }

    const page = await context.newPage();
    page.on('pageerror', (error) => note(`page error: ${error.message.slice(0, 160)}`));
    const say = (message, from = page) => from.evaluate(([extensionId, said]) => new Promise((done) => chrome.runtime.sendMessage(extensionId, said, (answer) => done(chrome.runtime.lastError ? null : (answer ?? null)))), [id, message]).catch(() => 'gone');
    const copies = () => worker.evaluate(async () => (await chrome.cookies.getAll({ partitionKey: { topLevelSite: 'https://machinesite.test' } })).filter((each) => each.partitionKey !== undefined).map((each) => `${each.domain}|${each.name}|${each.value}`));
    const framed = async (url) => {
      await page.evaluate((src) => new Promise((done) => {
        const frame = document.getElementById('f');
        frame.onload = () => done();
        frame.src = src + '?' + Math.random();
      }), url);
      const frame = page.frames().find((each) => each.url().startsWith(url));
      return { state: await frame.locator('#state').innerText(), cookie: await frame.locator('#cookie').innerText() };
    };
    const barHost = () => page.evaluate(() => document.querySelector('debaser-browser-bar') !== null).catch(() => false);
    const barAfter = async (ms = 3000) => {
      const until = Date.now() + ms;
      while (Date.now() < until) {
        if (await barHost()) return true;
        await page.waitForTimeout(200);
      }
      return false;
    };

    // Signed in on two sites never added, on Google's sign-in and on PayPal, in ordinary tabs, as a reader would be.
    for (const where of [SHOP + 'signin', OTHER + 'signin', 'https://accounts.google.com/', 'https://www.paypal.com/']) await page.goto(where);
    await page.goto(BROWSER);

    console.log('\nT4: a site never added, through a sign-in hop and back, with BROWSER\'s bar');
    const sent = await say({ see: 'real', address: SHOP + 'first', house: false, lens: 'standard' });
    await page.waitForURL(SHOP + 'first', { timeout: 8000 }).catch(() => undefined);
    ok(page.url() === SHOP + 'first', `BROWSER's tab is at a site never added, with nothing asking (${JSON.stringify(sent)})`);
    ok(await barAfter(8000), 'with BROWSER\'s bar across its top');
    await page.goto('https://accounts.google.com/');
    ok(!(await barAfter()), 'the sign-in hop: no bar on the sign-in page');
    await page.goto(SHOP + 'after');
    ok(await barAfter(8000), 'back on the site after the sign-in: the bar is there again, the trip kept');
    await page.goto(BROWSER);
    const back = await say({ see: 'back' });
    const hrefs = (back?.trip?.pages ?? []).map((each) => each.href);
    ok(hrefs.join(' ') === `${SHOP}first ${SHOP}after`, `BROWSER is handed the pages, never the sign-in page (${JSON.stringify(hrefs)})`);

    console.log('\nT5: a site never added, shown inside BROWSER signed in, nothing asking');
    const has = await say({ see: 'has', address: OTHER });
    ok(has?.on === true, `the extension says it may be shown (${JSON.stringify(has)})`);
    const told = await say({ see: 'signin', address: OTHER });
    ok(told?.on === true && told.copied >= 2, `its sign-in is copied with no box (${JSON.stringify(told)})`);
    const seen = await framed(OTHER);
    ok(seen.state === 'SIGNED IN' && seen.cookie.includes('LAX-www.othersite.test'), `the frame inside BROWSER's page is signed in (${seen.cookie})`);

    console.log('\nT6: never a sign-in, bank or payment site');
    for (const never of ['https://accounts.google.com/', 'https://www.paypal.com/']) {
      const refused = await say({ see: 'signin', address: never });
      ok(refused?.copied === 0 && refused.why === 'never', `${never}: nothing copied (${JSON.stringify(refused)})`);
    }
    const held = (await copies()).join(' ');
    ok(!held.includes('GOOGLE-SECRET') && !held.includes('PAY-SECRET'), 'no copy of a never-list cookie is held');

    console.log('\nT7: REMOVE sets a site aside; ADD under SET ASIDE brings it back');
    await say({ see: 'signin', address: SHOP });
    await worker.evaluate(() => chrome.storage.local.set({ named: ['shoptrial.test'] }));
    let machine = await context.newPage();
    await machine.goto(`chrome-extension://${id}/machine.html`);
    const sites = async () => {
      await machine.locator('#sites').click();
      await machine.waitForSelector('#every');
    };
    await sites();
    await machine.locator('#beside .row', { hasText: 'shoptrial.test' }).getByText('[ REMOVE ]').click();
    await machine.waitForSelector('#aside');
    ok((await machine.locator('#aside').innerText()).includes('shoptrial.test'), 'REMOVE: the site is under SET ASIDE');
    ok((await say({ see: 'has', address: SHOP }))?.on === false, 'a set-aside site may not be shown, even with every site held');
    ok(!(await copies()).some((each) => each.includes('shoptrial')), 'its copies went');
    ok((await say({ see: 'signin', address: SHOP }))?.why === 'not-allowed', 'and none is made');
    ok((await say({ see: 'real', address: SHOP + 'first' }))?.why === 'not-allowed', 'no trip goes there');
    const scripts = async () => {
      await page.waitForTimeout(1000);
      return worker.evaluate(async () => Object.fromEntries((await chrome.scripting.getRegisteredContentScripts()).map((each) => [each.id, each])));
    };
    ok(((await scripts()).frame?.excludeMatches ?? []).includes('https://*.shoptrial.test/*'), 'frame.js stays off it: not followed, no lens, no room keys there');
    // MEDIA IN ORDINARY TABS on (its two presses are drive-see-tabwatch's), then youtube.com set aside: its pages are no longer noted.
    await worker.evaluate(() => chrome.storage.local.set({ tabWatch: true, aside: ['shoptrial.test', 'youtube.com'] }));
    const media = (await scripts()).watch?.matches ?? [];
    ok(media.length > 0 && !media.some((each) => each.includes('youtube.com')), `MEDIA IN ORDINARY TABS leaves a set-aside media site alone (${media.length} still noted)`);
    await worker.evaluate(() => chrome.storage.local.set({ tabWatch: false, aside: ['shoptrial.test'] }));
    await machine.locator('#aside .row', { hasText: 'shoptrial.test' }).getByText('[ ADD ]').click();
    await machine.waitForFunction(() => document.querySelector('#aside') === null);
    ok((await say({ see: 'has', address: SHOP }))?.on === true, '[ ADD ] under SET ASIDE: shown again, no box');
    ok((await worker.evaluate(async () => (await chrome.storage.local.get('named')).named)).includes('shoptrial.test'), 'and on the list by name');

    console.log('\nT8: TAKE IT BACK, and back on');
    ok((await machine.locator('#every').innerText()).includes('EVERY SITE: ON FROM INSTALL'), 'the SITES page says every site is on from install');
    await machine.locator('#every button').click();
    await machine.waitForFunction(() => document.querySelector('#every span')?.textContent.startsWith('EVERY SITE: OFF'));
    ok((await say({ see: 'has', address: OTHER }))?.on !== true, 'a site never added is back behind ADD');
    ok(!(await copies()).some((each) => each.includes('othersite')), 'its copies went');
    ok((await say({ see: 'signin', address: OTHER }))?.why === 'not-allowed', 'and none is made');
    const named = await say({ see: 'signin', address: SHOP });
    ok(named?.copied >= 2, `a site added by name still shows, signed in (${JSON.stringify(named)})`);
    await machine.locator('#every button').click();
    await machine.waitForFunction(() => document.querySelector('#every span')?.textContent.startsWith('EVERY SITE: ON FROM INSTALL'), null, { timeout: 8000 });
    ok((await say({ see: 'has', address: OTHER }))?.on === true, '[ ALLOW EVERY SITE ]: every site again, with no box');

    if (fs.readFileSync(path.join(extension, 'act.js'), 'utf8').includes('export async function showMachine(')) {
      console.log('\nT9: one SEEING MACHINE tab, brought forward at every press (R1201-39)');
      const ours = () => context.pages().filter((each) => /^chrome-extension:\/\/[a-p]+\/(machine|welcome)\.html/.test(each.url()));
      // Settled: as many of the machine's tabs as `count`, the first at an address ending `end`, loaded afresh (no mark left) and drawn.
      const settled = async (count, end) => {
        const until = Date.now() + 8000;
        while (Date.now() < until) {
          const [first] = ours();
          if (ours().length === count && first.url().replace(/\?n=\d+/, '').endsWith(end) && (await first.evaluate(() => window.mark === undefined && document.querySelector('#every, #sites') !== null).catch(() => false))) return first;
          await page.waitForTimeout(150);
        }
        return null;
      };
      ok(ours().length === 1, 'one machine tab open before the presses');
      await machine.evaluate(() => { window.mark = 1; });
      await say({ see: 'sites' });
      let shown = await settled(1, '/machine.html#sites');
      ok(shown === machine && (await machine.waitForSelector('#every', { timeout: 6000 }).catch(() => null)) !== null, `SITES from debaser.site brings the open tab forward at its SITES page, no second tab (${ours().map((each) => each.url().split('/').pop())})`);
      await machine.evaluate(() => { window.mark = 1; });
      await say({ see: 'sites' });
      shown = await settled(1, '/machine.html#sites');
      ok(shown === machine, `pressed again: the same tab, at SITES afresh (${ours().map((each) => each.url().split('/').pop())})`);
      await machine.evaluate(() => { window.mark = 1; });
      await machine.evaluate(() => chrome.runtime.sendMessage({ see: 'machine' }));
      shown = await settled(1, '/machine.html');
      ok(shown === machine, `the panel's machine key: the same tab again (${ours().map((each) => each.url().split('/').pop())})`);
      const first = await context.newPage();
      await first.goto(`chrome-extension://${id}/welcome.html`);
      await machine.close();
      await say({ see: 'sites' });
      shown = await settled(1, '/machine.html#sites');
      ok(shown === first, `an open first-run page counts: it becomes the SITES page, no new tab (${ours().map((each) => each.url().split('/').pop())})`);
      machine = shown ?? (await context.newPage());
      if (shown === null) await machine.goto(`chrome-extension://${id}/machine.html#sites`);

      if (fs.readFileSync(path.join(extension, 'act.js'), 'utf8').includes('export async function oneMachine(')) {
        // (0.9.9, R1202-11; Luke, 2026-12-02: "close them for me i tried and i cant") Tabs piled up by older versions: one press keeps one.
        console.log('\nT10: machine tabs piled up, one press keeps one and closes the rest, never another tab');
        for (const page of ['machine.html', 'machine.html#sites', 'welcome.html', 'machine.html#youtube']) await (await context.newPage()).goto(`chrome-extension://${id}/${page}`);
        const plain = [];
        for (const address of [SHOP, OTHER]) {
          const tab = await context.newPage();
          await tab.goto(address);
          plain.push(tab);
        }
        ok(ours().length === 5 && plain.every((tab) => !tab.isClosed()), `five machine tabs and two ordinary tabs open (${ours().map((each) => each.url().split('/').pop())})`);
        await say({ see: 'sites' });
        shown = await settled(1, '/machine.html#sites');
        ok(shown !== null, `one press of SITES: one machine tab left, at SITES (${ours().map((each) => each.url().split('/').pop())})`);
        ok(plain.every((tab) => !tab.isClosed()) && !page.isClosed(), 'both ordinary tabs and BROWSER\'s own tab still open');
        machine = shown ?? (await context.newPage());
        if (shown === null) await machine.goto(`chrome-extension://${id}/machine.html#sites`);
        for (const tab of plain) await tab.close();
      }
    }

    console.log('\nF: a browser that withholds the leave');
    const access = async (hostAccess) => {
      const settings = await context.newPage();
      await settings.goto(`chrome://extensions/?id=${id}`);
      await settings.evaluate(([extensionId, given]) => chrome.developerPrivate.updateExtensionConfiguration({ extensionId, hostAccess: given }), [id, hostAccess]);
      await settings.close();
    };
    await access('ON_CLICK');
    await machine.goto(`chrome-extension://${id}/machine.html`); // the plain page: SITES opened by the key below, not by a #sites
    await sites();
    const line = await machine.locator('#every').innerText();
    ok(line.includes('EVERY SITE: NOT ALLOWED IN THIS BROWSER (ITS SITE ACCESS SETTING)') && line.includes('[ ALLOW EVERY SITE ]'), `the SITES page says so, with the one key that asks (${line.replace(/\s+/g, ' ')})`);
    await access('ON_ALL_SITES');
    await machine.goto(`chrome-extension://${id}/machine.html`);
    await sites();
    ok((await machine.locator('#every').innerText()).includes('EVERY SITE: ON FROM INSTALL'), 'given back in the browser\'s setting: on again by itself');
    await context.close();
    context = null;

    if (REF === null) {
      // As Luke updates an unpacked copy: the site writes the new files into its folder, then ↻ on the browser's extensions page (that press is
      // what makes it an update: a cold start on new files fires no install event at all, measured).
      console.log('\nU: a profile with 0.9.6, updated to this version by ↻');
      prepare(extension, '44a0618a');
      const was = await launch('profile-u');
      note(`first: ${await worker.evaluate(() => chrome.runtime.getManifest().version)}`);
      await welcomeTab(was).then((first) => first?.close());
      // (0.9.9, R1202-11) Machine tabs the old version piled up, and one ordinary tab, open across the update.
      const pile = /^chrome-extension:\/\/[a-p]+\/(machine|welcome)\.html/;
      for (const part of ['', '#sites', '#youtube', '']) await (await context.newPage()).goto(`chrome-extension://${was}/machine.html${part}`);
      const plainU = await context.newPage();
      await plainU.goto(SHOP);
      note(`before the update: ${context.pages().filter((each) => pile.test(each.url())).length} machine tabs`);
      prepare(extension, null);
      const settings = await context.newPage();
      await settings.goto(`chrome://extensions/?id=${was}`);
      const fresh = context.waitForEvent('serviceworker', { timeout: 20000 });
      await settings.evaluate((extensionId) => chrome.developerPrivate.reload(extensionId, { failQuietly: true }), was);
      worker = await fresh;
      await settings.close();
      const now = new URL(worker.url()).host;
      ok(now === was && (await worker.evaluate(() => chrome.runtime.getManifest().version)) === JSON.parse(fs.readFileSync(path.join(ROOT, 'extension', 'manifest.json'), 'utf8')).version, 'the same extension, now this version, running (still enabled)');
      ok(await worker.evaluate(() => chrome.permissions.contains({ origins: ['https://*/*', 'http://*/*'] })), 'every site held after the update, with no box');
      ok((await welcomeTab(now)) === null, 'no first-run page on an update');
      if (fs.readFileSync(path.join(extension, 'act.js'), 'utf8').includes('export async function oneMachine(')) {
        let left = [];
        for (let i = 0; i < 40; i += 1) {
          left = context.pages().filter((each) => pile.test(each.url()));
          if (left.length <= 1) break;
          await plainU.waitForTimeout(250);
        }
        // Which of them are live pages of the updated extension (what getContexts can see, so what it can close).
        const live = await worker.evaluate(async () => (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).map((each) => each.documentUrl.split('/').pop()));
        note(`after the update: ${left.length} machine tab(s) (${left.map((each) => each.url().split('/').pop())}); live to the extension: ${JSON.stringify(live)}`);
        ok(left.length <= 1, `the update leaves no more than one of the piled-up machine tabs (${left.length})`);
        ok(!plainU.isClosed(), 'and leaves the ordinary tab open');
      }
    }
  } finally {
    await context?.close().catch(() => undefined);
    server.close();
  }
  console.log(`\n${passed} passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
