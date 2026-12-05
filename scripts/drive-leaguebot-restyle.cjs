/*
 * LEAGUEBOT RESTYLE (SPEC-leaguebot-restyle.md) in a real browser, on a local dev server with LEAGUEBOT's data on mock.
 * Riot's Data Dragon and Community Dragon are read for real (names, icons, which champions lean to magic), as on the site.
 *
 * Push 6a, STATS, REVIEW and IMPROVE:
 *   1. STATS: each big number's change sits in the value's line (sign, arrow, word); LATELY's CHANGE column is signed;
 *      the CHAMPIONS rows wear a thin left edge in the family ink of their champion (the edge's colour is the ink's
 *      own), the family said in words for screen readers; every chunk still opens by keyboard;
 *   2. REVIEW, an opened game: the header's edge and its family word; YOUR BUILD as START / FINISHED ITEMS (item
 *      cards, each with its minute, cost, stat lines in a family ink and an edge) / PARTS ON THE WAY / SKILLS; the
 *      scoreboard's damage short, the full number on pointing;
 *   3. IMPROVE: the records with a hairline between rows;
 *   4. both looks at 1366x768, nothing scrolls sideways; at 390 wide nothing scrolls sideways on the three tabs; no
 *      errors in the console.
 *
 *   node scripts/drive-leaguebot-restyle.cjs --serve [--port 3397] [--shots]   (starts and stops its own mock dev server)
 *   node scripts/drive-leaguebot-restyle.cjs --base http://localhost:3397        (a server already running)
 * Pictures (--shots) go to Temp/browse/leaguebot-restyle/.
 */
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3397');
const BASE = opt('--base', `http://localhost:${PORT}`);
const SERVE = args.includes('--serve');
const SHOTS = args.includes('--shots') ? join('Temp', 'browse', 'leaguebot-restyle') : null;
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

const settled = (page) =>
  page.waitForFunction(() => [...document.querySelectorAll('img')].every((img) => img.complete), null, { timeout: 30000 }).catch(() => {});

async function openTab(page, tab, ready) {
  await page.locator(`#lb-tab-${tab}`).click();
  await page.locator(ready).first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await settled(page);
}

async function openAll(page, tab) {
  const key = page.locator(`[data-chunk-all="${tab}"]`);
  if ((await key.count()) > 0 && /OPEN ALL/.test(await key.first().innerText())) await key.first().click();
  await page.waitForTimeout(300);
  await settled(page);
}

async function openGame(page) {
  await openTab(page, 'review', '[data-review-game], [data-leaguebot-review-detail]');
  if ((await page.locator('[data-leaguebot-review-detail]').count()) === 0) await page.locator('[data-review-game]').first().click();
  await page.locator('[data-leaguebot-review-detail]').waitFor({ timeout: 30000 });
  await openAll(page, 'review');
}

