/*
 * THE DISC (docs/disc.md), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-disc.cjs --part <deck|places|sideb|ways|feel|sizes> [--theme dark|default]
 * Each part is its own run, so that they can go side by side. Pictures: Temp/shots/disc/.
 *
 *   deck    the whole record: every place turned to and looked at, by swipes of a real touch
 *   places  every place of side A opened, every part turned to, looked at; no page errors, no sideways scroll
 *   sideb   the record turned over; every place of side B opened
 *   ways    the ways in and out: pull up, pull back, tap, the phone's back, a shared address, links inside, music playing on
 *   feel    the disc under the finger, frame by frame, with the processor slowed four times
 *   film    one walk through it, as a film (the finger is drawn for the film only)
 *   sizes   360, 390, 412, 430 wide and held sideways; keys 44 px; reduced motion; keyboard
 */
const { chromium } = require('playwright-core');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-disc: local servers only');
  process.exit(2);
}
const PART = opt('--part', 'deck');
const THEME = opt('--theme', 'dark');
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'disc');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const SIDE_A = ['media', 'room', 'music', 'forum', 'messages', 'alerts', 'search', 'profile'];
const SIDE_B = ['comic', 'lore', 'docs', 'files', 'discover', 'projects', 'arcade', 'books'];

const results = [];
const ok = (name, pass, detail = '') => {
  results.push(pass);
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  -- ${detail}`}`);
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(ask, ms = 20000) {
  const from = Date.now();
  for (;;) {
    const said = await ask().catch(() => null);
    if (said || Date.now() - from > ms) return said;
    await sleep(60);
  }
}

