/*
 * LEAGUEBOT's TIME tab (SPEC-leaguebot-timescale.md, step 1) in a real browser, on a local dev server with LEAGUEBOT's
 * data on mock (the recorded game, varied ten ways per player: fixtures/mock-answers.ts mockTimeGames). Riot's Data
 * Dragon is read for real (names, icons, stats), as on the site. The drive checks:
 *
 *   1. the TIME tab opens on the most played champion at minute 15, with the sample and patch in the strip;
 *   2. the scale: an arrow steps a minute, a number key jumps (2 = minute 10), End goes to the last minute (where fewer
 *      games are still going and the strip says so), a stop key under the track jumps, and every move changes the
 *      headline and the numbers at once;
 *   3. PIN at 10, move to 20: every big number shows its change since 10, gold going up;
 *   4. the chunks: ITEMS and STATS open, STATS has the worked-out panel and its note, SKILLS opens with one press;
 *   5. a reload brings back the minute and the open chunks;
 *   6. a player with three games, one game, none, and U.GG down each say so plainly;
 *   8. step 2: a bare /leaguebot comes back on the last player, tab and minute; LOOKED UP HERE lists the last few; each
 *      tab says WHAT'S HERE; the keys show their keyboard keys;
 *   9. step 2: a Riot ID not found offers the server its tag belongs to and the nearby ones as keys (one press finds the
 *      player there); a name with no tag is offered with the server's usual tag; a source down offers TRY AGAIN, and so
 *      does a look-up that fails outright; each TRY AGAIN really asks again (the READING line is seen);
 *  10. step 2: with nothing remembered, a champion on its own: type, pick, one press, the top players' level, gold and CS
 *      at the scale's minute; a reload keeps the champion and a lane that isn't the first one; when the top players'
 *      games can't be read, the usual build says why; CLEAR LIST empties the list;
 *   7. at 390 wide nothing scrolls sideways; no errors in the console (run last).
 *
 *   node scripts/drive-leaguebot-time.cjs --serve [--port 3361] [--shots]   (starts and stops its own mock dev server)
 *   node scripts/drive-leaguebot-time.cjs --base http://localhost:3361        (a server already running)
 */
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3361');
const BASE = opt('--base', `http://localhost:${PORT}`);
const SERVE = args.includes('--serve');
const SHOTS = args.includes('--shots') ? join('Temp', 'browse', 'leaguebot-time') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
let passed = 0;
const check = (ok, what) => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '' };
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

/** Notes whether the look-up's READING line ever shows from now on (the mock answers in a quarter of a second). */
async function watchReading(page) {
  await page.evaluate(() => {
    window.__sawReading = false;
    const look = () => {
      if (/READING OP\.GG AND U\.GG/.test(document.body.innerText)) window.__sawReading = true;
    };
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
}

/** Waits until READING has shown and gone again: a request really went out and came back. */
async function readAgain(page) {
  await page.waitForFunction(() => window.__sawReading === true && !/READING OP\.GG AND U\.GG/.test(document.body.innerText), null, { timeout: 20000 });
}

async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/leaguebot`);
      if (response.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return false;
}

const text = (page, selector) => page.locator(selector).first().innerText().catch(() => '');

async function openTime(page, riotId) {
  await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent(riotId)}&server=EUW`, { waitUntil: 'domcontentloaded' });
  await page.locator('#lb-tab-time').waitFor({ timeout: 60000 });
  await page.locator('#lb-tab-time').click();
  await page.locator('[data-leaguebot-time]').waitFor({ timeout: 20000 });
  // the sample has come when the strip stops saying it is reading
  await page.waitForFunction(() => !document.querySelector('[data-time-sample]')?.textContent?.includes('READING'), null, { timeout: 20000 });
}

