/*
 * HISTORY, bringing in a Takeout file (SPEC-bring-your-history.md step 1; l2-history-1), in a real browser on its own local mock
 * server (the mock account, lines kept in this browser's storage, nothing reaches Supabase).
 *
 *   V1. Two made-up Takeout files (watch-history.json, Watch later-videos.csv) dropped on HISTORY: the end summary says how many came in.
 *   V2. The same files again: 0 came in, all already there; HISTORY shows one line each, never two.
 *   V3. ARRANGE BY SOURCE / SITE: groups fold and count the person's own lines; a SHOW chip narrows and comes off alone; search narrows.
 *   V4. [ X ] takes one line out; FORGET THIS SITE (two presses) erases the site's lines and the file brought again brings none of them.
 *   V5. PAUSE: a file dropped while paused says so and keeps nothing.
 *   V6. Pictures: HISTORY at 1280 and 390 wide, the dark theme and a light one, into Temp/browse/history-visits-*.png (judged by eye).
 *
 *   node scripts/drive-history-visits.cjs [--out <folder>]     (its own mock server on 3353, stopped after)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = '3353';
const BASE = `http://localhost:${PORT}`;
const OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'Temp', 'browse');
const PERSON = 'mock-test-account';
const DAY = 86_400_000;

let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

function seed({ person, plays }) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }),
  );
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [person]: { userId: person, displayName: 'TEST ACCOUNT (MOCK)', bio: '', tags: [], comments: [], updatedAt: '2026-11-14T00:00:00.000Z', privacySeen: true } } }));
  if (window.localStorage.getItem('drive.seeded') === '1') return;
  window.localStorage.setItem('drive.seeded', '1');
  window.localStorage.setItem('debaser.plays.mock.v1', JSON.stringify(plays));
}

/** Made-up files in Takeout's shapes (no real YouTube download was on this machine). */
function files(dir) {
  const now = Date.now();
  const channels = ['Workshop Wanda', 'Bench Notes', 'Tape Loop'];
  const list = [];
  for (let n = 0; n < 24; n += 1) {
    const music = n % 6 === 5;
    list.push({
      header: music ? 'YouTube Music' : 'YouTube',
      title: `Watched ${music ? 'A tune' : 'Restoring a rusty lathe part'} ${n}`,
      titleUrl: `https://${music ? 'music' : 'www'}.youtube.com/watch?v=drive${String(n).padStart(6, '0')}`,
      subtitles: [{ name: channels[n % 3] }],
      time: new Date(now - (1 + Math.floor(n / 3)) * DAY - n * 600_000).toISOString(),
      products: [music ? 'YouTube Music' : 'YouTube'],
    });
  }
  list.push({ header: 'YouTube', title: 'Watched a video that has been removed', time: new Date(now - DAY).toISOString() });
  const history = path.join(dir, 'watch-history.json');
  const later = path.join(dir, 'Watch later-videos.csv');
  fs.writeFileSync(history, JSON.stringify(list));
  fs.writeFileSync(later, ['Video ID,Playlist video creation timestamp', 'later000001,2026-11-01T10:00:00+00:00', 'later000002,2026-11-02T10:00:00+00:00'].join('\n'));
  return { history, later };
}

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_PUBLIC_MOCK_DELAY_MS: '100' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}

function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}

