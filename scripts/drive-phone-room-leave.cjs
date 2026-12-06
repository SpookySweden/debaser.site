/*
 * A live stream's host walking away on the phone by any way but LEAVE (R1202-03; card: "a live room's host who walks away
 * by the thumb bar (not LEAVE) is asked who hosts next, as LEAVE and the desktop's close ask"), against a LOCAL mock dev
 * server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-phone-room-leave.cjs
 * One phone (390x700, a phone user agent), signed in as the drive's mock account, which hosts three live streams seeded in
 * the mock store (no one else in them, so the question is NOBODY ELSE IS HERE. END THE STREAM?), and one stream hosted by
 * someone else:
 *  1. In a stream you host, a thumb-bar key asks the question and the screen stays.
 *  2. A second thumb-bar key while it is up opens no second question (and changes where leaving goes: step 6).
 *  3. STAY: the question goes, the screen stays.
 *  4. Back (Android's back, the browser's back) asks the question; the screen stays.
 *  5. STAY, then one more back asks again: it never leaves silently.
 *  6. A thumb-bar key while back's question is up, then END STREAM: the phone lands on that key's screen, and the stream
 *     is ended. No stray step: one back from there opens the room's address (where it went without the guard), a second
 *     the screen before the room.
 *  7. After LEAVE (END STREAM) on another stream: STREAM; a thumb-bar key there goes straight through, no question.
 *  8. A third stream ended from elsewhere (another page of the account) while you stay on it: a thumb-bar key goes
 *     straight through, and one back from there opens the room again (the guard's step went with the guard).
 *  9. A stream someone else hosts: a thumb-bar key goes straight through.
 * 11. The room screen gone by a move the guard never saw (the drive moves the screen with the dev server's own router, as
 *     any unguarded way out would): the guard goes with the screen, and a thumb-bar key goes straight through.
 * 10. Nothing sideways at 390 with the question up.
 * Red: on main's code steps 1-6 fail; with a guard planted that is never cleared, 11 fails (a held link). Hard limit 6 minutes.
 */
const { open, goto, close } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const base = at === -1 ? '' : process.argv[at + 1];
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('drive-phone-room-leave: local dev servers only (--base, or through Temp/run-mock-drive.cjs)');
  process.exit(2);
}

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sessions = new Set();
setTimeout(async () => {
  console.log('FAIL  drive-phone-room-leave: stopped at its 6-minute limit');
  await Promise.race([Promise.all([...sessions].map((s) => close(s).catch(() => null))), sleep(10000)]);
  process.exit(3);
}, 6 * 60 * 1000).unref();

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const ME = 'drive-leave';
const OTHER = 'drive-leave-other';
const ROOMS = { a: 'drive-leave-a', b: 'drive-leave-b', c: 'drive-leave-c', d: 'drive-leave-d', theirs: 'drive-leave-theirs' };

// Once per run (a localStorage mark): the account, and the streams, live (their last write ahead of now, so none goes quiet mid-drive).
const SEED = `(() => {
  try {
    if (localStorage.getItem('drive-leave-seeded') === '${process.pid}') return;
    localStorage.setItem('drive-leave-seeded', '${process.pid}');
    const at = new Date().toISOString();
    const ahead = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const account = (id, name) => ({ id, email: id + '@debaser.site', displayName: name, createdAt: at, salt: '', secretHash: '', hidden: true });
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [account('${ME}', 'TEST DRIVE'), account('${OTHER}', 'OTHER ACCOUNT')], bannedIds: [], sessionUserId: '${ME}' }));
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    const profile = (id, name) => ({ userId: id, displayName: name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true });
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { '${ME}': profile('${ME}', 'TEST DRIVE'), '${OTHER}': profile('${OTHER}', 'OTHER ACCOUNT') } }));
    const room = (id, host, label) => ({ id, originalHostId: host, originalHostLabel: label, hostId: host, forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: at, updatedAt: ahead, endedAt: null, origin: 'stream', isPublic: true, privacy: 'open', clearedAt: null, name: id.toUpperCase(), topic: null, addMode: 'anyone', guestsCanTalk: true });
    const mine = [${JSON.stringify(ROOMS.a)}, ${JSON.stringify(ROOMS.b)}, ${JSON.stringify(ROOMS.c)}, ${JSON.stringify(ROOMS.d)}];
    const rooms = [...mine.map((id) => room(id, '${ME}', 'TEST DRIVE')), room(${JSON.stringify(ROOMS.theirs)}, '${OTHER}', 'OTHER ACCOUNT')];
    const crowns = rooms.map((held) => ({ roomId: held.id, userId: held.hostId, givenBy: held.hostId, givenAt: at }));
    const members = rooms.map((held) => ({ roomId: held.id, userId: held.hostId, label: held.originalHostLabel, removedAt: null }));
    localStorage.setItem('debaser.watch.v1', JSON.stringify({ rooms, queue: [], messages: [], crowns, members, passwords: {}, attempts: [], privateRows: [], links: {} }));
  } catch {}
})()`;

