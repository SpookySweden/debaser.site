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
 * Push 6b, TIME and BUILD:
 *   5. TIME: pinned at 10 and moved to 20, each change sits in its value's line with its arrow; ITEMS as item cards
 *      saying in how many games; STATS' numbers in their family's ink (measured against the ink's own colour);
 *   6. BUILD: two items added, each place edged in its family, an empty place a clear edge of the same width; the
 *      planner panel's numbers in their inks; FIND AN ITEM's results edged; WORTH's amounts in their inks; TIME and
 *      BUILD also at 390 with nothing scrolling sideways.
 *
 *   node scripts/drive-leaguebot-restyle.cjs --serve [--port 3397] [--shots]   (starts and stops its own mock dev server)
 *   node scripts/drive-leaguebot-restyle.cjs --base http://localhost:3397        (a server already running)
 * Pictures (--shots) go to Temp/browse/leaguebot-restyle/.
 */
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');

const args = process.argv.slice(2);
// --only live: just step 7 (LIVE and its champion panel) in both looks, then the phone width.
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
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
  if (ONLY === 'live') {
    const only = {};
    for (const [family, cls] of Object.entries(INK)) only[family] = await inkOf(page, cls);
    return lookLive(page, theme, only);
  }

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
  const champWords = await page.locator('[data-chunk="stats:champions"] th[data-champion-family]').evaluateAll((cells) => {
    const wordOf = (c) => {
      const w = c.querySelector('[data-champion-word]');
      const box = w ? w.getBoundingClientRect() : null;
      const cell = c.getBoundingClientRect();
      return { family: c.dataset.championFamily, word: w ? w.textContent : '', inside: !!box && box.width > 0 && box.left >= cell.left - 0.5 && box.right <= cell.right + 0.5 };
    };
    return cells.map(wordOf);
  });
  check(champWords.length > 0 && champWords.every((w) => w.word === w.family.toUpperCase() && w.inside), `CHAMPIONS: every row says its family in a quiet word, inside its cell (${[...new Set(champWords.map((w) => w.word))].join(', ')})`);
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
  // The damage split (mock answer from OP.GG): PHYSICAL's number in the attack ink, MAGIC's in the magic ink.
  const split = page.locator('[data-split]');
  if ((await split.count()) > 0) {
    if ((await page.locator('[data-split-body]').getAttribute('hidden')) !== null) await page.locator('[data-split-key]').click();
    await page.locator('[data-split-side], [data-split-miss]').first().waitFor({ timeout: 30000 });
    const sides = await page.locator('[data-split-side]').count();
    check(sides > 0, `DAMAGE SPLIT opens with ${sides} side(s)`);
    // R1206-01: the bar's parts are one plain fill, none of them a family ink; the family colour is on the numbers only.
    const fills = await page.locator('[data-split-side] [aria-hidden="true"] > span').evaluateAll((parts) => parts.map((p) => getComputedStyle(p).backgroundColor));
    const famInks = new Set(Object.values(inks));
    check(fills.length >= 2 && new Set(fills).size === 1 && !fills.some((f) => famInks.has(f)), `DAMAGE SPLIT: the bar is one plain fill (${fills.length} parts, ${fills[0]})`);
    await shot(split, `review-split-${theme}-1366.png`);
  }
  check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'REVIEW: no sideways scroll at 1366');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `review-${theme}-1366.png`), fullPage: true });

  console.log('3. IMPROVE');
  await openTab(page, 'improve', '[data-leaguebot-improve]');
  await openAll(page, 'improve');
  const lined = await page.locator('[data-best]').evaluateAll((rows) => rows.map((r) => r.classList.contains('rule-pixel')));
  check(lined.length > 0 && lined.every(Boolean), `IMPROVE records: a hairline between all ${lined.length} rows`);
  if ((await page.locator('[data-records]').count()) > 0) await shot(page.locator('[data-records]'), `improve-records-${theme}-1366.png`);
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `improve-${theme}-1366.png`), fullPage: true });

  // Push 6b.
  console.log('5. TIME');
  await openTab(page, 'time', '[data-time-numbers]');
  await page.locator('[data-time-stop="10"]').click();
  await page.locator('[data-time-pin]').first().click();
  await page.locator('[data-time-stop="20"]').click();
  await page.waitForTimeout(300);
  const timeChanges = await page.locator('[data-time-numbers] > div').evaluateAll((cells) =>
    cells.map((cell) => {
      const change = cell.querySelector('[data-time-change]');
      const big = change?.previousElementSibling?.getBoundingClientRect();
      // The change's first line (the number and its arrow), whose middle must sit within the value's own line.
      const range = document.createRange();
      if (change?.firstChild) range.selectNodeContents(change.firstChild);
      const first = change?.firstChild ? range.getClientRects()[0] : null;
      const middle = first ? (first.top + first.bottom) / 2 : null;
      return { text: change?.innerText.replace(/\u00a0/g, ' ').trim() ?? '', sameLine: big && middle !== null ? middle > big.top && middle < big.bottom : false };
    }),
  );
  check(timeChanges.length === 4 && timeChanges.every((c) => /SINCE 10$/.test(c.text) && c.sameLine) && /▲|▼/.test(timeChanges[1].text), `TIME: each change since 10 in its value's line, with its arrow: ${timeChanges.map((c) => c.text).join(' | ')}`);
  await shot(page.locator('[data-time-numbers]'), `time-numbers-${theme}-1366.png`);
  await openAll(page, 'time');
  const timeCards = await page.locator('[data-time-items] [data-item-card]').evaluateAll((list) =>
    list.map((card) => ({ note: card.querySelector('[data-item-note]')?.textContent.trim() ?? '', lines: card.querySelectorAll('[data-stat-line]').length, edge: getComputedStyle(card).borderLeftColor })),
  );
  const inkSet = new Set(Object.values(inks));
  check(timeCards.length > 0 && timeCards.every((c) => /^IN \d+ OF \d+ GAMES/.test(c.note) && (c.lines === 0 || inkSet.has(c.edge))), `TIME ITEMS: ${timeCards.length} item cards, each saying in how many games, edged in its family`);
  const timePanel = await page.locator('[data-time-stats] dd[data-panel-family]').evaluateAll((cells) => cells.map((c) => ({ family: c.dataset.panelFamily, colour: getComputedStyle(c).color })));
  check(timePanel.length >= 8 && timePanel.every((c) => c.colour === inks[c.family]), `TIME STATS: ${timePanel.length} numbers in their family's ink`);
  await shot(page.locator('[data-time-chunk="items"]'), `time-items-${theme}-1366.png`);
  await shot(page.locator('[data-time-chunk="stats"]'), `time-stats-${theme}-1366.png`);
  check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'TIME: no sideways scroll at 1366');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `time-${theme}-1366.png`), fullPage: true });

  console.log('6. BUILD');
  await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.build.draft.v1'));
  await openTab(page, 'build', '[data-chunk="build:plan"]');
  await openAll(page, 'build');
  const emptyBefore = await page.locator('[data-build-slot="empty"]').first().evaluate((li) => ({ width: getComputedStyle(li).borderLeftWidth, colour: getComputedStyle(li).borderLeftColor }));
  for (let i = 0; i < 2; i += 1) await page.locator('[data-build-add]').nth(i).click();
  await page.waitForTimeout(300);
  await settled(page);
  const places = await page.locator('[data-build-slot="full"]').evaluateAll((list) => list.map((li) => ({ width: getComputedStyle(li).borderLeftWidth, colour: getComputedStyle(li).borderLeftColor })));
  check(places.length === 2 && places.every((p) => inkSet.has(p.colour) && p.width === emptyBefore.width) && emptyBefore.colour === 'rgba(0, 0, 0, 0)', `PLANNER: each place wears its item's family edge, an empty one a clear edge of the same width (${emptyBefore.width})`);
  const buildPanel = await page.locator('[data-build-panel] dd[data-panel-family]').evaluateAll((cells) => cells.map((c) => ({ family: c.dataset.panelFamily, colour: getComputedStyle(c).color })));
  check(buildPanel.length >= 8 && buildPanel.every((c) => c.colour === inks[c.family]), `PLANNER panel: ${buildPanel.length} numbers in their family's ink`);
  const resultEdges = await page.locator('[data-build-result]').evaluateAll((list) => list.map((li) => getComputedStyle(li).borderLeftColor));
  check(resultEdges.length > 0 && resultEdges.every((c) => inkSet.has(c) || c === 'rgba(0, 0, 0, 0)'), `FIND AN ITEM: ${resultEdges.length} results edged in their family`);
  await shot(page.locator('[data-chunk="build:plan"]'), `build-plan-${theme}-1366.png`);
  await page.locator('[data-build-worth-key="0"]').click();
  await page.waitForTimeout(300);
  const worthInks = await page.locator('[data-build-worth-part] .font-strong').evaluateAll((list) => list.map((s) => getComputedStyle(s).color));
  check(worthInks.length > 0 && worthInks.every((c) => inkSet.has(c)), `WORTH: ${worthInks.length} amounts in their family's ink`);
  await shot(page.locator('[data-chunk="build:worth"]'), `build-worth-${theme}-1366.png`);
  check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'BUILD: no sideways scroll at 1366');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `build-${theme}-1366.png`), fullPage: true });

  await lookLive(page, theme, inks);
}

