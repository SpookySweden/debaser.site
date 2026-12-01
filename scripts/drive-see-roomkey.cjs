/*
 * + ROOM in OWN EYE (extension 0.9.6; BROWSER HOOKED IN stage 3, SPEC-browser-hooked-in.md; Luke, 2026-11-30: "the media button is basically
 * hidden and obscured ... easily adding to a room or queue"), in a real browser on pretend https sites: the extension as it is, but for
 * debaser.site being a pretend site this script serves (with debaser.site's own leave, as 0.9.6 has it), and the shop already let by name.
 * Signs in to nothing real.
 *
 *   R1  BROWSER asks (`room-keys`): a key on each big player in the one frame OWN EYE shows (a 640x360 YouTube player, a 640x360 video), none
 *       on the small one, none inside the page's body, none on BROWSER's own page;
 *   R2  the page's own script clicking a key (or pressing Enter on it) sends nothing;
 *   R3  a real press sends that player's address to BROWSER's page in that tab, and to no other tab; the page's own click handlers never hear
 *       it; BROWSER's answer (`room-said`) is written on that key;
 *   R4  the frame going to another page: its keys come with it, with no new ask;
 *   R5  `on: false` takes every key away; a never-list page (a sign-in) never gets one; an ordinary tab of the same page never gets one.
 *
 *   node scripts/drive-see-roomkey.cjs
 *   node scripts/drive-see-roomkey.cjs --mutant untrusted  a press made by the page's script counts (must FAIL)
 *   node scripts/drive-see-roomkey.cjs --mutant anyframe   the keys drawn in every frame of the tab, not only OWN EYE's (must FAIL)
 *   node scripts/drive-see-roomkey.cjs --mutant anytab     a press handed to every BROWSER page, not only that tab's (must FAIL)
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
const SANDBOX = /OWN_FRAME_SANDBOX = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '..', 'app/components/seeing/SeeingOwnFrame.tsx'), 'utf8'))[1];
const MUTANT = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;
const FAMILIES = ['shoptrial.test', 'machinesite.test', 'youtube.com'];
const NAMED = ['https://shoptrial.test/*', 'https://*.shoptrial.test/*'];
const FILM = 'https://www.youtube.com/embed/abcdefghijk';
/** A page with two big players and a small one, and click handlers of its own that must never hear a press on a key. */
const PLAYERS = (title) => [
  `<title>${title}</title><body style="margin:0"><h1>${title}</h1>`,
  `<iframe id=film src="${FILM}" width=640 height=360 style="display:block;border:0"></iframe>`,
  '<video id=big src="https://www.shoptrial.test/film.mp4" style="display:block;width:640px;height:360px;background:#000"></video>',
  '<video id=small src="https://www.shoptrial.test/small.mp4" style="display:block;width:160px;height:90px;background:#000"></video>',
  '<script>window.pageClicks = 0; document.addEventListener("click", () => { window.pageClicks += 1; }); document.getElementById("big").addEventListener("click", () => { window.pageClicks += 1; });</script>',
].join('');
const LOOK = { see: 'room-keys', on: true, place: 'queue', ink: '#112233', paper: '#ffeedd' };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-roomkey-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', `subjectAltName=${FAMILIES.map((each) => `DNS:*.${each}`).join(',')},DNS:accounts.google.com`], { stdio: 'ignore' });
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => {
    const host = request.headers.host.split(':')[0];
    const html = { 'content-type': 'text/html' };
    // BROWSER's own page has a big player of its own: no key may ever go there.
    if (host === 'www.machinesite.test') return answer.writeHead(200, html).end('<title>BROWSER</title><p>the pretend BROWSER page</p><video id=house src="https://www.machinesite.test/house.mp4" style="display:block;width:640px;height:360px"></video>');
    if (host === 'www.youtube.com') return answer.writeHead(200, html).end('<title>Player</title><p>a pretend player');
    // A sign-in page that lets itself be framed, with a big player on it: never a key.
    if (host === 'accounts.google.com') return answer.writeHead(200, html).end(PLAYERS('Sign in'));
    if (request.url.endsWith('.mp4')) return answer.writeHead(404).end();
    if (request.url === '/players' || request.url === '/players2') return answer.writeHead(200, html).end(PLAYERS('Players ' + request.url));
    return answer.writeHead(404).end();
  });
  await new Promise((done) => server.listen(443, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
  // The shop added by name, and debaser.site's own leave (0.9.6) as the pretend debaser.site.
  // (0.9.7) as a browser that withholds every site (its site access setting), with the leave 0.9.6 shipped: this drive's own subject is unchanged there; every site from install is drive-see-everysite.cjs.
  manifest.host_permissions = [...NAMED, 'https://www.machinesite.test/*'];
  manifest.externally_connectable.matches = ['https://www.machinesite.test/*'];
  fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
  for (const file of ['sites.js', 'frame.js', 'act.js', 'worker.js', 'signin.js', 'roomkey.js']) {
    let text = fs.readFileSync(path.join(extension, file), 'utf8').replace(/\r\n/g, '\n').replaceAll('https://debaser.site', 'https://www.machinesite.test');
    const mutate = (from, to) => {
      assert.ok(text.includes(from), `the mutant finds what it changes: ${from}`);
      text = text.replace(from, to);
    };
    if (file === 'roomkey.js' && MUTANT === 'anyframe') mutate('  if (location.host !== host) return false;\n  const NAME', '  const NAME');
    if (file === 'roomkey.js' && MUTANT === 'untrusted') mutate("if (!event.isTrusted || (event.type === 'keydown'", "if ((event.type === 'keydown'");
    if (file === 'worker.js' && MUTANT === 'anyframe') mutate('if (frame !== null) await chrome.scripting.executeScript({ target: frame.target, func: roomKeysPage, args: [look, frame.host] });', 'await chrome.scripting.executeScript({ target: { tabId: tab, allFrames: true }, func: roomKeysPage, args: [look, frame?.host] });');
    if (file === 'worker.js' && MUTANT === 'anytab') mutate("for (const [port, held] of browsers) if (held === tab) port.postMessage({ see: 'room-key'", "for (const [port] of browsers) port.postMessage({ see: 'room-key'");
    fs.writeFileSync(path.join(extension, file), text);
  }
  const context = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
    executablePath: findChrome(),
    headless: false,
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 1000 },
    args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, `--host-resolver-rules=${[...FAMILIES.map((each) => `MAP *.${each} 127.0.0.1`), 'MAP accounts.google.com 127.0.0.1'].join(', ')}`, '--disable-features=DisableLoadExtensionCommandLineSwitch', '--ignore-certificate-errors'],
    ignoreDefaultArgs: ['--disable-extensions'],
  });
  try {
    let [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
    const id = new URL(worker.url()).host;

    /** A BROWSER page in a tab of its own, held open to the extension as SeeingMachine does, with OWN EYE's frame. */
    const browserTab = async (name) => {
      const page = await context.newPage();
      page.on('pageerror', (error) => console.log(`  ..  ${name} page error:`, error.message.slice(0, 160)));
      await page.goto('https://www.machinesite.test/browser');
      const told = [];
      await page.exposeFunction('heard', (message) => told.push(message));
      await page.evaluate((extensionId) => {
        window.held = chrome.runtime.connect(extensionId, { name: 'browser' });
        window.held.onMessage.addListener((message) => window.heard(message));
      }, id);
      await page.waitForTimeout(800);
      const frameOf = (src) =>
        page.evaluate(
          ([where, sandbox]) =>
            new Promise((done) => {
              if (!window.answering) {
                window.answering = true;
                addEventListener('message', (event) => {
                  const own = document.querySelector('iframe[data-own]')?.contentWindow;
                  if (own && event.source === own && event.data?.see === 'own-eye?') own.postMessage({ see: 'own-eye' }, '*');
                });
              }
              document.querySelector('iframe[data-own]')?.remove();
              const frame = document.createElement('iframe');
              frame.setAttribute('data-own', '');
              frame.setAttribute('sandbox', sandbox);
              frame.style.cssText = 'width:900px;height:900px;border:0;display:block';
              frame.src = where;
              frame.onload = () => setTimeout(done, 600);
              document.body.append(frame);
            }),
          [src, SANDBOX],
        );
      const inner = () => page.frames().find((each) => each.parentFrame() === page.mainFrame());
      const post = async (message) => {
        await page.evaluate((said) => window.held.postMessage(said), message);
        await page.waitForTimeout(900);
      };
      const keys = (frame) => frame.evaluate(() => [...document.querySelectorAll('debaser-room-key')].map((key) => ({ text: key.textContent, inBody: document.body.contains(key), title: key.title, box: key.getBoundingClientRect().toJSON() })));
      return { page, told, frameOf, inner, post, keys, presses: () => told.filter((each) => each.see === 'room-key') };
    };

    const one = await browserTab('one');
    const two = await browserTab('two');
    await two.frameOf('https://www.shoptrial.test/players');
    await two.post(LOOK);

    console.log('\nR1: keys on the big players in OWN EYE\'s frame alone');
    await one.frameOf('https://www.shoptrial.test/players');
    ok(one.told.some((each) => each.see === 'at' && each.href === 'https://www.shoptrial.test/players'), 'the shop is shown in OWN EYE, and told');
    ok((await one.keys(one.inner())).length === 0, 'no key until BROWSER asks');
    await one.post(LOOK);
    let drawn = await one.keys(one.inner());
    ok(drawn.length === 2, `asked: two keys, one per big player, none on the small one (${drawn.length})`);
    ok(drawn.every((key) => key.text === '+ ROOM' && !key.inBody), "each says + ROOM, outside the page's body");
    ok(drawn[0].title === 'A press adds this to the queue, after what is waiting: the MEDIA tray says which, and changes it.', `with the site's own words (${drawn[0].title})`);
    ok(drawn[0].box.right <= 640 && drawn[0].box.right > 560 && drawn[0].box.top >= 6 && drawn[0].box.top < 120, `on the player's top right corner (${JSON.stringify(drawn[0].box)})`);
    ok((await one.keys(one.page.mainFrame())).length === 0, "none on BROWSER's own page, which has a big player of its own");

    console.log('\nR2: the page\'s own script pressing a key sends nothing');
    const before = one.presses().length;
    await one.inner().evaluate(() => {
      const key = document.querySelector('debaser-room-key');
      key.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      key.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    });
    await one.page.waitForTimeout(1000);
    ok(one.presses().length === before, `a click and an Enter made by the page's script: nothing reaches BROWSER (${JSON.stringify(one.presses())})`);

    console.log('\nR3: a real press');
    await one.inner().locator('debaser-room-key').first().click();
    await one.page.waitForTimeout(1000);
    const pressed = one.presses();
    ok(pressed.length === 1 && pressed[0].address === FILM && pressed[0].href === 'https://www.shoptrial.test/players' && Object.keys(pressed[0]).sort().join() === 'address,href,see', `that player's address, to BROWSER's page in that tab, and nothing else (${JSON.stringify(pressed)})`);
    ok(two.presses().length === 0, `and to no other tab's BROWSER page (${JSON.stringify(two.presses())})`);
    ok((await one.inner().evaluate(() => window.pageClicks)) === 0, "the page's own click handlers never heard it");
    ok((await one.keys(one.inner()))[0].text === 'SENDING...', 'the key says SENDING...');
    await one.post({ see: 'room-said', address: FILM, words: 'IN YOUR QUEUE ✓', fault: false });
    drawn = await one.keys(one.inner());
    ok(drawn[0].text === 'IN YOUR QUEUE ✓' && drawn[1].text === '+ ROOM', `BROWSER's answer written on that key alone (${drawn.map((key) => key.text).join(' | ')})`);
    await one.inner().locator('debaser-room-key').nth(1).press('Enter');
    await one.page.waitForTimeout(1000);
    ok(one.presses().length === 2 && one.presses()[1].address === 'https://www.shoptrial.test/film.mp4', `Enter on the second key: the video's own address (${JSON.stringify(one.presses()[1] ?? null)})`);

    console.log('\nR4: the frame goes to another page');
    await one.inner().evaluate(() => {
      location.href = '/players2';
    });
    await one.page.waitForTimeout(2500);
    ok(one.told.some((each) => each.see === 'at' && each.href === 'https://www.shoptrial.test/players2'), 'it got there, and told');
    drawn = await one.keys(one.inner());
    ok(drawn.length === 2 && drawn.every((key) => key.text === '+ ROOM'), `its keys came with it, with no new ask (${drawn.length})`);

    console.log('\nR5: taken away, and never where they must not be');
    await one.post({ see: 'room-keys', on: false });
    ok((await one.keys(one.inner())).length === 0, 'on: false takes every key away');
    await one.post(LOOK);
    // The frame takes itself to a sign-in page that lets itself be framed: the same frame, now on the never-list.
    await one.inner().evaluate(() => {
      location.href = 'https://accounts.google.com/open';
    });
    await one.page.waitForTimeout(2000);
    await one.post(LOOK);
    ok((await one.keys(one.inner())).length === 0, 'a sign-in page (never-list) shown in the frame gets no key');
    const plain = await context.newPage();
    await plain.goto('https://www.shoptrial.test/players');
    await plain.waitForTimeout(800);
    await one.post(LOOK);
    ok((await plain.locator('debaser-room-key').count()) === 0, 'an ordinary tab of the same page gets no key');
    ok((await one.keys(one.page.mainFrame())).length === 0 && (await two.keys(two.page.mainFrame())).length === 0, "and BROWSER's own pages never one");
    console.log(`\n${passed} passed${MUTANT ? ` (mutant ${MUTANT}: it should have failed)` : ''}`);
    if (MUTANT) process.exitCode = 3;
  } finally {
    await context.close().catch(() => undefined);
    server.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
})().catch((error) => {
  console.error(`\nFAILED: ${error.message}`);
  process.exit(1);
});
