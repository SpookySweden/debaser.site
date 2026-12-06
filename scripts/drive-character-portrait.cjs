/*
 * R1130-68 push 2 (SPEC-character-everywhere.md): a still portrait of a person's shown character beside their name on the
 * board's posts, its replies and USERS, driven in a real browser on a LOCAL dev server running on MOCK data. It touches
 * no database: every account, post and character is seeded into that browser's own storage, and live hosts are blocked
 * and counted. Not in `npm run checks` (it needs a running server).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-character-portrait.cjs [--out <dir>]
 *   node scripts/drive-character-portrait.cjs --base http://localhost:<port> [--out <dir>] [--headed]
 *
 * Seeded: TEST ACCOUNT A shows a character; TEST ACCOUNT B shows none. A post by each, each with a reply by the other.
 *   a. B signed in, /forum: A's post line and A's reply carry A's portrait (a picture of A's strip, after A's name); B's
 *      own post line and reply carry MAKE YOURS, and nothing else of B's does;
 *   b. reserved space: every portrait first appears as an empty reserved square (no picture inside), and the stamp after
 *      A's name does not move when A's picture lands;
 *   c. A signed in: B's lines carry nothing at all (no portrait, no MAKE YOURS); A's own lines carry the portrait;
 *   d. pointing at A's portrait plays today's greeting once (daily.ts) and it is still again after; with the page's clock
 *      moved over six days, the greeting changes;
 *   e. reduced motion: pointing plays nothing;
 *   f. pressing A's portrait opens A's profile;
 *   g. MAKE YOURS (B) opens the customiser on its [ CHAR ] tab;
 *   h. USERS (/users, B signed in): A's row carries A's portrait, B's own row MAKE YOURS;
 *   i. phone width (390): /forum has no sideways scroll;
 *   j. (push 3, the page's clock fixed) A's companion plays today's greeting (the portrait's own) on the first /forum of the
 *      day, not on the next page that day, and again the next day; A's profile ROOM owner opens with it; A's NAME CARD
 *      reads TODAY: <a kind mood word>; B (no character) has no TODAY line;
 *   no live host was asked for anything.
 * Pictures at 1366 wide in --out (default Temp/browse/character-portrait).
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
const OUT = opt('--out', join('Temp', 'browse', 'character-portrait'));
// `--only j` (letters of the parts to run, a for a+b+f+g, c for c+d): re-run only what failed.
const ONLY = opt('--only', null);
const part = (letter) => ONLY === null || ONLY.includes(letter);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

/** Every motion today's greeting can be (app/lib/character/daily.ts). */
const GREETS = ['wave', 'hop', 'turn', 'dance1', 'dance2', 'dance3', 'sit', 'sleep'];
const A = { id: 'portrait-a', name: 'TEST ACCOUNT A' };
const B = { id: 'portrait-b', name: 'TEST ACCOUNT B' };