/** Push 6c: LIVE and its champion panel (alone with --only live). */
async function lookLive(page, theme, inks) {
  console.log('7. LIVE');
  await openTab(page, 'live', '[data-chunk="live:clock"]');
  await openAll(page, 'live');
  await shot(page.locator('[data-figures="lb-live-numbers"]'), `live-numbers-${theme}-1366.png`);
  const liveCells = await page.locator('th[data-champion-family]').evaluateAll((list) =>
    list.map((th) => ({ family: th.dataset.championFamily, edge: getComputedStyle(th).borderLeftColor, said: th.querySelector('.sr-only')?.textContent ?? '' })),
  );
  check(liveCells.length === 10 && liveCells.every((c) => c.edge === inks[c.family] && c.said.startsWith(`LEANS TO ${c.family.toUpperCase()}`)), `LIVE: all ${liveCells.length} champions edged in their family ink, the word for screen readers`);
  const liveWords = await page.locator('th[data-champion-family]').evaluateAll((cells) => {
    const wordOf = (c) => {
      const w = c.querySelector('[data-champion-word]');
      const box = w ? w.getBoundingClientRect() : null;
      const cell = c.getBoundingClientRect();
      return { family: c.dataset.championFamily, word: w ? w.textContent : '', inside: !!box && box.width > 0 && box.left >= cell.left - 0.5 && box.right <= cell.right + 0.5 };
    };
    return cells.map(wordOf);
  });
  check(liveWords.length === 10 && liveWords.every((w) => w.word === w.family.toUpperCase() && w.inside), `LIVE: all ${liveWords.length} champions say their family in a quiet word, inside the cell`);
  const liveLegend = (await page.locator('[data-leaguebot-live] [data-champion-legend]').innerText().catch(() => '')).trim();
  check(/LEANS TO MAGIC/.test(liveLegend) && /LEANS TO ATTACK/.test(liveLegend), 'LIVE: the edge explained in words under the teams');
  const records = await page.locator('section[aria-labelledby="lb-allies"], section[aria-labelledby="lb-enemies"]').evaluateAll((tables) => tables.map((t) => t.innerText).join(' '));
  check(/\d+% WIN · \d+ GAMES/.test(records), 'LIVE: ON THIS CHAMPION names WIN and the games apart');
  await shot(page.locator('section[aria-labelledby="lb-allies"]'), `live-allies-${theme}-1366.png`);
  await shot(page.locator('section[aria-labelledby="lb-enemies"]'), `live-enemies-${theme}-1366.png`);
  const panel = page.locator('[data-leaguebot-champion]');
  await panel.waitFor({ timeout: 30000 });
  await page.waitForFunction(() => !/READING THEIR/.test(document.querySelector('[data-leaguebot-champion]')?.textContent ?? 'READING THEIR'), null, { timeout: 30000 }).catch(() => {});
  const champHead = panel.locator('[data-champion-head]');
  const champFamily = await champHead.getAttribute('data-champion-family');
  const champEdge = await champHead.evaluate((h) => getComputedStyle(h).borderLeftColor);
  check(!!champFamily && champEdge === inks[champFamily] && (await champHead.innerText()).includes(`LEANS TO ${champFamily.toUpperCase()} (RIOT'S RATING)`), `the champion panel's head: a ${champFamily} edge in its ink, and the words`);
  const cardRows = await page.locator('[data-leaguebot-live] [data-item-card-row]').evaluateAll((list) =>
    list.map((r) => ({
      label: r.dataset.itemCardRow,
      cards: [...r.querySelectorAll('[data-item-card]')].map((c) => {
        const right = c.getBoundingClientRect().right;
        // A stat line poking past its card's right side is a clipped line.
        const clipped = [...c.querySelectorAll('[data-stat-line]')].filter((l) => l.getBoundingClientRect().right > right + 1).length;
        return { gold: /\d GOLD/.test(c.innerText), edge: getComputedStyle(c).borderLeftColor, clipped, lines: c.querySelectorAll('[data-stat-line]').length };
      }),
    })),
  );
  const liveEdges = new Set(Object.values(inks));
  check(cardRows.length > 0 && cardRows.every((r) => r.cards.length > 0 && r.cards.every((c) => c.gold && liveEdges.has(c.edge))), `item card rows: ${cardRows.map((r) => `${r.label} ${r.cards.length}`).join(', ')}, each card with its cost and a family edge`);
  const clippedLines = cardRows.flatMap((r) => r.cards.map((c) => c.clipped)).reduce((a, b) => a + b, 0);
  const allLines = cardRows.flatMap((r) => r.cards.map((c) => c.lines)).reduce((a, b) => a + b, 0);
  check(allLines > 0 && clippedLines === 0, `no card's stat line is cut off (${clippedLines} of ${allLines})`);
  await shot(panel.locator('[data-champion-head]'), `live-champion-head-${theme}-1366.png`);
  await shot(page.locator('section[aria-labelledby="lb-champ-build"]'), `live-their-build-${theme}-1366.png`);
  if ((await page.locator('[data-leaguebot-live] [data-item-card-row="CORE"]').count()) > 0) await shot(page.locator('[data-leaguebot-live] [data-item-card-row="CORE"]'), `live-core-${theme}-1366.png`);
  check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'LIVE: no sideways scroll at 1366');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `live-${theme}-1366.png`), fullPage: true });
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
      ['time', '[data-time-numbers]'],
      ['build', '[data-chunk="build:plan"]'],
      ['live', '[data-chunk="live:clock"]'],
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