(async () => {
  const server = SERVE ? startServer() : null;
  let browser;
  try {
    if (!(await waitForServer())) throw new Error(`no dev server at ${BASE}`);
    browser = await chromium.launch({ executablePath: findChrome(), headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && !/Failed to load resource|favicon/i.test(message.text())) errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(String(error)));

    console.log('1. the tab opens');
    await openTime(page, 'MOCK PLAYER#EUW');
    await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.time.v1'));
    await openTime(page, 'MOCK PLAYER#EUW');
    check((await text(page, '[data-time-minute]')).includes('MINUTE 15'), 'opens at minute 15');
    const strip = await text(page, '[data-time-sample]');
    check(/LAST 10 GAMES ON/.test(strip) && /PATCH \d+\.\d+/.test(strip), `the strip names the sample and patch: ${strip}`);
    check((await page.locator('[data-time-strip] button[aria-pressed="true"]').count()) === 1, 'one champion picked');

    console.log('2. the scale');
    const head15 = await text(page, '[data-time-headline]');
    const nums15 = await text(page, '[data-time-numbers]');
    check(/^Minute 15: level \d+, [\d,]+ gold/.test(head15), `headline: ${head15}`);
    await page.locator('[data-time-slider]').focus();
    await page.keyboard.press('ArrowRight');
    check((await text(page, '[data-time-minute]')).includes('MINUTE 16'), 'an arrow steps to 16');
    check((await text(page, '[data-time-headline]')) !== head15 && (await text(page, '[data-time-numbers]')) !== nums15, 'the headline and numbers follow');
    check((await page.locator('[data-time-slider]').getAttribute('aria-valuetext')) === 'Minute 16', 'the slider says its minute in words');
    await page.keyboard.press('2');
    check((await text(page, '[data-time-minute]')).includes('MINUTE 10'), 'key 2 jumps to minute 10');
    await page.keyboard.press('End');
    const lastText = await text(page, '[data-time-minute]');
    const going = await text(page, '[data-time-going]');
    check(/MINUTE (2\d)/.test(lastText) && /OF 10 GAMES STILL GOING/.test(going), `End goes to the last minute (${lastText}), and the strip says: ${going}`);
    await page.locator('[data-time-stop="5"]').click();
    check((await text(page, '[data-time-minute]')).includes('MINUTE 5'), 'the [5] key jumps to minute 5');
    const named = await page.locator('[data-time-stop="1ST ITEM"]').count();
    check(named === 1, 'a [1ST ITEM] stop is offered');
    await page.locator('[data-time-slider]').focus();
    await page.keyboard.press('PageUp');
    const upTo = Number((await text(page, '[data-time-minute]')).replace(/\D/g, ''));
    const stopMinutes = (await page.locator('[data-time-stop]').allInnerTexts()).map((t) => Number(t.replace(/.*?(\d+)\]$/, '$1'))).filter((n) => n > 5);
    check(upTo === Math.min(...stopMinutes), `Page Up from 5 goes to the next stop (${upTo})`);
    await page.keyboard.press('Home');
    check((await text(page, '[data-time-minute]')).trim() === 'MINUTE 1', 'Home goes to minute 1');

    console.log('3. pin and compare');
    await page.locator('[data-time-stop="10"]').click();
    await page.locator('[data-time-pin]').first().click();
    await page.locator('[data-time-stop="20"]').click();
    const changes = await page.locator('[data-time-change]').allInnerTexts();
    check(changes.length === 4 && changes.every((c) => c.includes('SINCE 10')), `four changes since 10: ${changes.join(' | ')}`);
    check(/^\+/.test(changes[1] ?? ''), 'gold went up since 10');

    console.log('4. the chunks');
    check(await page.locator('[data-time-items] li').count().then((n) => n >= 1), 'ITEMS lists items held');
    const stats = await page.locator('[data-time-stats] > div').count();
    check(stats >= 8, `STATS shows ${stats} rows`);
    check((await text(page, '[data-time-chunk="stats"]')).includes('NO RUNES OR TEMPORARY EFFECTS'), 'the panel says what it leaves out');
    const skillsKey = page.locator('[data-time-chunk="skills"] button');
    check((await skillsKey.getAttribute('aria-expanded')) === 'false', 'SKILLS starts closed');
    await skillsKey.click();
    check((await skillsKey.getAttribute('aria-expanded')) === 'true' && /^[QWER]( [QWER])+$/.test(await text(page, '[data-time-skills]')), `SKILLS opens: ${await text(page, '[data-time-skills]')}`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'time-1280.png'), fullPage: true });

    console.log('5. remembered');
    await openTime(page, 'MOCK PLAYER#EUW');
    check((await text(page, '[data-time-minute]')).includes('MINUTE 20'), 'the minute comes back');
    check((await page.locator('[data-time-chunk="skills"] button').getAttribute('aria-expanded')) === 'true', 'SKILLS is still open');

    console.log('5b. VS TOP PLAYERS, only on a press');
    check((await page.locator('[data-time-top-label]').count()) === 0, 'nothing about top players before the press');
    await page.locator('[data-time-top-ask]').click();
    await page.locator('[data-time-top-label]').waitFor({ timeout: 10000 });
    const topLabel = await text(page, '[data-time-top-label]');
    check(/^TOP PLAYERS · 6 GAMES · 3 PLAYERS/.test(topLabel), `labelled with the real count: ${topLabel}`);
    const topRows = await page.locator('[data-time-top-rows] > div').allInnerTexts();
    check(topRows.length === 3 && topRows.every((r) => /AT 20/.test(r) && /YOU/.test(r) && /TOP PLAYERS · [+-]/.test(r)), `you and them at 20, with the gap: ${topRows.map((r) => r.replace(/\s+/g, ' ')).join(' | ')}`);
    await page.locator('[data-time-stop="10"]').click();
    check((await page.locator('[data-time-top-rows] > div').first().innerText()).includes('AT 10'), 'the comparison follows the scale');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'time-top.png'), fullPage: true });

    console.log('6. thin, empty and down');
    await openTime(page, 'PLAYER 3#EUW');
    check((await text(page, '[data-time-sample]')).includes('LAST 3 GAMES'), 'three games');
    await page.locator('[data-time-top-ask]').click();
    await page.locator('[data-time-top-build]').waitFor({ timeout: 10000 });
    const fallback = await text(page, '[data-time-top-build]');
    check(/couldn't be read/.test(fallback) && /USUAL BUILD/.test(fallback) && /WITHOUT TIMES/.test(fallback) && (await page.locator('[data-time-top-label]').count()) === 0, `sources down: the usual build, and why: ${fallback.replace(/\s+/g, ' ').slice(0, 160)}`);
    await openTime(page, 'PLAYER 1#EUW');
    check((await text(page, '[data-time-scale]')).includes('FROM ONE GAME: READ IT LOOSELY'), 'one game: read loosely');
    await openTime(page, 'PLAYER 7#EUW');
    check((await page.locator('[data-time-empty]').count()) === 1, `none: ${await text(page, '[data-time-empty]')}`);
    await openTime(page, 'blocked player#EUW');
    check((await text(page, '[data-leaguebot-time]')).includes("U.GG didn't answer"), 'U.GG down says so');
    await page.locator('[data-time-again]').click();
    check((await text(page, '[data-time-sample]')).includes('READING'), 'TRY AGAIN starts reading again');
    await page.waitForFunction(() => !document.querySelector('[data-time-sample]')?.textContent?.includes('READING'), null, { timeout: 20000 });
    check((await page.locator('[data-time-again]').count()) === 1, 'TRY AGAIN asks again (and is offered again while U.GG is down)');

    console.log('8. step 2: where you were comes back');
    await openTime(page, 'MOCK PLAYER#EUW');
    await page.locator('[data-time-stop="5"]').click();
    await page.goto(`${BASE}/leaguebot`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-leaguebot-time]').waitFor({ timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector('[data-time-sample]')?.textContent?.includes('READING'), null, { timeout: 20000 });
    check((await text(page, '#lb-player')).includes('MOCK PLAYER'), 'a bare /leaguebot opens on the last player looked up');
    check((await page.locator('#lb-tab-time').getAttribute('aria-selected')) === 'true', 'on the last tab (TIME)');
    check((await text(page, '[data-time-minute]')).trim() === 'MINUTE 5', 'at the last minute (5)');
    const recentKeys = await page.locator('[data-leaguebot-recent] button[aria-pressed]').allInnerTexts();
    check(recentKeys[0]?.includes('MOCK PLAYER#EUW · EUW') && recentKeys.length >= 3 && recentKeys.length <= 5, `LOOKED UP HERE lists the last few, newest first: ${recentKeys.join(' ')}`);
    check((await text(page, '[data-leaguebot-whats-here]')).startsWith("WHAT'S HERE: SHOWS THIS PLAYER'S AVERAGE"), `the tab says what is here: ${await text(page, '[data-leaguebot-whats-here]')}`);
    await page.locator('#lb-tab-stats').click();
    check((await text(page, '[data-leaguebot-whats-here]')).includes('RANKED NUMBERS'), 'and says it again for STATS');
    check((await page.locator('form button[type="submit"]').first().innerText()).includes('ENTER'), 'the look-up key shows its keyboard key');
    await page.locator('#lb-tab-time').click();
    await page.locator('[data-time-keys]').waitFor({ timeout: 20000 });
    check((await text(page, '[data-time-keys]')).includes('PAGE UP / DOWN'), 'the scale shows its keyboard keys');

    console.log('9. step 2: kinder when something is wrong');
    await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent('elsewhere one#EUW')}&server=EUW`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-leaguebot-fixes]').waitFor({ timeout: 60000 });
    const notFound = await text(page, '[data-leaguebot-status]');
    const offers = await page.locator('[data-leaguebot-fixes] button').allInnerTexts();
    check(/Not found on EUW/.test(notFound) && /Try EUNE or TR\?/.test(notFound), `not found says where it looked and what to try: ${notFound}`);
    check(offers.join(' ') === '[ TRY EUNE ] [ TRY TR ]', `the fixes are keys: ${offers.join(' ')}`);
    await page.locator('[data-leaguebot-fixes] button', { hasText: 'TRY EUNE' }).click();
    await page.locator('#lb-player').waitFor({ timeout: 20000 });
    check((await text(page, '[data-leaguebot-player]')).includes('EUNE') && page.url().includes('server=EUNE'), 'TRY EUNE finds the player there');
    check((await page.locator('#lb-server').inputValue()) === 'EUNE', 'and the server box follows');
    await page.locator('#lb-riot-id').fill('nobody here');
    await page.locator('#lb-riot-id').press('Enter');
    await page.locator('[data-leaguebot-fixes]').waitFor({ timeout: 20000 });
    const tagOffer = await page.locator('[data-leaguebot-fixes] button').allInnerTexts();
    check(/No tag/.test(await text(page, '[data-leaguebot-status]')) && tagOffer.join(' ') === '[ TRY nobody here#EUNE ]', `no tag: the server's usual tag is offered: ${tagOffer.join(' ')}`);
    await page.locator('[data-leaguebot-fixes] button').first().click();
    await page.waitForFunction(() => /Not found on EUNE/.test(document.querySelector('[data-leaguebot-status]')?.textContent ?? ''), null, { timeout: 20000 });
    check(true, 'pressing it looks that Riot ID up');
    await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent('broken one#EUW')}&server=EUW`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-leaguebot-notes]').waitFor({ timeout: 60000 });
    const down = await text(page, '[data-leaguebot-notes]');
    check(/Neither OP.GG nor U.GG answered/.test(down) && (await page.locator('[data-leaguebot-notes-again]').count()) === 1, `a source down says which, with TRY AGAIN: ${down.replace(/\s+/g, ' ').slice(0, 120)}`);
    await watchReading(page);
    await page.locator('[data-leaguebot-notes-again]').click();
    await readAgain(page);
    check((await text(page, '#lb-player')).includes('broken one'), 'TRY AGAIN asks again (READING seen) and keeps the player on screen');
    await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent('down one#EUW')}&server=EUW`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-leaguebot-again]').waitFor({ timeout: 60000 });
    check(/Something went wrong/.test(await text(page, '[data-leaguebot-status]')), `a look-up that fails outright says so, with TRY AGAIN: ${await text(page, '[data-leaguebot-status]')}`);
    await watchReading(page);
    await page.locator('[data-leaguebot-again]').click();
    await readAgain(page);
    check((await page.locator('[data-leaguebot-again]').count()) === 1, 'its TRY AGAIN asks again (READING seen), and offers itself again when it fails again');

    console.log('10. step 2: a champion without a player');
    await page.evaluate(() => {
      localStorage.removeItem('debaser.leaguebot.v1');
      localStorage.removeItem('debaser.leaguebot.alone.v1');
    });
    await page.goto(`${BASE}/leaguebot`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-leaguebot-alone]').waitFor({ timeout: 60000 });
    check((await page.locator('[data-leaguebot-recent]').count()) === 0 && (await page.locator('#lb-player').count()) === 0, 'with nothing remembered, nobody is looked up and no list shows');
    check((await page.locator('#lb-riot-id').getAttribute('placeholder')) === 'Name#TAG', 'the box suggests no person, only the shape');
    await page.locator('[data-alone-find]').fill('ah');
    const foundNames = await page.locator('[data-alone-found] button').allInnerTexts();
    check(foundNames.includes('AHRI'), `typing finds champions: ${foundNames.join(', ')}`);
    await page.locator('[data-alone-found] button', { hasText: 'AHRI' }).click();
    await page.locator('[data-alone-ask]').click();
    await page.locator('[data-alone-label]').waitFor({ timeout: 10000 });
    check(/^TOP PLAYERS · 6 GAMES · 3 PLAYERS/.test(await text(page, '[data-alone-label]')), `labelled with the real count: ${await text(page, '[data-alone-label]')}`);
    const aloneCells = await page.locator('[data-alone-numbers] > div').allInnerTexts();
    check(aloneCells.length === 3 && aloneCells.every((c) => c.includes('AT 15')), `level, gold and CS at 15: ${aloneCells.map((c) => c.replace(/\s+/g, ' ')).join(' | ')}`);
    await page.locator('[data-time-stop="10"]').click();
    check((await page.locator('[data-alone-numbers] > div').first().innerText()).includes('AT 10'), 'the scale moves them');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'alone-1280.png'), fullPage: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-alone-picked]').waitFor({ timeout: 60000 });
    check((await text(page, '[data-alone-picked]')).includes('AHRI · MID'), 'still AHRI · MID after the reload');
    await page.locator('[data-alone-lane="TOP"]').click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-alone-picked]').waitFor({ timeout: 60000 });
    check((await text(page, '[data-alone-picked]')).includes('AHRI · TOP'), 'a reload brings back the champion and a lane that is not the first one');
    await page.locator('[data-alone-lane="SUPPORT"]').click();
    await page.locator('[data-alone-ask]').click();
    await page.locator('[data-time-top-build]').waitFor({ timeout: 10000 });
    check(/couldn't be read/.test(await text(page, '[data-time-top-build]')), `no top players' games: the usual build, with why: ${(await text(page, '[data-time-top-build]')).slice(0, 90)}`);
    await openTime(page, 'MOCK PLAYER#EUW');
    await page.locator('[data-leaguebot-forget-recent]').click();
    check((await page.locator('[data-leaguebot-recent]').count()) === 0, 'CLEAR LIST empties the list');

    console.log('7. phone width and console');
    await openTime(page, 'MOCK PLAYER#EUW');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    check(wide <= 390, `no sideways scroll at 390 (page ${wide} wide)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'time-390.png'), fullPage: true });
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(' / ')}` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${error.message}`);
  } finally {
    if (browser) await browser.close();
    stopServer(server);
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