/** Runs in the page before anything else: the mock stores, filled, and a watch on the first look of every portrait. */
function seed({ a, b, session }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  // Every portrait's first appearance: was it an empty reserved square?
  window.__portraitFirst = {};
  new MutationObserver(() => {
    for (const el of document.querySelectorAll('[data-portrait]')) {
      const key = `${el.getAttribute('data-portrait-of')}:${el.closest('li, article')?.id ?? ''}:${el.getAttribute('data-portrait')}`;
      if (window.__portraitFirst[key] === undefined) {
        const r = el.getBoundingClientRect();
        window.__portraitFirst[key] = { state: el.getAttribute('data-portrait'), children: el.querySelectorAll('[style*="background-image"]').length, w: r.width, h: r.height };
      }
    }
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-portrait'] });

  if (window.localStorage.getItem('cp-seeded') === session) return;
  window.localStorage.setItem('cp-seeded', session);
  const now = Date.now();
  const at = (minutes) => new Date(now - minutes * 60000).toISOString();
  (window.localStorage.setItem('debaser.lost-account.never.v1', '1'), window.localStorage.setItem('debaser.tour.v2', 'skipped'));
  const user = (person) => ({ id: person.id, email: `${person.id}@debaser.site`, displayName: person.name, createdAt: at(5000), salt: '', secretHash: '', hidden: false });
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user(a), user(b)], sessionUserId: session, bannedIds: [] }));
  const profile = (person) => ({ userId: person.id, displayName: person.name, bio: '', tags: [], comments: [], updatedAt: at(1), privacySeen: true });
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [a.id]: profile(a), [b.id]: profile(b) } }));
  const author = (person) => ({ id: person.id, displayName: person.name });
  const post = (id, title, by, minutes, replier) => ({
    id, title, body: `Words of ${title}.`, author: author(by), createdAt: at(minutes),
    anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, tags: [], origin: 'user',
    comments: [{ id: `${id}-r1`, threadId: id, body: `a reply from ${replier.name}`, author: author(replier), createdAt: at(minutes - 5), tags: [] }],
  });
  window.localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, pins: [], threads: [
    post('cp-post-a', 'A posts a panel', a, 60, b),
    post('cp-post-b', 'B posts a sketch', b, 30, a),
  ] }));

  // A stand-in strip: three cells of one plain block each, a little lower each time. A test fixture in this browser only,
  // never on the site (the speech drive's way); the site itself only ever shows strips baked from hand-built characters.
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 24;
  const pen = canvas.getContext('2d');
  pen.fillStyle = 'rgb(255,0,160)';
  for (let cell = 0; cell < 3; cell += 1) pen.fillRect(cell * 16 + 3, 2 + cell, 10, 21 - cell);
  const still = { facing: 'front', loop: true, ticks: [0] };
  const core = ['stand', 'idle', 'walk', 'dance1', 'dance2', 'dance3', 'wave', 'hop', 'turn', 'sit', 'sleep'];
  // Every motion a greeting can play moves through the cells, so any day's greeting shows as playing.
  const greets = ['dance1', 'dance2', 'dance3', 'wave', 'hop', 'turn', 'sit', 'sleep'];
  const motions = Object.fromEntries(core.map((id) => [id, greets.includes(id) ? { facing: 'front', loop: false, ticks: [1, 2, 1, 2, 0] } : still]));
  const sheet = { v: 1, cell: { w: 16, h: 24 }, columns: 3, cells: 3, fps: 6, floor: 23, head: 2, motions };
  window.localStorage.setItem('debaser.profile-character.v1', JSON.stringify({
    [a.id]: { characterId: 'cp-test', mood: 'calm', stripUrl: canvas.toDataURL('image/png'), sheet, bakedAt: at(100) },
  }));
}

