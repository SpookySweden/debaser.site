/*
 * PLAYLISTS on a profile, beside LETTERS (SPEC-downloads-playlists.md part 1, card R1201-42), in a real browser on a LOCAL
 * dev server running on MOCK data and mock sign-in. It touches no database: the accounts, profiles and playlists are seeded
 * into that browser's own storage, and any request to a Supabase host fails the run. Not in `npm run checks`.
 *
 *   node scripts/drive-profile-playlists.cjs --serve [--port 3371] [--headed]
 *   node scripts/drive-profile-playlists.cjs --base http://localhost:<port>   (a mock server already running)
 *
 * --serve starts the dev server itself, cut off from the live site (mock sign-in, every data switch on mock, the database's
 * address empty) and stops it after.
 *   a. the owner's own profile: PLAYLISTS is there, straight after LETTERS, with both playlists by name and PLAY / QUEUE;
 *   b. a playlist's name opens it to its songs, and folds it again;
 *   c. [ + QUEUE ] answers in words under the playlist (what it did, or why not);
 *   c2. the owner's PRIVATE / PUBLIC switch: LATE NIGHT starts [ PRIVATE ], one press makes it [ PUBLIC ], and it holds
 *       after a reload;
 *   d. someone else's profile, signed in: only their PUBLIC playlist shows (their private one does not), with PLAY and
 *      QUEUE, opening to its songs with no [ × ], and no switch;
 *   d3. from there to a profile with no public playlists, moving inside the site (the router, no page load): none of
 *       the last profile's lists, not even for a moment, and no shelf;
 *   d2. the same profile signed out: their public playlist shows, PLAY and QUEUE give way to [ LOG IN ] TO PLAY THESE;
 *   e. at 390 wide the owner's profile does not scroll sideways.
 * Screenshots in Temp/browse/profile-playlists/.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const flag = (name) => args.includes(name);
const PORT = Number(opt('--port', '3371'));
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SERVE = flag('--serve');
const SHOTS = join('Temp', 'browse', 'profile-playlists');
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const pageErrors = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
const note = (what) => console.log(`  NOTE ${what}`);

const OWNER = { id: 'playlists-owner', name: 'PLAYLIST OWNER' };
const OTHER = { id: 'playlists-other', name: 'SOMEONE ELSE' };
// Has playlists, none of them public: their profile shows no shelf.
const THIRD = { id: 'playlists-none', name: 'KEEPS TO THEMSELVES' };

/** Runs in the page before anything else: the mock stores, filled. */
function seed({ owner, other, third, signedIn }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
  const user = (person) => ({ id: person.id, email: `${person.id}@debaser.site`, displayName: person.name, createdAt: at(5000), salt: '', secretHash: '', hidden: true });
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  if (window.localStorage.getItem('debaser.auth.mock.v1') === null) {
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user(owner), user(other), user(third)], sessionUserId: signedIn ? owner.id : null, bannedIds: [] }));
  }
  const profile = (person) => ({
    userId: person.id,
    displayName: person.name,
    bio: '',
    visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true },
    tags: [],
    comments: [],
    updatedAt: at(10),
    privacySeen: true,
  });
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [owner.id]: profile(owner), [other.id]: profile(other), [third.id]: profile(third) } }));
  if (window.localStorage.getItem('debaser.audio.library.v1') === null) {
    // Sound files on this local server (never fetched: the shelf lists and queues them, nothing plays), so the drive names
    // no outside address and can run on a worker. Site paths, as the site's own songs are: a full http address is one no queue
    // takes (R1206-11).
    const item = (slug, title) => ({ trackId: `song:${slug}`, addedAt: at(60), link: { url: `/drive-audio/${slug}.mp3`, kind: 'audio', title } });
    const list = (person, slug, name, items, isPublic = false) => ({ id: `${person.id}:${slug}`, ownerId: person.id, name, createdAt: at(120), items, isPublic });
    window.localStorage.setItem(
      'debaser.audio.library.v1',
      JSON.stringify({
        [owner.id]: {
          likes: [],
          playlists: [
            list(owner, 'late-night', 'LATE NIGHT', [
              item('harbour-walk', 'Harbour Walk'),
              item('pier-song', 'Pier Song'),
            ]),
            list(owner, 'morning', 'MORNING', [item('early-light', 'Early Light')]),
          ],
        },
        [other.id]: {
          likes: [],
          playlists: [
            list(other, 'theirs', 'THEIR SECRET LIST', [item('not-for-you', 'Not For You')]),
            list(other, 'shared', 'THEIR SHARED LIST', [item('open-road', 'Open Road'), item('far-shore', 'Far Shore')], true),
          ],
        },
        [third.id]: { likes: [], playlists: [list(third, 'kept', 'KEPT TO MYSELF', [item('quiet-room', 'Quiet Room')])] },
      }),
    );
  }
}

