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
 *  11. step 3: STATS, REVIEW and LIVE lead with their headline and numbers (each with its sample and a sign and a word),
 *      then chunks: only the first starts open (LIVE: YOUR LANE and ADVICE), Enter and Space flip one with the focus
 *      staying on it, a reload keeps them, a closed chunk whose count changed says NEW until it is opened, OPEN ALL and
 *      CLOSE ALL; the keys to a number's owner (LATELY to the top, REVIEW to STATS' CHAMPIONS and the scoreboards, LIVE
 *      to MATCH CLOCK and the teams); the focus ring shows in all eight CONSTITUTION looks; nothing in the chunks moves
 *      under reduced motion; TIME's suggestion shows for a player who buys later in losses (slowpoke) and not for one
 *      who doesn't (evenpace); at 1366x768 every key on every tab is reachable, uncut and uncovered by the music bar;
 *   7. at 390 wide nothing scrolls sideways on any tab; no errors in the console (run last).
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

/** STATS for the mock player, with `fresh` reading it again from the address first. */
async function openStats(page, fresh = true) {
  if (fresh) await openTime(page, 'MOCK PLAYER#EUW');
  else await page.locator('#lb-tab-stats').waitFor({ timeout: 60000 });
  await page.locator('#lb-tab-stats').click();
  await page.locator('[data-leaguebot-stats]').waitFor({ timeout: 20000 });
}