// -------------------------------------------------------------------------------------------------- what is on the site
const now = new Date().toISOString();
const person = (id, name) => ({ id, email: `${id}@example.test`, displayName: name, createdAt: now, salt: 'drive', secretHash: 'drive' });
const ME = 'drive-c';
const SEED = {
  'debaser.auth.mock.v1': { users: [person('drive-b', 'DRIVE B'), person(ME, 'DRIVE C')], sessionUserId: ME, bannedIds: [] },
  'debaser.tour.v2': 'skipped',
  'debaser.disc.turned.v1': '1',
  'debaser.lost-account.never.v1': '1',
  'debaser.site.theme.v3': THEME,
  'debaser.forum.ugc.v2': {
    version: 2,
    pins: [],
    threads: ['What the lighthouse keeper saw on the night the trams stopped', 'A HARBOUR AT NIGHT', ...Array.from({ length: 10 }, (_, i) => `PHONE POST ${i + 3}`)].map((title, i) => ({ id: `disc-post-${i + 1}`, title, body: `The words of post ${i + 1}, long enough to be read as a post and not as a label.`, author: { id: 'drive-b', displayName: 'DRIVE B' }, createdAt: new Date(Date.now() - (i + 1) * 3600000).toISOString(), anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' }, tags: [], comments: [], origin: 'user' })),
  },
  'debaser.comms.mock.v2': {
    version: 2,
    threads: [{ id: `dm:drive-b|${ME}`, kind: 'dm', participants: ['drive-b', ME], name: '', ownerId: null, readAt: {}, createdAt: now, updatedAt: now, messages: [1, 2].map((n) => ({ id: `m-${n}`, threadId: `dm:drive-b|${ME}`, authorId: 'drive-b', authorName: 'DRIVE B', body: n === 2 ? 'Are you coming to the room tonight? We start the film at nine.' : 'Hello!', createdAt: new Date(Date.now() - (3 - n) * 60000).toISOString() })) }],
  },
  'debaser.notifications.mock.v1': {
    version: 1,
    items: [1, 2].map((n) => ({ userId: ME, actorId: 'drive-b', actorName: 'DRIVE B', gameId: null, inviteId: null, recommendationId: null, href: null, roomId: null, readAt: null, id: `n-${n}`, kind: 'reply', threadId: `disc-post-${n}`, threadTitle: 'A HARBOUR AT NIGHT', body: 'I walked there yesterday, you can still see the rails.', createdAt: new Date(Date.now() - n * 60000).toISOString() })),
  },
  'debaser.profile.mock.v1': {
    version: 1,
    profiles: Object.fromEntries([['drive-b', 'DRIVE B'], [ME, 'DRIVE C'], ['debaser-site', 'DEBASER']].map(([userId, displayName]) => [userId, { userId, displayName, bio: 'A line about me.', tags: [], comments: [], updatedAt: now, privacySeen: true }])),
  },
};
function wav(seconds) {
  const data = 8000 * seconds * 2;
  const out = Buffer.alloc(44 + data);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + data, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(8000, 24);
  out.writeUInt32LE(16000, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(data, 40);
  return out;
}
const WAV = wav(120);
const SONGS = [1, 2, 3].map((n) => ({
  id: `drive-song-${n}`, kind: 'audio', bucket: 'media', path: `drive/song-${n}.wav`, src: `/drive-audio/song-${n}.wav`, sha256: `drive-sha-${n}`, bytes: WAV.length, mime: 'audio/wav', length: '2:00',
  title: `DRIVE SONG ${n}`, credit: 'THE DRIVE', tags: [], folderPath: null, source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: `2026-12-01T00:0${n}:00.000Z`,
}));

// -------------------------------------------------------------------------------------------------- one phone
const errors = [];
async function phone(browser, { width = 390, height = 844, signedIn = true, still = false, dpr = 2 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, userAgent: PHONE_UA, isMobile: true, hasTouch: true, reducedMotion: still ? 'reduce' : 'no-preference', extraHTTPHeaders: { 'sec-ch-ua-mobile': '?1' } });
  await context.addInitScript(
    ([seed, songs, me]) => {
      if (window.location.protocol !== 'http:' || window.localStorage.getItem('debaser.tour.v2') !== null) return;
      for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      window.localStorage.setItem('debaser.media.items.v1', JSON.stringify(songs));
      if (!me) window.localStorage.removeItem('debaser.auth.mock.v1');
    },
    [SEED, SONGS, signedIn],
  );
  await context.addInitScript(() => {
    window.__sounds = [];
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function (...given) {
      if (!window.__sounds.includes(this)) window.__sounds.push(this);
      return play.apply(this, given);
    };
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal { display: none !important; }';
      document.head.appendChild(style);
    });
  });
  await context.route('**/drive-audio/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: WAV }));
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => {
    const line = String(error.stack ?? error.message).split('\n').slice(0, 2).join(' ');
    errors.push(line);
    console.log(`PAGE ERROR  ${line}`);
  });
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  /** A finger from one place to another, `ms` long, lifted on the way (a flick) or after a rest. */
  const swipe = async (from, to, ms = 120, rest = 0) => {
    await touch('touchStart', ...from);
    const steps = Math.max(3, Math.round(ms / 16));
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      await touch('touchMove', from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
      await sleep(ms / steps);
    }
    if (rest > 0) await sleep(rest);
    await touch('touchEnd');
  };
  const say = {
    near: () => page.getAttribute('[data-disc]', 'data-near'),
    title: () => page.evaluate(() => document.querySelector('.disc-name[aria-current]')?.textContent ?? ''),
    part: () => page.evaluate(() => document.querySelector('.disc-part[aria-current]')?.textContent ?? ''),
    address: () => page.evaluate(() => location.pathname + location.search),
    atRest: () => until(() => page.evaluate(() => { const at = [...document.querySelectorAll('.disc-name, .disc-dome')].map((n) => n.style.transform).join(); return new Promise((done) => setTimeout(() => done([...document.querySelectorAll('.disc-name, .disc-dome')].map((n) => n.style.transform).join() === at), 120)); }), 6000),
  };
  const go = async (address) => {
    await page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-disc][data-ready]', { timeout: 90000 });
    await sleep(500);
  };
  return { context, page, cdp, touch, swipe, say, go };
}
const sheet = [];
async function look(page, name) {
  const file = join(SHOTS, `${PART}-${THEME}-${name}.png`);
  await page.screenshot({ path: file });
  sheet.push({ name, file });
}
/** All the pictures of a run beside each other, to be looked at in one go. */
async function sheetOf(browser) {
  if (sheet.length === 0) return;
  for (let from = 0; from < sheet.length; from += 8) {
    const some = sheet.slice(from, from + 8);
    const page = await browser.newPage({ viewport: { width: 1640, height: 900 } });
    await page.setContent(`<body style="margin:0;background:#777;font:16px sans-serif;display:grid;grid-template-columns:repeat(${Math.min(8, some.length)},1fr);gap:6px;padding:6px">${some.map((each) => `<div>${each.name}<img style="width:100%;display:block" src="data:image/png;base64,${readFileSync(each.file).toString('base64')}"></div>`).join('')}</body>`);
    await page.screenshot({ path: join(SHOTS, `SHEET-${PART}-${THEME}-${from / 8 + 1}.png`), fullPage: true });
    await page.close();
  }
}
const sideways = (page) => page.evaluate(() => Math.max(document.scrollingElement.scrollWidth - window.innerWidth, ...[...document.querySelectorAll('.disc-page[data-up]')].map((each) => each.scrollWidth - each.clientWidth)));

