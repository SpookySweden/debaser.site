/*
 * LEAGUEBOT 20 (SPEC-leaguebot-20.md) in a real browser, on a local dev server with LEAGUEBOT's data on mock. Riot's
 * Data Dragon and Community Dragon are read for real (names, icons), as on the site.
 *
 * Push 0, the stat icons:
 *   1. STATS: the big numbers and the tables carry Riot's icon before each stat that has one, loaded and drawn; a stat
 *      with none (WIN RATE, DEATHS A GAME, KILL PART., CHAMPIONS) shows its word alone; every word reads as before;
 *      each icon sits on a black chip (the few Riot drew dark, on a white one); no icon can take the keyboard;
 *   2. REVIEW: the TEAMS line reads as before with its four icons; the scoreboards, the lane table and the timeline;
 *   1b and 2d (push 3a), by keyboard alone: STATS' WINS AGAINST LOSSES and YOU AGAINST YOURSELF (a pair key, the SECOND
 *      picker down to a part with too few games), and REVIEW's LANE RACE (its scale through every minute, the lead
 *      keys, a SEE MINUTE key); no table moves inside its section;
 *   3. TIME: the four big numbers, and every row of the worked-out stat panel;
 *   4. LIVE: the game clock, the match clock's four objectives, and the champion read out below the teams (THIS
 *      PLAYER's numbers and a crowd-control row's cooldown);
 *   4b. BUILD (push 2), by keyboard alone: the level scale, the item finder (typed words, one stat cheapest first), ADD
 *      and its refusal in words, SAVE, COPY AS TEXT, the build still there after a reload, WORTH, SIDE BY SIDE, TAKE OUT,
 *      LOAD, SPIKES on your usual gold, START FROM, moving an item (the keyboard follows it), the two-press DELETE;
 *      nothing below the build moves when an item is added; R1202-01: GAME MINUTE apart from LEVEL before the games are
 *      read, then each sets the other (both directions, the no-data hold at level 18), YOUR USUAL at 10:00 and 30:00;
 *   4c. IMPROVE (push 5), by keyboard alone, after five games were opened in REVIEW: six tabs on one row, the arrows
 *      round to the new tab, its one sentence, three numbered steps (GOALS, HABITS, TODAY), nothing typed or picked
 *      from a list (R1201-35), the step card seen under ONE THING and its key, ONE THING kept and let go, a goal made with keys ([ + ] one step) and removed (two
 *      presses), both still there after a reload, HABITS and TODAY opened, another champion's records by its key;
 *      nothing below ONE THING moves when it is kept;
 *   4d. NOTEBOOK and MET BEFORE (push 4a), by keyboard alone: on LIVE a note written under YOUR LANE (the box takes
 *      the keyboard, SAVE gives it back to the note's key), MET BEFORE opened (two sentences, nothing above moves);
 *      an opened REVIEW game has both; after a reload the note is in STATS' MATCHUP NOTEBOOK and back on LIVE; DELETE
 *      takes two presses;
 *   4e. COMPARE WITH ANOTHER PLAYER (feature 16), by keyboard alone: the section on STATS, nothing asked before a
 *      press, an empty box and a player nobody has heard of each end in words, a second player sets the two side by
 *      side (one sentence first, the keyboard stays in the box, nothing above moves), SWAP, and nothing of the second
 *      player is kept in the browser;
 *   4f. RUNE PAGES on BUILD (R1201-36), by keyboard alone: a page named, its paths, keystone, rows and shards chosen,
 *      two runes of one row in the second path take each other's place, SAVE refuses a page with a place left empty
 *      and says which, then saves it; after a reload it is there; COPY names the copy; REMOVE takes two presses and
 *      gives the keyboard to NEW PAGE;
 *   4g. ITEM SETS (R1201-37), by keyboard alone: a set of blocks named, CORE chosen, two items found and put in, the
 *      same one refused in words, saved, applied to the planner; then on LIVE the set applied to the champion in the
 *      game and the planner opened with it;
 *   4h. RUNES IN THE STATS on BUILD (R1201-38), by keyboard alone: a saved page counted (the note says so, each amount
 *      names its rune, the rows it moved are marked *), Conqueror raised three stacks then FULL and no further, GAME
 *      MINUTE at 60:00 gives Gathering Storm its 60-minute amount and table, OFF puts the panel back exactly as it was,
 *      and the draft keeps the page, OFF and the stacks;
 *   5. with Community Dragon's icon folders refused: every word still there, the icon boxes empty, and nothing on the
 *      page has moved by a pixel;
 *   6. the bright look and the dark look at 1366x768 and 1920x1080 (shots with --shots), nothing scrolls sideways;
 *   7. at 390 wide nothing scrolls sideways on any tab; no errors in the console (run last).
 *
 *   node scripts/drive-leaguebot-20.cjs --serve [--port 3396] [--shots]   (starts and stops its own mock dev server)
 *   node scripts/drive-leaguebot-20.cjs --base http://localhost:3396        (a server already running)
 *
 * Once before a push, NOT part of the check suite (it asks Community Dragon for real):
 *   node scripts/drive-leaguebot-20.cjs --icons-live [--sheet]
 *     asks every address in the stat-icon table and says what answered; --sheet also draws them all, large and at the
 *     size the site uses, on a dark and a bright ground, to Temp/browse/leaguebot-20/icons-sheet.png for a look by eye.
 */
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join, resolve } = require('node:path');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3396');
const BASE = opt('--base', `http://localhost:${PORT}`);
const SERVE = args.includes('--serve');
const SHOT_DIR = join('Temp', 'browse', 'leaguebot-20');
const SHOTS = args.includes('--shots') ? SHOT_DIR : null;
if (SHOTS || args.includes('--sheet')) mkdirSync(SHOT_DIR, { recursive: true });

let failed = 0;
let passed = 0;
const check = (ok, what) => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

/** The folders of Community Dragon the stat icons come from (the rank crests come from another and are left alone). */
const ICON_FOLDERS = /raw\.communitydragon\.org\/latest\/(plugins\/(rcp-be-lol-game-data\/global\/default\/assets\/ux\/fonts\/texticons|rcp-fe-lol-postgame|rcp-fe-lol-match-history)|game\/assets\/ux\/minimap\/icons)\//;

/** The stat-icon table, compiled from the source so this script never keeps a second copy of it. */
function iconTable() {
  const out = join('Temp', 'leaguebot-20-live-out');
  const tsc = resolve('node_modules', 'typescript', 'bin', 'tsc');
  execSync(`"${process.execPath}" "${tsc}" app/lib/leaguebot/stat-icons.ts --rootDir app --outDir ${out} --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strictNullChecks`, { stdio: 'inherit' });
  return require(resolve(out, 'lib', 'leaguebot', 'stat-icons.js'));
}

async function iconsLive() {
  const { STAT_ICONS: table, DARK_STAT_ICONS: darkOnes } = iconTable();
  console.log(`asking Community Dragon for ${Object.keys(table).length} stat icons`);
  for (const [key, url] of Object.entries(table)) {
    let line = '';
    let ok = false;
    try {
      const response = await fetch(url, { headers: { 'user-agent': 'DebaserSiteWEB/1.0' } });
      const bytes = (await response.arrayBuffer()).byteLength;
      const type = response.headers.get('content-type') ?? '';
      ok = response.status === 200 && /^image\//.test(type) && bytes > 0;
      line = `${response.status} ${type} ${bytes} B, cors ${response.headers.get('access-control-allow-origin') ?? 'none'}`;
    } catch (error) {
      line = `no answer: ${error.message}`;
    }
    check(ok, `${key}: ${line}  ${url.split('/latest/')[1]}`);
    await new Promise((r) => setTimeout(r, 150));
  }
  if (args.includes('--sheet')) {
    const { chromium } = require('playwright-core');
    const { findChrome } = require('./browser.cjs');
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
      const cell = (key, url, dark) =>
        `<div style="display:flex;align-items:center;gap:8px;width:280px;padding:4px;font:13px monospace;color:${dark ? '#eee' : '#111'}">` +
        `<span style="display:inline-block;width:64px;height:64px;background:#000"><img src="${url}" style="display:block;width:64px;height:64px;object-fit:contain"></span>` +
        `<span style="display:inline-block;width:16px;height:16px;background:${darkOnes.includes(key) ? '#fff' : '#000'}"><img src="${url}" style="display:block;width:16px;height:16px;object-fit:contain;padding:1px;box-sizing:border-box"></span>` +
        `<img src="${url}" style="width:16px;height:16px;object-fit:contain">${key}${darkOnes.includes(key) ? ' (drawn dark: white chip)' : ''}</div>`;
      const half = (dark) => `<div style="display:flex;flex-wrap:wrap;background:${dark ? '#111' : '#f4f0e6'};padding:8px">${Object.entries(table).map(([k, u]) => cell(k, u, dark)).join('')}</div>`;
      await page.setContent(`<body style="margin:0">${half(true)}${half(false)}</body>`, { waitUntil: 'networkidle' });
      const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).length);
      check(broken === 0, `the sheet drew every icon (${broken} did not load)`);
      const file = join(SHOT_DIR, 'icons-sheet.png');
      await page.screenshot({ path: file, fullPage: true });
      console.log(`  sheet: ${file} (each icon large on black, at the site's size on the chip the site gives it, and bare)`);
    } finally {
      await browser.close();
    }
  }
}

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

async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/leaguebot`);
      if (response.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

const ME = 'MOCK PLAYER#EUW';

async function openPlayer(page) {
  await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent(ME)}&server=EUW`, { waitUntil: 'domcontentloaded' });
  await page.locator('#lb-tab-stats').waitFor({ timeout: 120000 });
}

/** Every stat icon on the page has either drawn or failed: none is still on its way. */
const iconsSettled = (page) =>
  page.waitForFunction(() => [...document.querySelectorAll('[data-stat-icon] img')].every((img) => img.complete), null, { timeout: 30000 }).catch(() => {});

async function openTab(page, tab, ready) {
  await page.locator(`#lb-tab-${tab}`).click();
  await page.locator(ready).first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await iconsSettled(page);
}

/** Opens every chunk of a tab that has the one OPEN ALL key. */
async function openAll(page, tab) {
  const key = page.locator(`[data-chunk-all="${tab}"]`);
  if ((await key.count()) > 0 && /OPEN ALL/.test(await key.first().innerText())) await key.first().click();
  await page.waitForTimeout(300);
  await iconsSettled(page);
}

/** Presses Tab, as someone with only a keyboard would, until the focused element matches: the presses it took, or 0. */
async function tabTo(page, selector, most = 200) {
  for (let presses = 1; presses <= most; presses += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return presses;
  }
  return 0;
}

/** The same, backwards (Shift+Tab). */
async function backTo(page, selector, most = 200) {
  for (let presses = 1; presses <= most; presses += 1) {
    await page.keyboard.press('Shift+Tab');
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return presses;
  }
  return 0;
}

/** Opens the first game on REVIEW with every chunk open. */
async function openGame(page) {
  await openTab(page, 'review', '[data-review-game], [data-leaguebot-review-detail]');
  if ((await page.locator('[data-leaguebot-review-detail]').count()) === 0) await page.locator('[data-review-game]').first().click();
  await page.locator('[data-whole-game]').waitFor({ timeout: 30000 });
  await openAll(page, 'review');
}

/** The stat icons inside `scope`: how many, how many drew, and what is wrong with any. */
const iconsIn = (page, scope) =>
  page.evaluate((selector) => {
    const root = selector ? document.querySelector(selector) : document.body;
    if (!root) return { boxes: 0, drawn: 0, failed: 0, wrong: ['scope not found'] };
    const boxes = [...root.querySelectorAll('[data-stat-icon]')].filter((box) => box.offsetParent !== null);
    const wrong = [];
    let drawn = 0;
    let failed = 0;
    for (const box of boxes) {
      const img = box.querySelector('img');
      if (box.dataset.statIcon === 'failed') failed += 1;
      else if (img && img.complete && img.naturalWidth > 0) drawn += 1;
      else wrong.push(`not drawn: ${img ? img.src.split('/').pop() : 'no img'}`);
      if (box.getAttribute('aria-hidden') !== 'true') wrong.push('box not hidden from screen readers');
      if (img && img.alt !== '') wrong.push('picture has alt text');
      if (box.closest('[tabindex]:not([tabindex="-1"])') === box || box.tabIndex >= 0) wrong.push('icon can take the keyboard');
      const r = box.getBoundingClientRect();
      if (Math.round(r.width) !== 16 || Math.round(r.height) !== 16) wrong.push(`box is ${r.width}x${r.height}`);
    }
    return { boxes: boxes.length, drawn, failed, wrong: [...new Set(wrong)] };
  }, scope);

/** The words and icons of a set of label cells: `KDA*` has an icon, `WIN RATE` has none. */
const labelsOf = (page, selector) =>
  page.locator(selector).evaluateAll((cells) => cells.filter((c) => c.offsetParent !== null).map((c) => `${c.innerText.replace(/\s+/g, ' ').trim()}${c.querySelector('[data-stat-icon]') ? '*' : ''}`));

/**
 * How dark every chip on the page is: the relative luminance of its background (0 is black, 1 is white), in two lists:
 * the chips of the icons Riot drew pale, and of the few it drew dark (`darkFiles`, from the table).
 */
const chipsOf = (page, darkFiles) =>
  page.evaluate((files) => {
    const pale = [];
    const dark = [];
    for (const box of document.querySelectorAll('[data-stat-icon="shown"]')) {
      if (box.offsetParent === null) continue;
      const m = getComputedStyle(box).backgroundColor.match(/[\d.]+/g);
      if (!m) continue;
      const [r, g, b] = m.slice(0, 3).map((v) => {
        const c = Number(v) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      (files.includes(box.querySelector('img')?.src ?? '') ? dark : pale).push(luminance);
    }
    return { pale, dark };
  }, darkFiles);
/** Pale icons on black, dark icons on white, and at least one of each on the page. */
const chipsRight = (chips) => chips.pale.length > 0 && chips.pale.every((l) => l < 0.05) && chips.dark.length > 0 && chips.dark.every((l) => l > 0.9);
const chipsSaid = (chips) => `${chips.pale.length} pale icons on a chip of luminance at most ${Math.max(0, ...chips.pale).toFixed(3)}, ${chips.dark.length} dark on at least ${Math.min(1, ...chips.dark).toFixed(3)}`;

/** Where everything in STATS' top block and open chunks sits, to the pixel. */
const placesOf = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-leaguebot-stats] dt, [data-leaguebot-stats] dd, [data-leaguebot-stats] th, [data-leaguebot-stats] td, [data-leaguebot-stats] h3, [data-leaguebot-stats] h4')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return `${el.tagName}:${Math.round(r.left)},${Math.round(r.top + window.scrollY)},${Math.round(r.width)},${Math.round(r.height)}`;
      }),
  );

