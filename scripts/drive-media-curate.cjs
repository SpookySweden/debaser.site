/*
 * CURATE, the desk for MEDIA's feed (Luke, 2026-12-20), in a real browser on a local mock server it starts itself (with the owner's local
 * door open, SCREENS_DEV_OPEN=1, and a marks folder of its own):
 *   node scripts/drive-media-curate.cjs [--theme dark] [--shots <dir>]
 *   C1. a round is 50 different results, each with three keys on one line, none pressed
 *   C2. GOOD, INVESTIGATE with a note, and HIDE are kept in the file; a second press takes one back; nothing on the page moves
 *   C3. after a reload the marked ones are not shown again, and the count of marks ever made stands
 *   C4. MEDIA: the hidden one is gone from the feed, for a fresh visitor too; the GOOD one is still there
 *   C7. NEXT 50: fifty others, from the top, and a mark from the first round stays kept
 *   C8. two quick presses on one card end as the last one, even when the first is slow to be kept; a note whose save fails is not lost, and
 *       pressing again keeps it; typing a note and pressing INVESTIGATE keeps both; a hidden one can be put back from the list at the foot,
 *       where nothing moves under the pointer and a put-back that was not kept says so; a failed press then a kept one end as the kept one
 *   C9. with the browser's own cache at work: hidden, then MEDIA opened twice, it stays hidden
 *   C5. refused by the server (who is refused: Temp/check-media-curation.cjs), the page shows nothing
 *   C6. keyboard: 3 on a card hides it; 390 wide: no sideways scroll
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const ROOT = join(__dirname, '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const THEME = opt('--theme', null);
const SHOTS = opt('--shots', null);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MARKS_DIR = fs.mkdtempSync(join(os.tmpdir(), 'drive-media-curate-'));
const PORT = 3364;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail === '' ? '' : ` :: ${detail}`}`);
};
const kept = () => {
  try {
    return JSON.parse(fs.readFileSync(join(MARKS_DIR, 'marks.json'), 'utf8'));
  } catch {
    return [];
  }
};
const until = async (what, test, ms = 15_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await test()) return true;
  console.log(`  (waited ${ms} ms for: ${what})`);
  return false;
};
const isFree = (port) =>
  new Promise((done) => {
    const probe = net.createServer();
    probe.once('error', () => done(false));
    probe.once('listening', () => probe.close(() => done(true)));
    probe.listen(port);
  });

async function serve() {
  let port = PORT;
  while (!(await isFree(port))) port += 1;
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', SCREENS_DEV_OPEN: '1', NEXT_PUBLIC_WEB_MOCK_MORE: '160', MEDIA_CURATION_DIR: MARKS_DIR };
  for (const name of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  const server = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(port)], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let said = '';
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (words) => (said = `${said}${words}`.slice(-2000)));
  let ended = false;
  server.on('exit', () => (ended = true));
  const base = `http://localhost:${port}`;
  const stop = () => {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    else server.kill();
  };
  const up = await until('the mock server', async () => ended || (await fetch(`${base}/forum`).catch(() => null))?.ok === true, 240_000);
  if (!up || ended) {
    if (!ended) stop();
    throw new Error(`the mock server ${ended ? 'stopped by itself' : 'never answered'}:\n${said}`);
  }
  return { base, stop };
}

const cards = (page) => page.$$eval('[data-curate-card]', (all) => all.map((card) => ({ key: card.dataset.curateCard, id: card.dataset.curateId, mark: card.dataset.curateMark, keys: card.querySelectorAll('[data-curate-key]').length, top: Math.round(card.getBoundingClientRect().top - card.parentElement.getBoundingClientRect().top) })));
const keyOn = (page, key, mark) => page.locator(`[data-curate-card="${key.replace(/"/g, '\\"')}"] [data-curate-key="${mark}"]`);
const feedIds = async (context, base) => {
  const page = await context.newPage();
  await page.goto(`${base}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForSelector('ul[aria-label="Items picked for you"] > li', { timeout: 180_000 });
  await sleep(2500);
  // MEDIA prints a row's id on its title, tidied (rowTitleId, media-card/card-parts.tsx).
  const ids = await page.$$eval('ul[aria-label="Items picked for you"] [id]', (all) => all.map((one) => one.id));
  await page.close();
  return (id) => ids.some((one) => one.endsWith(id.replace(/[^A-Za-z0-9_-]/g, '-')));
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  // `plain`: no route at all, because a browser driven with one keeps no cache, and the cache is what C9 is about.
  const fresh = async (viewport = { width: 1280, height: 900 }, plain = false) => {
    const context = await browser.newContext({ viewport });
    if (!plain) await context.route(/supabase\.(co|in)\//, (route) => route.abort());
    await context.addInitScript((theme) => {
      window.localStorage.setItem('debaser.tour.v2', 'skipped');
      window.localStorage.setItem('debaser.lost-account.never.v1', '1');
      if (theme !== null) window.localStorage.setItem('debaser.site.theme.v3', theme);
    }, THEME);
    return context;
  };
  const site = await serve();
  try {
    const context = await fresh();
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(String(error).split('\n')[0]));
    const openDesk = async () => {
      await page.goto(`${site.base}/admin/curate`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      await page.waitForSelector('[data-curate-card]', { timeout: 180_000 });
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /KEEP THESE SETTINGS/.test(b.textContent ?? ''))?.click());
      await sleep(800);
    };

    console.log('C1. a round');
    await openDesk();
    const first = await cards(page);
    check(first.length === 50, 'a round of 50', `${first.length}`);
    check(new Set(first.map((card) => card.key)).size === first.length, 'no result twice');
    check(first.every((card) => card.keys === 3 && card.mark === ''), 'three keys on each, none pressed');
    const links = await page.$$eval('[data-curate-card] a[target="_blank"]', (all) => all.length);
    // The long feed's extra rows carry made-up addresses, which the site rightly gives no link.
    check(links >= 10, 'titles open at their source', `${links} of ${first.length}`);
    const lines = await page.$$eval('[data-curate-card]', (all) => all.filter((card) => new Set([...card.querySelectorAll('[data-curate-key]')].map((key) => Math.round(key.getBoundingClientRect().top))).size > 1).length);
    check(lines === 0, 'the three keys stand on one line at 1280 wide', `${lines} cards break`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `${THEME ?? 'default'}-round.png`) });

    console.log('C2. the marks');
    const [good, look, hide, back] = first;
    await keyOn(page, good.key, 'good').click();
    await keyOn(page, look.key, 'investigate').click();
    await page.locator(`[data-curate-card="${look.key}"] [data-curate-note]`).fill('wrong picture');
    await page.keyboard.press('Enter');
    await keyOn(page, hide.key, 'hide').click();
    await keyOn(page, back.key, 'good').click();
    await until('the fourth mark', () => kept().length === 4);
    await keyOn(page, back.key, 'good').click();
    await until('it taken back', () => kept().length === 3 && kept().some((row) => row.note !== ''));
    const file = Object.fromEntries(kept().map((row) => [row.key, row]));
    check(file[good.key]?.mark === 'good' && file[look.key]?.mark === 'investigate' && file[hide.key]?.mark === 'hide' && file[back.key] === undefined, 'GOOD, INVESTIGATE and HIDE are in the file, the one taken back is not');
    check(file[look.key]?.note === 'wrong picture' && file[look.key]?.title !== '' && file[look.key]?.url !== '', 'with the note, the title and the address');
    const after = await cards(page);
    check(after.every((card, at) => card.key === first[at].key && card.top === first[at].top), 'no card moved');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `${THEME ?? 'default'}-marked.png`) });

    await page.locator('[data-curate-card]').nth(20).scrollIntoViewIfNeeded();
    await sleep(300);
    const gap = await page.evaluate(() => {
      const bar = document.querySelector('[data-curate-counts]');
      let pane = bar.parentElement;
      while (pane !== null && !/auto|scroll/.test(getComputedStyle(pane).overflowY)) pane = pane.parentElement;
      return Math.round(bar.getBoundingClientRect().top - pane.getBoundingClientRect().top);
    });
    check(Math.abs(gap) <= 1, 'scrolled down, the counts stand at the very top, with no card above them', `${gap}px`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `${THEME ?? 'default'}-scrolled.png`) });

    console.log('C6a. the keyboard');
    const typed = first[4];
    await keyOn(page, typed.key, 'good').focus();
    await page.keyboard.press('3');
    check(await until('3 to hide', () => kept().some((row) => row.key === typed.key && row.mark === 'hide')), '3 on a card hides it');

    console.log('C3. a reload');
    await openDesk();
    const second = await cards(page);
    check([good, look, hide, typed].every((card) => second.every((other) => other.key !== card.key)), 'the marked ones are not asked about again');
    check(second.some((card) => card.key === back.key), 'the one taken back is');
    const ever = await page.textContent('[data-curate-all]');
    check(/1 · 1 · 2/.test(ever ?? ''), 'the marks ever made are counted', ever ?? '');

    console.log('C7. NEXT 50');
    await page.locator('[data-curate-next]').last().click();
    await page.waitForSelector('[data-curate-round="2"]', { timeout: 60_000 });
    const third = await cards(page);
    check(third.length === 50 && third.every((card) => second.every((other) => other.key !== card.key)), 'fifty others', `${third.length}`);
    check(third.every((card) => card.mark === ''), 'none pressed');
    check(await page.locator('[data-curate-next]').first().isVisible() && (await page.locator('[data-curate-card]').first().evaluate((card) => { const box = card.getBoundingClientRect(); return box.top >= 0 && box.top < window.innerHeight; })), 'from the top');
    check(kept().length === 4, 'the marks stay', `${kept().length}`);

    console.log("C4. MEDIA's feed");
    const visitor = await fresh();
    // A slow line: the hidden list answers two seconds late, and a first visit must still not show what it hides.
    await visitor.route(/\/api\/web\/curated/, async (route) => {
      await sleep(2000);
      await route.continue();
    });
    for (const [who, shows] of [['the same browser', await feedIds(context, site.base)], ['a fresh visitor on a slow line', await feedIds(visitor, site.base)]]) {
      check(shows(good.id), `${who}: the GOOD one is in the feed`);
      check(!shows(hide.id) && !shows(typed.id), `${who}: the hidden ones are not`);
    }
    fs.renameSync(join(MARKS_DIR, 'marks.json'), join(MARKS_DIR, 'aside.json'));
    const unmarked = await fresh();
    const back2 = await feedIds(unmarked, site.base);
    check(back2(hide.id) && back2(typed.id), 'and with no marks kept, a fresh visitor has them back (so the lines above can fail)');
    fs.renameSync(join(MARKS_DIR, 'aside.json'), join(MARKS_DIR, 'marks.json'));

    console.log('C8. quick presses, a failed save, putting back');
    const busy = await fresh();
    const desk = await busy.newPage();
    await desk.goto(`${site.base}/admin/curate`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await desk.waitForSelector('[data-curate-card]', { timeout: 180_000 });
    await desk.evaluate(() => [...document.querySelectorAll('button')].find((b) => /KEEP THESE SETTINGS/.test(b.textContent ?? ''))?.click());
    await sleep(800);
    const [quick, noted, typedOver, mixed] = await cards(desk);
    const marked = (key) => kept().find((row) => row.key === key);
    let held = 0;
    let failing = false;
    let answered = 0;
    desk.on('response', (response) => { if (response.request().method() === 'POST' && response.url().includes('/api/admin/curate')) answered += 1; });
    await busy.route(/\/api\/admin\/curate/, async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      if (failing) return route.fulfill({ status: 500, json: { error: 'x' } });
      if (held++ === 0) await sleep(1500);
      return route.continue();
    });
    await keyOn(desk, quick.key, 'good').click();
    await keyOn(desk, quick.key, 'hide').click();
    await until('both presses answered', () => answered >= 2);
    check(marked(quick.key)?.mark === 'hide', 'GOOD then HIDE at once: HIDE is what is kept', marked(quick.key)?.mark ?? 'nothing');
    await keyOn(desk, noted.key, 'investigate').click();
    await until('INVESTIGATE kept', () => marked(noted.key)?.mark === 'investigate');
    failing = true;
    await desk.locator(`[data-curate-card="${noted.key}"] [data-curate-note]`).fill('dead link');
    await desk.keyboard.press('Enter');
    await desk.waitForSelector(`[data-curate-card="${noted.key}"] [role="alert"]`, { timeout: 15_000 });
    check((await desk.textContent(`[data-curate-card="${noted.key}"] [role="alert"]`))?.includes('dead link') === true, 'a note that could not be kept is still on the card');
    failing = false;
    await keyOn(desk, noted.key, 'investigate').click();
    await until('the note', () => marked(noted.key)?.note === 'dead link', 6000);
    check(marked(noted.key)?.mark === 'investigate' && marked(noted.key)?.note === 'dead link', 'pressing again keeps it, mark and note', JSON.stringify({ mark: marked(noted.key)?.mark, note: marked(noted.key)?.note }));
    const putBack = desk.locator(`[data-curate-put-back="${quick.key}"]`);
    await desk.locator('[data-curate-hidden] summary').click();
    const rows = () => desk.$$eval('[data-curate-put-back]', (all) => all.map((key) => key.getAttribute('data-curate-put-back')).join(' '));
    const listed = await rows();
    failing = true;
    await putBack.click();
    check(await until('NOT SAVED in the list', async () => (await desk.locator('[data-curate-hidden] [role="alert"]').count()) === 1, 6000), 'a put-back that was not kept says so in the list');
    failing = false;
    await putBack.click();
    await until('it put back', () => marked(quick.key) === undefined, 6000);
    check(marked(quick.key) === undefined, 'a hidden one is put back from the list at the foot');
    check((await rows()) === listed && (await putBack.count()) === 1 && (await putBack.isDisabled()), 'and its row stays where it was, its key done with, so a second press cannot put back another');

    await keyOn(desk, typedOver.key, 'investigate').click();
    await until('INVESTIGATE kept', () => marked(typedOver.key)?.mark === 'investigate');
    await desk.locator(`[data-curate-card="${typedOver.key}"] [data-curate-note]`).fill('old news');
    await keyOn(desk, typedOver.key, 'investigate').click();
    await until('the typed note', () => marked(typedOver.key)?.note === 'old news', 4000);
    await sleep(500);
    check(marked(typedOver.key)?.mark === 'investigate' && marked(typedOver.key)?.note === 'old news', 'a note typed, then INVESTIGATE pressed: both are kept', JSON.stringify(marked(typedOver.key)?.note ?? 'nothing kept'));

    failing = true;
    await keyOn(desk, mixed.key, 'good').click();
    await desk.waitForSelector(`[data-curate-card="${mixed.key}"] [role="alert"]`, { timeout: 15_000 });
    failing = false;
    await keyOn(desk, mixed.key, 'hide').click();
    await until('HIDE after a failed GOOD', () => marked(mixed.key)?.mark === 'hide', 6000);
    await sleep(300);
    const ends = (await cards(desk)).find((card) => card.key === mixed.key)?.mark;
    check(marked(mixed.key)?.mark === 'hide' && ends === 'hide' && (await desk.locator(`[data-curate-card="${mixed.key}"] [role="alert"]`).count()) === 0, 'GOOD not kept, then HIDE: HIDE is kept and shown, with nothing left to say');

    console.log("C9. the browser's own cache");
    const plain = await fresh(undefined, true);
    const own = await plain.newPage();
    await own.goto(`${site.base}/admin/curate`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await own.waitForSelector('[data-curate-card]', { timeout: 180_000 });
    await own.evaluate(() => [...document.querySelectorAll('button')].find((b) => /KEEP THESE SETTINGS/.test(b.textContent ?? ''))?.click());
    await sleep(800);
    const [gone] = await cards(own);
    await keyOn(own, gone.key, 'hide').click();
    await until('HIDE kept', () => marked(gone.key)?.mark === 'hide');
    await sleep(500);
    check(!(await feedIds(plain, site.base))(gone.id), 'hidden, then MEDIA: it is gone');
    check(!(await feedIds(plain, site.base))(gone.id), 'MEDIA again: still gone');

    console.log('C6b. 390 wide');
    const narrow = await fresh({ width: 390, height: 844 });
    const small = await narrow.newPage();
    await small.goto(`${site.base}/admin/curate`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await small.waitForSelector('[data-curate-card], [data-phone-shell]', { timeout: 180_000 });
    check(await small.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'nothing scrolls sideways');
    if (SHOTS) await small.screenshot({ path: join(SHOTS, `${THEME ?? 'default'}-390.png`) });
    check(problems.length === 0, 'no page errors', problems.join(' | '));

    console.log('C5. refused');
    const refused = await fresh();
    await refused.route(/\/api\/admin\/curate/, (route) => route.fulfill({ status: 403, json: { error: 'Not available.' } }));
    const stranger = await refused.newPage();
    await stranger.goto(`${site.base}/admin/curate`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await stranger.waitForSelector('text=NOT FOR THIS ACCOUNT.', { timeout: 180_000 }).catch(() => undefined);
    check((await stranger.textContent('body'))?.includes('NOT FOR THIS ACCOUNT.') === true && (await stranger.$$('[data-curate-card]')).length === 0, 'says it is not for this account, and shows no results');
  } finally {
    site.stop();
    await browser.close();
    fs.rmSync(MARKS_DIR, { recursive: true, force: true });
  }
  console.log(`drive-media-curate: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