/** The colour a class's text is drawn in on this page, for comparing an edge with its ink. */
const inkOf = (page, cls) =>
  page.evaluate((c) => {
    const probe = document.createElement('span');
    probe.className = c;
    document.body.appendChild(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, cls);

const INK = { attack: 'text-queue-played-ink', magic: 'text-queue-next-ink', defence: 'text-queue-now-ink', utility: 'text-accent-ink' };
const shot = async (locator, name) => {
  if (SHOTS) await locator.screenshot({ path: join(SHOTS, name) });
};

async function look(page, theme) {
  console.log(`-- the ${theme} look`);
  await page.evaluate((t) => localStorage.setItem('debaser.site.theme.v3', t), theme);
  await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.chunks.v1'));
  await openPlayer(page);

  console.log('1. STATS');
  await openTab(page, 'stats', '[data-leaguebot-stats]');
  const figures = await page.locator('[data-figures="lb-stats-numbers"] [data-figure]').evaluateAll((cells) =>
    cells.map((cell) => {
      const value = cell.querySelector('[data-figure-value]');
      const change = value?.querySelector('[data-figure-change]');
      const big = value?.firstElementChild?.getBoundingClientRect();
      const small = change?.getBoundingClientRect();
      return { text: value?.innerText.replace(/\s+/g, ' ').trim() ?? '', change: change?.innerText ?? '', sameLine: big && small ? Math.abs(big.bottom - small.bottom) < 6 : false };
    }),
  );
  check(figures.length === 4 && figures.every((f) => /▲ BETTER|▼ WORSE|= SAME/.test(f.change) && f.sameLine), `the four big numbers carry their change on their own line: ${figures.map((f) => f.text).join(' | ')}`);
  await shot(page.locator('[data-figures="lb-stats-numbers"]'), `stats-numbers-${theme}-1366.png`);
  // Every chunk still opens by keyboard: focus OPEN ALL and press Enter.
  await page.locator('[data-chunk-all="stats"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await settled(page);
  check((await page.locator('[data-chunk^="stats:"] [aria-expanded="false"]').count()) === 0, 'Enter on OPEN ALL opens every STATS chunk');
  const lately = await page.locator('[data-lately-change]').allInnerTexts();
  check(lately.length >= 3 && lately.every((c) => /^([+-]\d[\d.,]*%? (▲ BETTER|▼ WORSE)|SAME)$/.test(c.trim())), `LATELY: every change is signed (${lately.join(' | ')})`);
  await shot(page.locator('[data-chunk="stats:lately"]'), `stats-lately-${theme}-1366.png`);
  const rows = await page.locator('[data-chunk="stats:champions"] th[data-champion-family]').evaluateAll((cells) =>
    cells.map((c) => ({ family: c.dataset.championFamily, edge: getComputedStyle(c).borderLeftColor, width: getComputedStyle(c).borderLeftWidth, said: c.querySelector('.sr-only')?.textContent ?? '' })),
  );
  const inks = {};
  for (const [family, cls] of Object.entries(INK)) inks[family] = await inkOf(page, cls);
  check(rows.length > 0 && rows.every((r) => r.edge === inks[r.family] && parseFloat(r.width) > 0 && r.said.includes(r.family.toUpperCase())), `CHAMPIONS: ${rows.length} rows with an edge in their family's own ink, said in words (${[...new Set(rows.map((r) => r.family))].join(', ')})`);
  const legend = page.locator('[data-champion-legend]');
  check((await legend.isVisible()) && /LEANS TO MAGIC/.test(await legend.innerText()) && /LEANS TO ATTACK/.test(await legend.innerText()), 'CHAMPIONS: the edge is said in visible words under the table');
  await shot(page.locator('[data-chunk="stats:champions"]'), `stats-champions-${theme}-1366.png`);
  check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'STATS: no sideways scroll at 1366');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `stats-${theme}-1366.png`), fullPage: true });

  console.log('2. REVIEW');
  await openGame(page);
  const head = page.locator('[data-review-head]');
  const headFamily = await head.getAttribute('data-champion-family');
  const headEdge = await head.evaluate((h) => getComputedStyle(h).borderLeftColor);
  check(!!headFamily && headEdge === inks[headFamily] && (await head.innerText()).includes(`LEANS TO ${headFamily.toUpperCase()}`), `the game's header: a ${headFamily} edge in its ink, and the word`);
  await shot(page.locator('[data-leaguebot-review-detail] > div').first(), `review-top-${theme}-1366.png`);
  const build = page.locator('[data-chunk="review:build"]');
  const phases = await build.locator('[data-phase]').evaluateAll((p) => p.map((s) => s.dataset.phase));
  check(phases[0] === 'START' && phases.includes('FINISHED ITEMS') && phases.includes('SKILLS'), `YOUR BUILD in phases: ${phases.join(' / ')}`);
  const cards = await build.locator('[data-item-card]').evaluateAll((list) =>
    list.map((card) => ({ when: card.querySelector('[data-item-when]')?.textContent.trim() ?? '', gold: /\d GOLD/.test(card.innerText), lines: card.querySelectorAll('[data-stat-line]').length, edge: getComputedStyle(card).borderLeftColor })),
  );
  const edges = new Set(Object.values(inks));
  check(cards.length > 0 && cards.every((c) => /^\d+:\d\d$/.test(c.when) && c.gold && c.lines > 0 && edges.has(c.edge)), `${cards.length} item cards, each with its minute, cost, stat lines and a family edge (${cards.map((c) => c.when).join(', ')})`);
  await shot(build, `review-build-${theme}-1366.png`);
  const damage = page.locator('[data-damage]').first();
  const short = (await damage.locator('[aria-hidden="true"]').innerText()).trim();
  const said = (await damage.locator('.sr-only').textContent()) ?? '';
  const title = await damage.getAttribute('title');
  check(/^\d+(\.\d)?K$/.test(short) && /^[\d,]+ damage$/.test(title ?? '') && said.trim() === title, `scoreboard damage short (${short}), the full number on pointing and to a screen reader (${title})`);
  await shot(page.locator('#lb-review-allies').locator('xpath=..'), `review-scoreboard-${theme}-1366.png`);
  check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'REVIEW: no sideways scroll at 1366');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `review-${theme}-1366.png`), fullPage: true });

  console.log('3. IMPROVE');
  await openTab(page, 'improve', '[data-leaguebot-improve]');
  await openAll(page, 'improve');
  const lined = await page.locator('[data-best]').evaluateAll((rows) => rows.map((r) => r.classList.contains('rule-pixel')));
  check(lined.length > 0 && lined.every(Boolean), `IMPROVE records: a hairline between all ${lined.length} rows`);
  if ((await page.locator('[data-records]').count()) > 0) await shot(page.locator('[data-records]'), `improve-records-${theme}-1366.png`);
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `improve-${theme}-1366.png`), fullPage: true });
}

async function drive() {
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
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
    await openPlayer(page);
    for (const theme of ['dark', 'default']) await look(page, theme);

    console.log('4. phone width and console');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    for (const [tab, ready] of [
      ['stats', '[data-leaguebot-stats]'],
      ['improve', '[data-leaguebot-improve]'],
    ]) {
      await openTab(page, tab, ready);
      const across = await page.evaluate(() => document.documentElement.scrollWidth);
      check(across <= 390, `${tab.toUpperCase()}: no sideways scroll at 390 (page ${across} wide)`);
    }
    await openGame(page);
    const narrow = await page.evaluate(() => document.documentElement.scrollWidth);
    check(narrow <= 390, `REVIEW with a game open: no sideways scroll at 390 (page ${narrow} wide)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'review-390.png'), fullPage: true });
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
  await drive();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