async function drive() {
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const table = iconTable();
  const darkFiles = table.DARK_STAT_ICONS.map((key) => table.STAT_ICONS[key]);
  const server = SERVE ? startServer() : null;
  let browser;
  try {
    if (!(await waitForServer())) throw new Error(`no dev server at ${BASE}`);
    browser = await chromium.launch({ executablePath: findChrome(), headless: true });
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && !/Failed to load resource|favicon/i.test(message.text())) errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(String(error)));

    console.log('1. STATS');
    await openPlayer(page);
    await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.chunks.v1'));
    await openPlayer(page);
    await openTab(page, 'stats', '[data-leaguebot-stats]');
    const top = await labelsOf(page, '[data-figures="lb-stats-numbers"] dt');
    check(top.join(' | ') === 'WIN RATE | KDA* | DEATHS A GAME | CS A MINUTE*', `the four big numbers: an icon on KDA and CS A MINUTE, the word alone on the other two (${top.join(' | ')})`);
    await openAll(page, 'stats');
    const overview = await labelsOf(page, '[data-chunk="stats:overview"] dt');
    check(overview.includes('GOLD/MIN*') && overview.includes('VISION/MIN*') && overview.includes('MIN A GAME*') && overview.includes('KILL PART.') && overview.includes('CHAMPIONS'), `OVERVIEW: ${overview.join(' | ')}`);
    const heads = await labelsOf(page, '[data-chunk="stats:champions"] thead th');
    check(heads.join(' | ') === 'CHAMPION | GAMES | WIN | KDA* | CS/MIN* | K.P.', `CHAMPIONS table heads: ${heads.join(' | ')}`);
    const lately = await labelsOf(page, '[data-chunk="stats:lately"] tbody th');
    check(lately.length === 0 || lately.some((l) => l.endsWith('*')), `LATELY rows: ${lately.join(' | ') || 'not shown for this player'}`);
    const statsIcons = await iconsIn(page, '[data-leaguebot-stats]');
    check(statsIcons.boxes >= 8 && statsIcons.drawn === statsIcons.boxes && statsIcons.wrong.length === 0, `STATS: ${statsIcons.drawn} of ${statsIcons.boxes} icons drawn, each 16 by 16, hidden from screen readers, none focusable${statsIcons.wrong.length ? `: ${statsIcons.wrong.join('; ')}` : ''}`);
    const darkLook = await chipsOf(page, darkFiles);
    check(chipsRight(darkLook), `dark look: the pale icons sit on a black chip, the eye (drawn dark) on a white one (${chipsSaid(darkLook)})`);
    const statsLoaded = statsIcons.boxes;
    const placesLoaded = await placesOf(page);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-dark-1366.png'), fullPage: true });

    console.log('1b. STATS: you against yourself (push 3a), by keyboard');
    const lineOf = (selector) => page.locator(selector).first().innerText().then((text) => text.replace(/\s+/g, ' ').trim());
    const rowsOf = (selector) => page.locator(selector).evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim().toUpperCase()));
    const pressed = (selector) => page.locator(selector).getAttribute('aria-pressed');
    const winLine = await lineOf('[data-headline="stats-winloss"]');
    check(/^Your \d+ wins? against \d+ loss(es)?: .+\.$/.test(winLine), `WINS AGAINST LOSSES opens with one sentence: "${winLine}"`);
    const winRows = await rowsOf('[data-span-table="winloss"] tbody tr');
    check(
      winRows.length === 10 && winRows.every((row) => /(MORE|LESS|= SAME|FEW GAMES \(\d+ AND \d+\))$/.test(row)) && !winRows.some((row) => row.startsWith('WIN RATE')),
      `its ten rows each say MORE, LESS or SAME in a sign and a word, and win rate is not among them (${winRows[0]} | ${winRows[2]})`,
    );
    const spanLine = () => lineOf('[data-headline="stats-spans"]');
    const spanTop = () => page.locator('[data-span-table="spans"]').evaluate((el) => Math.round(el.getBoundingClientRect().top - el.closest('[data-chunk]').getBoundingClientRect().top));
    const spanRows = () => rowsOf('[data-span-table="spans"] tbody tr');
    const spanFirst = await spanLine();
    check(spanFirst.startsWith('THE LAST 10 (10 games) against THE 10 BEFORE (10 games): ') && (await pressed('[data-span-preset="recent"]')) === 'true', `YOU AGAINST YOURSELF opens on the last 10 against the 10 before, its key pressed: "${spanFirst}"`);
    const spanRowsFirst = await spanRows();
    check(spanRowsFirst.length === 11 && spanRowsFirst.some((row) => /(▲ BETTER|▼ WORSE)$/.test(row)), `eleven rows, better or worse in a sign and a word (${spanRowsFirst[1]} | ${spanRowsFirst[3]})`);
    const spanTops = new Set([await spanTop()]);
    const spanCounts = new Set([spanRowsFirst.length]);
    // The keyboard starts from the OPEN ALL key above the sections, as someone tabbing down the tab would.
    await page.locator('[data-chunk-all="stats"]').first().focus();
    const toPair = await tabTo(page, '[data-span-preset="champions"]');
    check(toPair > 0, `Tab reaches the next pair's key (${toPair} presses from the OPEN ALL key)`);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const spanSecond = await spanLine();
    check(
      spanSecond !== spanFirst && (await pressed('[data-span-preset="champions"]')) === 'true' && (await pressed('[data-span-preset="recent"]')) === 'false',
      `Enter: that key reads as pressed and the first no longer, and the sentence follows: "${spanSecond}"`,
    );
    spanTops.add(await spanTop());
    spanCounts.add((await spanRows()).length);
    check((await tabTo(page, '[data-span-side="b"]', 8)) > 0, 'Tab goes on to the SECOND picker');
    const parts = await page.locator('[data-span-side="b"] option').count();
    for (let i = 0; i < parts; i += 1) await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);
    const spanThird = await spanLine();
    const fewRows = await spanRows();
    spanTops.add(await spanTop());
    spanCounts.add(fewRows.length);
    check(
      fewRows.every((row) => /FEW GAMES \(\d+ AND \d+\)$/.test(row)) && /too few games to compare yet/.test(spanThird),
      `Down arrow to the last part of the list (two games): every row says FEW GAMES with both counts instead of a difference, and so does the sentence: "${spanThird}"`,
    );
    check((await page.locator('[data-span-preset][aria-pressed="true"]').count()) === 0, 'a pair picked by hand leaves no pair key pressed');
    check(spanTops.size === 1 && spanCounts.size === 1 && spanCounts.has(11), `through the three pairs the table never moved inside its section and kept its eleven rows (${[...spanTops].join('/')} from the section's top, ${[...spanCounts].join('/')} rows)`);
    const spanIcons = await iconsIn(page, '[data-chunk="stats:spans"]');
    check(spanIcons.boxes >= 5 && spanIcons.drawn === spanIcons.boxes && spanIcons.wrong.length === 0, `its stats carry their icons (${spanIcons.drawn} of ${spanIcons.boxes} drawn)`);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with both sections open');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-spans-dark-1366.png'), fullPage: true });

    console.log('2. REVIEW');
    await openTab(page, 'review', '[data-review-game]');
    await page.locator('[data-review-game]').first().click();
    await page.locator('[data-leaguebot-review-detail]').waitFor({ timeout: 30000 });
    await openAll(page, 'review');
    const teams = (await page.locator('[data-review-teams]').innerText()).replace(/\s+/g, ' ').trim();
    check(/^TEAMS: KILLS \d+-\d+ · TOWERS \d+-\d+ · DRAGONS \d+-\d+ · BARONS \d+-\d+ · INHIBITORS \d+-\d+$/.test(teams), `the TEAMS line, now with the inhibitors: ${teams}`);
    const teamIcons = await iconsIn(page, '[data-review-teams]');
    check(teamIcons.boxes === 5 && teamIcons.drawn === 5, `with its five icons drawn (${teamIcons.drawn} of ${teamIcons.boxes})`);
    const reviewTop = await labelsOf(page, '[data-figures="lb-review-numbers"] dt');
    check(reviewTop.length === 4 && reviewTop[0] === 'KDA*' && reviewTop[1] === 'DEATHS' && reviewTop[2] === 'CS A MINUTE*' && reviewTop[3].endsWith('*'), `REVIEW's four numbers: ${reviewTop.join(' | ')}`);
    const board = await labelsOf(page, 'section[aria-labelledby="lb-review-allies"] thead th');
    check(board.includes('K/D/A*') && board.includes('CS*') && board.includes('DAMAGE*') && board.includes('PLAYER'), `scoreboard heads: ${board.join(' | ')}`);
    const lane = await labelsOf(page, '[data-chunk="review:lane"] table:not([data-review-usual-table]) thead th');
    check(lane.length === 0 || lane.join(' | ') === 'AT | GOLD* | CS* | XP', `lane table heads: ${lane.join(' | ') || 'no lane opponent in this game'}`);
    // Feature 12: in the lane section, this game against the champion's usual (the rank starts at EMERALD AND ABOVE).
    if (lane.length > 0) {
      await page.waitForFunction(() => !document.querySelector('[data-review-usual-who]')?.textContent?.includes('READING'), null, { timeout: 15000 }).catch(() => {});
      const usualWho = (await page.locator('[data-review-usual-who]').innerText()).replace(/\s+/g, ' ').trim();
      const usualHeads = await labelsOf(page, '[data-review-usual-table] thead th');
      const usualRows = await page.locator('[data-review-usual-table] tbody tr').evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim()));
      // The lane table is the section's first; the gold chart carries a hidden table of its own for screen readers.
      const laneRows = await page.locator('[data-chunk="review:lane"] table').first().locator('tbody tr').count();
      const damage = (await page.locator('[data-review-usual-damage]').innerText()).replace(/\s+/g, ' ').trim();
      check(
        /^THE CHAMPION'S USUAL: .+, (TOP|JUNGLE|MID|BOTTOM|SUPPORT), EMERALD AND ABOVE \(U\.GG, RANKED SOLO\)$/.test(usualWho) &&
          usualHeads.join(' | ') === 'VS USUAL AT | GOLD* | CS* | XP' &&
          usualRows.length === laneRows &&
          usualRows.every((row) => /^\d+:00 [+-][\d,]+ [+-][\d,]+ [+-][\d,]+$/.test(row)),
        `REVIEW: the lane section sets the game against the champion's usual: "${usualWho}"; ${usualHeads.join(' | ')}; ${usualRows.join(' | ')} (${laneRows} lane rows)`,
      );
      check(/^.+'S USUAL DAMAGE TO CHAMPIONS: 77% PHYSICAL, 14% MAGIC, 9% TRUE$/.test(damage), `and the champion's usual damage split: "${damage}"`);
    }
    const timeline = await page.locator('[data-chunk="review:timeline"] li').evaluateAll((rows) => rows.map((row) => `${row.innerText.replace(/\s+/g, ' ').trim()}${row.querySelector('[data-stat-icon]') ? '*' : ''}`));
    const objectives = timeline.filter((row) => / TAKEN/.test(row));
    const fights = timeline.filter((row) => /YOU DIED|YOU KILLED/.test(row));
    check(objectives.length > 0 && objectives.every((row) => row.endsWith('*')) && fights.every((row) => !row.endsWith('*')), `timeline: ${objectives.length} objectives each with its icon, ${fights.length} kills and deaths with none (e.g. ${objectives[0] ?? 'none'})`);
    const reviewIcons = await iconsIn(page, '[data-leaguebot-review-detail]');
    check(reviewIcons.drawn === reviewIcons.boxes && reviewIcons.wrong.length === 0, `REVIEW: ${reviewIcons.drawn} of ${reviewIcons.boxes} icons drawn${reviewIcons.wrong.length ? `: ${reviewIcons.wrong.join('; ')}` : ''}`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'review-dark-1366.png'), fullPage: true });

    console.log('2b. REVIEW: the whole game (push 1), by keyboard');
    const kinds = timeline.filter((row) => /^\d+:\d\d DRAGON \([A-Z]+\) TAKEN BY (YOUR|THEIR) TEAM\*$/.test(row));
    const built = timeline.filter((row) => /^\d+:\d\d TOWER \([A-Z ]+, [A-Z ]+\) TAKEN BY (YOUR|THEIR) TEAM\*$/.test(row));
    check(kinds.length > 0 && built.length > 0, `the timeline says which dragon and which tower: ${kinds[0] ?? 'no dragon'} / ${built[0] ?? 'no tower'}`);
    const wholeChunks = await page.locator('[data-whole-game] [data-chunk]').evaluateAll((list) => list.map((el) => el.getAttribute('data-chunk')));
    check(wholeChunks.join(' ') === 'review:ten review:deaths review:wards review:damage', `four new chunks under the game: ${wholeChunks.join(' ')}`);
    const headlines = await page.locator('[data-whole-game] [data-headline]').evaluateAll((list) => list.map((el) => el.textContent.trim()));
    check(headlines.length === 4 && headlines.every((line) => line.length > 20 && line.endsWith('.')), `each opens with one sentence: ${headlines.map((line) => `"${line}"`).join(' ')}`);
    check(headlines[0].includes('You were 7th of ten with 5,223'), 'ALL TEN starts at minute 15, most gold first, and says where you stood');

    const minuteSaid = () => page.locator('[data-whole-minute]').innerText().then((text) => text.replace(/\s+/g, ' ').trim());
    const myRow = () => page.locator('[data-whole-row="me"]').innerText().then((text) => text.replace(/\s+/g, ' ').trim());
    const orderNow = () => page.locator('[data-whole-ten] tbody th').evaluateAll((cells) => cells.map((cell) => cell.innerText.replace(/\s+/g, ' ').trim()).join(' > '));
    // Where the scale sits inside the game's own block: the window scrolls its contents, so a place on the page would
    // change whenever the keyboard's focus scrolls the window, with nothing having moved.
    const scaleTop = () => page.locator('[data-whole-slider]').evaluate((el) => Math.round(el.getBoundingClientRect().top - el.closest('[data-whole-game]').getBoundingClientRect().top));
    const rowsNow = () => page.locator('[data-whole-ten] tbody tr').count();
    // Focus starts on the OPEN ALL key (pressed above), which sits before the game: Tab alone must reach the scale.
    const tabs = await tabTo(page, '[data-whole-slider]');
    check(tabs > 0, `Tab reaches the minute scale (${tabs} presses from the OPEN ALL key)`);
    const top15 = await scaleTop();
    const at15 = await myRow();
    await page.keyboard.press('ArrowRight');
    check((await minuteSaid()) === 'MINUTE 16' && (await myRow()) !== at15, `Right arrow: ${await minuteSaid()}, your row follows (${await myRow()})`);
    await page.keyboard.press('End');
    const atEnd = await myRow();
    check(/^MINUTE \d+ \(THE END\)$/.test(await minuteSaid()) && atEnd.includes('11,382') && atEnd.includes('210'), `End: ${await minuteSaid()}, your totals are the scoreboard's (${atEnd})`);
    await page.keyboard.press('Home');
    check((await minuteSaid()) === 'MINUTE 0', `Home: ${await minuteSaid()}`);
    const tops = new Set([top15, await scaleTop()]);
    const counts = new Set([await rowsNow()]);
    const last = Number(await page.locator('[data-whole-slider]').getAttribute('max'));
    for (let minute = 1; minute <= last; minute += 1) {
      await page.keyboard.press('ArrowRight');
      tops.add(await scaleTop());
      counts.add(await rowsNow());
    }
    check(tops.size === 1 && counts.size === 1 && counts.has(10), `through all ${last} minutes the scale never moved on the page and the ten rows stayed ten (${tops.size} place, ${[...counts].join('/')} rows)`);
    check((await tabTo(page, '[data-whole-stop="15"]', 8)) > 0, 'Tab goes on to the minute keys');
    await page.keyboard.press('Enter');
    check((await minuteSaid()) === 'MINUTE 15' && (await page.locator('[data-whole-stop="15"]').getAttribute('aria-pressed')) === 'true', `Enter on [15]: ${await minuteSaid()}, the key reads as pressed`);
    const byGold = await orderNow();
    check((await tabTo(page, '[data-whole-sort="cs"]', 12)) > 0, 'Tab goes on to the order keys');
    await page.keyboard.press('Space');
    const byCs = await orderNow();
    const csSentence = await page.locator('[data-headline="whole-ten"]').innerText();
    check((await page.locator('[data-whole-sort="cs"]').getAttribute('aria-pressed')) === 'true' && byCs !== byGold && /had the most CS/.test(csSentence), `Space on [CS]: the order of the ten changes (${byCs.split(' > ')[0]} first, was ${byGold.split(' > ')[0]}) and the sentence follows: "${csSentence.trim()}"`);
    check((await scaleTop()) === top15, 'and the scale is still where it was');
    const deathRows = await page.locator('[data-whole-death]').evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim()));
    check(deathRows.length === 6 && deathRows.every((row) => /^\d+:\d\d /.test(row) && /GOLD NOT YET SPENT/.test(row) && /NEAR/.test(row)), `six deaths, each with when, where, the gold not yet spent and who was near (e.g. ${deathRows[0]})`);
    const wardRows = await page.locator('[data-whole-wards] tbody tr').evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim()));
    check(wardRows.length === 2 && wardRows[0].startsWith('YOU 10 '), `wards: you beside your lane opponent (${wardRows.join(' | ')})`);
    const fightRows = await page.locator('[data-whole-fight]').count();
    check(fightRows > 0, `${fightRows} fights listed`);
    const namesShown = await page.locator('[data-whole-game]').evaluate((el) => /PLAYER \d|MOCK PLAYER/.test(el.innerText));
    check(!namesShown, 'no player name inside the whole game: champions only');
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with the whole game open');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'review-whole-dark-1366.png'), fullPage: true });

    console.log('2d. REVIEW: the lane race (push 3a), by keyboard');
    const raceLine = () => lineOf('[data-headline="review-race"]');
    const raceMinute = () => lineOf('[data-race-minute]');
    const raceRows = () => rowsOf('[data-race-table] tbody tr');
    // Inside its own section, for the same reason as the whole game's scale above.
    const raceTop = () => page.locator('[data-race-table]').evaluate((el) => Math.round(el.getBoundingClientRect().top - el.closest('[data-chunk]').getBoundingClientRect().top));
    const raceGold = await raceLine();
    check(raceGold.length > 20 && raceGold.endsWith('.') && /gold/.test(raceGold), `LANE RACE opens with one sentence, on gold: "${raceGold}"`);
    // Focus is on the whole game's order keys (2b): Shift+Tab alone must walk back up to the race's scale.
    const backUp = await backTo(page, '[data-race-slider]');
    check(backUp > 0, `Shift+Tab reaches the race's scale (${backUp} presses back from the whole game's keys)`);
    const race10 = await raceRows();
    check(
      (await raceMinute()) === 'MINUTE 10' && race10.length === 4 && race10[0] === 'GOLD 3,338 3,433 ▼ 95 BEHIND' && race10[1] === 'CS 93 69 ▲ 24 AHEAD' && race10[3].startsWith('LEVEL '),
      `it opens at minute 10: gold, CS, XP and level for both of you, and who is ahead in a sign and a word (${race10.join(' | ')})`,
    );
    const raceTops = new Set([await raceTop()]);
    const raceCounts = new Set([race10.length]);
    await page.keyboard.press('ArrowRight');
    check((await raceMinute()) === 'MINUTE 11' && (await raceRows())[0] !== race10[0], `Right arrow: ${await raceMinute()}, the rows follow (${(await raceRows())[0]})`);
    await page.keyboard.press('Home');
    const race0 = await raceRows();
    check((await raceMinute()) === 'MINUTE 0' && race0[1] === 'CS 0 0 = LEVEL', `Home: ${await raceMinute()} (${race0[1]})`);
    const raceLast = Number(await page.locator('[data-race-slider]').getAttribute('max'));
    for (let minute = 1; minute <= raceLast; minute += 1) {
      await page.keyboard.press('ArrowRight');
      raceTops.add(await raceTop());
      raceCounts.add((await raceRows()).length);
    }
    const raceEnd = await raceRows();
    check(/^MINUTE \d+ \(THE END\)$/.test(await raceMinute()) && raceEnd[0].startsWith('GOLD 11,382 '), `the last minute: ${await raceMinute()}, your gold is the scoreboard's (${raceEnd[0]})`);
    check(raceTops.size === 1 && raceCounts.size === 1 && raceCounts.has(4), `through all ${raceLast} minutes the table never moved inside its section and its four rows stayed four (${raceTops.size} place, ${[...raceCounts].join('/')} rows)`);
    check((await tabTo(page, '[data-race-measure="cs"]', 6)) > 0, 'Tab goes on to the keys that pick whose lead to follow');
    await page.keyboard.press('Space');
    await page.waitForTimeout(200);
    const raceCs = await raceLine();
    check(
      (await pressed('[data-race-measure="cs"]')) === 'true' && (await pressed('[data-race-measure="gold"]')) === 'false' && raceCs !== raceGold && /CS/.test(raceCs),
      `Space on [CS]: the key reads as pressed, gold's no longer, and the sentence follows: "${raceCs}"`,
    );
    check((await raceTop()) === [...raceTops][0], 'and the table is still where it was');
    const turns = await rowsOf('[data-race-change]');
    check(turns.length > 0 && turns.every((row) => /^\d+:00 · .+ TOOK THE LEAD/.test(row) && /(IN THE MINUTE BEFORE: |NOTHING STANDS OUT)/.test(row)), `each change of the lead says when, who took it and what had just happened (${turns[0] ?? 'none'})`);
    check((await tabTo(page, '[data-race-go]', 6)) > 0, 'Tab goes on to a change\'s SEE MINUTE key');
    const goTo = await page.evaluate(() => document.activeElement.getAttribute('data-race-go'));
    await page.keyboard.press('Enter');
    check((await raceMinute()).startsWith(`MINUTE ${goTo}`), `Enter: the scale goes to that minute (${await raceMinute()})`);
    const raceNames = await page.locator('[data-chunk="review:race"]').evaluate((el) => /PLAYER \d|MOCK PLAYER/.test(el.innerText));
    check(!raceNames, 'no player name in the race: you and a champion');
    const raceIcons = await iconsIn(page, '[data-chunk="review:race"]');
    check(raceIcons.boxes >= 3 && raceIcons.drawn === raceIcons.boxes && raceIcons.wrong.length === 0, `gold, CS and level carry their icons (${raceIcons.drawn} of ${raceIcons.boxes} drawn)`);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with the race open');
    if (SHOTS) await page.locator('[data-chunk="review:race"]').screenshot({ path: join(SHOTS, 'review-race-dark-1366.png') });

    console.log('2c. the second opening of the same game asks nobody');
    const KEPT = 'debaser.leaguebot.mock.reviews.v1';
    const keptNow = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]').map((entry) => entry.key), KEPT);
    const keptFirst = await keptNow();
    check(keptFirst.length === 1, `the opened game is kept in this browser: ${keptFirst.join(', ')}`);
    // Mark the kept copy. If the page shows the mark after a second opening, it read the kept copy and asked nobody.
    await page.evaluate((key) => {
      const list = JSON.parse(localStorage.getItem(key));
      for (const team of list[0].review.teams) team.kills = 77;
      localStorage.setItem(key, JSON.stringify(list));
    }, KEPT);
    const reopen = async (nth) => {
      await page.locator('[data-leaguebot-review="open"] button').first().click();
      await page.locator('[data-review-game]').first().waitFor({ timeout: 30000 });
      await page.locator('[data-review-game]').nth(nth).click();
      await page.locator('[data-leaguebot-review-detail]').waitFor({ timeout: 30000 });
      return (await page.locator('[data-review-teams]').innerText()).replace(/\s+/g, ' ').trim();
    };
    const second = await reopen(0);
    check(second.includes('KILLS 77-77'), `opened again, the page shows the marked kept copy (${second.slice(0, 40)}...)`);
    const other = await reopen(1);
    const keptSecond = await keptNow();
    check(!other.includes('KILLS 77-77') && keptSecond.length === 2, `another game is asked for and kept beside it (${keptSecond.length} kept)`);
    await page.evaluate((key) => localStorage.removeItem(key), KEPT);
    const fresh = await reopen(0);
    check(fresh === teams, `with the kept copy gone the game is asked for again and reads as it did: ${fresh}`);

    console.log('2e. REVIEW: THE DAMAGE SPLIT from OP.GG (12b), by keyboard');
    await openAll(page, 'review');
    const splitKey = page.locator('[data-split-key]');
    check((await splitKey.count()) === 1 && (await page.locator('[data-chunk="review:damage"] [data-split-key]').count()) === 1, 'FIGHTS & DAMAGE ends with one DAMAGE SPLIT (OP.GG) key');
    check((await splitKey.getAttribute('aria-expanded')) === 'false' && (await page.locator('[data-split-body]').isHidden()), 'the fold is closed to begin with');
    // Places inside the game's own block (the window scrolls its contents, as 2b says): what sits above the fold.
    const aboveSplit = () =>
      page.evaluate(() => {
        const block = document.querySelector('[data-leaguebot-review-detail]').getBoundingClientRect().top;
        return ['[data-headline="review"]', '[data-chunk="review:damage"]', '[data-headline="whole-damage"]', '[data-split-key]'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top - block)).join(',');
      });
    const splitBefore = await aboveSplit();
    const splitTabs = await tabTo(page, '[data-split-key]', 400);
    check(splitTabs > 0, `Tab reaches the DAMAGE SPLIT key (${splitTabs} presses)`);
    await page.keyboard.press('Enter');
    await page.locator('[data-split-headline], [data-split-miss]').first().waitFor({ timeout: 15000 });
    const sides = await rowsOf('[data-split-side]');
    const splitHeads = await rowsOf('[data-split-headline]');
    check((await splitKey.getAttribute('aria-expanded')) === 'true' && splitHeads[0] === 'MOSTLY MAGIC: 71% MAGIC, 22% PHYSICAL, 7% TRUE', `Enter opens it: your split as a headline in words and numbers (${splitHeads[0] ?? 'none'})`);
    check(sides.length === 2 && splitHeads[1] === 'MOSTLY PHYSICAL: 78% PHYSICAL, 13% MAGIC, 9% TRUE', `beside your lane opponent's (${splitHeads[1] ?? 'none'})`);
    check(sides.every((s) => /TO CHAMPIONS: [\d,]+ PHYSICAL, [\d,]+ MAGIC, [\d,]+ TRUE/.test(s)), 'each side also says its damage in numbers, not only in the bar');
    const totals = await rowsOf('[data-split-totals] tbody tr');
    check(totals.length === 4 && /^DAMAGE TO TOWERS [\d,]+ [\d,]+$/.test(totals[0]) && totals[3].startsWith('DAMAGE MITIGATED '), `towers, objectives, taken and mitigated, you and them (${totals.join(' | ')})`);
    await page.locator('[data-split-usual]').waitFor({ timeout: 15000 }).catch(() => {});
    const usualSplit = (await page.locator('[data-split-usual]').count()) ? await lineOf('[data-split-usual]') : '';
    check(/^AGAINST THE USUAL FOR .+ \(\d+% PHYSICAL, \d+% MAGIC, \d+% TRUE\): PHYSICAL [+-]\d+ POINTS?, MAGIC [+-]\d+ POINTS?, TRUE [+-]\d+ POINTS?$/.test(usualSplit), `one line against the champion's usual split: "${usualSplit}"`);
    check((await aboveSplit()) === splitBefore, `nothing above the fold moved when it opened (${splitBefore})`);
    check(!(await page.locator('[data-split]').evaluate((el) => /MOCK (PLAYER|RIVAL|\d)/.test(el.innerText))), 'no player name in the split: you and champions');
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with the split open');
    if (SHOTS) await page.locator('[data-chunk="review:damage"]').screenshot({ path: join(SHOTS, 'review-split-dark-1366.png') });
    await page.keyboard.press('Enter');
    check((await splitKey.getAttribute('aria-expanded')) === 'false' && (await page.locator('[data-split-body]').isHidden()), 'Enter again folds it away');
    await page.keyboard.press('Enter');
    const againAt = await page.evaluate(() => (document.querySelector('[data-split-body]').innerText.includes('READING') ? 'reading' : document.querySelector('[data-split-headline]') ? 'shown' : 'nothing'));
    check(againAt === 'shown', `opened a third time it shows at once, read from memory: OP.GG isn't asked again (${againAt})`);

    // A player OP.GG hasn't updated: the miss line, plain words, never an error's look.
    await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent('NOSPLIT PLAYER#EUW')}&server=EUW`, { waitUntil: 'domcontentloaded' });
    await page.locator('#lb-tab-stats').waitFor({ timeout: 120000 });
    await openGame(page);
    await page.locator('[data-split-key]').focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-split-miss], [data-split-headline]').first().waitFor({ timeout: 15000 });
    const miss = page.locator('[data-split-miss="missing"]');
    const missLook = (await miss.count()) ? await miss.evaluate((el) => ({ text: el.innerText.trim(), fault: el.className.includes('bg-bubble-pale') || getComputedStyle(el).fontWeight === '700' })) : { text: '', fault: true };
    check(/^OP\.GG HASN'T GOT THIS GAME YET: /.test(missLook.text) && !missLook.fault && (await page.locator('[data-split-headline]').count()) === 0, `a game OP.GG hasn't got says so in plain words, no error look, no split drawn: "${missLook.text}"`);
    // A miss is not kept (the free-model review): after a RENEW on OP.GG, folding and opening again asks once more.
    await page.locator('[data-split-key]').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    const missAgain = await page.evaluate(() => (document.querySelector('[data-split-body]').innerText.includes('READING') ? 'reading' : document.querySelector('[data-split-miss]') ? 'kept' : 'nothing'));
    await page.locator('[data-split-miss]').waitFor({ timeout: 15000 });
    check(missAgain === 'reading', `a miss isn't kept: folded and opened again, OP.GG is asked once more (${missAgain})`);
    await openPlayer(page);

    console.log('3. TIME');
    const keptBeforeTime = await keptNow();
    await openTab(page, 'time', '[data-time-numbers]');
    await page.waitForFunction(() => !document.querySelector('[data-time-sample]')?.textContent?.includes('READING'), null, { timeout: 30000 });
    const keptAfterTime = await keptNow();
    check(keptAfterTime.join(' ') === keptBeforeTime.join(' '), `TIME reads its games the light way and keeps none of them in this browser (${keptBeforeTime.length} kept before, ${keptAfterTime.length} after)`);
    const big = await labelsOf(page, '[data-time-numbers] dt');
    check(big.join(' | ') === 'LEVEL* | GOLD* | CS* | K / D*', `the four big numbers: ${big.join(' | ')}`);
    const panelKey = page.locator('[data-time-chunk="stats"] h3 button');
    if ((await panelKey.getAttribute('aria-expanded')) !== 'true') await panelKey.click();
    await page.waitForTimeout(300);
    await iconsSettled(page);
    const panel = await labelsOf(page, '[data-time-stats] dt');
    check(panel.length >= 8 && panel.every((row) => row.endsWith('*')), `the stat panel: all ${panel.length} rows carry their icon (${panel.join(' | ')})`);
    const timeIcons = await iconsIn(page, '[data-leaguebot-time]');
    check(timeIcons.drawn === timeIcons.boxes && timeIcons.wrong.length === 0, `TIME: ${timeIcons.drawn} of ${timeIcons.boxes} icons drawn${timeIcons.wrong.length ? `: ${timeIcons.wrong.join('; ')}` : ''}`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'time-dark-1366.png'), fullPage: true });

    // R1201-38 part B: the player's own pages from these games, counted in TIME's stat panel by keyboard alone.
    console.log('3b. TIME: RUNES IN THE STATS (R1201-38 part B), by keyboard');
    const timeLine = (selector) => page.locator(selector).first().innerText().then((text) => text.replace(/\s+/g, ' ').trim());
    const timeKeys = await page.locator('[data-time-rune-page]').evaluateAll((keys) => keys.map((key) => `${key.innerText.replace(/\s+/g, ' ').trim()}${key.getAttribute('aria-pressed') === 'true' ? '*' : ''}`));
    check(
      timeKeys.length === 3 && timeKeys[0] === '[ NO PAGE ]*' && /ELECTROCUTE · 7 OF 10/.test(timeKeys[1]) && /ARCANE COMET · 3 OF 10/.test(timeKeys[2]),
      `TIME offers the player's own pages from these games, the most taken first, none counted to begin with: ${timeKeys.join(' | ')}`,
    );
    const timePanel = () => page.locator('[data-time-stats] dd').allInnerTexts();
    const panelBefore = await timePanel();
    await page.locator('[data-time-rune-page^="game:8200.8229."]').focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-time-runes-counted]').waitFor({ timeout: 5000 });
    const countedTitle = await timeLine('[data-time-runes-counted] > p');
    check(/ARCANE COMET, REAL: TAKEN IN 3 OF THESE 10 GAMES/.test(countedTitle), `counted by Enter, marked REAL with where it comes from: ${countedTitle}`);
    const panelCounted = await timePanel();
    check(panelCounted.some((text) => text.endsWith('*')) && (await timeLine('[data-time-panel-note]')).includes('THE RUNES COUNTED'), `the panel marks the rows the runes moved (${panelCounted.filter((text) => text.endsWith('*')).join(' | ')}) and its note says runes are counted`);
    const timeStorm = () => page.locator('[data-time-rune-row="8236"]').allInnerTexts().then((rows) => rows.join(' | '));
    await page.locator('[data-time-slider]').focus();
    await page.keyboard.press('1');
    const storm5 = await timeStorm();
    await page.keyboard.press('2');
    const storm10 = await timeStorm();
    await page.keyboard.press('4');
    const storm20 = await timeStorm();
    check(storm5 === '' && /^\+8 AP · GATHERING STORM$/.test(storm10) && /^\+24 AP · GATHERING STORM$/.test(storm20), `Gathering Storm follows the timeline's minute: 5:00 "${storm5 || 'nothing'}", 10:00 "${storm10}", 20:00 "${storm20}"`);
    const band = () => page.locator('[data-time-rune-row="8226"]').allInnerTexts().then((rows) => rows.join(' | '));
    const bandNone = await band();
    await page.locator('[data-time-rune-full="8226"]').focus();
    await page.keyboard.press('Enter');
    const bandFull = await band();
    check(bandNone === '' && /250/.test(bandFull), `Manaflow Band starts at NONE ("${bandNone || 'nothing'}") and FULL by keyboard gives "${bandFull}"`);
    await page.locator('[data-time-runes-on]').focus();
    await page.keyboard.press('Enter');
    const panelOff = await timePanel();
    check((await page.locator('[data-time-runes-counted]').count()) === 0 && (await page.locator('[data-time-runes-off]').count()) === 1 && panelOff.every((text) => !text.endsWith('*')), 'RUNES COUNTED: OFF by keyboard: the amounts go, the panel loses its marks and says it is from level and items only');
    await page.locator('[data-time-slider]').focus();
    await page.keyboard.press('3');
    const panelOff15 = await timePanel();
    check(JSON.stringify(panelBefore) === JSON.stringify(panelOff15), `back at minute 15 with runes OFF, the panel is exactly the one before any page was counted (${panelOff15.length} rows)`);
    const keptRunes = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.time.v1') ?? '{}'));
    check(typeof keptRunes.runePage === 'string' && keptRunes.runePage.startsWith('game:8200.8229.') && keptRunes.runesOn === false && keptRunes.runeSteps?.['8226'] === 10, `kept in this browser with TIME's own memory: the page, OFF and the step (${JSON.stringify({ page: keptRunes.runePage?.slice(0, 16), on: keptRunes.runesOn, steps: keptRunes.runeSteps })})`);

    // Feature 12: THE CHAMPION'S USUAL beside each big number, at the minute (15 now), and the rank picked by keyboard.
    console.log("3c. TIME: THE CHAMPION'S USUAL (feature 12), by keyboard");
    await page.waitForFunction(() => !document.querySelector('[data-time-usual-who]')?.textContent?.includes('READING'), null, { timeout: 15000 }).catch(() => {});
    const usualCells = () => page.locator('[data-time-usual-cell]').allInnerTexts().then((cells) => cells.map((cell) => cell.replace(/\s+/g, ' ').trim()).join(' | '));
    const timeWho = await timeLine('[data-time-usual-who]');
    const cells15 = await usualCells();
    check(/^THE CHAMPION'S USUAL: .+, (TOP|JUNGLE|MID|BOTTOM|SUPPORT), EMERALD AND ABOVE \(U\.GG, RANKED SOLO\)$/.test(timeWho), `whose usual, in one line: "${timeWho}"`);
    check(/^CHAMPION'S USUAL \d+(\.\d)? \| CHAMPION'S USUAL 5,947 \| CHAMPION'S USUAL 88 \| CHAMPION'S USUAL [\d.]+ \/ [\d.]+$/.test(cells15), `each big number has the champion's usual at 15:00 under it (the recorded 5,947 gold, 88 CS): ${cells15}`);
    await page.locator('#lb-time-rank').focus();
    await page.keyboard.press('Home');
    await page.waitForFunction(() => document.querySelector('[data-time-usual-who]')?.textContent?.includes('IRON'), null, { timeout: 15000 }).catch(() => {});
    const cellsIron = await usualCells();
    const keptRank = await page.evaluate(() => localStorage.getItem('debaser.leaguebot.usual-rank.v1'));
    check((await timeLine('[data-time-usual-who]')).includes(', IRON (U.GG') && /\| CHAMPION'S USUAL 5,590 \|/.test(cellsIron) && keptRank === 'iron', `Home on the rank list picks IRON: the numbers follow (${cellsIron}) and the choice is kept in this browser ("${keptRank}")`);
    await page.locator('[data-time-slider]').focus();
    await page.keyboard.press('2');
    const cells10 = await usualCells();
    check(/\| CHAMPION'S USUAL 3,534 \| CHAMPION'S USUAL 54 \|/.test(cells10), `moving the scale to 10:00 moves the usual with it: ${cells10}`);
    if (SHOTS) await page.locator('[data-time-usual]').screenshot({ path: join(SHOTS, 'time-usual-1366.png') });

    console.log('4. LIVE');
    await openTab(page, 'live', '[data-chunk="live:clock"]');
    await openAll(page, 'live');
    const gameClock = await iconsIn(page, '[data-leaguebot-clock]');
    const gameClockWords = (await page.locator('[data-leaguebot-clock]').innerText()).replace(/\s+/g, ' ').trim();
    check(gameClock.boxes === 1 && gameClock.drawn === 1 && gameClock.wrong.length === 0 && /^(Game time )?\d+:\d\d$/.test(gameClockWords), `the game clock carries the clock icon and reads as before (${gameClockWords}; ${gameClock.drawn} of ${gameClock.boxes} drawn${gameClock.wrong.length ? `: ${gameClock.wrong.join('; ')}` : ''})`);
    const clock = await page.locator('[data-chunk="live:clock"] li').evaluateAll((rows) => rows.map((row) => `${row.innerText.replace(/\s+/g, ' ').trim()}${row.querySelector('[data-stat-icon]') ? '*' : ''}`));
    check(clock.length === 4 && clock.every((row) => row.endsWith('*')), `MATCH CLOCK: four objectives, each with its icon (${clock.join(' | ')})`);
    const liveIcons = await iconsIn(page, '[data-chunk="live:clock"]');
    check(liveIcons.drawn === 4 && liveIcons.wrong.length === 0, `LIVE: ${liveIcons.drawn} of ${liveIcons.boxes} drawn${liveIcons.wrong.length ? `: ${liveIcons.wrong.join('; ')}` : ''}`);

    // The champion read out below the two teams: pick players in turn until one shows THIS PLAYER's numbers and one a
    // crowd-control row (which champions have either depends on the mock game and on Riot's data).
    await page.locator('[data-leaguebot-champion]').waitFor({ timeout: 30000 });
    const picks = page.locator('button[aria-controls="lb-champ"]');
    const pickCount = await picks.count();
    let playerRows = [];
    let ccRows = [];
    for (let i = -1; i < pickCount && (playerRows.length === 0 || ccRows.length === 0); i += 1) {
      if (i >= 0) await picks.nth(i).click();
      await page.waitForFunction(() => !/READING THEIR/.test(document.querySelector('[data-leaguebot-champion]')?.textContent ?? 'READING THEIR'), null, { timeout: 30000 }).catch(() => {});
      await iconsSettled(page);
      const dts = await labelsOf(page, 'section[aria-labelledby="lb-champ-player"] dt');
      const cc = await labelsOf(page, 'section[aria-labelledby="lb-champ-cc"] li p.text-label');
      if (playerRows.length === 0 && dts.length > 0) playerRows = dts;
      if (ccRows.length === 0 && cc.some((row) => /COOLDOWN/.test(row))) ccRows = cc.filter((row) => /COOLDOWN/.test(row));
    }
    check(
      playerRows[0] === 'FORM' && ['KDA*', 'CS A MINUTE*', 'DAMAGE A MINUTE*', 'VISION A MINUTE*'].every((row) => playerRows.includes(row)),
      `the champion panel, THIS PLAYER: ${playerRows.join(' | ') || 'no player in this game showed their numbers'}`,
    );
    check(ccRows.length > 0 && ccRows.every((row) => /· COOLDOWN [\d./ ]+ S\*$/.test(row)), `a crowd-control row reads as before with the cooldown icon: ${ccRows[0] ?? 'no champion in this game showed one'}`);
    const champIcons = await iconsIn(page, '[data-leaguebot-champion]');
    check(champIcons.drawn === champIcons.boxes && champIcons.wrong.length === 0, `the champion panel: ${champIcons.drawn} of ${champIcons.boxes} icons drawn${champIcons.wrong.length ? `: ${champIcons.wrong.join('; ')}` : ''}`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'live-dark-1366.png'), fullPage: true });

    console.log('4a2. LIVE: THEIR RUNES (R1201-38 part C), by keyboard');
    // The mock game's enemy jungler is the recorded guide's own matchup (OP.GG's page fits); its enemy mid laner is not.
    const pickByKeys = async (champ) => {
      await picks.filter({ hasText: champ }).focus();
      await page.keyboard.press('Enter');
      await page.locator(`[data-leaguebot-champion] [data-champ-runes]`).waitFor({ timeout: 30000 });
      await page.waitForFunction(() => !document.querySelector('[data-champ-runes-reading]'), null, { timeout: 30000 }).catch(() => {});
    };
    const runeLine = async (mark) => {
      const line = page.locator(`[data-champ-runes-line="${mark}"]`);
      if ((await line.count()) === 0) return null;
      return {
        label: (await line.locator('> span').first().innerText()).trim(),
        says: (await line.locator('[data-champ-runes-says]').innerText()).replace(/\s+/g, ' ').trim(),
        ids: await line.locator('[data-champ-rune]').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-champ-rune')}:${el.getAttribute('data-champ-rune-mark')}`)),
        words: (await line.locator('[data-champ-rune]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()),
      };
    };
    await pickByKeys('Lee Sin');
    const leeReal = await runeLine('real');
    const leeOpgg = await runeLine('opgg');
    const leeKept = await runeLine('kept');
    check(leeReal?.label === 'REAL' && /PRECISION FIRST, INSPIRATION SECOND/.test(leeReal.says) && leeReal.ids.join() === '8010:real' && leeReal.words[0] === 'CONQUEROR', `the enemy jungler: keystone and paths REAL, in words (${leeReal?.says} · ${leeReal?.words.join(', ')})`);
    check(
      leeOpgg?.label === 'ASSUMED' && /^OP\.GG'S MOST-PLAYED PAGE FOR LEE SIN \(JUNGLE\) AGAINST [A-Z' ]+$/.test(leeOpgg.says) && leeOpgg.ids.join() === '9111:opgg,9104:opgg,8014:opgg,8304:opgg,8347:opgg,5005:opgg,5008:opgg,5001:opgg' && leeKept === null,
      `and the rest ASSUMED from OP.GG's page, saying where from: "${leeOpgg?.says}" (${leeOpgg?.words.join(', ')})`,
    );
    await pickByKeys('Cassiopeia');
    const cassReal = await runeLine('real');
    const cassKept = await runeLine('kept');
    check(/SORCERY FIRST, RESOLVE SECOND/.test(cassReal?.says ?? '') && (await runeLine('opgg')) === null, `the enemy mid laner on another page: none of OP.GG's runes (${cassReal?.says})`);
    check(
      cassKept?.label === 'ASSUMED' && /^THE USUAL CHOICE WITH ARCANE COMET, KEPT BY HAND \(PATCH \d+\.\d+\)$/.test(cassKept.says) && cassKept.ids.join() === '8226:kept,8210:kept,8237:kept,8473:kept,8451:kept,5008:kept,5008:kept,5011:kept',
      `its guesses are the usual choice kept by hand, saying so: "${cassKept?.says}" (${cassKept?.words.join(', ')})`,
    );
    check((await page.locator('[data-champ-runes-unknown]').count()) === 0, 'no place left unknown on either page');
    // Riot's rune pictures (LeagueIcon, not the stat icons `iconsIn` counts): one per rune, none for a shard.
    await page.waitForFunction(() => [...document.querySelectorAll('[data-champ-runes] [data-champ-rune] img')].every((img) => img.complete), null, { timeout: 15000 }).catch(() => {});
    const runePics = await page.locator('[data-champ-runes] [data-champ-rune]').evaluateAll((els) =>
      els.map((el) => {
        const img = el.querySelector('img');
        return `${el.getAttribute('data-champ-rune')}:${img ? (img.complete && img.naturalWidth > 0 ? 'drawn' : 'not drawn') : 'word'}`;
      }),
    );
    check(
      runePics.filter((r) => r.endsWith(':drawn')).length === 6 && runePics.filter((r) => r.endsWith(':word')).length === 3 && !runePics.some((r) => r.endsWith('not drawn')),
      `Riot's rune pictures drawn beside the words, the shards in words alone (${runePics.join(' ')})`,
    );
    if (SHOTS) await page.locator('section[aria-labelledby="lb-champ-runes"]').screenshot({ path: join(SHOTS, 'live-runes-1366.png') });

    console.log('4a3. LIVE: HOW THEY PLAY THE FIRST 15 (feature 15), by keyboard');
    // The looked-up player is the red jungler (Lee Sin): the blue team are the enemies; Cassiopeia is an ally.
    const first15 = 'section[aria-labelledby="lb-champ-first15"]';
    check((await page.locator(first15).count()) === 0, 'an ally (Cassiopeia) has no HOW THEY PLAY THE FIRST 15');
    await pickByKeys('Lee Sin');
    check((await page.locator(first15).count()) === 0, 'nor does your own champion');
    await pickByKeys('Ambessa');
    const pressKey = page.locator(`${first15} [data-first15-press]`);
    check((await pressKey.count()) === 1 && (await page.locator('[data-first15-line]').count()) === 0, 'an enemy (Ambessa): one key, and nothing read before it is pressed');
    await pressKey.focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-first15-line="kills"]').waitFor({ timeout: 30000 });
    const first15Lines = (await page.locator('[data-first15-line]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    check(
      first15Lines.join(' | ') ===
        'FIRST BACK: USUALLY AT 3:48 (SEEN IN 4 OF 4 GAMES) | AT 10:00: 3,338 GOLD AND 93 CS (THE MIDDLE OF 4 GAMES) | DEATHS BEFORE 15:00: 6 IN 4 GAMES, MOST OFTEN BOTTOM LANE, THEIR OWN SIDE (2) | KILLS BEFORE 15:00: 6 IN 4 GAMES, MOST OFTEN BOTTOM LANE, THEIR OWN SIDE (3)',
      `Enter reads their first 15: ${first15Lines.join(' | ')}`,
    );
    if (SHOTS) await page.locator(first15).screenshot({ path: join(SHOTS, 'live-first15-1366.png') });
    await pickByKeys('Cassiopeia');
    await pickByKeys('Ambessa');
    await page.locator('[data-first15-line="back"]').waitFor({ timeout: 5000 }).catch(() => {});
    check((await page.locator('[data-first15-line]').count()) === 4 && (await page.locator('[data-first15-press]').count()) === 0, 'picked again: the lines come back at once from this browser, nothing asked again');

    console.log('4b. BUILD (push 2), by keyboard');
    await page.evaluate(() => {
      localStorage.removeItem('debaser.leaguebot.build.draft.v1');
      localStorage.removeItem('debaser.leaguebot.builds.v1');
    });
    await openPlayer(page);
    await openTab(page, 'build', '[data-leaguebot-build]');
    const oneLine = (selector) => page.locator(selector).innerText().then((text) => text.replace(/\s+/g, ' ').trim());
    const said = () => oneLine('[data-build-said]');
    const buildLine = () => oneLine('[data-headline="build"]');
    const onKey = (selector) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector);
    const panelRow = (word) =>
      page.locator('[data-build-panel] > div').evaluateAll((rows, wanted) => {
        const row = rows.find((r) => r.querySelector('dt').innerText.replace(/\s+/g, ' ').trim().toUpperCase() === wanted);
        return row ? Number(row.querySelector('dd').innerText.trim()) : NaN;
      }, word);
    const topOf = (selector) => page.locator(selector).first().evaluate((el) => Math.round(el.getBoundingClientRect().top - el.closest('[data-leaguebot-build]').getBoundingClientRect().top));
    const itemsNow = () => page.locator('[data-build-slot="full"]').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-build-item')));
    const opened = await buildLine();
    check(/^.+ at level 11 with no items yet: pick up to 6\.$/.test(opened), `BUILD opens with one sentence: "${opened}"`);
    const buildChunks = await page.locator('[data-leaguebot-build] [data-chunk]').evaluateAll((list) => list.map((el) => el.getAttribute('data-chunk')));
    check(buildChunks.join(' ') === 'build:plan build:spikes build:versus build:worth build:runes build:sets', `six sections, the planner open: ${buildChunks.join(' ')}`);
    check((await page.locator('[data-build-slot="empty"]').count()) === 6, 'six places, all EMPTY');

    // Focus is on the BUILD tab's key (clicked above): from here, Tab and the keyboard alone.
    const toLevel = await tabTo(page, '[data-build-level-slider]');
    check(toLevel > 0, `Tab reaches the level scale (${toLevel} presses from the tab's key)`);
    // HEALTH, not attack damage: Riot's own file for patch 16.23.1 gives every champion 0 attack damage a level
    // (`attackdamageperlevel: 0` for all 173), so that row stands still however the level moves.
    const hpAt11 = await panelRow('HEALTH');
    await page.keyboard.press('End');
    const hpAt18 = await panelRow('HEALTH');
    const adAt18 = await panelRow('ATTACK DAMAGE');
    check(/ at level 18 /.test(await buildLine()) && hpAt18 > hpAt11, `End: level 18; the sentence and the stat panel follow (health ${hpAt11} to ${hpAt18})`);
    // R1202-01: before the player's games are read, LEVEL and GAME MINUTE are apart: the minute stayed at 20:00.
    const minuteNow = () => oneLine('[data-build-minute]').then((t) => Number((t.match(/(\d+):00/) ?? [])[1] ?? NaN));
    const levelNow = () => oneLine('[data-build-level]').then((t) => Number((t.match(/(\d+)\s*$/) ?? [])[1] ?? NaN));
    const linkNow = () => oneLine('[data-build-link]');
    check((await minuteNow()) === 20 && /^GAME MINUTE and LEVEL follow each other once your games on .+ are read: press YOUR USUAL\.$/.test(await linkNow()), `before the games are read, GAME MINUTE stays at 20:00 when LEVEL moves: "${await linkNow()}"`);
    const finderAt = await topOf('[data-build-find]');
    check((await tabTo(page, '[data-build-find]', 40)) > 0, 'Tab goes on to the item finder');
    await page.keyboard.type('long sword');
    await page.waitForTimeout(300);
    // The stat panel stands under the list of items found, so its place is read once the typing has narrowed that list
    // (the visitor's own typing moves it); from here, ADD must move neither.
    const panelAt = await topOf('[data-build-panel]');
    const foundRows = await page.locator('[data-build-result]').evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim()));
    check(foundRows.length === 1 && /^LONG SWORD · [\d,]+/.test(foundRows[0]), `typing "long sword" narrows the list to it: ${foundRows.join(' | ')}`);
    const swordGold = (foundRows[0]?.match(/· ([\d,]+)/) ?? [])[1] ?? '?';
    check((await tabTo(page, '[data-build-add]', 8)) > 0, 'Tab goes on to its ADD key');
    await page.keyboard.press('Enter');
    check((await said()) === 'Long Sword added: 1 of 6.' && (await buildLine()).endsWith(`with 1 item: ${swordGold} gold.`), `Enter adds it: "${await said()}" and "${await buildLine()}"`);
    check((await panelRow('ATTACK DAMAGE')) > adAt18, `the stat panel follows: attack damage ${adAt18} to ${await panelRow('ATTACK DAMAGE')}`);
    const finderNow = await topOf('[data-build-find]');
    const panelNow = await topOf('[data-build-panel]');
    check(finderNow === finderAt && panelNow === panelAt && (await onKey('[data-build-add]')), `nothing below the build moved (the finder ${finderAt} to ${finderNow}, the stat panel ${panelAt} to ${panelNow} from the top of BUILD), and the keyboard is still on ADD`);
    await page.keyboard.press('Enter');
    check((await said()) === 'Long Sword is already in the build.', `a second press is refused in words: "${await said()}"`);

    // GIVES: one stat, cheapest first.
    check((await backTo(page, '[data-build-find]', 8)) > 0, 'Shift+Tab goes back to the finder');
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    check((await tabTo(page, '[data-build-stat]', 3)) > 0, 'Tab goes on to GIVES');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(300);
    const statPicked = await page.locator('[data-build-stat]').evaluate((el) => el.options[el.selectedIndex].text);
    const prices = await page.locator('[data-build-result]').evaluateAll((rows) => rows.map((row) => Number(((row.innerText.match(/· ([\d,]+)/) ?? [])[1] ?? 'x').replace(/,/g, ''))));
    check(statPicked !== 'ANY STAT' && prices.length > 1 && prices.every((p, i) => i === 0 || p >= prices[i - 1]), `Down arrow on GIVES picks ${statPicked}: ${await oneLine('[data-build-found]')} (${prices.join(', ')})`);
    if ((await page.locator('[data-build-more]').count()) > 0) {
      await tabTo(page, '[data-build-more]', 40);
      await page.keyboard.press('Enter');
      check((await page.locator('[data-build-result]').count()) > prices.length, `MORE lists more of them (${await page.locator('[data-build-result]').count()} shown)`);
    }

    // Save, copy, come back.
    check((await tabTo(page, '[data-build-name]', 80)) > 0, 'Tab goes on to the name');
    await page.keyboard.type('Drive one');
    await tabTo(page, '[data-build-save]', 3);
    await page.keyboard.press('Enter');
    const keptBuilds = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.builds.v1') ?? '[]'));
    check((await said()) === 'Saved as Drive one: 1 of 12 kept in this browser.' && keptBuilds.length === 1 && keptBuilds[0].name === 'Drive one' && keptBuilds[0].items.length === 1, `SAVE: "${await said()}" (in this browser's own storage: ${keptBuilds.length})`);
    await tabTo(page, '[data-build-copy]', 3);
    await page.keyboard.press('Enter');
    await page.locator('[data-build-text]').waitFor({ timeout: 5000 });
    const copied = await page.locator('[data-build-text]').inputValue();
    check(copied.split('\n')[0].startsWith('Drive one: ') && copied.includes('1. Long Sword') && /Patch \d+\.\d+/.test(copied), `COPY AS TEXT shows the build as text: "${copied.split('\n')[0]}"`);
    const leftAs = await buildLine();
    await openPlayer(page);
    await openTab(page, 'build', '[data-leaguebot-build]');
    check((await buildLine()) === leftAs && (await page.locator('[data-build-saved-row]').count()) === 1, `after a reload the build you left and the saved one are still there: "${await buildLine()}"`);

    // Worth, side by side.
    await openAll(page, 'build');
    check((await oneLine('[data-headline="build-versus"]')).endsWith('and gives the same stats.'), `SIDE BY SIDE, this build against the one just saved: "${await oneLine('[data-headline="build-versus"]')}"`);
    check((await tabTo(page, '[data-build-worth-key="0"]')) > 0, 'Tab reaches the WORTH key of the first item');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    const worthLine = await oneLine('[data-headline="build-worth"]');
    check(/^Long Sword costs [\d,]+ gold and its stats alone are worth [\d,]+ \(\d+%\)/.test(worthLine) && (await page.locator('[data-build-worth]').isVisible()), `WORTH: "${worthLine}"`);
    check((await backTo(page, '[data-build-take-out="0"]')) > 0, 'Shift+Tab goes back to TAKE OUT');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    check((await said()) === 'Long Sword taken out.' && (await itemsNow()).length === 0 && (await onKey('[data-build-find]')), `TAKE OUT: "${await said()}", and the keyboard goes to the finder, not nowhere`);
    const versusLine = await oneLine('[data-headline="build-versus"]');
    check(/^DRIVE ONE \(.+, level 18\) costs [\d,]+ gold more than THIS BUILD \(.+, level 18\) and has more of \d+ stats?\.$/.test(versusLine), `SIDE BY SIDE follows: "${versusLine}"`);
    const versusRows = await page.locator('[data-build-versus-row]').evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim()));
    check(versusRows.some((row) => /▲ [\d.]+ MORE$/.test(row)) && versusRows.some((row) => /= SAME$/.test(row)), `stat by stat, in a sign and a word (${versusRows.find((row) => /MORE$/.test(row)) ?? 'no MORE row'})`);

    // Load, spikes, start from, move, delete.
    check((await tabTo(page, '[data-build-load]', 80)) > 0, 'Tab goes on to LOAD');
    await page.keyboard.press('Enter');
    check((await said()) === 'Loaded Drive one.' && (await itemsNow()).length === 1, `LOAD: "${await said()}"`);
    check((await tabTo(page, '[data-build-curve]', 80)) > 0, 'Tab goes on to YOUR USUAL GOLD');
    await page.keyboard.press('Enter');
    await page.locator('[data-build-spike]').first().waitFor({ timeout: 60000 }).catch(() => {});
    const spikeLine = await oneLine('[data-headline="build-spikes"]');
    const spikeRows = await page.locator('[data-build-spike]').evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim()));
    check(/^On your usual gold on .+ \(\d+ games?\), Long Sword would be finished at about \d+:00\.$/.test(spikeLine) && spikeRows.length === 1, `SPIKES: "${spikeLine}" (${spikeRows.join(' | ') || (await said())})`);
    // Feature 12: the same build against the champion's usual gold, for the rank TIME left (IRON, shared).
    check((await tabTo(page, '[data-build-champion-curve]', 20)) > 0, "Tab goes on to THE USUAL GOLD FOR the champion");
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /^On the usual gold of /.test(document.querySelector('[data-headline="build-spikes"]')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
    const champSpike = await oneLine('[data-headline="build-spikes"]');
    check(/^On the usual gold of .+ players \((top|jungle|mid|bottom|support), iron\), Long Sword would be finished at about \d+:00\.$/.test(champSpike) && (await page.locator('#lb-build-rank').inputValue()) === 'iron', `SPIKES against the champion's usual, the rank shared with TIME: "${champSpike}"`);
    check((await backTo(page, '[data-build-start="top"]')) > 0, 'Shift+Tab goes back to WHAT TOP PLAYERS BUILD');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /^(Started from|No build)/.test(document.querySelector('[data-build-said]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
    const fromTop = await itemsNow();
    check(/^Started from /.test(await said()) && fromTop.length >= 2 && fromTop.length <= 6 && new Set(fromTop).size === fromTop.length, `one press, one ask: "${await said()}" (${fromTop.length} items, none twice)`);
    const spikesAfter = await page.locator('[data-build-spike]').count();
    check(spikesAfter === fromTop.length, `and SPIKES follows the new build without asking again (${spikesAfter} rows)`);
    // R1202-01 (Luke: "c for leaguebot", then "Each sets the other"). YOUR USUAL GOLD above read the games, so the two
    // controls are tied now. GAME MINUTE first: each step sets LEVEL once to the usual level then.
    check(/^GAME MINUTE and LEVEL now follow each other, from your \d+ games on .+\.$/.test(await linkNow()), `once the games are read, the line says the two follow each other: "${await linkNow()}"`);
    const setSlider = async (selector, home, steps) => {
      await page.locator(selector).focus();
      await page.keyboard.press(home);
      for (let i = 0; i < steps; i += 1) await page.keyboard.press(home === 'Home' ? 'ArrowRight' : 'ArrowLeft');
      await page.waitForTimeout(200);
    };
    const usualPress = async () => {
      await page.locator('[data-build-start="mine"]').focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => /^(At |Only |Fewer |Your games)/.test(document.querySelector('[data-build-usual]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
    };
    const USUAL_AT = /^(?:Fewer than 3 of your games lasted to (\d+):00, so this is what you held at (\d+):00\. )?At (\d+):00 on .+ you usually held (?:these (\d) items?|no items yet) \((\d+) of (\d+) games still going\)(?:, on about [\d,]+ gold)?(?:; your usual level then was (\d+))?\.(?: \d left out: more than your usual gold by then\.)?$/;
    check((await page.locator('[data-build-start="mine"]').count()) === 1, 'YOUR USUAL is offered (the mock player has games on this champion)');
    await setSlider('[data-build-minute-slider]', 'Home', 10);
    const lineAt10 = await linkNow();
    const levelAt10 = Number((lineAt10.match(/^LEVEL (\d+): your usual level at 10:00 on .+ \((\d+) games\)\.$/) ?? [])[1] ?? NaN);
    check((await minuteNow()) === 10 && levelAt10 >= 1 && (await levelNow()) === levelAt10, `GAME MINUTE to 10:00 by keyboard sets LEVEL once to the usual then (LEVEL ${await levelNow()}), and the minute keeps 10:00: "${lineAt10}"`);
    await usualPress();
    const usualNow = () => oneLine('[data-build-usual]');
    const at10 = (await usualNow()).match(USUAL_AT);
    const items10 = await itemsNow();
    check(!!at10 && at10[3] === '10' && Number(at10[4] ?? 0) === items10.length && (await levelNow()) === levelAt10, `YOUR USUAL at 10:00 fills what you held then, in the order bought, the sentence beside it under START FROM: "${await usualNow()}" (${items10.length} items, LEVEL ${await levelNow()})`);
    if (SHOTS) {
      // YOUR USUAL's sentence at the bottom of the window, so GAME MINUTE, the items and the sentence all show.
      await page.evaluate(() => {
        const el = document.querySelector('[data-build-usual]');
        el?.scrollIntoView({ block: 'end' });
        let box = el?.parentElement;
        while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
        (box ?? document.scrollingElement)?.scrollBy(0, 8);
      });
      await page.screenshot({ path: join(SHOTS, 'build-minute-1366.png') });
    }
    await setSlider('[data-build-minute-slider]', 'End', 30);
    // The sentence is for the minute it was read at: moving GAME MINUTE leaves its place blank (the place stays).
    check((await usualNow()) === '', `moving GAME MINUTE blanks YOUR USUAL's old sentence, which was for 10:00`);
    await usualPress();
    const at30 = (await usualNow()).match(USUAL_AT);
    const items30 = await itemsNow();
    // The mock games end between minute 20 and 29, so fewer than 3 last to 30:00: the sentence says which minute it read.
    check(!!at30 && Number(at30[3]) <= 30 && (at30[3] === '30' || at30[1] === '30') && Number(at30[4] ?? 0) === items30.length && items30.length >= items10.length, `YOUR USUAL at 30:00: "${await usualNow()}" (${items30.length} items, at 10:00 ${items10.length})`);
    // LEVEL next: each step sets GAME MINUTE once to when you usually reach it, and the level keeps what was set.
    await setSlider('[data-build-level-slider]', 'Home', 8);
    const lineAt9 = await linkNow();
    const minuteFor9 = Number((lineAt9.match(/^GAME MINUTE (\d+):00: when you usually reach level 9 on .+ \(\d+ games\)\.$/) ?? [])[1] ?? NaN);
    check((await levelNow()) === 9 && minuteFor9 >= 0 && (await minuteNow()) === minuteFor9, `LEVEL to 9 by keyboard sets GAME MINUTE once to when you usually reach it (${await minuteNow()}:00), and LEVEL keeps 9: "${lineAt9}"`);
    const minuteBefore18 = await minuteNow();
    await page.keyboard.press('End');
    await page.waitForTimeout(200);
    const lineAt18 = await linkNow();
    const held = /^Fewer than 3 of your games on .+ reached level 18, so GAME MINUTE stays at (\d+):00\.$/.exec(lineAt18);
    const snapped = /^GAME MINUTE (\d+):00: when you usually reach level 18 on /.exec(lineAt18);
    check((await levelNow()) === 18 && ((held && (await minuteNow()) === minuteBefore18 && Number(held[1]) === minuteBefore18) || (snapped && (await minuteNow()) === Number(snapped[1]))), `LEVEL 18: GAME MINUTE ${held ? 'holds where it was, and the line says why' : 'follows'}: "${lineAt18}"`);
    const keptDraft = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.build.draft.v1') ?? 'null'));
    check(keptDraft === null || keptDraft.minute === (await minuteNow()), `the minute is kept with the build in this browser (${keptDraft ? keptDraft.minute : 'no draft key'})`);
    // Back on YOUR USUAL, where the steps below have always started (they Shift+Tab up to the item rows from it).
    await page.locator('[data-build-start="mine"]').focus();
    const before = await itemsNow();
    if (before.length >= 2) {
      await backTo(page, '[data-build-move="0:1"]', 60);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      const after = await itemsNow();
      const movedTo = await page.evaluate(() => document.activeElement?.getAttribute('data-build-move') ?? 'nowhere');
      check(after[0] === before[1] && after[1] === before[0] && movedTo.startsWith('1:'), `LATER swaps the first two items and the keyboard follows the item to place 2 (now on ${movedTo}): "${await said()}"`);
    } else check(false, `fewer than two items to move (${before.length})`);
    const buildIcons = await iconsIn(page, '[data-leaguebot-build]');
    check(buildIcons.boxes >= 8 && buildIcons.drawn === buildIcons.boxes && buildIcons.wrong.length === 0, `BUILD: ${buildIcons.drawn} of ${buildIcons.boxes} stat icons drawn${buildIcons.wrong.length ? `: ${buildIcons.wrong.join('; ')}` : ''}`);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with every BUILD section open');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'build-dark-1366.png'), fullPage: true });
    check((await tabTo(page, '[data-build-delete="ask"]', 120)) > 0, 'Tab goes on to DELETE');
    await page.keyboard.press('Enter');
    check((await onKey('[data-build-delete="sure"]')) && (await page.locator('[data-build-saved-row]').count()) === 1, 'one press only asks: the same key now reads YES, DELETE and nothing is gone');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    check((await said()) === 'Drive one deleted.' && (await page.locator('[data-build-saved-row]').count()) === 0 && (await onKey('[data-build-name]')), `the second press deletes: "${await said()}", and the keyboard goes to the name field`);

    console.log('4c. IMPROVE (push 5), by keyboard');
    await page.evaluate(() => {
      // The goals are kept per player (`…goals.mock.v1:<region:name#tag>`), the one thing in one place.
      for (const key of Object.keys(localStorage)) if (key.startsWith('debaser.leaguebot.goals.mock.v1') || key === 'debaser.leaguebot.onething.mock.v1') localStorage.removeItem(key);
    });
    // Five games opened in REVIEW (REVIEW's own keys are steps 2 to 2d): HABITS and ONE THING speak from five or more.
    await openPlayer(page);
    for (let nth = 0; nth < 5; nth += 1) {
      await openTab(page, 'review', '[data-review-game], [data-leaguebot-review-detail]');
      if ((await page.locator('[data-leaguebot-review-detail]').count()) > 0) {
        await page.getByRole('button', { name: /ALL GAMES/ }).first().click();
        await page.locator('[data-review-game]').first().waitFor({ timeout: 30000 });
      }
      await page.locator('[data-review-game]').nth(nth).click();
      await page.locator('[data-whole-game]').waitFor({ timeout: 30000 });
    }
    await openPlayer(page);
    const tabTops = await page.locator('[role="tab"]').evaluateAll((keys) => keys.map((key) => Math.round(key.getBoundingClientRect().top)));
    check(tabTops.length === 6 && new Set(tabTops).size === 1, `six tabs on one row at 1366 (tops ${[...new Set(tabTops)].join(', ')})`);
    await openTab(page, 'build', '[data-leaguebot-build]');
    await page.keyboard.press('ArrowRight');
    await page.locator('[data-leaguebot-improve]').waitFor({ timeout: 30000 });
    check(await onKey('#lb-tab-improve'), 'the right arrow from BUILD opens IMPROVE and the keyboard is on its key');
    await page.keyboard.press('ArrowRight');
    check(await onKey('#lb-tab-stats'), 'the right arrow again goes round to STATS');
    await page.keyboard.press('ArrowLeft');
    await page.locator('[data-leaguebot-improve]').waitFor({ timeout: 30000 });
    check(await onKey('#lb-tab-improve'), 'and the left arrow comes back to IMPROVE');
    const improveLine = await oneLine('[data-headline="improve"]');
    check(/^From your last \d+ ranked solo games, 5 of them opened in REVIEW: one thing for your next game, your goals, today, your records and your habits\.$/.test(improveLine), `IMPROVE opens with one sentence: "${improveLine}"`);
    const improveChunks = await page.locator('[data-leaguebot-improve] [data-chunk]').evaluateAll((list) => list.map((el) => `${el.getAttribute('data-chunk')}${el.querySelector('[aria-expanded="true"]') ? ' open' : ''}`));
    check(improveChunks.join(', ') === 'improve:goals open, improve:habits, improve:today', `three numbered steps, STEP 1 GOALS open: ${improveChunks.join(', ')}`);
    // R1201-35, "Keys, not typing": nothing on IMPROVE is a field or a list. "One card first" with "Three numbered steps"
    // (the coordinator's ruling): ONE THING on top, the step card always seen directly under it, then the steps.
    check((await page.locator('[data-leaguebot-improve] select, [data-leaguebot-improve] input, [data-leaguebot-improve] textarea').count()) === 0, 'nothing on IMPROVE is typed or picked from a list');
    const stepLine = await oneLine('[data-improve-next-sentence]');
    const stacked = await page.evaluate(() => ['[data-one-thing]', '[data-improve-next]', '[data-chunk="improve:goals"]'].map((s) => Math.round(document.querySelector(s)?.getBoundingClientRect().top ?? -1)));
    check((await page.locator('[data-improve-next="1"]').isVisible()) && stepLine === 'Start with step 1: pick one goal for your next games.' && stacked.every((top, i) => top >= 0 && (i === 0 || top > stacked[i - 1])), `the step card is seen, under ONE THING and above STEP 1 (${stacked.join(', ')} px): "${stepLine}"`);
    // For the coordinator (2026-12-02): how far below the window's visible bottom the step card and STEP 1 start on first
    // open at 1366x768, measured against the nearest box that scrolls, and a picture of exactly what is on screen.
    const fold = await page.evaluate(() => {
      let box = document.querySelector('[data-leaguebot-improve]')?.parentElement ?? null;
      while (box && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      const edge = Math.round(Math.min(window.innerHeight, box ? box.getBoundingClientRect().bottom : window.innerHeight));
      const at = (s) => Math.round(document.querySelector(s)?.getBoundingClientRect().top ?? -1);
      const cardBottom = Math.round(document.querySelector('[data-improve-next]')?.getBoundingClientRect().bottom ?? -1);
      return { edge, scrolled: box ? Math.round(box.scrollTop) : 0, card: at('[data-improve-next]'), cardBottom, step1: at('[data-chunk="improve:goals"]') };
    });
    console.log(`  note IMPROVE at 1366x768 on first open: the window's visible bottom is at ${fold.edge} px (scrolled ${fold.scrolled}); the step card ${fold.card}-${fold.cardBottom} px, STEP 1 at ${fold.step1} px (${fold.step1 - fold.edge} from the edge)`);
    // R1202-02 (Luke, 2026-12-02: "Yes, shorten it"): the shared top packed tighter, so the step card is whole on screen.
    check(fold.scrolled === 0 && fold.cardBottom > 0 && fold.cardBottom <= fold.edge, `IMPROVE's step card is whole inside the window on first open at 1366x768 (bottom ${fold.cardBottom} px, the window's ${fold.edge} px)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'improve-first-1366.png') });
    const thingLine = () => oneLine('[data-one-thing-sentence]');
    const offered = await thingLine();
    check((await page.locator('[data-one-thing="offered"]').count()) === 1 && /^Next game, .+5 opened games/.test(offered), `ONE THING is offered, one sentence: "${offered}"`);
    const topIn = (selector) => page.locator(selector).first().evaluate((el) => Math.round(el.getBoundingClientRect().top - el.closest('[data-leaguebot-improve]').getBoundingClientRect().top));
    const goalsAt = await topIn('[data-chunk="improve:goals"]');
    check((await tabTo(page, '[data-one-thing-keep]', 40)) > 0, "Tab reaches [ I'LL TRY THIS NEXT GAME ]");
    await page.keyboard.press('Enter');
    await page.locator('[data-one-thing="kept"]').waitFor({ timeout: 10000 });
    const keptWords = await oneLine('[data-one-thing-verdict]');
    check((await thingLine()) === offered && keptWords === 'KEPT FOR YOUR NEXT GAME.', `Enter keeps it: the same sentence, and "${keptWords}"`);
    check((await topIn('[data-chunk="improve:goals"]')) === goalsAt, `nothing below it moved (GOALS still ${goalsAt} from the top of IMPROVE)`);
    check((await tabTo(page, '[data-improve-next-go]', 10)) > 0, 'Tab goes on to [ GO TO STEP 1 ] on the step card');
    await page.keyboard.press('Enter');
    check((await onKey('#lb-improve-goals-key')) && (await page.locator('[data-goals]').isVisible()), 'Enter puts the keyboard on STEP 1 · GOALS, open');
    check((await tabTo(page, '[data-goal-kind="csMin"]', 40)) > 0, 'Tab goes on to the goal keys, and on to CS A MINUTE');
    await page.keyboard.press('Enter');
    check((await page.locator('[data-goal-kind="csMin"][aria-pressed="true"]').count()) === 1 && (await oneLine('[data-goal-target]')) === '6.5 CS A MINUTE OR MORE', `Enter presses it: HOW MANY starts at "${await oneLine('[data-goal-target]')}"`);
    check((await tabTo(page, '[data-goal-more]', 10)) > 0, 'Tab reaches [ + ]');
    await page.keyboard.press('Enter');
    check((await oneLine('[data-goal-target]')) === '7 CS A MINUTE OR MORE' && (await onKey('[data-goal-more]')), `Enter raises it by one step ("${await oneLine('[data-goal-target]')}") and the keyboard stays on [ + ]`);
    check((await tabTo(page, '[data-goal-set]', 10)) > 0, 'then SET THIS GOAL');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const goalSaid = await oneLine('[data-goals-said]');
    check((await page.locator('[data-goal]').count()) === 1 && goalSaid.length > 0 && (await onKey('[data-goal-set]')), `Enter sets one goal, said in words ("${goalSaid}"), and the keyboard stays on the key`);
    const goalsLine = await oneLine('[data-goals-headline]');
    check(goalsLine.length > 0 && !/^No goals yet/.test(goalsLine), `GOALS' own sentence follows: "${goalsLine}"`);
    const stepAfter = await oneLine('[data-improve-next-sentence]');
    check((await page.locator('[data-improve-next="3"]').count()) === 1 && stepAfter === 'Step 3: see how today went, against your own records.', `the step card moves on (a goal set, games already opened in REVIEW): "${stepAfter}"`);
    // Kept in this browser: both are still there after a reload, and the kept thing is the same sentence.
    await openPlayer(page);
    await openTab(page, 'improve', '[data-leaguebot-improve]');
    check((await page.locator('[data-goal]').count()) === 1 && (await page.locator('[data-one-thing="kept"]').count()) === 1 && (await thingLine()) === offered, 'after a reload the goal and the kept thing are still there');
    check((await tabTo(page, '[data-one-thing-next]', 40)) > 0, 'Tab reaches the kept thing\'s key');
    await page.keyboard.press('Enter');
    await page.locator('[data-one-thing="offered"]').waitFor({ timeout: 10000 });
    check((await page.locator('[data-one-thing-keep]').count()) === 1, 'Enter lets it go: one is offered again');
    check((await tabTo(page, '[data-goal-remove]', 40)) > 0, 'Tab reaches REMOVE on the goal');
    await page.keyboard.press('Enter');
    check((await page.locator('[data-goal]').count()) === 1 && /PRESS AGAIN/.test(await oneLine('[data-goal-remove]')), 'one press only asks: the key now reads PRESS AGAIN TO REMOVE and the goal is still there');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    check((await page.locator('[data-goal]').count()) === 0 && /^GOAL REMOVED/.test(await oneLine('[data-goals-said]')) && (await onKey('[data-goal-kind]')), `the second press removes it ("${await oneLine('[data-goals-said]')}") and the keyboard moves to the goal picker, not off the page`);
    check((await tabTo(page, '#lb-improve-habits-key', 60)) > 0, 'Tab goes on to STEP 2, HABITS');
    await page.keyboard.press('Enter');
    const habitsLine = await oneLine('[data-habits-headline]');
    check((await page.locator('[data-habits]').isVisible()) && /5 opened games/.test(habitsLine), `Enter opens it, one sentence first: "${habitsLine}"`);
    check((await tabTo(page, '#lb-improve-today-key', 60)) > 0, 'Tab goes on to STEP 3, TODAY AND PERSONAL BESTS');
    await page.keyboard.press('Enter');
    check(await page.locator('[data-bests]').isVisible(), 'Enter opens it');
    const bestsKeys = await page.locator('[data-bests-pick]').count();
    if (bestsKeys > 1) {
      const other = await page.locator('[data-bests-pick][aria-pressed="false"]').first().getAttribute('data-bests-pick');
      check((await tabTo(page, `[data-bests-pick="${other}"]`, 40)) > 0, 'Tab reaches another champion\'s key under YOUR RECORDS ON');
      await page.keyboard.press('Enter');
      check((await page.locator(`[data-bests-pick="${other}"][aria-pressed="true"]`).count()) === 1 && (await page.locator('[data-bests-pick][aria-pressed="true"]').count()) === 1, 'Enter shows that champion\'s records: its key is the one pressed');
    } else {
      check(bestsKeys === 1, 'one champion played: one records key, pressed');
    }
    const improveIcons = await iconsIn(page, '[data-leaguebot-improve]');
    check(improveIcons.drawn === improveIcons.boxes && improveIcons.wrong.length === 0, `IMPROVE: ${improveIcons.drawn} of ${improveIcons.boxes} stat icons drawn${improveIcons.wrong.length ? `: ${improveIcons.wrong.join('; ')}` : ''}`);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with every IMPROVE section open');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'improve-dark-1366.png'), fullPage: true });

    console.log('4d. NOTEBOOK and MET BEFORE (push 4a), by keyboard');
    await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.notes.mock.v1'));
    await openPlayer(page);
    await openTab(page, 'live', '[data-chunk="live:clock"]');
    const openByKey = async (key, most = 120) => {
      const presses = await tabTo(page, key, most);
      if (presses > 0 && (await page.locator(key).getAttribute('aria-expanded')) === 'false') await page.keyboard.press('Enter');
      return presses;
    };
    const laneNote = '[data-chunk="live:lane"] [data-note]';
    check((await openByKey('#lb-live-lane-key')) > 0 && (await page.locator(laneNote).isVisible()), 'LIVE: Tab reaches YOUR LANE and your note against the lane opponent is under it');
    check(/NONE YET\./.test(await oneLine(`${laneNote} [data-note-text]`)), 'with nothing written it says NONE YET.');
    check((await tabTo(page, `${laneNote} [data-note-write]`, 60)) > 0, 'Tab reaches [ WRITE A NOTE ]');
    await page.keyboard.press('Enter');
    check(await page.evaluate(() => document.activeElement?.matches('[data-note-box]') ?? false), 'Enter opens the box and the keyboard is in it');
    await page.keyboard.type('respect level six');
    check((await tabTo(page, `${laneNote} [data-note-save]`, 10)) > 0, 'Tab reaches [ SAVE ]');
    await page.keyboard.press('Enter');
    check((await oneLine(`${laneNote} [data-note-text]`)) === 'respect level six', 'Enter saves it: the note is on the page');
    check(/SAVED IN THIS BROWSER\./.test(await oneLine(`${laneNote} [data-note-said]`)), 'and it says where it was saved');
    check(await page.evaluate(() => document.activeElement?.matches('[data-note-write]') ?? false), 'the keyboard is back on the note\'s key, not at the top of the page');
    // Where YOUR LANE's key is, measured three times (as it is, not rounded): before the keyboard leaves the note, with
    // the keyboard on MET BEFORE's key, and with MET BEFORE open. The first pair says whether anything moved BY ITSELF
    // (the game's clock counts above), the second whether the press moved anything above it. Under a pixel is no move.
    // Measured from LIVE's headline, not from the page: LEAGUEBOT scrolls inside its window, so a place on the page
    // changes whenever the keyboard scrolls the window (the first run of this step called that a move: it was not).
    const laneTopNow = () => page.locator('#lb-live-lane-key').evaluate((key) => key.getBoundingClientRect().top - (document.querySelector('[data-headline="live"]')?.getBoundingClientRect().top ?? 0));
    const still = (a, b) => Math.abs(a - b) < 0.75;
    const laneTop = await laneTopNow();
    const metPresses = await tabTo(page, '#lb-live-met-key', 120);
    const laneTopAtKey = await laneTopNow();
    if (metPresses > 0 && (await page.locator('#lb-live-met-key').getAttribute('aria-expanded')) === 'false') await page.keyboard.press('Enter');
    check(metPresses > 0 && (await page.locator('[data-chunk="live:met"] [data-leaguebot-met]').isVisible()), 'Tab goes on to MET BEFORE and Enter opens it');
    check(still(laneTop, laneTopAtKey), `nothing moved by itself while the keyboard went from the note to MET BEFORE (YOUR LANE at ${laneTop.toFixed(1)}, then ${laneTopAtKey.toFixed(1)})`);
    const metLines = await page.locator('[data-chunk="live:met"] [data-met-headline]').allInnerTexts();
    check(metLines.length === 2 && metLines.every((line) => line.trim().length > 20), `one sentence each for the champions and the players: "${metLines.map((line) => line.replace(/\s+/g, ' ').trim()).join('" / "')}"`);
    const laneTopOpen = await laneTopNow();
    check(still(laneTopAtKey, laneTopOpen), `nothing above MET BEFORE moved when it opened (YOUR LANE at ${laneTopAtKey.toFixed(1)}, then ${laneTopOpen.toFixed(1)})`);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with MET BEFORE open');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'live-met-dark-1366.png'), fullPage: true });
    await openGame(page);
    check(await page.locator('[data-chunk="review:met"] [data-leaguebot-met]').isVisible(), 'REVIEW: an opened game has MET BEFORE');
    check((await page.locator('[data-chunk="review:lane"]').count()) === 0 || (await page.locator('[data-chunk="review:lane"] [data-note]').count()) === 1, 'and your note against that game\'s lane opponent, in the lane section');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'review-met-dark-1366.png'), fullPage: true });
    await openPlayer(page);
    // The window comes back on the tab it was left on (REVIEW, from the opened game): STATS is asked for.
    await openTab(page, 'stats', '[data-leaguebot-stats]');
    check((await openByKey('#lb-stats-notebook-key', 400)) > 0 && (await page.locator('[data-notebook]').isVisible()), 'STATS: Tab reaches MATCHUP NOTEBOOK, the last section, and Enter opens it');
    check(/respect level six/.test(await oneLine('[data-notebook]')), 'after a reload the note is in the notebook: it is kept in this browser');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-notebook-dark-1366.png'), fullPage: true });
    await openTab(page, 'live', '[data-chunk="live:clock"]');
    await openByKey('#lb-live-lane-key');
    check((await oneLine(`${laneNote} [data-note-text]`)) === 'respect level six', 'and it came back by itself on LIVE');
    check((await tabTo(page, `${laneNote} [data-note-delete]`, 60)) > 0, 'Tab reaches [ DELETE ]');
    await page.keyboard.press('Enter');
    check(/PRESS AGAIN TO DELETE/.test(await oneLine(`${laneNote} [data-note-delete]`)) && (await oneLine(`${laneNote} [data-note-text]`)) === 'respect level six', 'one press only asks again: the note is still there');
    await page.keyboard.press('Enter');
    check(/NONE YET\./.test(await oneLine(`${laneNote} [data-note-text]`)), 'the second press deletes it');
    check(await page.evaluate(() => document.activeElement?.matches('[data-note-write]') ?? false), 'and the keyboard is on [ WRITE A NOTE ], not at the top of the page');

    console.log('4e. COMPARE WITH ANOTHER PLAYER (feature 16), by keyboard');
    await openPlayer(page);
    // The window comes back on the tab it was left on (LIVE, from 4d): STATS is asked for.
    await openTab(page, 'stats', '[data-leaguebot-stats]');
    check((await openByKey('#lb-stats-duo-key', 400)) > 0 && (await page.locator('[data-leaguebot-duo]').isVisible()), 'STATS: Tab reaches COMPARE WITH ANOTHER PLAYER and Enter opens it');
    check((await page.locator('[data-two-players]').count()) === 0 && /KEPT NOWHERE/.test(await oneLine('[data-duo-status]')), 'before a press there is no table, and it says when the games are asked for');
    // From STATS' headline, not from the page (the window scrolls inside itself).
    const duoKeyTop = () => page.locator('#lb-stats-duo-key').evaluate((key) => Math.round(key.getBoundingClientRect().top - (document.querySelector('[data-headline="stats"]')?.getBoundingClientRect().top ?? 0)));
    const duoTop = await duoKeyTop();
    check((await tabTo(page, '[data-duo-id]', 10)) > 0, 'Tab reaches the box for the other Riot ID');
    await page.keyboard.press('Enter');
    check(/TYPE A RIOT ID FIRST/.test(await oneLine('[data-duo-status]')), 'Enter with nothing typed asks nobody and says what to type');
    await page.keyboard.type('nobody here#EUW');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /NOBODY CALLED/.test(document.querySelector('[data-duo-status]')?.textContent ?? ''), null, { timeout: 20000 }).catch(() => {});
    check(/NOBODY CALLED nobody here#EUW PLAYS ON EUW/.test(await oneLine('[data-duo-status]')) && (await page.locator('[data-two-players]').count()) === 0, 'a player nobody has heard of ends in words, not a table');
    await page.keyboard.press('Control+A');
    await page.keyboard.type('Second Player#EUW');
    await page.keyboard.press('Enter');
    await page.locator('[data-two-players]').waitFor({ timeout: 30000 }).catch(() => {});
    check(await page.locator('[data-two-players] [data-duo-table]').isVisible(), 'a second player: Enter in the box sets the two side by side');
    const duoLine = await oneLine('[data-duo-headline]');
    check(duoLine.length > 30 && /Second Player#EUW/.test(duoLine), `one sentence first: "${duoLine}"`);
    check(/SET BESIDE YOURS BELOW/.test(await oneLine('[data-duo-status]')), 'the line says whose games came and how many');
    check(await page.evaluate(() => document.activeElement?.matches('[data-duo-id]') ?? false), 'the keyboard is still in the box: nothing took it');
    check((await duoKeyTop()) === duoTop, 'nothing above the table moved when it arrived');
    check((await tabTo(page, '[data-duo-pick]', 6)) > 0 && (await tabTo(page, '[data-duo-swap]', 3)) > 0, 'Tab goes on to the list of tables and to [ SWAP ]');
    await page.keyboard.press('Enter');
    check(/^A: SECOND PLAYER#EUW/.test(await oneLine('[data-duo-table] thead th:nth-child(2)')), 'Enter on [ SWAP ] makes the second player A');
    check(await page.evaluate(() => [localStorage, sessionStorage].every((store) => Object.keys(store).every((key) => !(store.getItem(key) ?? '').includes('Second Player')))), 'the second player is kept nowhere in this browser');
    check((await backTo(page, '[data-duo-id]', 6)) > 0, 'Shift+Tab goes back to the box');
    await page.keyboard.press('Control+A');
    await page.keyboard.type('nobody there#EUW');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /NOBODY CALLED/.test(document.querySelector('[data-duo-status]')?.textContent ?? ''), null, { timeout: 20000 }).catch(() => {});
    check(/NOBODY CALLED nobody there#EUW/.test(await oneLine('[data-duo-status]')) && (await page.locator('[data-two-players]').count()) === 0, 'a later press that fails takes the earlier table away: the line and the table never speak of two players');
    await page.keyboard.press('Control+A');
    await page.keyboard.type('Second Player#EUW');
    await page.keyboard.press('Enter');
    await page.locator('[data-two-players]').waitFor({ timeout: 30000 }).catch(() => {});
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with the two players side by side');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-duo-dark-1366.png'), fullPage: true });

    console.log('4f. RUNE PAGES on BUILD (R1201-36), by keyboard');
    await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.runepages.mock.v1'));
    await openPlayer(page);
    await openTab(page, 'build', '[data-leaguebot-build]');
    const runesSaid = () => oneLine('[data-runes-said]');
    const runesOn = (selector) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector);
    // Always by its key, open or not (4b leaves BUILD's sections open): the keyboard must start from RUNE PAGES' key.
    const openRunes = () => openByKey('#lb-build-runes-key', 400);
    check((await openRunes()) > 0 && (await page.locator('[data-rune-pages]').isVisible()), 'BUILD: Tab reaches RUNE PAGES, the last section, and Enter opens it');
    await page.locator('[data-runes-first-path]').first().waitFor({ timeout: 30000 }).catch(() => {});
    const pathCount = await page.locator('[data-runes-first-path]').count();
    check(pathCount >= 5 && /NONE YET/.test(await oneLine('[data-runes-saved]')), `Riot's paths are offered (${pathCount}) and no page is saved yet`);
    check((await tabTo(page, '[data-runes-name]', 30)) > 0, 'Tab reaches the NAME field');
    await page.keyboard.type('Drive page');
    check((await tabTo(page, '[data-runes-first-path]', 3)) > 0, 'Tab goes on to the first path keys');
    await page.keyboard.press('Enter');
    check(/is the first path/.test(await runesSaid()) && (await page.locator('[data-runes-row="first:0"] [data-runes-rune]').count()) >= 3, `Enter chooses it and its keystones appear: "${await runesSaid()}"`);
    for (const row of [0, 1, 2, 3]) {
      const reached = (await tabTo(page, `[data-runes-row="first:${row}"] [data-runes-rune]`, 20)) > 0;
      await page.keyboard.press('Enter');
      check(reached && (await runesOn('[aria-pressed="true"]')), `Tab and Enter choose ${row === 0 ? 'a keystone' : `a rune of row ${row}`} (the key says it is pressed)`);
    }
    check((await tabTo(page, '[data-runes-second-path]', 20)) > 0, 'Tab goes on to the second path keys, past the first path, which cannot be chosen twice');
    await page.keyboard.press('Enter');
    check(/is the second path/.test(await runesSaid()), `Enter chooses the second path: "${await runesSaid()}"`);
    await tabTo(page, '[data-runes-row="second:1"] [data-runes-rune]', 20);
    await page.keyboard.press('Enter');
    await tabTo(page, '[data-runes-row="second:1"] [data-runes-rune]', 3);
    await page.keyboard.press('Enter');
    check((await page.locator('[data-runes-row="second:1"] [aria-pressed="true"]').count()) === 1 && /1 chosen/.test(await oneLine('[data-runes-check]')), 'two runes of one row in the second path: the second takes the first one\'s place, and it says 1 chosen');
    await tabTo(page, '[data-runes-row="second:2"] [data-runes-rune]', 6);
    await page.keyboard.press('Enter');
    check((await tabTo(page, '[data-runes-save]', 30)) > 0, 'Tab goes on, past the shards, to [ SAVE ]');
    await page.keyboard.press('Enter');
    check(/^NOT SAVED: Choose a shard for shard row 1\. \(and 2 more below\)$/.test(await runesSaid()) && (await page.locator('[data-runes-page]').count()) === 0, `SAVE with the shards empty saves nothing and says why: "${await runesSaid()}"`);
    check((await backTo(page, '[data-runes-row="shard:0"] [data-runes-shard]', 12)) > 0, 'Shift+Tab goes back to the first shard row');
    await page.keyboard.press('Enter');
    for (const row of [1, 2]) {
      await tabTo(page, `[data-runes-row="shard:${row}"] [data-runes-shard]`, 6);
      await page.keyboard.press('Enter');
    }
    check((await page.locator('[data-runes-left="0"]').count()) === 1 && /^READY TO SAVE/.test(await oneLine('[data-runes-left]')), `nothing left: "${await oneLine('[data-runes-left]')}"`);
    await tabTo(page, '[data-runes-save]', 6);
    await page.keyboard.press('Enter');
    check(/^Saved as Drive page: 1 of 20/.test(await runesSaid()) && (await page.locator('[data-runes-page="p1"]').count()) === 1, `Enter on SAVE keeps it: "${await runesSaid()}"`);
    check(await runesOn('[data-runes-save]'), 'the keyboard stays on [ SAVE ]');
    await openPlayer(page);
    await openTab(page, 'build', '[data-leaguebot-build]');
    await openRunes();
    await page.locator('[data-runes-page="p1"]').waitFor({ timeout: 20000 }).catch(() => {});
    check(/DRIVE PAGE/.test(await oneLine('[data-runes-page="p1"]')), 'after a reload the page is there: it is kept in this browser');
    check((await tabTo(page, '[data-runes-copy="p1"]', 400)) > 0, 'Tab reaches its [ COPY ]');
    await page.keyboard.press('Enter');
    check((await runesSaid()) === 'Copied as Drive page (2).' && (await page.locator('[data-runes-page]').count()) === 2, `Enter copies it under a new name: "${await runesSaid()}"`);
    check((await tabTo(page, '[data-runes-remove="p2"]', 8)) > 0, 'Tab reaches the copy\'s [ REMOVE ]');
    await page.keyboard.press('Enter');
    check((await page.locator('[data-runes-page]').count()) === 2 && /PRESS AGAIN/.test(await oneLine('[data-runes-remove="p2"]')), 'one press only asks again: the copy is still there');
    await page.keyboard.press('Enter');
    check((await page.locator('[data-runes-page]').count()) === 1 && (await runesSaid()) === 'Drive page (2) removed.', 'the second press removes it');
    check(await runesOn('[data-runes-new]'), 'and the keyboard is on [ NEW PAGE ], not at the top of the page');
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with RUNE PAGES open');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'build-runes-dark-1366.png'), fullPage: true });

    console.log('4g. ITEM SETS on BUILD and LIVE (R1201-37), by keyboard');
    await page.evaluate(() => {
      localStorage.removeItem('debaser.leaguebot.itemsets.mock.v1');
      localStorage.removeItem('debaser.leaguebot.build.draft.v1');
    });
    await openPlayer(page);
    await openTab(page, 'build', '[data-leaguebot-build]');
    const setsSaid = () => oneLine('[data-sets-said]');
    const setsOn = (selector) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector);
    check((await openByKey('#lb-build-sets-key', 500)) > 0 && (await page.locator('[data-item-sets]').isVisible()), 'BUILD: Tab reaches ITEM SETS, the last section, and Enter opens it');
    check(/NONE YET/.test(await oneLine('[data-sets-saved]')), 'no set is saved yet');
    check((await tabTo(page, '[data-sets-new-blocks]', 40)) > 0, 'Tab reaches [ NEW SET OF BLOCKS ]');
    await page.keyboard.press('Enter');
    check((await setsOn('[data-sets-name]')) && (await page.locator('[data-sets-block]').count()) === 3, 'Enter opens a set with the game\'s three blocks and puts the keyboard in its NAME field');
    await page.keyboard.type('Drive set');
    check((await tabTo(page, '[data-sets-target="1"]', 12)) > 0, 'Tab reaches block 2\'s [ ADD ITEMS HERE ]');
    await page.keyboard.press('Enter');
    check((await setsSaid()) === 'Items found below now go into CORE.', `Enter makes CORE the block items go into: "${await setsSaid()}"`);
    const addFound = async (words) => {
      // After an item goes in, the keyboard stays on its key, which sits after the search box: go back to it then.
      const behind = await page.evaluate(() => {
        const box = document.querySelector('[data-sets-find]');
        const at = document.activeElement;
        return Boolean(box && at && at !== box && box.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      if (behind) await backTo(page, '[data-sets-find]', 20);
      else await tabTo(page, '[data-sets-find]', 40);
      await page.keyboard.press('Control+A');
      await page.keyboard.type(words);
      await page.locator('[data-sets-found-item]').first().waitFor({ timeout: 10000 }).catch(() => {});
      const reached = (await tabTo(page, '[data-sets-found-item]', 4)) > 0;
      await page.keyboard.press('Enter');
      return reached;
    };
    check((await addFound('Long Sword')) && / put in CORE\.$/.test(await setsSaid()), `typing an item's name and Enter on its key puts it in CORE: "${await setsSaid()}"`);
    check((await addFound('Boots')) && (await page.locator('[data-sets-block="1"] [data-sets-take-out]').count()) === 2, 'a second item goes in after it');
    await page.keyboard.press('Enter');
    check(/is already in CORE\.$/.test(await setsSaid()) && (await page.locator('[data-sets-block="1"] [data-sets-take-out]').count()) === 2, `the same key again refuses in words: "${await setsSaid()}"`);
    check((await tabTo(page, '[data-sets-save]', 30)) > 0, 'Tab goes on to [ SAVE ]');
    await page.keyboard.press('Enter');
    check(/^Saved as Drive set: 1 of 20 sets kept in this browser\.$/.test(await setsSaid()) && (await page.locator('[data-sets-set="s1"]').count()) === 1, `Enter on SAVE keeps it: "${await setsSaid()}"`);
    check((await backTo(page, '[data-sets-apply="s1"]', 80)) > 0, 'Shift+Tab goes back to its [ APPLY TO ... ]');
    await page.keyboard.press('Enter');
    const plannerItems = () => page.locator('[data-build-take-out]').count();
    check(/^Drive set applied to .+: 2 of 6 places filled\. It is in BUILD PLANNER above\.$/.test(await setsSaid()) && (await plannerItems()) === 2, `Enter applies it: the planner holds its two items: "${await setsSaid()}"`);
    check(await setsOn('[data-sets-apply="s1"]'), 'the keyboard stays on the key it pressed');

    await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.build.draft.v1'));
    await openTab(page, 'live', '[data-chunk="live:sets"]');
    check((await openByKey('#lb-live-sets-key', 300)) > 0 && (await page.locator('[data-live-set="s1"]').count()) === 1, 'LIVE: Tab reaches ITEM SETS, Enter opens it, and the saved set is there');
    check((await tabTo(page, '[data-live-sets-apply="s1"]', 10)) > 0, 'Tab reaches its [ APPLY TO ... ]');
    await page.keyboard.press('Enter');
    const liveSaid = await oneLine('[data-live-sets-said]');
    const written = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.build.draft.v1') ?? 'null'));
    check(/applied to .+: 2 of 6 places filled\. It is in BUILD PLANNER on BUILD\.$/.test(liveSaid) && written?.items?.length === 2, `Enter applies it to the champion in the game and keeps it for the planner: "${liveSaid}"`);
    check((await tabTo(page, '[data-live-sets-go]', 4)) > 0 && /OPEN THE PLANNER/.test(await oneLine('[data-live-sets-go]')), 'Tab reaches [ OPEN THE PLANNER ON BUILD ]');
    await page.keyboard.press('Enter');
    await page.locator('[data-leaguebot-build]').waitFor({ timeout: 20000 }).catch(() => {});
    check((await plannerItems()) === 2 && (await page.locator('[data-chunk="build:plan"] [data-build-take-out]').first().isVisible()), 'Enter opens BUILD with the set in the planner');
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with ITEM SETS');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'build-sets-dark-1366.png'), fullPage: true });

    console.log('4h. RUNES IN THE STATS on BUILD (R1201-38), by keyboard');
    // A page with a stack rune (Conqueror), a time-based one (Gathering Storm), a two-state one (Absolute Focus), a
    // listed one (Triumph) and the shards, kept the way RUNE PAGES keeps one. Riot's rune ids are game data, not a person.
    const STATS_PAGE = { id: 'p9', name: 'Stats page', primary: 8000, keystone: 8010, minors: [9111, 9104, 8014], secondary: 8200, second: [8236, 8233], shards: [5008, 5008, 5001] };
    await page.evaluate((kept) => {
      const key = 'debaser.leaguebot.runepages.mock.v1';
      const list = JSON.parse(localStorage.getItem(key) ?? '[]');
      localStorage.setItem(key, JSON.stringify([...list.filter((p) => p.id !== kept.id), kept]));
    }, STATS_PAGE);
    await openPlayer(page);
    await openTab(page, 'build', '[data-leaguebot-build]');
    const panelText = () => oneLine('[data-build-panel]');
    const runeRows = () => page.locator('[data-build-rune-row]').allInnerTexts();
    const conquerorSaid = () => oneLine('[data-build-rune-steps="8010"] [data-build-rune-said]');
    const plainPanel = await panelText();
    check(/^WORKED OUT FROM LEVEL AND ITEMS\. NO RUNES/.test(await oneLine('[data-build-panel-note]')) && !/\*/.test(plainPanel), 'no page counted: the panel is from level and items, nothing marked');
    check((await tabTo(page, '[data-build-rune-page="p9"]', 400)) > 0, 'Tab reaches the saved page’s key under RUNES IN THE STATS');
    await page.keyboard.press('Enter');
    const shards = (await runeRows()).filter((row) => / · ADAPTIVE FORCE SHARD$/.test(row));
    check((await page.locator('[data-build-runes-counted]').count()) === 1 && /RUNES COUNTED/.test(await oneLine('[data-build-panel-note]')) && /\*/.test(await panelText()) && shards.length === 2, `Enter counts it: the note says so, the rows it moved are marked *, each amount names its rune ("${shards[0] ?? ''}")`);
    check(/SHARD NUMBERS FROM RIOT’?'?S PATCH NOTES UP TO THE SAME PATCH \(16\.23\.1\)/.test(await oneLine('[data-build-rune-patch]')), `the shards are on the runes' patch, from Riot's patch notes: "${await oneLine('[data-build-rune-patch]')}"`);
    check((await conquerorSaid()) === 'CONQUEROR STACKS 0 OF 12' && /RUNES COUNTED: ON/.test(await oneLine('[data-build-runes-on]')), `a stack rune begins at NONE: "${await conquerorSaid()}"`);
    check((await tabTo(page, '[data-build-rune-more="8010"]', 20)) > 0, 'Tab reaches Conqueror’s [ + ]');
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('Enter');
    check((await conquerorSaid()) === 'CONQUEROR STACKS 3 OF 12' && (await runeRows()).some((row) => / · CONQUEROR$/.test(row)), `Enter three times: three stacks, and Conqueror’s amount is in the rows: "${await conquerorSaid()}"`);
    check((await tabTo(page, '[data-build-rune-full="8010"]', 4)) > 0, 'Tab reaches [ FULL ]');
    await page.keyboard.press('Enter');
    check((await conquerorSaid()) === 'CONQUEROR STACKS 12 OF 12', `FULL goes to the end and no further: "${await conquerorSaid()}"`);
    check((await backTo(page, '[data-build-minute-slider]', 120)) > 0, 'Shift+Tab goes back up to GAME MINUTE');
    await page.keyboard.press('End');
    await page.waitForTimeout(200);
    const storm = (await runeRows()).find((row) => / · GATHERING STORM$/.test(row)) ?? '';
    const stormTable = await oneLine('[data-build-rune-timed="8236"]');
    check(/^\+(101 AD|168 AP) · GATHERING STORM$/.test(storm) && /10:00 .+ 20:00 .+ 30:00 .+ 40:00 /.test(stormTable), `GAME MINUTE at 60:00: Gathering Storm gives its 60-minute amount, and its table shows 10, 20, 30 and 40: "${storm}"`);
    if (SHOTS) {
      await page.locator('[data-build-runes]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'build-rune-stats-1366.png') });
    }
    check((await tabTo(page, '[data-build-runes-on]', 120)) > 0, 'Tab reaches [ RUNES COUNTED: ON ]');
    await page.keyboard.press('Enter');
    check((await page.locator('[data-build-runes-counted]').count()) === 0 && (await page.locator('[data-build-runes-off]').count()) === 1 && (await panelText()) === plainPanel, 'Enter switches it OFF: the panel is exactly as it was before the page was counted, and a line says so');
    check(/RUNES COUNTED: OFF/.test(await oneLine('[data-build-runes-on]')) && (await page.evaluate(() => document.activeElement?.matches('[data-build-runes-on]') ?? false)), 'the key says OFF and the keyboard stays on it');
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.build.draft.v1') ?? 'null'));
    check(kept?.runePage === 'p9' && kept?.runesOn === false && kept?.runeSteps?.['8010'] === 12, 'the planner’s draft keeps the page, OFF and the 12 stacks');
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with RUNES IN THE STATS');

    console.log('4i. FIND A BUILD (R1205-08 push 1), first screen and BUILD, by keyboard');
    await page.evaluate(() => {
      // debaser.leaguebot.v1 holds the players looked up here: with one in it, the page opens on that player instead.
      for (const key of ['debaser.leaguebot.v1', 'debaser.leaguebot.find-build.v1', 'debaser.leaguebot.build.draft.v1', 'debaser.leaguebot.itemsets.mock.v1', 'debaser.leaguebot.usual-rank.v1']) localStorage.removeItem(key);
    });
    await page.goto(`${BASE}/leaguebot`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-find-build="first"]').waitFor({ timeout: 120000 });
    check((await page.locator('[data-leaguebot-build]').count()) === 0 && /^FIND A BUILD$/.test(await oneLine('#lb-fb-first-title')), 'the first screen, no Riot ID looked up: FIND A BUILD stands there on its own');
    await page.locator('#lb-fb-first-find').focus();
    await page.keyboard.type('Ahr');
    check((await tabTo(page, '[data-fb-found] button', 12)) > 0, 'typing "Ahr" offers Ahri, and Tab reaches her');
    await page.keyboard.press('Enter');
    await page.locator('[data-fb-card]').waitFor({ timeout: 30000 });
    const fbLine = (selector) => oneLine(`[data-fb-card] ${selector}`);
    const fbHead = await oneLine('#lb-fb-card-title');
    const fbFigures = await fbLine('[data-fb-figures]');
    check(fbHead === 'AHRI · MID · PATCH 26.23' && /^322\.6K GAMES · \d\d\.\d% WIN · EMERALD AND ABOVE/.test(fbFigures) && (await page.locator('[data-fb-thin]').count()) === 0, `Enter shows her build: "${fbHead}", "${fbFigures}", no thin-patch note`);
    const phases = await page.locator('[data-fb-card] [data-phase]').evaluateAll((all) => all.map((p) => p.getAttribute('data-phase')));
    check(phases.join(' ') === 'START CORE BOOTS SITUATIONAL RUNES SPELLS SKILLS', `in phases: ${phases.join(' ')}`);
    const cardsIn = (phase) => page.locator(`[data-fb-card] [data-phase="${phase}"] [data-item-card]`).evaluateAll((all) => all.map((c) => c.getAttribute('data-item-card')));
    const [fbStart, fbCore, fbBoots] = [await cardsIn('START'), await cardsIn('CORE'), await cardsIn('BOOTS')];
    check(fbStart.join(' ') === '1056 2003' && /×2/.test(await fbLine('[data-phase="START"]')) && fbCore.join(' ') === '3118 3100' && fbBoots.join(' ') === '3020', `START ${fbStart.join(' ')} (the potion ×2), CORE ${fbCore.join(' ')}, BOOTS ${fbBoots.join(' ')}: U.GG's recorded build`);
    const fbSkills = await fbLine('[data-fb-skills]');
    const fbRunes = await fbLine('[data-fb-runes]');
    check(/^MAX Q > W > E · LEVELS 1 TO 18: [QWER]( [QWER]){17}$/.test(fbSkills) && /SHARDS: ATTACK SPEED, ADAPTIVE FORCE, HEALTH$/.test(fbRunes), `skills "${fbSkills}", shards at the end of "${fbRunes.slice(-50)}"`);
    const fbIcons = await page.locator('[data-fb-card] [data-stat-line]').count();
    check(fbIcons >= 6, `the item cards carry their stat lines in words (${fbIcons} lines)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'find-build-first-1366.png'), fullPage: false });
    check((await backTo(page, '[data-fb-lane="JUNGLE"]', 30)) > 0, 'Shift+Tab walks back to the [ JUNGLE ] key');
    await page.keyboard.press('Enter');
    await page.locator('#lb-fb-first-rank').focus();
    await page.locator('#lb-fb-first-rank').selectOption('platinum');
    await page.locator('[data-fb-card][data-fb-patch="26.22"]').waitFor({ timeout: 30000 }).catch(() => {});
    const thin = await oneLine('[data-fb-thin] p');
    check(thin === '26.23 HAS 98 GAMES: TOO FEW TO TRUST. SHOWING 26.22 (149 GAMES).' && /^\[ SHOW 26\.23 \]$/.test(await oneLine('[data-fb-switch]')), `jungle, platinum: too few games this patch, so last patch opens with why: "${thin}"`);
    check((await tabTo(page, '[data-fb-switch]', 20)) > 0, 'Tab reaches [ SHOW 26.23 ]');
    await page.keyboard.press('Enter');
    check((await page.locator('[data-fb-card]').getAttribute('data-fb-patch')) === '26.23' && /^\[ SHOW 26\.22 \]$/.test(await oneLine('[data-fb-switch]')), 'Enter switches the card to 26.23, and the key now offers 26.22');
    check((await tabTo(page, '[data-fb-use]', 80)) > 0, 'Tab reaches [ USE IN THE PLANNER ]');
    await page.keyboard.press('Enter');
    const fbSaid = () => oneLine('[data-fb-said]');
    const keptBuild = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.build.draft.v1') ?? 'null'));
    check(/^AHRI'S JUNGLE BUILD FROM PATCH 26\.23 \(\d ITEMS?\) IS KEPT FOR BUILD PLANNER\. BUILD OPENS ON IT ONCE A RIOT ID IS LOOKED UP\.$/.test(await fbSaid()) && keptBuild?.championId === 103 && keptBuild.items.length > 0, `on the first screen, Enter keeps the build for BUILD: "${await fbSaid()}"`);
    check((await tabTo(page, '[data-fb-copy]', 4)) > 0, 'Tab reaches [ COPY AS ITEM SET ]');
    await page.keyboard.press('Enter');
    const shelf = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.itemsets.mock.v1') ?? '[]'));
    check(/^SAVED AS THE ITEM SET "AHRI JUNGLE 26\.23" ON BUILD'S ITEM SETS\.$/.test(await fbSaid()) && JSON.stringify(shelf).includes('Ahri JUNGLE 26.23'), `Enter saves it on BUILD's item-set shelf: "${await fbSaid()}"`);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366 with the build card open');

    await openPlayer(page);
    await openTab(page, 'build', '[data-leaguebot-build]');
    const fbOrder = await page.evaluate(() => {
      const find = document.querySelector('[data-find-build="build"]');
      const plan = document.querySelector('[data-build-champions]');
      return Boolean(find && plan && find.compareDocumentPosition(plan) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    const fbWhy = () => page.evaluate(() => JSON.stringify({
      find: Boolean(document.querySelector('[data-find-build="build"]')),
      plan: Boolean(document.querySelector('[data-build-champions]')),
      champ: document.querySelector('[data-build-champions] h4')?.textContent ?? null,
      ask: document.querySelector('[data-fb-ask]')?.textContent ?? null,
      focus: document.activeElement ? `${document.activeElement.tagName} ${(document.activeElement.textContent ?? '').slice(0, 40)}` : null,
      draft: localStorage.getItem('debaser.leaguebot.build.draft.v1')?.slice(0, 60) ?? null,
      memory: localStorage.getItem('debaser.leaguebot.find-build.v1'),
    }));
    const fbChamp = await oneLine('[data-build-champions] h4');
    check(fbOrder && /^CHAMPION: AHRI$/.test(fbChamp), `after a look-up FIND A BUILD heads BUILD, and the planner opened on the kept build (${fbChamp})${fbOrder ? '' : ` ${await fbWhy()}`}`);
    const askPresses = await tabTo(page, '[data-fb-ask]', 60);
    check(askPresses > 0, `Tab reaches [ SHOW AHRI'S BUILD ] (champion and lane remembered) ${askPresses > 0 ? '' : await fbWhy()}`);
    await page.keyboard.press('Enter');
    await page.locator('[data-find-build="build"] [data-fb-card]').waitFor({ timeout: 30000 });
    check((await tabTo(page, '[data-fb-use]', 80)) > 0, 'Tab reaches [ USE IN THE PLANNER ] in BUILD');
    await page.keyboard.press('Enter');
    const inBuild = await fbSaid();
    check(/^AHRI'S JUNGLE BUILD FROM PATCH 26\.22 \(\d ITEMS?\) IS IN BUILD PLANNER BELOW\.$/.test(inBuild) && (await oneLine('[data-build-said]')) === inBuild, `Enter fills the planner below, and BUILD says the same: "${inBuild}"`);

    console.log('5. the icon folders refused');
    const blocked = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await blocked.route(ICON_FOLDERS, (route) => route.abort());
    const lost = await blocked.newPage();
    await openPlayer(lost);
    await openTab(lost, 'stats', '[data-leaguebot-stats]');
    await openAll(lost, 'stats');
    await lost.waitForFunction(() => document.querySelectorAll('[data-stat-icon="shown"]').length === 0, null, { timeout: 30000 }).catch(() => {});
    const lostIcons = await iconsIn(lost, '[data-leaguebot-stats]');
    check(lostIcons.failed === statsLoaded && lostIcons.drawn === 0, `every icon box is empty (${lostIcons.failed} of ${statsLoaded}), no broken picture left`);
    const lostTop = await labelsOf(lost, '[data-figures="lb-stats-numbers"] dt');
    check(lostTop.join(' | ') === top.join(' | '), `every word still there: ${lostTop.map((l) => l.replace('*', '')).join(' | ')}`);
    const placesLost = await placesOf(lost);
    const moved = placesLoaded.filter((place, i) => place !== placesLost[i]).length + Math.abs(placesLoaded.length - placesLost.length);
    check(placesLoaded.length > 40 && moved === 0, `nothing moved: ${placesLoaded.length} cells, headings and numbers sit where they sat with the icons drawn (${moved} differ)`);
    if (SHOTS) await lost.screenshot({ path: join(SHOTS, 'stats-icons-refused-1366.png'), fullPage: true });
    await blocked.close();

    console.log('6. the bright look, and both widths');
    await page.evaluate(() => localStorage.setItem('debaser.site.theme.v3', 'default'));
    await openPlayer(page);
    await openTab(page, 'stats', '[data-leaguebot-stats]');
    const bright = await chipsOf(page, darkFiles);
    const paper = await page.evaluate(() => {
      const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) ?? [];
      return m.slice(0, 3).map(Number);
    });
    check(chipsRight(bright), `bright look (page ground rgb ${paper.join(',')}): the chips are the same black and white (${chipsSaid(bright)})`);
    const brightIcons = await iconsIn(page, '[data-leaguebot-stats]');
    check(brightIcons.drawn === brightIcons.boxes && brightIcons.boxes === statsLoaded, `bright look: ${brightIcons.drawn} of ${brightIcons.boxes} icons drawn`);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'no sideways scroll at 1366');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-bright-1366.png'), fullPage: true });
    if (SHOTS) await page.locator('[data-figures="lb-stats-numbers"]').screenshot({ path: join(SHOTS, 'stats-bright-numbers.png') });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(300);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1920, 'no sideways scroll at 1920');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-bright-1920.png'), fullPage: true });
    await openTab(page, 'time', '[data-time-numbers]');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'time-bright-1920.png'), fullPage: true });
    await openTab(page, 'live', '[data-chunk="live:clock"]');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'live-bright-1920.png'), fullPage: true });
    await openTab(page, 'build', '[data-leaguebot-build]');
    await openAll(page, 'build');
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1920, 'BUILD with every section open: no sideways scroll at 1920');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'build-bright-1920.png'), fullPage: true });
    await openGame(page);
    check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1920, 'REVIEW with the whole game open: no sideways scroll at 1920');
    const wideTops = new Set([await scaleTop()]);
    await page.locator('[data-whole-slider]').focus();
    await page.keyboard.press('End');
    wideTops.add(await scaleTop());
    await page.keyboard.press('Home');
    wideTops.add(await scaleTop());
    check(wideTops.size === 1, `and its scale stays put at minute 15, the last and the first at 1920 (${[...wideTops].join(', ')} from the top of the game's block)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'review-whole-bright-1920.png'), fullPage: true });
    await page.evaluate(() => localStorage.setItem('debaser.site.theme.v3', 'dark'));
    await openPlayer(page);
    await openTab(page, 'stats', '[data-leaguebot-stats]');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'stats-dark-1920.png'), fullPage: true });
    if (SHOTS) await page.locator('[data-figures="lb-stats-numbers"]').screenshot({ path: join(SHOTS, 'stats-dark-numbers.png') });

    console.log('7. phone width and console');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    for (const [tab, ready] of [
      ['stats', '[data-leaguebot-stats]'],
      ['live', '[data-chunk="live:clock"]'],
      ['review', '[data-leaguebot-review]'],
      ['time', '[data-time-numbers]'],
      ['build', '[data-leaguebot-build]'],
      ['improve', '[data-leaguebot-improve]'],
    ]) {
      await openTab(page, tab, ready);
      const across = await page.evaluate(() => document.documentElement.scrollWidth);
      check(across <= 390, `${tab.toUpperCase()}: no sideways scroll at 390 (page ${across} wide)`);
      if (SHOTS && tab === 'stats') await page.screenshot({ path: join(SHOTS, 'stats-390.png'), fullPage: true });
    }
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'build-390.png'), fullPage: true });
    await openTab(page, 'time', '[data-time-numbers]');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'time-390.png'), fullPage: true });
    await openGame(page);
    const narrow = await page.evaluate(() => document.documentElement.scrollWidth);
    check(narrow <= 390, `REVIEW with the whole game open: no sideways scroll at 390 (page ${narrow} wide)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'review-whole-390.png'), fullPage: true });
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(' / ')}` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${error.message}`);
  } finally {
    if (browser) await browser.close();
    stopServer(server);
  }
}

(async () => {
  if (args.includes('--icons-live')) await iconsLive();
  else await drive();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