// -------------------------------------------------------------------------------------------------- the parts
const PARTS = {
  async deck(browser) {
    const { page, swipe, say, go } = await phone(browser);
    await go('/m/disc');
    ok('the record stands whole at its own address', (await say.near()) === 'deck' && (await say.title()) === 'MEDIA', await say.title());
    await look(page, '0-media');
    for (let i = 1; i < SIDE_A.length; i += 1) {
      const before = await say.title();
      await swipe([250, 480], [110, 455], 200);
      await say.atRest();
      await sleep(350);
      const title = await say.title();
      ok(`a swipe along the rim turns ${before} on`, title !== before && (await say.near()) === 'deck', title);
      await look(page, `${i}-${title.toLowerCase()}`);
    }
  },

  async places(browser, places = SIDE_A, side = 'A') {
    const { page, say, go } = await phone(browser);
    for (const key of places) {
      await go('/m/disc');
      if (side === 'B') {
        await page.click('[data-disc-flip]');
        await until(async () => (await say.title()) !== 'MEDIA');
        await sleep(700);
      }
      const link = page.locator('.disc-name', { hasText: new RegExp(`^${key}$`, 'i') });
      await link.evaluate((node) => node.click());
      const open = await until(async () => (await say.near()) === 'open');
      await sleep(1800);
      await say.atRest();
      const parts = await page.locator('.disc-part').allTextContents();
      ok(`${key} opens`, open === true && (await say.title()).toLowerCase() === key, `${await say.address()} [${parts.join(' ')}]`);
      await look(page, key);
      if (side === 'B') continue;
      for (let i = 1; i < parts.length; i += 1) {
        await page.locator('.disc-part').nth(i).evaluate((node) => node.click());
        await until(async () => (await say.part()) === parts[i]);
        await say.atRest();
        await sleep(1300);
        ok(`${key} turns to ${parts[i]}`, (await say.part()) === parts[i], await say.address());
        await look(page, `${key}-${i}`);
      }
      const wide = await sideways(page);
      ok(`${key}: nothing scrolls sideways`, wide <= 1, `${wide}px`);
    }
  },

  sideb(browser) {
    return PARTS.places(browser, SIDE_B, 'B');
  },

  async ways(browser) {
    const { page, swipe, say, go } = await phone(browser);
    await go('/m/disc');
    await swipe([195, 440], [195, 150], 220);
    ok('a pull up at the top of the record opens it', (await until(async () => (await say.near()) === 'open')) === true && (await say.address()) === '/m/disc/media', await say.address());
    await sleep(900);
    await look(page, 'pulled-open');
    await swipe([120, 30], [120, 260], 220);
    ok("a pull down on the place's head brings the whole record back", (await until(async () => (await say.near()) === 'deck')) === true && (await say.address()) === '/m/disc', await say.address());
    await page.tap('[data-disc-hub]');
    await until(async () => (await say.near()) === 'open');
    await sleep(500);
    await page.locator('.disc-part').nth(1).tap();
    await until(async () => (await say.address()) !== '/m/disc/media');
    await say.atRest();
    ok('a word in the head turns to its part', /type=video/.test(await say.address()), await say.address());
    await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
    ok('HOME brings the whole record', (await until(async () => (await say.near()) === 'deck', 4000)) === true, await say.address());
    await page.goForward();
    await until(async () => (await say.near()) === 'open');
    await say.atRest();
    await page.goBack();
    ok("the phone's back leads to the whole record", (await until(async () => (await say.near()) === 'deck')) === true && (await say.address()) === '/m/disc', await say.address());
    await page.goForward();
    ok('and forward opens the same page again', (await until(async () => (await say.near()) === 'open')) === true && /type=video/.test(await say.address()), await say.address());

    // Scrolling a page never turns or closes anything.
    await swipe([200, 600], [200, 200], 200);
    await sleep(700);
    ok('scrolling a page turns nothing', (await say.near()) === 'open' && /type=video/.test(await say.address()));

    // A song plays on through everything.
    await go('/m/disc/music?tab=files');
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    const sounding = () => page.evaluate(() => (window.__sounds ?? []).some((each) => !each.paused));
    ok('a song of FILES plays', (await until(sounding)) === true);
    await page.evaluate(() => { window.__mark = 'kept'; });
    await page.locator('.disc-part').first().evaluate((node) => node.click());
    await page.waitForSelector('[data-now-playing="playing"]');
    await sleep(1500);
    await look(page, 'playing');
    const clock = () => page.textContent('[data-now-clock]');
    const before = await clock();
    const box = await page.locator('[data-disc-plate]').boundingBox();
    const mid = [box.x + box.width / 2, box.y + box.height / 2];
    for (let turn = 0; turn < 2; turn += 1) await swipe([mid[0] - 100, mid[1]], [mid[0], mid[1] - 100], 200, 120);
    await sleep(400);
    ok('turning the record by hand goes on in the song', Number(/(\d+):(\d+)/.exec(await clock())[2]) >= Number(/(\d+):(\d+)/.exec(before)[2]) + 5, `${before} then ${await clock()}`);
    await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
    await until(async () => (await say.near()) === 'deck');
    await sleep(900);
    await look(page, 'deck-with-song');
    for (const key of ['forum', 'room']) {
      await page.locator('.disc-name', { hasText: new RegExp(`^${key}$`, 'i') }).evaluate((node) => node.click());
      await until(async () => (await say.near()) === 'open');
      await sleep(900);
      await page.goBack();
      await until(async () => (await say.near()) === 'deck');
    }
    ok('the song plays on through other places, with no page load', (await sounding()) && (await page.evaluate(() => window.__mark)) === 'kept');

    // A link inside a screen stays on the record.
    await go('/m/disc/forum');
    const name = page.locator('.fp-post .fp-name').first();
    await name.waitFor({ timeout: 20000 });
    await name.click();
    ok('the person who wrote a post opens on the record', (await until(async () => /^\/m\/disc\/profile\//.test(await say.address()))) === true, await say.address());
    await sleep(1200);
    await look(page, 'writer');
    await page.tap('[data-disc-back]');
    ok('BACK leads to the board again', (await until(async () => (await say.address()) === '/m/disc/forum')) === true, await say.address());
    await page.context().addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]);
    const other = await page.context().newPage();
    await other.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
    ok('the older layout (OLDER PHONE VIEW) is as it was', (await until(() => other.evaluate(() => document.querySelector('.phone-thumb-bar') !== null && document.querySelector('[data-disc]') === null))) === true);
    await look(other, 'm-unchanged');
  },

  async feel(browser) {
    const { page, cdp, touch, say, go } = await phone(browser);
    await go('/m/disc');
    await sleep(2500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => {
      const names = [...document.querySelectorAll('.disc-name')];
      const angleOf = (i) => Number(/rotate\((-?[\d.]+)rad/.exec(names[i].style.transform)?.[1] ?? 'NaN');
      const root = document.querySelector('[data-disc]');
      const read = getComputedStyle(root);
      window.__centre = [parseFloat(read.getPropertyValue('--disc-hub-x')), parseFloat(read.getPropertyValue('--disc-hub-y'))];
      window.__frames = [];
      window.__finger = null;
      root.addEventListener('pointermove', (event) => { window.__finger = { x: event.clientX, y: event.clientY, at: performance.now() }; }, true);
      let last = 0;
      const step = (at) => {
        // The finger as it was when this frame began, and the angle the frame ends with: what is about to be seen.
        const finger = window.__finger;
        const after = new MessageChannel();
        after.port1.onmessage = () => window.__frames.push({ gap, angle: angleOf(0), finger });
        const gap = last === 0 ? 0 : at - last;
        last = at;
        after.port2.postMessage(0);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const centre = await page.evaluate(() => window.__centre);
    const radius = 225;
    const at = (degrees) => [centre[0] + radius * Math.sin((degrees * Math.PI) / 180), centre[1] - radius * Math.cos((degrees * Math.PI) / 180)];
    await touch('touchStart', ...at(35));
    for (let i = 0; i <= 90; i += 1) {
      await touch('touchMove', ...at(35 - 35 * Math.sin((i / 90) * Math.PI * 2)));
      await sleep(8);
    }
    await touch('touchEnd');
    await sleep(900);
    const held = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
    // The finger's own angle against the record's, in every frame it was held: they may differ by the one constant grip.
    const pairs = held.filter((f) => f.finger !== null && Number.isFinite(f.angle)).map((f) => ({ ...f, want: Math.atan2(f.finger.y - centre[1], f.finger.x - centre[0]) }));
    const grip = -Math.atan2(at(35)[1] - centre[1], at(35)[0] - centre[0]); // the record stood at 0 when the finger came down
    const off = pairs.filter((p) => p.finger.at > pairs[0].finger.at + 200).slice(0, Math.max(5, pairs.length - 70)).map((p) => Math.abs(p.angle - p.want - grip) * radius).sort((a, b) => a - b);
    const gaps = (frames) => {
      const all = frames.map((f) => f.gap).filter((gap) => gap > 0).sort((a, b) => a - b);
      const mean = all.reduce((sum, gap) => sum + gap, 0) / Math.max(1, all.length);
      return { frames: all.length, fps: Math.round(1000 / mean), p95: Math.round(all[Math.floor(all.length * 0.95)] ?? 0), worst: Math.round(all[all.length - 1] ?? 0) };
    };
    console.log('HELD', JSON.stringify(gaps(held)), 'off the finger by', JSON.stringify({ median: +(off[Math.floor(off.length / 2)] ?? 0).toFixed(1), most: +(off[off.length - 1] ?? 0).toFixed(1) }), 'px at the rim');
    ok('the record stays under the finger', off.length > 10 && off[Math.floor(off.length * 0.95)] < 3, `${off[Math.floor(off.length * 0.95)]?.toFixed(2)} px at 95 of 100 frames`);
    for (let turn = 0; turn < 4; turn += 1) {
      await touch('touchStart', ...at(25));
      for (let i = 1; i <= 8; i += 1) { await touch('touchMove', ...at(25 - i * 7)); await sleep(12); }
      await touch('touchEnd');
      await sleep(900);
    }
    const free = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
    console.log('FLICKS', JSON.stringify(gaps(free)));
    ok('60 pictures a second while it is turned, four times slowed', gaps(held).fps >= 56 && gaps(free).fps >= 56, `held ${gaps(held).fps}, flicked ${gaps(free).fps}`);
    await page.locator('[data-disc-hub]').evaluate((node) => node.click());
    await sleep(900);
    const zoom = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
    console.log('OPENING', JSON.stringify(gaps(zoom)), await say.address());
  },

  async film(browser) {
    const { page, cdp, touch, swipe, say, go } = await phone(browser, { width: 390, height: 844, dpr: 1 });
    await go('/m/disc/media');
    await sleep(6000);
    await go('/m/disc/music?tab=files');
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    await sleep(600);
    await page.evaluate(() => {
      const dot = document.createElement('div');
      dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;z-index:9999;pointer-events:none;opacity:0';
      document.body.appendChild(dot);
      const put = (event) => { dot.style.opacity = '1'; dot.style.transform = `translate(${event.clientX}px,${event.clientY}px)`; };
      addEventListener('pointerdown', put, true);
      addEventListener('pointermove', put, true);
      for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => setTimeout(() => { dot.style.opacity = '0'; }, 120), true);
    });
    await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
    await until(async () => (await say.near()) === 'deck');
    await sleep(800);
    const frames = [];
    cdp.on('Page.screencastFrame', (shot) => {
      frames.push({ at: shot.metadata.timestamp, data: shot.data });
      cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 585, maxHeight: 1266, everyNthFrame: 1 });
    const tap = async (x, y) => { await touch('touchStart', x, y); await sleep(70); await touch('touchEnd'); };
    const open = () => until(async () => (await say.near()) === 'open');
    const deck = () => until(async () => (await say.near()) === 'deck');
    await sleep(1400);
    // Held: it goes where the finger goes, and back.
    await touch('touchStart', 300, 470);
    for (let i = 0; i <= 90; i += 1) { await touch('touchMove', 300 - 105 * (1 - Math.cos((i / 90) * Math.PI * 2)), 470 - 32 * Math.sin((i / 90) * Math.PI) ** 2); await sleep(14); }
    await touch('touchEnd');
    await sleep(700);
    // Thrown.
    for (const ms of [170, 170, 90]) { await swipe([290, 470], [120, 452], ms); await sleep(1300); }
    for (let i = 0; i < 8 && (await say.title()) !== 'MUSIC'; i += 1) { await swipe([150, 455], [245, 455], 190); await sleep(900); }
    // Pulled up: into the record.
    await swipe([195, 440], [195, 170], 420);
    await open();
    await sleep(1100);
    if (!/music$/.test(await say.address())) { await page.locator('.disc-part').first().evaluate((node) => node.click()); await sleep(1400); }
    const box = await page.locator('[data-disc-plate]').boundingBox();
    const mid = [box.x + box.width / 2, box.y + box.height / 2];
    await touch('touchStart', mid[0] + 105, mid[1]);
    for (let i = 0; i <= 80; i += 1) { const a = (i / 80) * Math.PI * 2.2; await touch('touchMove', mid[0] + 105 * Math.cos(a), mid[1] + 105 * Math.sin(a)); await sleep(14); }
    await touch('touchEnd');
    await sleep(900);
    await page.locator('.disc-part').nth(1).tap();
    await sleep(1500);
    await swipe([120, 30], [120, 330], 420);
    await deck();
    await sleep(1200);
    await swipe([260, 455], [150, 455], 190);
    await sleep(1000);
    if ((await say.title()) === 'FORUM') {
      await tap(195, 650);
      await open();
      await sleep(1000);
      await swipe([200, 600], [200, 330], 260);
      await sleep(700);
      await swipe([200, 330], [200, 640], 260);
      await sleep(600);
      await tap(150, 222);
      await sleep(1700);
      await page.tap('[data-disc-back]');
      await sleep(1200);
      await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
      await deck();
      await sleep(900);
    }
    await page.tap('[data-disc-flip]');
    await sleep(1800);
    await swipe([270, 460], [130, 452], 120);
    await sleep(2200);
    await cdp.send('Page.stopScreencast');
    const seconds = frames[frames.length - 1].at - frames[0].at;
    console.log(`FILM ${frames.length} pictures in ${seconds.toFixed(1)} s`);
    // The browser itself makes the film: the pictures are drawn again at their own times and recorded.
    const maker = await browser.newPage();
    await maker.route('http://film.test/**', (route) => {
      const name = route.request().url().split('/').pop();
      if (name === 'page') return route.fulfill({ status: 200, contentType: 'text/html', body: '<canvas></canvas>' });
      return route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from(frames[Number(name)].data, 'base64') });
    });
    await maker.goto('http://film.test/page');
    const made = await maker.evaluate(async (times) => {
      const canvas = document.querySelector('canvas');
      const picture = async (i) => createImageBitmap(await (await fetch(`/${i}`)).blob());
      const ahead = new Map();
      for (let i = 0; i < 40 && i < times.length; i += 1) ahead.set(i, picture(i));
      const firstOne = await ahead.get(0);
      canvas.width = firstOne.width - (firstOne.width % 2);
      canvas.height = firstOne.height - (firstOne.height % 2);
      const draw = canvas.getContext('2d');
      draw.drawImage(firstOne, 0, 0);
      const type = ['video/mp4;codecs=avc1.64002A', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
      const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 3600000 });
      const parts = [];
      recorder.ondataavailable = (event) => parts.push(event.data);
      const over = new Promise((done) => { recorder.onstop = done; });
      recorder.start(1000);
      const from = performance.now();
      for (let i = 0; i < times.length; i += 1) {
        if (i + 40 < times.length) ahead.set(i + 40, picture(i + 40));
        const shot = await ahead.get(i);
        ahead.delete(i);
        const wait = times[i] * 1000 - (performance.now() - from);
        if (wait > 2) await new Promise((done) => setTimeout(done, wait));
        draw.drawImage(shot, 0, 0);
        shot.close();
      }
      await new Promise((done) => setTimeout(done, 400));
      recorder.stop();
      await over;
      const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
      let text = '';
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { type, data: btoa(text) };
    }, frames.map((frame) => frame.at - frames[0].at));
    const film = join(SHOTS, `the-disc-${THEME}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
    writeFileSync(film, Buffer.from(made.data, 'base64'));
    ok('a film of it', frames.length > 200 && made.data.length > 100000, `${film} ${Math.round(made.data.length * 0.75 / 1e6)} MB ${made.type}`);
  },

  async sizes(browser) {
    for (const [width, height] of [[360, 640], [390, 844], [412, 915], [430, 932], [844, 390]]) {
      const { page, context, say, go } = await phone(browser, { width, height });
      await go('/m/disc');
      await look(page, `${width}-deck`);
      const wide = await sideways(page);
      const seen = await page.evaluate(() => [...document.querySelectorAll('.disc-key, .disc-name[aria-current], .disc-face-first')].filter((n) => getComputedStyle(n).visibility !== 'hidden').map((n) => { const r = n.getBoundingClientRect(); return { words: n.textContent, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) }; }));
      const cut = seen.filter((n) => n.left < -1 || n.right > width + 1 || n.top < -1 || n.bottom > height + 1);
      ok(`${width}x${height}: the record fits`, wide <= 1 && cut.length === 0, JSON.stringify(cut));
      await page.locator('[data-disc-hub]').evaluate((node) => node.click());
      await until(async () => (await say.near()) === 'open');
      await sleep(1200);
      await look(page, `${width}-open`);
      const small = await page.evaluate(() => [...document.querySelectorAll('.disc-key, .disc-word, .disc-part, .disc-page[data-up] :is(a[href], button, input)')].filter((n) => n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden').map((n) => ({ words: (n.textContent || n.getAttribute('aria-label') || n.tagName).trim().slice(0, 20), h: n.offsetHeight })).filter((n) => n.h < 44));
      ok(`${width}x${height}: a page fits, every key 44 px`, (await sideways(page)) <= 1 && small.length === 0, `${await sideways(page)}px ${JSON.stringify(small.slice(0, 6))}`);
      await context.close();
    }
    const typing = await phone(browser);
    await typing.go('/m/disc/search');
    await typing.page.locator('.disc-page[data-up] input').first().focus();
    await typing.page.setViewportSize({ width: 390, height: 430 });
    await sleep(700);
    const aside = await typing.page.evaluate(() => getComputedStyle(document.querySelector('.disc-key, .disc-head .disc-parts') ?? document.querySelector('.disc-dome')).display);
    await look(typing.page, 'typing');
    await typing.page.setViewportSize({ width: 390, height: 844 });
    await sleep(500);
    ok('the record steps aside for the keyboard and comes back', aside === 'none' && (await typing.page.evaluate(() => getComputedStyle(document.querySelector('.disc-dome')).display)) !== 'none');
    const quiet = await phone(browser, { still: true });
    await quiet.go('/m/disc');
    await quiet.page.focus('[data-disc]');
    await quiet.page.keyboard.press('ArrowRight');
    const turned = await until(async () => (await quiet.say.title()) === 'ROOM', 3000);
    await quiet.page.keyboard.press('ArrowLeft');
    await until(async () => (await quiet.say.title()) === 'MEDIA', 3000);
    await quiet.page.keyboard.press('Enter');
    const opened = await until(async () => (await quiet.say.near()) === 'open', 3000);
    ok('by keyboard, and still under reduced motion', turned === true && opened === true, await quiet.say.address());
    const out = await phone(browser, { signedIn: false });
    await out.go('/m/disc');
    await out.page.evaluate(() => window.localStorage.removeItem('debaser.disc.turned.v1'));
    await out.go('/m/disc');
    await sleep(700);
    await look(out.page, 'first-visit');
    await out.page.tap('[data-disc-sign-in]');
    ok('SIGN IN on the record opens the account page', (await until(async () => (await out.say.near()) === 'open')) === true && (await out.say.address()) === '/m/disc/account', await out.say.address());
    await out.go('/m/disc/you');
    await sleep(1000);
    await look(out.page, 'signed-out-profile');
    await out.go('/m/disc/comms');
    await sleep(800);
    await look(out.page, 'signed-out-comms');
  },
};

module.exports = { phone, until, sleep, ok, look, sheet, sheetOf, sideways, results, errors, SHOTS, PART, THEME, SIDE_A, SIDE_B, args, findChrome, chromium };

if (require.main === module) (async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-disc: no part ${PART}`);
    process.exit(2);
  }
  const gpu = args.includes('--gpu') ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: [...gpu, '--autoplay-policy=no-user-gesture-required'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok(`the run came to its end`, false, String(error.message).split('\n').slice(0, 4).join(' '));
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await sheetOf(browser).catch((error) => console.log(`no sheet: ${error.message}`));
  await browser.close();
  writeFileSync(join(SHOTS, `said-${PART}-${THEME}.txt`), `${results.filter(Boolean).length} of ${results.length}\n`);
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