/** What a keyboard user sees on `selector` now: whether it has the keyboard focus, and its ring's style and width. */
const ringOf = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const s = getComputedStyle(el);
    return { focus: el.matches(':focus-visible'), style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
const ringShows = (ring) => ring.focus && ring.style !== 'none' && ring.width >= 2;
const ringText = (ring) => `focus-visible ${ring.focus}, outline ${ring.style} ${ring.width}px`;

/** The chunks open on a tab, in their order. */
const expandedOn = (page, tab) =>
  page.locator(`[data-chunk^="${tab}:"] :is(h3,h4) button[aria-expanded="true"]`).evaluateAll((keys) => keys.map((key) => key.closest('[data-chunk]').dataset.chunk.split(':')[1]));

/** The tab's headline and numbers come before its first chunk. */
const headlineFirst = (page, tab) =>
  page.evaluate((t) => {
    const head = document.querySelector(`[data-headline="${t}"]`);
    const chunk = document.querySelector(`[data-chunk^="${t}:"]`);
    return Boolean(head && chunk && head.compareDocumentPosition(chunk) & Node.DOCUMENT_POSITION_FOLLOWING);
  }, tab);

/** Every key on the tab (chunk headers, OPEN ALL, the keys to a number's owner) can be scrolled to, and is then inside the
 * screen and every clipping box around it, and nothing (the music bar) lies over its middle. */
async function fits(page, label) {
  const bad = await page.evaluate(() => {
    const keys = [...document.querySelectorAll('[data-chunk] :is(h3,h4) button, [data-chunk-all], [data-go]')].filter((key) => key.offsetParent !== null);
    const out = [];
    for (const key of keys) {
      key.scrollIntoView({ block: 'center', inline: 'nearest' });
      const r = key.getBoundingClientRect();
      const name = key.id || key.dataset.go || key.dataset.chunkAll;
      if (r.width < 1 || r.left < 0 || r.right > window.innerWidth + 0.5 || r.top < 0 || r.bottom > window.innerHeight + 0.5) {
        out.push(`${name} off screen`);
        continue;
      }
      for (let box = key.parentElement; box; box = box.parentElement) {
        const s = getComputedStyle(box);
        if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
        const b = box.getBoundingClientRect();
        if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) {
          out.push(`${name} cut off by ${box.tagName}.${String(box.className).split(' ')[0]}`);
          break;
        }
      }
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!hit || !(key === hit || key.contains(hit))) out.push(`${name} covered by ${hit ? hit.tagName + '.' + String(hit.className).split(' ')[0] : 'nothing'}`);
    }
    return { count: keys.length, out };
  });
  check(bad.count > 0 && bad.out.length === 0, `${label} at 1366x768: all ${bad.count} keys reachable, none cut off or covered${bad.out.length ? `: ${bad.out.slice(0, 4).join('; ')}` : ''}`);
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
    const topRows = await page.locator('[data-figures="lb-time-top-numbers"] > div').allInnerTexts();
    check(
      topRows.length === 3 && topRows.every((r) => /AT 20/.test(r) && /YOU · \d+ GAMES?/.test(r) && /([+-][\d.,]+ (▲ BETTER|▼ WORSE) THAN|= SAME AS) TOP PLAYERS \([\d.,]+, 6 GAMES\)|TOO FEW/.test(r)),
      `you and them at 20, each with its sample and the gap in words: ${topRows.map((r) => r.replace(/\s+/g, ' ')).join(' | ')}`,
    );
    await page.locator('[data-time-stop="10"]').click();
    check((await page.locator('[data-figures="lb-time-top-numbers"] > div').first().innerText()).includes('AT 10'), 'the comparison follows the scale');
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
    const aloneCells = await page.locator('[data-figures="lb-alone-numbers"] > div').allInnerTexts();
    check(aloneCells.length === 3 && aloneCells.every((c) => c.includes('AT 15')), `level, gold and CS at 15: ${aloneCells.map((c) => c.replace(/\s+/g, ' ')).join(' | ')}`);
    await page.locator('[data-time-stop="10"]').click();
    check((await page.locator('[data-figures="lb-alone-numbers"] > div').first().innerText()).includes('AT 10'), 'the scale moves them');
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

    console.log('11. step 3: headlines first, chunks, keys, NEW marks, the suggestion both ways, every look, the fit');
    await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.chunks.v1'));
    await openStats(page);
    check(await headlineFirst(page, 'stats'), 'STATS: the headline and the numbers come before every chunk');
    check((await expandedOn(page, 'stats')).join() === 'advice', `STATS: only ADVICE starts open (${(await expandedOn(page, 'stats')).join() || 'none'})`);
    const statsCells = await page.locator('[data-figures="lb-stats-numbers"] > div').allInnerTexts();
    check(statsCells.length === 4 && statsCells.every((c) => /LAST 20 GAMES/.test(c) && /GAMES BEFORE/.test(c)), `four numbers, each with its sample and what it is set against: ${statsCells.map((c) => c.replace(/\s+/g, ' ')).join(' | ')}`);
    check(statsCells.every((c) => /▲ BETTER|▼ WORSE|= SAME|TOO FEW/.test(c)), 'each comparison carries a sign and a word, not colour alone');
    const overviewKey = page.locator('#lb-stats-overview-key');
    await overviewKey.focus();
    await page.keyboard.press('Enter');
    check((await overviewKey.getAttribute('aria-expanded')) === 'true' && (await page.locator('#lb-stats-overview-body').isVisible()), 'Enter opens OVERVIEW');
    check((await page.evaluate(() => document.activeElement?.id)) === 'lb-stats-overview-key', 'the focus stays on its header after the press');
    await page.keyboard.press('Space');
    check((await overviewKey.getAttribute('aria-expanded')) === 'false' && !(await page.locator('#lb-stats-overview-body').isVisible()), 'Space closes it again');
    await page.keyboard.press('Enter');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await openStats(page, false);
    check((await expandedOn(page, 'stats')).join() === 'advice,overview', `a reload keeps the chunks as left (${(await expandedOn(page, 'stats')).join()})`);
    // A count that changed since the last visit: the stored mark for CHAMPIONS is made stale, as a new champion would.
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('debaser.leaguebot.chunks.v1'));
      for (const key of Object.keys(store.seen)) if (key.endsWith('|stats|champions')) store.seen[key] = '0';
      localStorage.setItem('debaser.leaguebot.chunks.v1', JSON.stringify(store));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await openStats(page, false);
    check((await page.locator('#lb-stats-champions-key [data-chunk-new]').count()) === 1 && (await page.locator('[data-chunk-new]').count()) === 1, `a closed chunk whose count changed says NEW on its header, and only that one: ${await text(page, '#lb-stats-champions-key')}`);
    await page.locator('#lb-stats-champions-key').click();
    check((await page.locator('[data-chunk-new]').count()) === 0, 'opening it clears NEW');
    await page.locator('#lb-stats-champions-key').click();
    check((await page.locator('[data-chunk-new]').count()) === 0, 'and it stays clear once closed again');
    const allKey = page.locator('[data-chunk-all="stats"]');
    await allKey.click();
    const plan = await page.locator('[data-chunk^="stats:"]').count();
    check((await expandedOn(page, 'stats')).length === plan && (await allKey.innerText()) === '[ CLOSE ALL ]', `OPEN ALL opens all ${plan} chunks and becomes CLOSE ALL`);
    // By keyboard, as a keyboard user reaches it: the focus lands on the numbers and their ring shows.
    await page.locator('[data-chunk="stats:lately"] button', { hasText: 'AT THE TOP' }).focus();
    await page.keyboard.press('Enter');
    check((await page.evaluate(() => document.activeElement?.id)) === 'lb-stats-numbers', "LATELY's key goes to the four numbers at the top");
    const numbersRing = await ringOf(page, '#lb-stats-numbers');
    check(ringShows(numbersRing), `the four numbers show the keyboard ring after AT THE TOP by keyboard (${ringText(numbersRing)})`);
    // The tab's panel (older than step 3): Tab from the tab key reaches it, and its ring shows.
    await page.locator('#lb-tab-stats').focus();
    await page.keyboard.press('Tab');
    const panelRing = await ringOf(page, '#lb-panel-stats');
    check((await page.evaluate(() => document.activeElement?.id)) === 'lb-panel-stats' && ringShows(panelRing), `Tab from the STATS tab key reaches its panel and the ring shows (${ringText(panelRing)})`);
    await allKey.click();
    check((await expandedOn(page, 'stats')).length === 0 && (await allKey.innerText()) === '[ OPEN ALL ]', 'CLOSE ALL closes them all and becomes OPEN ALL');
    await allKey.click();

    // Every CONSTITUTION look (app/lib/ui/constitution-slot.ts): the chunk key's keyboard ring is drawn and stands out.
    for (const look of ['original', 'glass', 'dithered', 'bevel', 'phosphor', 'blueprint', 'riso', 'plastic']) {
      await page.evaluate((id) => {
        document.documentElement.dataset.constitution = id;
      }, look);
      const formKey = page.locator('#lb-stats-form-key');
      await formKey.focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      const ring = await formKey.evaluate((key) => {
        const parse = (c) => {
          const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/) || c.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
          if (!m) return null;
          const scale = c.startsWith('color') ? 255 : 1;
          return { rgb: [m[1], m[2], m[3]].map((v) => Number(v) * scale), a: m[4] === undefined ? 1 : Number(m[4]) };
        };
        const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const style = getComputedStyle(key);
        let back = null;
        for (let el = key; el && !back; el = el.parentElement) {
          const bg = parse(getComputedStyle(el).backgroundColor);
          if (bg && bg.a > 0.9) back = bg;
        }
        const ink = parse(style.outlineColor);
        const ratio = ink && back ? (Math.max(lum(ink.rgb), lum(back.rgb)) + 0.05) / (Math.min(lum(ink.rgb), lum(back.rgb)) + 0.05) : null;
        return { focus: key.matches(':focus-visible'), style: style.outlineStyle, width: parseFloat(style.outlineWidth), color: style.outlineColor, alpha: ink ? ink.a : 1, ratio };
      });
      check(ring.focus && ring.style !== 'none' && ring.width >= 2 && ring.alpha > 0.5 && (ring.ratio === null || ring.ratio >= 3), `${look}: the focus ring shows (${ring.style} ${ring.width}px ${ring.color}${ring.ratio === null ? '' : `, ${ring.ratio.toFixed(1)}:1 against what is behind`})`);
    }
    await page.evaluate(() => {
      document.documentElement.dataset.constitution = 'original';
    });

    // Reduced motion: nothing in the chunks, the keys or the numbers moves.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#lb-stats-lanes-key').click();
    const moving = await page.evaluate(() =>
      [...document.querySelectorAll('[data-chunk], [data-chunk] *, [data-chunk-all], [data-figures], [data-figures] *')]
        .filter((el) => {
          const s = getComputedStyle(el);
          return s.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0);
        })
        .map((el) => el.id || el.tagName),
    );
    check(moving.length === 0, `under reduced motion nothing in the chunks moves${moving.length ? `: ${moving.slice(0, 5).join(', ')}` : ''}`);
    await page.emulateMedia({ reducedMotion: null });

    // REVIEW: its own headline and numbers, and the key to STATS' CHAMPIONS (the owner of the per-champion numbers).
    await page.locator('#lb-tab-review').click();
    await page.locator('[data-review-game]').first().click();
    await page.locator('[data-leaguebot-review-detail]').waitFor({ timeout: 20000 });
    await page.locator('[data-headline="review"]').waitFor({ timeout: 20000 });
    check(await headlineFirst(page, 'review'), `REVIEW: the headline comes first: ${await text(page, '[data-headline="review"]')}`);
    check((await expandedOn(page, 'review')).join() === 'advice', `REVIEW: only ADVICE starts open (${(await expandedOn(page, 'review')).join() || 'none'})`);
    const reviewCells = await page.locator('[data-figures="lb-review-numbers"] > div').allInnerTexts();
    check(reviewCells.length === 4 && reviewCells.every((c) => /GAME|SAMPLE|THIS GAME|YOUR USUAL|OPPONENT/.test(c)), `four numbers with samples: ${reviewCells.map((c) => c.replace(/\s+/g, ' ')).join(' | ')}`);
    await page.locator('[data-go="review:scoreboards"]').focus();
    await page.keyboard.press('Enter');
    const scoreRing = await ringOf(page, '#lb-review-allies');
    check((await page.evaluate(() => document.activeElement?.id)) === 'lb-review-allies' && ringShows(scoreRing), `[ BOTH SCOREBOARDS ] by keyboard goes to the scoreboards and the ring shows (${ringText(scoreRing)})`);
    await page.locator('[data-go="stats:champions"]').first().click();
    await page.locator('[data-leaguebot-stats]').waitFor({ timeout: 20000 });
    await page.waitForTimeout(200);
    check(
      (await page.evaluate(() => document.activeElement?.id)) === 'lb-stats-champions-key' && (await page.locator('#lb-stats-champions-key').getAttribute('aria-expanded')) === 'true',
      "REVIEW's [ YOUR CHAMPIONS ON STATS ] opens CHAMPIONS on STATS with the focus on its header",
    );

    // LIVE: headline, YOUR LANE and ADVICE open, the keys to MATCH CLOCK and the teams.
    await page.locator('#lb-tab-live').click();
    await page.locator('[data-headline="live"]').waitFor({ timeout: 20000 });
    check(await headlineFirst(page, 'live'), `LIVE: the headline comes first: ${await text(page, '[data-headline="live"]')}`);
    check((await expandedOn(page, 'live')).join() === 'lane,advice', `LIVE: YOUR LANE and ADVICE start open (${(await expandedOn(page, 'live')).join() || 'none'})`);
    const liveCells = await page.locator('[data-figures="lb-live-numbers"] > div').allInnerTexts();
    check(liveCells.length >= 2 && liveCells.every((c) => c.split('\n').filter(Boolean).length >= 3), `each number has its sample line: ${liveCells.map((c) => c.replace(/\s+/g, ' ')).join(' | ')}`);
    await page.locator('[data-go="live:clock"]').click();
    await page.waitForTimeout(100);
    check(
      (await page.locator('#lb-live-clock-key').getAttribute('aria-expanded')) === 'true' && (await page.evaluate(() => document.activeElement?.id)) === 'lb-live-clock-key',
      '[ ALL SPAWNS ] opens MATCH CLOCK with the focus on its header',
    );
    await page.locator('[data-go="live:teams"]').focus();
    await page.keyboard.press('Enter');
    const teamsRing = await ringOf(page, '#lb-allies');
    check((await page.evaluate(() => document.activeElement?.id)) === 'lb-allies' && ringShows(teamsRing), `[ BOTH TEAMS ] by keyboard goes to the team tables and the ring shows (${ringText(teamsRing)})`);

    // TIME's suggestion (rule 14): shown when the numbers hold it up, absent when they don't.
    await openTime(page, 'slowpoke#EUW');
    const suggest = await text(page, '[data-time-suggest]');
    check(/later in your losses than in your wins \(median \d+:\d\d against \d+:\d\d; \d+ losses, \d+ wins\)\./.test(suggest), `slowpoke (buys later in losses): the suggestion shows: ${suggest}`);
    check((await page.locator('[data-chunk-all="time"]').count()) === 1, 'TIME has its OPEN ALL key too');
    await openTime(page, 'evenpace#EUW');
    check((await page.locator('[data-time-suggest]').count()) === 0, 'evenpace (buys at the same times): no suggestion');

    // 1366 x 768 with the music bar: every key on screen, none cut off or covered.
    await page.setViewportSize({ width: 1366, height: 768 });
    await openTime(page, 'MOCK PLAYER#EUW');
    await fits(page, 'TIME');
    await page.locator('#lb-tab-stats').click();
    await page.locator('[data-leaguebot-stats]').waitFor({ timeout: 20000 });
    await fits(page, 'STATS');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-1366.png') });
    await page.locator('#lb-tab-live').click();
    await page.locator('[data-headline="live"]').waitFor({ timeout: 20000 });
    await fits(page, 'LIVE');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'live-1366.png') });
    await page.locator('#lb-tab-review').click();
    await page.locator('[data-review-game]').first().click();
    await page.locator('[data-headline="review"]').waitFor({ timeout: 20000 });
    await fits(page, 'REVIEW');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'review-1366.png') });
    await page.setViewportSize({ width: 1280, height: 900 });

    console.log('7. phone width and console');
    await openTime(page, 'MOCK PLAYER#EUW');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    check(wide <= 390, `no sideways scroll at 390 (page ${wide} wide)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'time-390.png'), fullPage: true });
    for (const tab of ['stats', 'live', 'review']) {
      await page.locator(`#lb-tab-${tab}`).click();
      await page.waitForTimeout(500);
      const across = await page.evaluate(() => document.documentElement.scrollWidth);
      check(across <= 390, `${tab.toUpperCase()}: no sideways scroll at 390 (page ${across} wide)`);
    }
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