const QUESTION = '[role="alertdialog"][aria-label="Leave the stream"]';
const load = (page, where) => goto(page, `${base}${where}`, { settle: 2500, timeout: 90000 }).catch(() => goto(page, `${base}${where}`, { settle: 2500, timeout: 90000 }));
const pathOf = (page) => new URL(page.url()).pathname;
const questions = (page) => page.locator(QUESTION).count();
async function until(fn, ms = 8000) {
  const end = Date.now() + ms;
  for (;;) {
    const value = await fn().catch(() => false);
    if (value || Date.now() > end) return value;
    await sleep(250);
  }
}
/** The thumb bar's keys away from where the phone is (their href's path). */
async function thumbKeys(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.phone-thumb-key')].filter((key) => !key.hasAttribute('data-here')).map((key) => new URL(key.href).pathname),
  );
}
async function tapThumb(page, href) {
  const index = await page.evaluate((path) => [...document.querySelectorAll('.phone-thumb-key')].findIndex((key) => new URL(key.href).pathname === path), href);
  await page.locator('.phone-thumb-key').nth(index).click();
}
const tapKey = (page, words) => page.locator(QUESTION).getByRole('button', { name: words }).click();
const back = (page) => page.evaluate(() => window.history.back());
/** Opens a room by a client-side move from STREAM-free ground: a real history entry before it. */
async function enter(page, roomId) {
  await load(page, `/m/room/${encodeURIComponent(roomId)}`);
  return until(async () => (await page.locator('[data-phone-room-leave]').count()) > 0 && (await page.locator('.phone-room-body').count()) > 0, 30000);
}
/** Waits for a thumb-key move (or none) and says where the phone is and whether a question is up. */
async function settle(page, ms = 4000) {
  await sleep(ms);
  return { path: pathOf(page), asked: await questions(page) };
}