let liveHits = 0;
async function open(browser, session, { path = '/forum', width = 1366, height = 900, reduced = false, clock = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await context.route(/supabase\.(co|in)\/|debaser-site\.vercel\.app|api\.debaser\.site|debaser\.site\//, (route) => {
    liveHits += 1;
    return route.abort();
  });
  await context.addInitScript(seed, { a: A, b: B, session: session.id });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  page error: ${String(error).slice(0, 200)}`));
  // A fixed day for the page's own clock (Date only: its timers still run, so things still move).
  if (clock !== null) await page.clock.setFixedTime(clock);
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.mouse.move(5, 5);
  return { context, page };
}

async function boardReady(page) {
  await page.locator('article[id$="cp-post-a"]').first().waitFor({ timeout: 180000 });
  // Open both posts, so their replies are drawn.
  for (const id of ['cp-post-a', 'cp-post-b']) {
    const open = await page.locator(`article[id$="${id}"] details`).first().evaluate((el) => el.open);
    if (!open) await page.locator(`article[id$="${id}"] summary`).first().click({ position: { x: 40, y: 10 } });
  }
  await page.locator('li[id$="cp-post-a-r1"]').first().waitFor({ timeout: 30000 });
  await page.locator('li[id$="cp-post-b-r1"]').first().waitFor({ timeout: 30000 });
  await sleep(1500);
}

/** Every portrait on the page: whose, where (post or reply), what state, and whether a picture is inside. */
const portraits = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-portrait]')].map((el) => {
      const row = el.closest('li[id], article[id]');
      return {
        of: el.getAttribute('data-portrait-of'),
        state: el.getAttribute('data-portrait'),
        row: row?.id ?? '',
        picture: el.querySelector('[style*="background-image"]')?.getAttribute('style') ?? null,
        visible: el.getBoundingClientRect().width > 0,
      };
    }),
  );
const inRow = (list, rowTail) => list.filter((p) => p.row.endsWith(rowTail) && p.visible);
const postLine = (list, postId) => list.filter((p) => p.row.endsWith(postId) && p.visible);

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: !args.includes('--headed') });
  try {
    // ---- a, b: B signed in. ---------------------------------------------------------------------------------------------
    if (part('a')) {
      const { context, page } = await open(browser, B);
      await boardReady(page);
      const all = await portraits(page);
      const aPost = postLine(all, 'cp-post-a').filter((p) => p.of === A.id);
      const aReply = inRow(all, 'cp-post-b-r1').filter((p) => p.of === A.id);
      check(aPost.some((p) => p.state === 'shown' && p.picture?.includes('data:image/png')), 'a. A\'s post line carries A\'s portrait, a picture of A\'s strip', JSON.stringify(aPost));
      check(aReply.some((p) => p.state === 'shown' && p.picture?.includes('data:image/png')), 'a. A\'s reply carries A\'s portrait', JSON.stringify(aReply));
      const bOwn = all.filter((p) => p.of === B.id && p.visible);
      check(postLine(bOwn, 'cp-post-b').some((p) => p.state === 'make-yours'), 'a. B\'s own post line carries MAKE YOURS');
      check(inRow(bOwn, 'cp-post-a-r1').some((p) => p.state === 'make-yours'), 'a. B\'s own reply carries MAKE YOURS');
      check(bOwn.every((p) => p.state === 'make-yours'), 'a. nothing of B\'s but MAKE YOURS', JSON.stringify(bOwn));
      // The portrait sits after the name, inside the same line.
      const after = await page.evaluate((id) => {
        const portrait = document.querySelector(`article[id$="cp-post-a"] [data-portrait-of="${id}"]`);
        const name = [...document.querySelectorAll(`article[id$="cp-post-a"] a[href="/profile/${id}"]`)].find((el) => !el.hasAttribute('data-portrait') && el.textContent.includes('TEST ACCOUNT A'));
        if (!portrait || !name) return null;
        const p = portrait.getBoundingClientRect();
        const n = name.getBoundingClientRect();
        return { after: p.left >= n.right - 1, sameLine: Math.abs((p.top + p.bottom) / 2 - (n.top + n.bottom) / 2) < 12, size: [p.width, p.height] };
      }, A.id);
      check(after?.after && after?.sameLine, 'a. A\'s portrait sits after A\'s name, on its line', JSON.stringify(after));

      const first = await page.evaluate(() => window.__portraitFirst);
      const firsts = Object.entries(first).filter(([key]) => key.startsWith(`${A.id}:`));
      check(firsts.length > 0 && firsts.every(([key, f]) => !key.endsWith(':shown') || f.state === 'shown'), 'b. (watch ran)', JSON.stringify(first));
      const reading = firsts.filter(([key]) => key.endsWith(':reading'));
      check(reading.length > 0 && reading.every(([, f]) => f.children === 0 && f.w === 28 && f.h === 28), 'b. every portrait first appears as an empty reserved 28 px square', JSON.stringify(reading));
      await page.screenshot({ path: join(OUT, 'b-forum-1366.png') });

      // a reload: the stamp after A's name must not move when the picture lands.
      await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
      const stampAt = () => page.evaluate(() => {
        const line = document.querySelector('article[id$="cp-post-a"] [data-portrait]')?.parentElement;
        const stamp = line ? [...line.children].find((el) => /POSTED/.test(el.textContent ?? '')) : null;
        const p = document.querySelector('article[id$="cp-post-a"] [data-portrait]');
        return stamp && p ? { x: Math.round(stamp.getBoundingClientRect().left), state: p.getAttribute('data-portrait') } : null;
      });
      let early = null;
      for (let i = 0; i < 400 && early === null; i += 1) {
        early = await stampAt();
        if (early === null) await sleep(25);
      }
      await sleep(2000);
      const late = await stampAt();
      check(early !== null && late !== null && early.x === late.x, 'b. the stamp after A\'s name stays put while the picture lands', JSON.stringify({ early, late }));

      // f. pressing A's portrait opens A's profile.
      await boardReady(page);
      await page.locator(`article[id$="cp-post-a"] [data-portrait-of="${A.id}"]`).first().click();
      await page.waitForURL(new RegExp(`/profile/${A.id}`), { timeout: 60000 }).catch(() => {});
      check(page.url().includes(`/profile/${A.id}`), 'f. pressing A\'s portrait opens A\'s profile', page.url());

      // g. MAKE YOURS opens the customiser on the [ CHAR ] tab.
      await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
      await boardReady(page);
      await page.locator(`article[id$="cp-post-b"] [data-portrait="make-yours"]`).first().click();
      const charTab = page.getByRole('button', { name: /^\[ CHAR/ }).first();
      await charTab.waitFor({ timeout: 60000 }).catch(() => {});
      const selected = await charTab.evaluate((el) => String(el.className.includes('key-fill'))).catch(() => null);
      check(selected === 'true', 'g. MAKE YOURS opens the customiser on its [ CHAR ] tab', `selected=${selected}`);
      await page.screenshot({ path: join(OUT, 'g-make-yours-1366.png') });
      await context.close();
    }

    // ---- c, d: A signed in. ---------------------------------------------------------------------------------------------
    if (part('c')) {
      const { context, page } = await open(browser, A);
      await boardReady(page);
      const all = await portraits(page);
      check(all.filter((p) => p.of === B.id).length === 0, 'c. B\'s lines carry nothing on A\'s screen', JSON.stringify(all.filter((p) => p.of === B.id)));
      check(all.some((p) => p.of === A.id && p.state === 'shown') && all.every((p) => p.state !== 'make-yours'), 'c. A\'s own lines carry the portrait, no MAKE YOURS');

      const target = page.locator(`article[id$="cp-post-a"] [data-portrait-of="${A.id}"] > span`).first();
      const greeting = await target.getAttribute('data-greeting');
      await target.hover();
      const playing = await page.locator('[data-playing]').evaluateAll((els) => els.map((el) => el.getAttribute('data-playing')));
      await sleep(2000);
      const after = await page.locator('[data-playing]').count();
      check(GREETS.includes(greeting) && playing.length === 1 && playing[0] === greeting && after === 0,
        'd. pointing plays today\'s greeting once, then it is still', JSON.stringify({ greeting, playing, after }));

      // The greeting is the day's: on six Stockholm days in turn (the page's clock moved, nothing reloaded) it changes.
      const days = [];
      for (let d = 0; d < 6; d += 1) {
        await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 10 + d, 11)));
        await page.mouse.move(5, 5);
        await target.hover();
        days.push(await page.locator('[data-playing]').first().getAttribute('data-playing', { timeout: 2000 }).catch(() => null));
        await sleep(1200);
      }
      check(days.every((m) => GREETS.includes(m)) && new Set(days).size >= 2, 'd. over six days the greeting changes', JSON.stringify(days));
      await context.close();
    }

    // ---- e: reduced motion. ---------------------------------------------------------------------------------------------
    if (part('e')) {
      const { context, page } = await open(browser, A, { reduced: true });
      await boardReady(page);
      await page.locator(`article[id$="cp-post-a"] [data-portrait-of="${A.id}"] > span`).first().hover();
      await sleep(300);
      check((await page.locator('[data-playing]').count()) === 0, 'e. reduced motion: pointing plays nothing');
      await context.close();
    }

    // ---- h: USERS. ------------------------------------------------------------------------------------------------------
    if (part('h')) {
      const { context, page } = await open(browser, B, { path: '/users' });
      await page.getByText('TEST ACCOUNT A').first().waitFor({ timeout: 180000 });
      await sleep(2000);
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll('li [data-portrait]')].map((el) => ({ of: el.getAttribute('data-portrait-of'), state: el.getAttribute('data-portrait'), picture: el.querySelector('[style*="background-image"]') !== null })),
      );
      check(rows.some((r) => r.of === 'portrait-a' && r.state === 'shown' && r.picture), 'h. USERS: A\'s row carries A\'s portrait', JSON.stringify(rows));
      check(rows.some((r) => r.of === 'portrait-b' && r.state === 'make-yours'), 'h. USERS: B\'s own row carries MAKE YOURS');
      await page.screenshot({ path: join(OUT, 'h-users-1366.png') });
      await context.close();
    }

    // ---- i: phone width. ------------------------------------------------------------------------------------------------
    if (part('i')) {
      const { context, page } = await open(browser, B, { width: 390, height: 844 });
      await page.waitForLoadState('load');
      await sleep(4000);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(wide <= 0, 'i. 390 wide: no sideways scroll on /forum', `overflow=${wide}`);
      await context.close();
    }

    // ---- j: push 3, the day's greeting beyond the portrait (the page's clock fixed). ----------------------------------
    if (part('j')) {
      const DAY1 = new Date(Date.UTC(2026, 11, 10, 11));
      const DAY2 = new Date(Date.UTC(2026, 11, 11, 11));
      const { context, page } = await open(browser, A, { clock: DAY1 });
      await boardReady(page);
      const greetingAt = () => page.locator('[data-companion-greeting]').first().getAttribute('data-companion-greeting', { timeout: 15000 }).catch(() => null);
      const first = await greetingAt();
      if (first !== null) await page.screenshot({ path: join(OUT, 'j-companion-greeting-1366.png') });
      const portraitGreeting = await page.locator(`article[id$="cp-post-a"] [data-portrait-of="${A.id}"] > span`).first().getAttribute('data-greeting');
      check(GREETS.includes(first) && first === portraitGreeting, 'j. the companion plays today\'s greeting on the first page of the day, the portrait\'s own', JSON.stringify({ first, portraitGreeting }));
      await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
      await boardReady(page);
      await sleep(6000);
      const again = await page.locator('[data-companion-greeting]').count();
      check(again === 0, 'j. the next page that day: no greeting', `greetings=${again}`);
      await page.clock.setFixedTime(DAY2);
      await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
      await boardReady(page);
      const next = await greetingAt();
      check(GREETS.includes(next), 'j. the next Stockholm day: it greets again', String(next));

      await context.close();

      // A's profile, seen by B (on your own profile with your companion out, the companion is the one in the room, so
      // the owner's figure is a visitor's sight): the owner opens with the day's greeting; the NAME CARD reads TODAY.
      const seen = await open(browser, B, { path: `/profile/${A.id}`, clock: DAY2 });
      const owner = seen.page.locator('[data-profile-character="owner"]').first();
      await owner.waitFor({ timeout: 120000 }).catch(() => {});
      let opened = null;
      for (let i = 0; i < 60 && opened === null; i += 1) {
        const motion = await owner.getAttribute('data-motion', { timeout: 1000 }).catch(() => null);
        if (GREETS.includes(motion)) opened = motion;
        else await sleep(100);
      }
      check(GREETS.includes(opened) && opened === next, 'j. A\'s room: the owner opens with the day\'s greeting', JSON.stringify({ opened, today: next }));
      const mood = await seen.page.locator('[data-today-mood]').first().getAttribute('data-today-mood', { timeout: 30000 }).catch(() => null);
      const KIND = ['CHEERFUL', 'FRIENDLY', 'BOUNCY', 'RESTLESS', 'CURIOUS', 'DREAMY', 'PLAYFUL', 'BREEZY', 'THOUGHTFUL', 'COSY', 'SLEEPY'];
      check(KIND.includes(mood), 'j. A\'s NAME CARD reads TODAY: <a kind mood word>', String(mood));
      await seen.page.screenshot({ path: join(OUT, 'j-profile-today-1366.png') });
      // The room sits under the NAME CARD: its own picture, the owner's figure scrolled into view.
      await owner.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
      console.log(`  (the owner's figure stands at ${JSON.stringify(await owner.boundingBox({ timeout: 2000 }).catch(() => null))})`);
      await seen.page.screenshot({ path: join(OUT, 'j-profile-room-1366.png') });
      await seen.page.goto(`${BASE}/profile/${B.id}`, { waitUntil: 'domcontentloaded' });
      await seen.page.getByText('TEST ACCOUNT B').first().waitFor({ timeout: 120000 }).catch(() => {});
      await sleep(3000);
      check((await seen.page.locator('[data-today-mood]').count()) === 0, 'j. B shows no character: no TODAY line');
      await seen.context.close();
    }

    check(liveHits === 0, 'no live host was asked for anything', `hits=${liveHits}`);
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