async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      if ((await fetch(`${BASE}/forum`)).ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

let server = null;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'history-visits-'));
  const sample = files(dir);
  const plays = [
    { id: 'p1', kind: 'song', ref: '/assets/audio/a.mp3', title: 'A SONG FROM THE SITE', maker: 'ME', picture: null, how: 'yourself', whereLabel: 'MEDIA', whereHref: '/media', addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: new Date(Date.now() - 3_600_000).toISOString(), stoppedAt: null, leftAtSeconds: 30, lengthSeconds: 32 },
    { id: 'p2', kind: 'video', ref: 'https://vimeo.com/76979871', title: 'A VIDEO PLAYED HERE', maker: 'SOMEONE', picture: null, how: 'yourself', whereLabel: 'MEDIA', whereHref: '/media', addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: new Date(Date.now() - 7_200_000).toISOString(), stoppedAt: null, leftAtSeconds: 20, lengthSeconds: 200 },
  ];
  server = startServer();
  if (!(await waitForServer())) throw new Error(`the mock server on ${PORT} never answered`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const problems = [];
  let supabaseTried = 0;
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.route(/supabase\.(co|in)\//, (route) => {
      supabaseTried += 1;
      return route.abort();
    });
    await context.route(/\/api\/web\/live(\?|$)/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"items":[]}' }));
    await context.addInitScript(seed, { person: PERSON, plays });
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(String(error)));

    await page.goto(`${BASE}/forum?history=1`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await page.locator('[data-history-log]').waitFor({ timeout: 120_000 });
    await page.locator('[data-history-bring]').click();
    const said = () => page.locator('[data-history-bring-said]');
    const bring = async (paths) => {
      await page.locator('[data-history-bring-drop] input[type=file]').setInputFiles(paths);
      await said().waitFor({ timeout: 60_000 });
    };

    // V1.
    await bring([sample.history, sample.later]);
    const first = await said().textContent();
    assert.match(first, /26 CAME IN, 0 WERE ALREADY THERE, 1 COULD NOT BE READ\./, first);
    pass(`V1 two files in: "${first.trim()}" (24 watches + 2 Watch Later; the removed video could not be read)`);

    // V2.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-history-bring]').click();
    await bring([sample.history, sample.later]);
    const second = await said().textContent();
    assert.match(second, /0 CAME IN, 26 WERE ALREADY THERE, 1 COULD NOT BE READ\./, second);
    await page.locator('[data-history-bring]').click();
    const lines = await page.locator('[data-history-line^="v:"]').count();
    assert.equal(lines, 24, 'one line per watch, never two');
    pass(`V2 the same files again: "${second.trim()}"; ${lines} lines in the log`);

    // V2b (np2): the repository's own pause guard, not the window's. The pause is set in the browser's storage WITHOUT telling the window, so the
    // window thinks history is running and hands the file over; only the repository can refuse it. A Watch Later file of two NEW videos must
    // be turned away with the paused words and the kept Watch Later list must be exactly as it was.
    const laterKey = 'debaser.watch-later.mock.v1';
    const keptBefore = await page.evaluate((key) => window.localStorage.getItem(key), laterKey);
    const newer = path.join(path.dirname(sample.later), 'Watch later-videos.csv.new');
    const newerFile = path.join(path.dirname(newer), 'new', 'Watch later-videos.csv');
    fs.mkdirSync(path.dirname(newerFile), { recursive: true });
    fs.writeFileSync(newerFile, ['Video ID,Playlist video creation timestamp', 'later000091,2026-11-03T10:00:00+00:00', 'later000092,2026-11-04T10:00:00+00:00'].join('\n'));
    await page.locator('[data-history-bring]').click();
    await page.evaluate(() => window.localStorage.setItem('debaser.history.mock-paused.v1', '1'));
    await bring([newerFile]);
    const guarded = await said().textContent();
    assert.match(guarded, /SO NOTHING MORE WAS TAKEN/, `the repository refused a Watch Later import while paused: ${guarded}`);
    assert.doesNotMatch(guarded, /[1-9]\d* CAME IN/, 'nothing came in');
    assert.equal(await page.evaluate((key) => window.localStorage.getItem(key), laterKey), keptBefore, 'the kept Watch Later list is exactly as it was');
    await page.evaluate(() => window.localStorage.setItem('debaser.history.mock-paused.v1', '0'));
    await page.locator('[data-history-bring]').click();
    pass('V2b a Watch Later file is refused by the repository while paused (window not told), and nothing is kept');

    // V3: arrange and show.
    await page.locator('[data-history-by="source"]').click();
    const groups = await page.locator('[data-history-group]').allTextContents();
    assert.ok(groups.some((text) => /YOUTUBE MUSIC.*4 LINES/.test(text)) && groups.some((text) => /YOUTUBE.*20 LINES/.test(text)), `groups count: ${groups.join(' | ')}`);
    assert.ok(groups.some((text) => /DEBASER.*2 LINES/.test(text)), 'the site\'s own plays are a source too');
    await page.locator('[data-history-source="youtube-music"]').click();
    assert.equal(await page.locator('[data-history-line^="v:"]').count(), 4);
    assert.equal(await page.locator('[data-history-chips] [data-chip]').count(), 1);
    await page.locator('[data-chip="source:youtube-music"]').click();
    assert.equal(await page.locator('[data-history-chips]').count(), 0, 'the chip came off alone');
    await page.locator('[data-history-by="day"]').click();
    await page.locator('[data-history-search]').fill('tune');
    await page.waitForFunction(() => document.querySelectorAll('[data-history-line^="v:"]').length === 4, null, { timeout: 20_000 });
    await page.locator('[data-history-search]').fill('');
    pass('V3 ARRANGE BY SOURCE groups with counts of own lines; a SHOW chip narrows and comes off alone; search narrows');

    // Pictures: dark and default, wide and phone.
    const pictures = async (theme) => {
      await page.evaluate((id) => window.localStorage.setItem('debaser.site.theme.v3', id), theme);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-history-log]').waitFor({ timeout: 60_000 });
      await page.locator('[data-history-line]').first().waitFor({ timeout: 30_000 });
      await page.screenshot({ path: path.join(OUT, `history-visits-${theme}-1280.png`) });
      await page.locator('[data-history-by="source"]').click();
      await page.screenshot({ path: path.join(OUT, `history-visits-${theme}-1280-source.png`) });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `history-visits-${theme}-390.png`) });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(wide <= 1, `no sideways scroll at 390 (${theme}): ${wide}px over`);
      await page.setViewportSize({ width: 1280, height: 900 });
    };
    await pictures('dark');
    await pictures('sherbet-pink');
    pass('V6 pictures taken (dark and sherbet-pink, 1280 and 390), no sideways scroll at 390');

    // V4: [ X ] and FORGET THIS SITE.
    await page.evaluate(() => window.localStorage.setItem('debaser.site.theme.v3', 'dark'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-history-line^="v:"]').first().waitFor({ timeout: 30_000 });
    await page.locator('[data-history-line^="v:"] [data-history-remove]').first().click();
    await page.waitForFunction(() => document.querySelectorAll('[data-history-line^="v:"]').length === 23, null, { timeout: 20_000 });
    await page.locator('[data-history-line^="v:"] button[aria-expanded]').first().click();
    const forget = page.locator('[data-history-forget-site]').first();
    await forget.click();
    assert.match(await forget.textContent(), /YES, FORGET THIS SITE/, 'asks first');
    await forget.click();
    await page.waitForFunction(() => document.querySelectorAll('[data-history-line^="v:"]').length < 23, null, { timeout: 20_000 });
    const left = await page.locator('[data-history-line^="v:"]').count();
    // The words say what was done: the count is the log's lines AND the Watch Later lines (23 + 2), and no youtube.com Watch Later line is left.
    const forgotten = await page.locator('[data-history-said]').textContent();
    assert.match(forgotten, /(\d+) LINES ERASED \(WATCH LATER INCLUDED\)/, forgotten);
    assert.equal(Number(forgotten.match(/(\d+) LINES ERASED/)[1]), 25, `23 log lines + 2 Watch Later lines: ${forgotten}`);
    const laterLeft = await page.evaluate(() => JSON.parse(window.localStorage.getItem('debaser.watch-later.mock.v1') ?? '[]'));
    assert.equal(laterLeft.filter((row) => /youtube\.com/.test(row.address)).length, 0, 'no youtube.com Watch Later line is left');
    pass(`V4 [ X ] took one line out (23 left); FORGET THIS SITE asked twice then left ${left} lines`);
    await page.locator('[data-history-bring]').click();
    await bring([sample.history, sample.later]);
    const refused = await said().textContent();
    assert.match(refused, /0 CAME IN, 0 WERE ALREADY THERE/, `after FORGET nothing comes in again, Watch Later included: ${refused}`);
    pass(`V4b the same file after FORGET: "${refused.trim()}"`);

    // V5: pause.
    await page.locator('[data-history-bring]').click();
    await page.locator('[data-history-pause]').click();
    await page.locator('[data-history-bring]').click();
    await bring([sample.history, sample.later]);
    await page.waitForFunction(() => document.querySelector('[data-history-bring-said]')?.textContent.includes('PAUSED'), null, { timeout: 10_000 });
    const paused = await said().textContent();
    assert.match(paused, /HISTORY IS PAUSED, SO NOTHING IS TAKEN/, paused);
    assert.doesNotMatch(paused, /CAME IN/, 'a paused drop box reads nothing, Watch Later included');
    pass(`V5 a file dropped while paused says so and keeps nothing: "${paused.trim()}"`);
    await context.close();
  } finally {
    await browser.close();
  }
  assert.equal(supabaseTried, 0, 'nothing tried to reach Supabase');
  assert.deepEqual(problems, [], 'no page errors');
  console.log(`\ndrive-history-visits: ${passed} passed`);
})()
  .catch((error) => {
    console.error(`DRIVE HISTORY VISITS FAILED: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => stopServer(server));