let supabaseHit = false;
async function open(browser, viewport = { width: 1440, height: 900 }, signedIn = true) {
  const context = await browser.newContext({ viewport });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => {
    supabaseHit = true;
    return route.abort();
  });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
  await context.addInitScript(seed, { owner: OWNER, other: OTHER, third: THIRD, signedIn });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.setDefaultNavigationTimeout(180000);
  return { context, page };
}

async function profile(page, person) {
  await page.goto(`${BASE}/profile/${person.id}`, { waitUntil: 'domcontentloaded' });
  // The name is the one thing every profile draws (a visitor sees no LETTERS when the owner has none).
  await page.waitForFunction((name) => document.body.innerText.includes(name), person.name, { timeout: 180000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await sleep(1500);
}

async function run(browser) {
  const { context, page } = await open(browser);
  await profile(page, OWNER);

  // a. the shelf, after LETTERS, with both playlists.
  const shelf = page.locator('[data-profile-playlists]');
  await shelf.waitFor({ timeout: 30000 });
  const order = await page.evaluate(() => {
    const letters = document.getElementById('profile-letters');
    const playlists = document.getElementById('profile-playlists');
    if (letters === null || playlists === null) return 'missing';
    return letters.compareDocumentPosition(playlists) & Node.DOCUMENT_POSITION_FOLLOWING ? 'after' : 'before';
  });
  assert.equal(order, 'after', 'PLAYLISTS comes after LETTERS on the profile');
  await page.waitForFunction(() => document.querySelectorAll('[data-profile-playlists] [data-playlist]').length === 2, null, { timeout: 30000 });
  const names = await shelf.locator('[data-playlist-open]').allTextContents();
  assert.ok(names.some((name) => /LATE NIGHT \(2\)/.test(name)) && names.some((name) => /MORNING \(1\)/.test(name)), `both playlists by name: ${names.join(' | ')}`);
  assert.equal(await shelf.locator('[data-playlist-play]').count(), 2, 'PLAY on each');
  assert.equal(await shelf.locator('[data-playlist-queue]').count(), 2, 'QUEUE on each');
  await page.screenshot({ path: join(SHOTS, 'owner-1440.png'), fullPage: false });
  pass('the owner sees PLAYLISTS straight after LETTERS, both playlists by name, with PLAY and QUEUE');

  // b. open and fold.
  const late = shelf.locator('[data-playlist="LATE NIGHT"]');
  await late.locator('[data-playlist-open]').click();
  await late.locator('[data-playlist-item]').first().waitFor({ timeout: 10000 });
  const songs = await late.locator('[data-playlist-item]').allTextContents();
  assert.ok(songs.length === 2 && /Harbour Walk/.test(songs[0]) && /Pier Song/.test(songs[1]), `its songs, in order: ${songs.join(' | ')}`);
  await shelf.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'owner-open-1440.png'), fullPage: false });
  await late.locator('[data-playlist-open]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-playlist="LATE NIGHT"] [data-playlist-item]').length === 0, null, { timeout: 10000 });
  pass("a playlist's name opens it to its songs in order, and folds it again");

  // c. QUEUE answers in words.
  const morning = shelf.locator('[data-playlist="MORNING"]');
  await morning.locator('[data-playlist-queue]').click();
  const said = morning.locator('[data-playlist-said]');
  await said.waitFor({ timeout: 20000 });
  const words = (await said.textContent()) ?? '';
  assert.ok(words.trim().length > 0, 'QUEUE says what it did');
  if (/ADDED TO|IS YOUR QUEUE NOW|PUT ON YOUR LIST/.test(words)) pass(`QUEUE adds the playlist to the queue: "${words.trim()}"`);
  else note(`QUEUE answered "${words.trim()}" (the mock room may not be up on a cold profile; the QUEUE window's own rule)`);

  // c2. the owner's switch: PRIVATE to start, PUBLIC on a press, still PUBLIC after a reload.
  const lateSwitch = () => shelf.locator('[data-playlist="LATE NIGHT"] [data-playlist-public]');
  assert.equal(await lateSwitch().getAttribute('data-playlist-public'), 'private', 'LATE NIGHT starts PRIVATE');
  assert.equal((await lateSwitch().textContent())?.trim(), '[ PRIVATE ]', 'the switch reads [ PRIVATE ]');
  await lateSwitch().click();
  await page.waitForFunction(() => document.querySelector('[data-playlist="LATE NIGHT"] [data-playlist-public]')?.getAttribute('data-playlist-public') === 'public', null, { timeout: 10000 });
  assert.equal(await lateSwitch().getAttribute('aria-pressed'), 'true', 'PUBLIC is pressed');
  assert.equal(await shelf.locator('[data-playlist="MORNING"] [data-playlist-public]').getAttribute('data-playlist-public'), 'private', 'MORNING stays PRIVATE');
  await shelf.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'owner-switch-1440.png'), fullPage: false });
  await profile(page, OWNER);
  await page.waitForFunction(() => document.querySelector('[data-playlist="LATE NIGHT"] [data-playlist-public]')?.getAttribute('data-playlist-public') === 'public', null, { timeout: 30000 });
  pass('the switch: LATE NIGHT starts [ PRIVATE ], one press makes it [ PUBLIC ] (MORNING stays private), and it holds after a reload');
  await context.close();

  // d. someone else's profile, signed in: their public playlist only, read-only.
  const second = await open(browser);
  await profile(second.page, OTHER);
  const visiting = second.page.locator('[data-profile-playlists="visitor"]');
  await visiting.waitFor({ timeout: 30000 });
  const theirNames = await visiting.locator('[data-playlist-open]').allTextContents();
  assert.deepEqual(theirNames.map((name) => name.replace(/^[▸▾]\s*/, '').trim()), ['THEIR SHARED LIST (2)'], `only their public playlist: ${theirNames.join(' | ')}`);
  assert.ok(!(await second.page.evaluate(() => document.body.innerText.includes('THEIR SECRET LIST'))), 'their private playlist is not shown');
  assert.equal(await visiting.locator('[data-playlist-play]').count(), 1, 'PLAY on it');
  assert.equal(await visiting.locator('[data-playlist-queue]').count(), 1, 'QUEUE on it');
  assert.equal(await visiting.locator('[data-playlist-public]').count(), 0, 'no switch for a visitor');
  await visiting.locator('[data-playlist-open]').click();
  await visiting.locator('[data-playlist-item]').first().waitFor({ timeout: 10000 });
  const theirSongs = await visiting.locator('[data-playlist-item]').allTextContents();
  assert.ok(theirSongs.length === 2 && /Open Road/.test(theirSongs[0]) && /Far Shore/.test(theirSongs[1]), `its songs: ${theirSongs.join(' | ')}`);
  assert.ok(!theirSongs.some((song) => song.includes('×')), 'no [ × ] on someone else\'s songs');
  await visiting.scrollIntoViewIfNeeded();
  await second.page.screenshot({ path: join(SHOTS, 'visitor-1440.png'), fullPage: false });
  pass("someone else's profile shows only their PUBLIC playlist, with PLAY and QUEUE, its songs with no [ × ], and no switch");

  // d3. from that profile to one with no public playlists, moving inside the site (no page load): the next profile never
  // shows the last one's lists, not even for one frame, and shows no shelf.
  const moved = await second.page.evaluate(({ to, toName }) => {
    if (typeof window.next?.router?.push !== 'function') return 'no router';
    window.__sameLoad = true;
    window.__staleSeen = false;
    const look = () => {
      const text = document.body.innerText;
      if (text.includes(toName) && text.includes('THEIR SHARED LIST')) window.__staleSeen = true;
    };
    new MutationObserver(look).observe(document.body, { childList: true, subtree: true, characterData: true });
    window.next.router.push(`/profile/${to}`);
    return 'pushed';
  }, { to: THIRD.id, toName: THIRD.name });
  assert.equal(moved, 'pushed', "the site's router moves between profiles");
  await second.page.waitForFunction((name) => document.body.innerText.includes(name), THIRD.name, { timeout: 60000 });
  await sleep(1500);
  const after = await second.page.evaluate(() => ({
    sameLoad: window.__sameLoad === true,
    staleSeen: window.__staleSeen === true,
    shelves: document.querySelectorAll('[data-profile-playlists]').length,
    theirs: document.body.innerText.includes('THEIR SHARED LIST'),
  }));
  assert.ok(after.sameLoad, 'the move stayed inside the page (no fresh load), where a stale list could show');
  assert.equal(after.staleSeen, false, "the next profile never showed the last profile's playlist, even for a moment");
  assert.equal(after.theirs, false, "the last profile's playlist is gone");
  assert.equal(after.shelves, 0, 'a profile with no public playlists has no shelf');
  pass("moving inside the site to a profile with no public playlists: none of the last profile's lists, not for a moment, and no shelf");
  await second.context.close();

  // d2. the same profile, signed out.
  const outside = await open(browser, undefined, false);
  await profile(outside.page, OTHER);
  const outShelf = outside.page.locator('[data-profile-playlists="visitor"]');
  await outShelf.waitFor({ timeout: 30000 });
  assert.equal(await outShelf.locator('[data-playlist-open]').count(), 1, 'signed out, their public playlist shows');
  assert.equal(await outShelf.locator('[data-playlist-play], [data-playlist-queue]').count(), 0, 'signed out, no PLAY or QUEUE');
  assert.match((await outShelf.locator('[data-playlists-log-in]').textContent()) ?? '', /\[ LOG IN \]\s*TO PLAY THESE/, 'signed out, it says to log in to play them');
  pass('signed out, their public playlist shows, and PLAY / QUEUE give way to [ LOG IN ] TO PLAY THESE');
  await outside.context.close();

  // e. phone width: nothing scrolls sideways.
  const phone = await open(browser, { width: 390, height: 844 });
  await profile(phone.page, OWNER);
  await phone.page.locator('[data-profile-playlists]').scrollIntoViewIfNeeded();
  const wide = await phone.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await phone.page.screenshot({ path: join(SHOTS, 'owner-390.png'), fullPage: false });
  assert.ok(wide <= 1, `no sideways scroll at 390 wide (${wide}px over)`);
  pass('at 390 wide the profile does not scroll sideways');
  await phone.context.close();
}

(async () => {
  let server = null;
  let browser = null;
  try {
    if (SERVE) {
      const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
      for (const name of 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) {
        env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
      }
      server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
      let status = 0;
      for (let i = 0; i < 120 && status !== 200; i += 1) {
        status = await new Promise((resolve) => {
          http.get(`${BASE}/forum`, { timeout: 180000 }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run', '--mute-audio'] });
    await run(browser);
    assert.ok(!supabaseHit, 'nothing asked the database');
  } catch (error) {
    failed.push(String(error.message ?? error).split('\n')[0]);
    console.log(`  STOPPED ${String(error.stack ?? error).slice(0, 1200)}`);
  } finally {
    if (browser !== null) await browser.close();
    if (server !== null) {
      try {
        execSync(`taskkill /PID ${server.pid} /T /F`, { stdio: 'ignore' });
      } catch {}
    }
  }
  for (const line of pageErrors.slice(0, 8)) console.log(`  page error: ${line}`);
  console.log(`\n${passed} passed, ${failed.length} failed. Screenshots in ${SHOTS}`);
  for (const what of failed) console.log(`  failed: ${what}`);
  process.exitCode = failed.length === 0 && pageErrors.length === 0 ? 0 : 1;
})();
