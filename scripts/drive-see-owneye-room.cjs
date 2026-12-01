/*
 * + ROOM in OWN EYE, end to end (BROWSER HOOKED IN stage 3, SPEC-browser-hooked-in.md; extension 0.9.6): the real site (a mock dev server,
 * reached as https://debaser.site through a pretend address this script answers) and the real extension, unchanged but for one pretend shop
 * let by name (as scripts/drive-see-roomkey.cjs does). Signs in to nothing real.
 *
 *   O1  BROWSER shows the shop in OWN EYE and asks for keys: the extension draws one on each big player;
 *   O2  one real press on a key: the site finds that player among the page's media and sends it to the place the tray remembers (+ QUEUE to
 *       begin with), and the key says so; remembered as PLAY, the same press plays it in the room;
 *   O3  the limit holds in OWN EYE: a second press within a second is held (OWN EYE's press skipping the shared count fails here).
 *
 *   SEEING_DEV_OPEN=1 SEEING_EXIT=fixture:4567 node scripts/dev-mock-live.cjs 3341      (first, in another shell)
 *   node scripts/drive-see-owneye-room.cjs [--dev http://localhost:3341]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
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
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
// localhost, not 127.0.0.1: the dev server refuses its own dev resources to any other origin (allowedDevOrigins).
const DEV = new URL(arg('--dev', 'http://localhost:3341'));
const SITE = 'https://debaser.site';
const SHOP = 'https://www.shoptrial.test/players';
const FILM = 'https://www.youtube.com/embed/aqz-KE-bpKQ';
const NAMED = ['https://shoptrial.test/*', 'https://*.shoptrial.test/*'];
const person = (id, name) => ({ id, displayName: name, email: `${id}@example.com`, createdAt: '2026-11-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true });
const ANN = person('11111111-1111-4111-8111-111111111111', 'SEE ANN');
const PLAYERS = '<title>Players</title><body style="margin:0"><h1>Players</h1>' + `<iframe src="${FILM}" width=640 height=360 style="display:block;border:0"></iframe>` + '<video src="https://www.shoptrial.test/clip.mp4" style="display:block;width:640px;height:360px;background:#000"></video><video src="https://www.shoptrial.test/small.mp4" style="display:block;width:160px;height:90px"></video>';

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-owneye-room-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', 'subjectAltName=DNS:debaser.site,DNS:*.shoptrial.test,DNS:*.youtube.com'], { stdio: 'ignore' });
  // debaser.site is the mock dev server, as if it were the site: the dev server sees its own address, so it serves as it does locally.
  const toDev = (headers) => ({ ...headers, host: DEV.host, ...(headers.origin ? { origin: DEV.origin } : {}), ...(headers.referer ? { referer: headers.referer.replace(SITE, DEV.origin) } : {}) });
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => {
    const host = request.headers.host.split(':')[0];
    if (host === 'debaser.site') {
      const onward = http.request({ host: DEV.hostname, port: DEV.port, method: request.method, path: request.url, headers: toDev(request.headers) }, (back) => {
        answer.writeHead(back.statusCode ?? 502, back.headers);
        back.pipe(answer);
      });
      onward.on('error', () => answer.writeHead(502).end());
      request.pipe(onward);
      return;
    }
    const html = { 'content-type': 'text/html' };
    if (host === 'www.youtube.com') return answer.writeHead(200, html).end('<title>Player</title><p>a pretend player');
    if (host === 'www.shoptrial.test' && request.url === '/players') return answer.writeHead(200, html).end(PLAYERS);
    return answer.writeHead(404).end();
  });
  // The dev server's own live-reload socket, passed through so the page is as it is locally.
  server.on('upgrade', (request, socket, head) => {
    const onward = net.connect(Number(DEV.port), DEV.hostname, () => {
      const lines = Object.entries(toDev(request.headers)).map(([name, value]) => `${name}: ${value}`);
      onward.write(`${request.method} ${request.url} HTTP/1.1\r\n${lines.join('\r\n')}\r\n\r\n`);
      onward.write(head);
      socket.pipe(onward).pipe(socket);
    });
    onward.on('error', () => socket.destroy());
    socket.on('error', () => onward.destroy());
  });
  await new Promise((done) => server.listen(443, '127.0.0.1', done));
  // What the house's eye reaches (SEEING_EXIT=fixture:4567): the same page, a YouTube player and the page's own video.
  const fixture = http.createServer((request, answer) => {
    if (request.url.split('?')[0] === '/players') return answer.writeHead(200, { 'content-type': 'text/html' }).end('<title>Players</title><h1>Players</h1><iframe src="https://www.youtube.com/embed/aqz-KE-bpKQ" width="640" height="360"></iframe><p>Between.</p><video src="/clip.mp4" width="640" height="360" controls></video>');
    return answer.writeHead(404, { 'content-type': 'text/html' }).end('<title>Nothing</title>');
  });
  await new Promise((done) => fixture.listen(4567, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
  // (0.9.7) as a browser that withholds every site (its site access setting), with the leave 0.9.6 shipped: this drive's own subject is unchanged there; every site from install is drive-see-everysite.cjs.
  manifest.host_permissions = [...NAMED, 'https://debaser.site/*'];
  fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
  const context = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
    executablePath: findChrome(),
    headless: false,
    ignoreHTTPSErrors: true,
    viewport: { width: 1600, height: 1000 },
    args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, '--host-resolver-rules=MAP debaser.site 127.0.0.1, MAP *.shoptrial.test 127.0.0.1, MAP *.youtube.com 127.0.0.1', '--disable-features=DisableLoadExtensionCommandLineSwitch', '--ignore-certificate-errors'],
    ignoreDefaultArgs: ['--disable-extensions'],
  });
  try {
    await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => route.abort());
    await context.addInitScript(({ user }) => {
      if (window.top !== window || location.host !== 'debaser.site' || sessionStorage.getItem('see.seeded') !== null) return;
      sessionStorage.setItem('see.seeded', '1');
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
      localStorage.setItem('debaser.lost-account.never.v1', '1');
      localStorage.setItem('debaser.tour.v2', 'skipped');
      localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
      localStorage.setItem('debaser-seeing-new-pages-v1', 'standard');
    }, { user: ANN });
    let [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
    ok(new URL(worker.url()).host === 'apbecjpegfcbbjjhjbcjojpfajjpokgn', 'the real extension, as the site knows it (its own key)');

    const page = await context.newPage();
    page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
    page.on('console', (message) => message.type() === 'error' && console.log(`  ..  console: ${message.text().slice(0, 160)}`));
    page.on('requestfailed', (request) => request.url().startsWith(SITE) && console.log(`  ..  failed: ${request.url().slice(0, 120)} ${request.failure()?.errorText ?? ''}`));
    const box = page.locator('[data-seeing-address]');
    const go = async (address) => {
      await box.fill(address);
      await box.press('Enter');
    };
    const lensList = async () => {
      const list = page.locator('[data-seeing-lens-list]');
      if ((await list.count()) === 0) await page.locator('[data-seeing-lens-key]').click();
      await list.waitFor({ timeout: 5000 });
      return list;
    };
    const pickWay = async (id) => (await lensList()).locator(`[data-seeing-way-key="${id}"]`).click();
    const shop = () => page.frames().find((each) => each.url().startsWith(SHOP));
    const ownKeys = async (want) => {
      for (let i = 0; i < 80; i += 1) {
        const frame = shop();
        if (frame !== undefined && (await frame.locator('debaser-room-key').count().catch(() => 0)) === want) return frame;
        await page.waitForTimeout(250);
      }
      return null;
    };
    /** A key's words once it has answered: not + ROOM, not SENDING... */
    const keyText = async (frame, at) => {
      const words = async () => (await frame.locator('debaser-room-key').nth(at).textContent()) ?? '';
      for (let i = 0; i < 80; i += 1) {
        const text = await words();
        if (text !== '+ ROOM' && text !== 'SENDING...') return text;
        await page.waitForTimeout(250);
      }
      return words();
    };
    const machine = async () => {
      await page.goto(`${SITE}/browser`, { timeout: 120000, waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-seeing-tabs]', { timeout: 90000 }).catch(async (error) => {
        // What the page showed instead, so a stuck rig says why.
        console.log(`  ..  at ${page.url()}: ${((await page.locator('body').innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 400)}`);
        throw error;
      });
      await page.waitForTimeout(1500);
    };
    const inside = async () => {
      await go(SHOP);
      await page.waitForTimeout(1500);
      await pickWay('inside');
      return ownKeys(2);
    };
    const open = async () => {
      await machine();
      return inside();
    };

    console.log('\nO1: the shop in OWN EYE, with keys');
    let frame = await open();
    ok(frame !== null, `OWN EYE shows the shop, and the extension drew a key on each big player (${frame === null ? 'none' : 2})`);
    const titles = await frame.locator('debaser-room-key').evaluateAll((all) => all.map((each) => each.title));
    ok(/queue/i.test(titles[0]), `nothing remembered: a press queues it (${titles[0]})`);

    console.log('\nO2: one real press, and a second within a second');
    const keys = frame.locator('debaser-room-key');
    await keys.first().click();
    await keys.nth(1).click();
    const queued = await keyText(frame, 0);
    ok(/QUEUE ✓|ON YOUR LIST/.test(queued), `the site found that player among the page's media and queued it, and the key says so (${queued})`);
    const held = await keyText(frame, 1);
    ok(held === 'TOO MANY AT ONCE: WAIT A LITTLE.', `the second press, within a second, is held (${held})`);

    // One count with the house's eye in the same tab is not driven here: both eyes call the one shared sendLimited (Temp/check-seeing.cjs
    // "both eyes go through the one shared count"), and in this rig the house's frame drew no page inside it with the extension loaded
    // (2026-12-01; drive-see's roomkeys phase proves the house's keys and limit without it).

    console.log('\nO4: remembered as PLAY');
    await page.waitForTimeout(21000);
    await page.evaluate(() => localStorage.setItem('debaser.seeing.tray-place.v1', 'play'));
    frame = await open();
    ok(frame !== null && /plays/i.test((await frame.locator('debaser-room-key').first().getAttribute('title')) ?? ''), `the keys say a press plays it (${frame === null ? 'no keys' : await frame.locator('debaser-room-key').first().getAttribute('title')})`);
    await frame.locator('debaser-room-key').first().click();
    const played = await keyText(frame, 0);
    ok(/ON IN YOUR ROOM ✓|ASKED FIRST/.test(played), `and the same press plays it in the room (${played})`);
    console.log(`\n${passed} passed`);
  } finally {
    await context.close().catch(() => undefined);
    server.close();
    fixture.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
})().catch((error) => {
  console.error(`\nFAILED: ${error.message}`);
  process.exit(1);
});