(async () => {
  const session = await open({ size: [390, 700], mobile: true });
  sessions.add(session);
  const { page, context } = session;
  await context.setExtraHTTPHeaders({ 'user-agent': UA, 'sec-ch-ua-mobile': '?1' });
  await context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.setUserAgentOverride', { userAgent: UA, userAgentMetadata: { brands: [{ brand: 'Chromium', version: '131' }], fullVersion: '131.0.0.0', platform: 'Android', platformVersion: '14.0.0', architecture: '', model: 'Pixel 8', mobile: true } });
  await context.addInitScript(SEED);
  // The dev server's own overlay badge sits over the thumb bar's corner (a dev-only thing; errors are counted below).
  await context.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal { display: none !important; }';
      document.head.appendChild(style);
    });
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    // The screen before the room: STREAM.
    await load(page, '/m/stream');
    const before = pathOf(page);

    /* 1. A thumb-bar key in a stream you host asks. */
    const inA = await enter(page, ROOMS.a);
    ok('setup: the phone is in stream A, as its host', inA && pathOf(page) === `/m/room/${ROOMS.a}`, page.url());
    const keys = (await thumbKeys(page)).filter((href) => href !== pathOf(page));
    const [first, second] = keys;
    ok('setup: two thumb-bar keys to press', Boolean(first && second), JSON.stringify(keys));
    await tapThumb(page, first);
    let now = await settle(page);
    ok('1 a thumb-bar key asks who hosts next, and the screen stays', now.asked === 1 && now.path === `/m/room/${ROOMS.a}`, JSON.stringify(now));
    const words = now.asked ? (await page.locator(QUESTION).innerText()).replace(/\s+/g, ' ') : '';
    ok('1 ...the room\'s own question (nobody else here: END THE STREAM?)', /END THE STREAM\?/.test(words) && /END STREAM/.test(words) && /STAY/.test(words), words);

    /* 10. Nothing sideways at 390 with the question up. */
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    ok('10 nothing sideways at 390 with the question up', wide <= 390, `scrollWidth ${wide}`);

    /* 2. A second key while it is up: no second question. */
    await tapThumb(page, second);
    now = await settle(page, 2500);
    ok('2 a second thumb-bar key while the question is up opens no second question, and the screen stays', now.asked === 1 && now.path === `/m/room/${ROOMS.a}`, JSON.stringify(now));

    /* 3. STAY. */
    if (now.asked) await tapKey(page, '[ STAY ]');
    now = await settle(page, 1500);
    ok('3 STAY: the question goes, the screen stays', now.asked === 0 && now.path === `/m/room/${ROOMS.a}`, JSON.stringify(now));

    /* 4. Back asks. */
    await back(page);
    now = await settle(page, 2500);
    ok('4 back asks who hosts next, and the screen stays', now.asked === 1 && now.path === `/m/room/${ROOMS.a}`, JSON.stringify(now));

    /* 5. STAY, then back asks again. */
    if (now.asked) await tapKey(page, '[ STAY ]');
    await sleep(1000);
    await back(page);
    now = await settle(page, 2500);
    ok('5 after STAY, one more back asks again (never leaves silently)', now.asked === 1 && now.path === `/m/room/${ROOMS.a}`, JSON.stringify(now));

    /* 6. A key while back's question is up, then END STREAM: that key's screen; no stray step. */
    await tapThumb(page, first);
    await sleep(800);
    ok('6 a thumb-bar key while back\'s question is up opens no second question', (await questions(page)) === 1, `questions ${await questions(page)}`);
    if (await questions(page)) await tapKey(page, '[ END STREAM ]');
    const landed = await until(async () => pathOf(page) === first, 10000);
    ok('6 END STREAM lands on the last key pressed', landed, `${pathOf(page)} (wanted ${first})`);
    const ended = await page.evaluate((id) => JSON.parse(localStorage.getItem('debaser.watch.v1')).rooms.find((r) => r.id === id)?.endedAt ?? null, ROOMS.a);
    ok('6 ...and the stream is ended', ended !== null, String(ended));
    await back(page);
    const oneBack = await until(async () => pathOf(page) === `/m/room/${ROOMS.a}`, 10000);
    ok('6 no stray step: one back from there opens the room\'s address', oneBack, pathOf(page));
    await sleep(1500);
    await back(page);
    const twoBack = await until(async () => pathOf(page) === before, 10000);
    ok('6 ...and a second back the screen before the room', twoBack, `${pathOf(page)} (wanted ${before})`);

    /* 7. LEAVE (END STREAM) on stream B: STREAM, then a thumb-bar key goes straight through. */
    await enter(page, ROOMS.b);
    await page.locator('[data-phone-room-leave]').click();
    const askedB = await until(async () => (await questions(page)) === 1, 8000);
    if (askedB) await tapKey(page, '[ END STREAM ]');
    const onStream = await until(async () => pathOf(page) === '/m/stream', 10000);
    ok('7 LEAVE asks, and END STREAM goes to STREAM', askedB && onStream, pathOf(page));
    const streamKeys = (await thumbKeys(page)).filter((href) => href !== '/m/stream');
    await tapThumb(page, streamKeys[0]);
    const through7 = await until(async () => pathOf(page) === streamKeys[0], 6000);
    ok('7 after LEAVE a thumb-bar key goes straight through, no question', through7 && (await questions(page)) === 0, pathOf(page));

    /* 8. Stream C ended from elsewhere while you stay on it. */
    await enter(page, ROOMS.c);
    const elsewhere = await context.newPage();
    await goto(elsewhere, `${base}/asleep`, { settle: 500, timeout: 60000 });
    await elsewhere.evaluate((id) => {
      const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      const room = tables.rooms.find((held) => held.id === id);
      room.endedAt = new Date().toISOString();
      localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
    }, ROOMS.c);
    await elsewhere.close();
    await sleep(4000);
    ok('8 setup: the phone stays on stream C after it ends elsewhere', pathOf(page) === `/m/room/${ROOMS.c}` && (await questions(page)) === 0, pathOf(page));
    const keysC = (await thumbKeys(page)).filter((href) => href !== pathOf(page));
    await tapThumb(page, keysC[0]);
    const through8 = await until(async () => pathOf(page) === keysC[0], 6000);
    ok('8 the stream ended while you stay on it: a thumb-bar key goes straight through, no question', through8 && (await questions(page)) === 0, `${pathOf(page)} (wanted ${keysC[0]})`);
    await back(page);
    const backToC = await until(async () => pathOf(page) === `/m/room/${ROOMS.c}`, 10000);
    ok('8 ...and one back from there opens the room again (no step left behind)', backToC, pathOf(page));

    /* 9. A stream someone else hosts: straight through. */
    await enter(page, ROOMS.theirs);
    const keysT = (await thumbKeys(page)).filter((href) => href !== pathOf(page));
    await tapThumb(page, keysT[0]);
    const through9 = await until(async () => pathOf(page) === keysT[0], 6000);
    ok('9 a stream someone else hosts: a thumb-bar key goes straight through, no question', through9 && (await questions(page)) === 0, pathOf(page));

    /* 11. The room screen gone by a move the guard never saw: the guard goes with it. */
    await enter(page, ROOMS.d);
    await page.evaluate(() => window.next.router.push('/m/forum'));
    const moved = await until(async () => pathOf(page) === '/m/forum', 10000);
    ok('11 setup: the screen moved off stream D without the guard (the dev router)', moved, pathOf(page));
    const keysD = (await thumbKeys(page)).filter((href) => href !== pathOf(page));
    await tapThumb(page, keysD[0]);
    const through11 = await until(async () => pathOf(page) === keysD[0], 6000);
    ok('11 with the room screen gone the guard is gone: a thumb-bar key goes straight through', through11 && (await questions(page)) === 0, `${pathOf(page)} (wanted ${keysD[0]})`);

    ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (error) {
    ok('drive ran to the end', false, error.message);
  } finally {
    await close(session).catch(() => null);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-room-leave: ${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
