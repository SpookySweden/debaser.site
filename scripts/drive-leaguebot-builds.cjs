/*
 * LEAGUEBOT BUILDS (SPEC-leaguebot-builds.md) in a real browser, on a local dev server with LEAGUEBOT's data on mock (the
 * recorded Ahri builds and the hand-made patch notes in app/lib/leaguebot/fixtures/builds/). Riot's Data Dragon is read
 * for real (names, icons), as on the site. Moved out of drive-leaguebot-20.cjs (its step 4i) in push 2, so the restyle
 * of LEAGUEBOT 20 and the builds each have their own drive.
 *
 *   1. FIND A BUILD (push 1) on the first screen, no Riot ID, by keyboard alone: a champion typed and picked, the card's
 *      header, figures, phases, items, skills and shards from U.GG's recorded build;
 *   2. WHAT CHANGED (push 2) on that card: open by itself because the patch touched Ahri and her build; RIOT CHANGED with
 *      ▲ BUFF / ▼ NERF / ◆ CHANGED in words, her items' and keystone's lines; NOT IN THE NOTES (the files); THE BUILD
 *      SHIFTED against last patch's build; Riot's page linked; folded and opened again by keyboard; nothing above it
 *      moves; a champion the notes don't name says UNCHANGED THIS PATCH;
 *  2b. TAGS (push 3): the first eight of the card's tags, [ +2 MORE ] showing the rest with nothing above moving; IN SHORT
 *      at the head of RIOT CHANGED, saying a model worded it; a tag pressed lists BUILDS TAGGED it (most played first,
 *      lane, win rate, games, the tag's meaning), the keyboard landing on the list; a row opens its build; [ CLOSE ];
 *   3. the thin patch (too few games: last patch opens with why), the switch, USE IN THE PLANNER and COPY AS ITEM SET
 *      on the first screen;
 *   4. PATCH NOTES (push 2) at the foot of FIND A BUILD: closed until pressed, then the patch's count, the champions
 *      (each a key), items, runes, what no name matched and the files' changes; a champion's key opens its build with
 *      its own WHAT CHANGED, and the section's title comes back into view; at 390 wide nothing scrolls sideways;
 *   5. after a look-up FIND A BUILD heads BUILD; the champion and lane are remembered; USE IN THE PLANNER fills it;
 *  1b. ASK FOR A BUILD (push 4, run after 5 on a fresh first screen): the box above the champion search with a grey
 *      example; a plain question READ AS tags and a lane, the builds that carry most of them first; a tag taken off by
 *      keyboard (never counted) and the list follows; at 390 wide nothing scrolls sideways; a row opens its build; a
 *      question it can't read says so in words; (push 5) the box says where unplaced questions go, and one the matcher
 *      isn't sure of, with no free service to ask, lists builds as A QUICK GUESS; the twenty-first question in an hour
 *      answers in words with when it lifts;
 *   6. no sideways scroll at 1366, and no errors in the console.
 *
 *   node scripts/drive-leaguebot-builds.cjs --serve [--port 3397] [--shots]   (starts and stops its own mock dev server)
 *   node scripts/drive-leaguebot-builds.cjs --base http://localhost:3397        (a server already running)
 */
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3397');
const BASE = opt('--base', `http://localhost:${PORT}`);
const SERVE = args.includes('--serve');
const SHOTS = args.includes('--shots') ? join('Temp', 'browse', 'leaguebot-builds') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
// Riot's address is only an expected href the drive compares (step 2, "Riot's own page is linked"): the drive opens
// nothing but BASE, so heavy-step may run it on any lane.
const LANE_HOSTS_ARE_DATA = ['www.leagueoflegends.com'];
void LANE_HOSTS_ARE_DATA;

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

    const oneLine = (selector) => page.locator(selector).first().innerText().then((text) => text.replace(/\s+/g, ' ').trim());
    const linesOf = (selector) => page.locator(selector).evaluateAll((all) => all.filter((e) => e.offsetParent !== null).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    const focused = (selector) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector);
    const tabTo = async (selector, most = 200) => {
      for (let presses = 1; presses <= most; presses += 1) {
        await page.keyboard.press('Tab');
        if (await focused(selector)) return presses;
      }
      return 0;
    };
    const backTo = async (selector, most = 200) => {
      for (let presses = 1; presses <= most; presses += 1) {
        await page.keyboard.press('Shift+Tab');
        if (await focused(selector)) return presses;
      }
      return 0;
    };
    const across = () => page.evaluate(() => document.documentElement.scrollWidth);
    const topOf = (selector) => page.locator(selector).first().evaluate((e) => Math.round(e.getBoundingClientRect().top + window.scrollY));

    console.log('1. FIND A BUILD (push 1), first screen, by keyboard');
    await page.goto(`${BASE}/leaguebot`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      // debaser.leaguebot.v1 holds the players looked up here: with one in it, the page opens on that player instead.
      for (const key of ['debaser.leaguebot.v1', 'debaser.leaguebot.find-build.v1', 'debaser.leaguebot.build.draft.v1', 'debaser.leaguebot.itemsets.mock.v1', 'debaser.leaguebot.usual-rank.v1']) localStorage.removeItem(key);
    });
    await page.goto(`${BASE}/leaguebot`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-find-build="first"]').waitFor({ timeout: 120000 });
    check((await page.locator('[data-leaguebot-build]').count()) === 0 && /^FIND A BUILD$/.test(await oneLine('#lb-fb-first-title')), 'the first screen, no Riot ID looked up: FIND A BUILD stands there on its own');
    await page.locator('#lb-fb-first-find').focus();
    await page.keyboard.type('Ahr');
    check((await tabTo('[data-fb-found] button', 12)) > 0, 'typing "Ahr" offers Ahri, and Tab reaches her');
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

    console.log('2. WHAT CHANGED on the card (push 2), by keyboard');
    const wcKey = '[data-fb-card] [data-what-changed-key]';
    const wcBody = '[data-fb-card] [data-what-changed-body]';
    check((await page.locator('[data-fb-card] [data-what-changed]').getAttribute('data-what-changed')) === 'touched' && (await page.locator(wcKey).getAttribute('aria-expanded')) === 'true' && (await page.locator(wcBody).isVisible()), `the patch touched Ahri and her build, so WHAT CHANGED opens by itself: "${await oneLine(wcKey)}"`);
    check((await oneLine(wcKey)) === '[-] WHAT CHANGED IN 26.23', 'its key names the patch and says it can fold');
    const riotLines = await linesOf('[data-fb-card] [data-change-group="riot"] [data-change-way]');
    check(
      riotLines.join(' | ') === '▲ BUFF Q - ORB OF DECEPTION: MAGIC DAMAGE 40 / 65 / 90 / 115 / 140 (+45% AP) → 45 / 70 / 95 / 120 / 145 (+45% AP) | ▼ NERF E - CHARM: COOLDOWN 12 → 13 | ◆ CHANGED R - SPIRIT RUSH: MOCK REWORK LINE | ▼ NERF COST 2900 → 3000 | ▼ NERF DAMAGE 30 - 220 (BASED ON LEVEL) → 30 - 200 (BASED ON LEVEL)',
      `RIOT CHANGED: her three lines, then Lich Bane's (in her core) and Electrocute's (her keystone), each with its direction in a word (${riotLines.length} lines)`,
    );
    const riotNames = await linesOf('[data-fb-card] [data-change-group="riot"] [data-change-thing] > p');
    check(riotNames.join(' | ') === 'AHRI | LICH BANE | ELECTROCUTE', `each group of lines is named: ${riotNames.join(' | ')}`);
    const fileLines = await linesOf('[data-fb-card] [data-change-group="files"] [data-change-way]');
    check(fileLines.join(' | ') === "▲ BUFF BASE STATS: BASE ARMOR 21 → 22 | ◆ CHANGED NUMBERS IN ITS TEXT 2.5 / 120 → 2.5 / 110" && /DATA DRAGON/.test(await oneLine('[data-fb-card] [data-change-group="files"]')), `NOT IN THE NOTES, from the files, says so: ${fileLines.join(' | ')}`);
    const shiftLines = await linesOf('[data-fb-card] [data-shift-line]');
    check(shiftLines.length === 2 && /^4TH ITEM: RABADON.S DEATHCAP → ZHONYA.S HOURGLASS$/.test(shiftLines[0]) && /^WIN RATE \d\d\.\d% → \d\d\.\d%$/.test(shiftLines[1]), `THE BUILD SHIFTED against 26.22's recorded build: ${shiftLines.join(' | ')}`);
    const link = page.locator('[data-fb-card] [data-riot-notes-link]');
    check((await link.getAttribute('href')) === 'https://www.leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-26-23-notes/' && (await link.getAttribute('target')) === '_blank', "Riot's own page is linked, not copied");
    if (SHOTS) {
      await page.locator('[data-fb-card] [data-what-changed]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'what-changed-1366.png') });
    }
    await page.locator('[data-fb-figures]').first().click();
    check((await tabTo(wcKey, 40)) > 0, 'Tab reaches [-] WHAT CHANGED IN 26.23');
    const before = { head: await topOf('#lb-fb-card-title'), key: await topOf(wcKey), section: await topOf('#lb-fb-first-title') };
    await page.keyboard.press('Enter');
    check((await page.locator(wcKey).getAttribute('aria-expanded')) === 'false' && !(await page.locator(wcBody).isVisible()) && (await oneLine(wcKey)) === '[+] WHAT CHANGED IN 26.23' && (await focused(wcKey)), 'Enter folds it away, and the keyboard stays on its key');
    const after = { head: await topOf('#lb-fb-card-title'), key: await topOf(wcKey), section: await topOf('#lb-fb-first-title') };
    check(JSON.stringify(after) === JSON.stringify(before), `nothing above it moved, nor its key (page tops before ${JSON.stringify(before)}, after ${JSON.stringify(after)})`);
    await page.keyboard.press('Enter');
    check((await page.locator(wcBody).isVisible()) && (await page.locator('[data-fb-card] [data-change-way]').count()) === riotLines.length + fileLines.length, 'Enter opens it again, every line back');
    const said = await oneLine('[data-fb-card] [data-change-said]');
    check(/^IN SHORT: Ahri's orb hits a little harder at every rank, while her charm comes back a little slower\. \(WORDED BY AN AI MODEL FROM THE LINES BELOW; THE LINES ARE RIOT'S\.\)$/.test(said), `IN SHORT (push 3) heads RIOT CHANGED, and says a model worded it: "${said.slice(0, 60)}..."`);

    console.log('2b. TAGS and BUILDS TAGGED (push 3), by keyboard');
    const tagWords = () => linesOf('[data-fb-card] [data-fb-tag]');
    check((await page.locator('[data-fb-card] [data-fb-tags]').getAttribute('data-fb-tags')) === '10' && (await tagWords()).join(' | ') === 'BURST | POKE | PICK-OFF | ROAMS | POPULAR | MAIN LANE | BUFFED THIS PATCH | MAX Q FIRST' && (await oneLine('[data-fb-tags-more]')) === '[ +2 MORE ]', `the card shows her first eight tags of ten, then [ +2 MORE ]: ${(await tagWords()).join(' | ')}`);
    await page.locator('[data-fb-figures]').first().click();
    check((await tabTo('[data-fb-tags-more]', 40)) > 0, 'Tab reaches [ +2 MORE ]');
    const tagsTop = { head: await topOf('#lb-fb-card-title'), row: await topOf('[data-fb-card] [data-fb-tags]') };
    await page.keyboard.press('Enter');
    check((await tagWords()).length === 10 && (await oneLine('[data-fb-tags-more]')) === '[ FEWER ]' && (await focused('[data-fb-tags-more]')), 'Enter shows all ten (ELECTROCUTE and HARD TO LEARN too), the key becomes [ FEWER ] and keeps the keyboard');
    check(JSON.stringify({ head: await topOf('#lb-fb-card-title'), row: await topOf('[data-fb-card] [data-fb-tags]') }) === JSON.stringify(tagsTop), 'nothing above the tags moved');
    const burstKey = page.locator('[data-fb-card] [data-fb-tag="burst"]');
    check((await burstKey.getAttribute('data-explain')) === 'Lists every build tagged BURST.' && (await burstKey.getAttribute('data-explain-why')) === 'Deals most of its damage in one quick combo.', 'each tag key says what pressing it does and what the tag means');
    check((await backTo('[data-fb-tag="burst"]', 20)) > 0, 'Shift+Tab walks back to [BURST]');
    await page.keyboard.press('Enter');
    await page.locator('[data-fb-tagged="burst"] [data-fb-tagged-list]').waitFor({ timeout: 30000 });
    const taggedHead = await oneLine('[data-fb-tagged] h3');
    check(taggedHead === 'BUILDS TAGGED BURST (6)' && (await focused('[data-fb-tagged] h3')), `Enter lists the builds that carry it, and the keyboard lands on the list's title: "${taggedHead}"`);
    const rows = await linesOf('[data-fb-tagged-row]');
    check(rows.length === 6 && /^AHRI · MID \d\d\.\d% WIN · 412K GAMES$/.test(rows[0]) && /^ANNIE · SUPPORT/.test(rows[5]), `most played first, each with its lane, win rate and games: ${rows[0]} ... ${rows[5]}`);
    check((await oneLine('[data-fb-tagged-means]')) === 'Deals most of its damage in one quick combo.', "the tag's meaning stands under the title");
    if (SHOTS) {
      await page.locator('[data-fb-tagged]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'tags-1366.png') });
    }
    check((await tabTo('[data-fb-tagged-row="1:MID"]', 20)) > 0, 'Tab reaches ANNIE · MID in the list');
    await page.keyboard.press('Enter');
    await page.locator('[data-fb-card="1"]').waitFor({ timeout: 30000 });
    check(/^ANNIE · MID · PATCH 26\.23$/.test(await oneLine('#lb-fb-card-title')), `Enter opens that build on the card: "${await oneLine('#lb-fb-card-title')}"`);
    check((await page.locator('[data-fb-tagged="burst"]').count()) === 1, 'the list stays open under the card until it is closed');
    await page.locator('[data-fb-tagged-close]').focus();
    await page.keyboard.press('Enter');
    check((await page.locator('[data-fb-tagged]').count()) === 0, '[ CLOSE ] closes the list');
    check((await across()) <= 1366, 'no sideways scroll at 1366 with the tags open');
    await page.locator('#lb-fb-first-find').focus();
    await page.keyboard.type('Ahr');
    await tabTo('[data-fb-found] button', 12);
    await page.keyboard.press('Enter');
    await page.locator('[data-fb-card="103"]').waitFor({ timeout: 30000 });

    await page.locator('#lb-fb-first-find').focus();
    await page.keyboard.type('Gare');
    check((await tabTo('[data-fb-found] button', 12)) > 0, 'typing "Gare" offers Garen');
    await page.keyboard.press('Enter');
    await page.locator('[data-fb-card="86"]').waitFor({ timeout: 30000 });
    check((await oneLine('[data-fb-card] [data-change-unchanged]')) === 'GAREN: UNCHANGED THIS PATCH', 'a champion the notes do not name: "GAREN: UNCHANGED THIS PATCH" (it opens all the same, for the build’s items)');

    console.log('3. the thin patch, USE and COPY on the first screen');
    await page.locator('#lb-fb-first-find').focus();
    await page.keyboard.type('Ahr');
    await tabTo('[data-fb-found] button', 12);
    await page.keyboard.press('Enter');
    await page.locator('[data-fb-card="103"]').waitFor({ timeout: 30000 });
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'find-build-first-1366.png'), fullPage: false });
    await page.locator('[data-fb-figures]').first().click();
    check((await backTo('[data-fb-lane="JUNGLE"]', 60)) > 0, 'Shift+Tab walks back from the card to the [ JUNGLE ] key');
    await page.keyboard.press('Enter');
    await page.locator('#lb-fb-first-rank').focus();
    await page.locator('#lb-fb-first-rank').selectOption('platinum');
    await page.locator('[data-fb-card][data-fb-patch="26.22"]').waitFor({ timeout: 30000 }).catch(() => {});
    const thin = await oneLine('[data-fb-thin] p');
    check(thin === '26.23 HAS 98 GAMES: TOO FEW TO TRUST. SHOWING 26.22 (149 GAMES).' && /^\[ SHOW 26\.23 \]$/.test(await oneLine('[data-fb-switch]')), `jungle, platinum: too few games this patch, so last patch opens with why: "${thin}"`);
    check(/^TOO FEW GAMES ON 26\.23 YET TO SAY HOW THE BUILD SHIFTED\.$/.test(await oneLine('[data-fb-card] [data-change-group="shift"] p')), 'and THE BUILD SHIFTED says too few games instead of guessing');
    check((await tabTo('[data-fb-switch]', 20)) > 0, 'Tab reaches [ SHOW 26.23 ]');
    await page.keyboard.press('Enter');
    check((await page.locator('[data-fb-card]').getAttribute('data-fb-patch')) === '26.23' && /^\[ SHOW 26\.22 \]$/.test(await oneLine('[data-fb-switch]')), 'Enter switches the card to 26.23, and the key now offers 26.22');
    check((await tabTo('[data-fb-use]', 80)) > 0, 'Tab reaches [ USE IN THE PLANNER ]');
    await page.keyboard.press('Enter');
    const fbSaid = () => oneLine('[data-fb-said]');
    const keptBuild = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.build.draft.v1') ?? 'null'));
    check(/^AHRI'S JUNGLE BUILD FROM PATCH 26\.23 \(\d ITEMS?\) IS KEPT FOR BUILD PLANNER\. BUILD OPENS ON IT ONCE A RIOT ID IS LOOKED UP\.$/.test(await fbSaid()) && keptBuild?.championId === 103 && keptBuild.items.length > 0, `on the first screen, Enter keeps the build for BUILD: "${await fbSaid()}"`);
    check((await tabTo('[data-fb-copy]', 4)) > 0, 'Tab reaches [ COPY AS ITEM SET ]');
    await page.keyboard.press('Enter');
    const shelf = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.leaguebot.itemsets.mock.v1') ?? '[]'));
    check(/^SAVED AS THE ITEM SET "AHRI JUNGLE 26\.23" ON BUILD'S ITEM SETS\.$/.test(await fbSaid()) && JSON.stringify(shelf).includes('Ahri JUNGLE 26.23'), `Enter saves it on BUILD's item-set shelf: "${await fbSaid()}"`);
    check((await across()) <= 1366, 'no sideways scroll at 1366 with the build card open');

    console.log('4. PATCH NOTES (push 2), by keyboard');
    const pnKey = '[data-find-build="first"] [data-patch-notes-key]';
    const pnBody = '#lb-fb-first-notes';
    check((await page.locator(pnKey).getAttribute('aria-expanded')) === 'false' && !(await page.locator(pnBody).isVisible()) && (await oneLine(pnKey)) === '[+] PATCH NOTES', 'PATCH NOTES waits closed at the foot of FIND A BUILD');
    check((await tabTo(pnKey, 150)) > 0, 'Tab reaches [+] PATCH NOTES');
    await page.keyboard.press('Enter');
    await page.locator(`${pnBody} [data-patch-notes-head]`).waitFor({ timeout: 30000 });
    check((await oneLine(`${pnBody} [data-patch-notes-head]`)) === 'PATCH 26.23: 2 CHAMPIONS, 2 ITEMS, 1 RUNE.', `Enter opens it with one line first: "${await oneLine(`${pnBody} [data-patch-notes-head]`)}"`);
    const keys = await linesOf(`${pnBody} [data-patch-notes-open]`);
    check(keys.join(' | ') === '[ AHRI ] | [ ANNIE ]', `CHAMPIONS, by name, each a key: ${keys.join(' | ')}`);
    const groups = await page.locator(`${pnBody} [data-change-group]`).evaluateAll((all) => all.map((g) => g.getAttribute('data-change-group')));
    check(groups.join(' ') === 'champions items runes other files', `then ITEMS, RUNES, ALSO IN RIOT'S NOTES and NOT IN THE NOTES (${groups.join(' ')})`);
    const otherLine = await linesOf(`${pnBody} [data-change-group="other"] [data-change-way]`);
    const pnFiles = await linesOf(`${pnBody} [data-change-group="files"] [data-change-thing] > p`);
    check(otherLine.join('') === '▲ BUFF COOLDOWN 300 → 290' && pnFiles.join(' | ') === "AHRI | ZHONYA'S HOURGLASS", `what no name matched is still shown (${otherLine.join('')}); the files' changes are named (${pnFiles.join(' | ')})`);
    check((await across()) <= 1366, 'no sideways scroll at 1366 with PATCH NOTES open');
    if (SHOTS) {
      await page.locator(pnBody).scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'patch-notes-1366.png') });
    }
    check((await tabTo(`${pnBody} [data-patch-notes-open="1"]`, 20)) > 0, 'Tab reaches [ ANNIE ]');
    await page.keyboard.press('Enter');
    await page.locator('[data-fb-card="1"]').waitFor({ timeout: 30000 });
    const annie = await linesOf('[data-fb-card] [data-change-group="riot"] [data-change-thing="Annie"] [data-change-way]');
    check(annie.join('') === '▲ BUFF R - SUMMON: TIBBERS: TIBBERS AURA DAMAGE PER SECOND 8 / 12 / 16 (+4% AP) → 10 / 15 / 20 (+4% AP)', `Enter opens Annie's build, with her own line in WHAT CHANGED: ${annie.join('')}`);
    const titleSeen = await page.locator('#lb-fb-first-title').evaluate((e) => {
      const r = e.getBoundingClientRect();
      return r.top >= -1 && r.bottom <= window.innerHeight;
    });
    check(titleSeen, "FIND A BUILD's title is back in view above her card");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    check((await across()) <= 390, `at 390 wide, with WHAT CHANGED and PATCH NOTES open, nothing scrolls sideways (page ${await across()} wide)`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'find-build-390.png'), fullPage: true });
    await page.setViewportSize({ width: 1366, height: 768 });

    console.log('5. FIND A BUILD inside BUILD, after a look-up');
    await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent(ME)}&server=EUW`, { waitUntil: 'domcontentloaded' });
    await page.locator('#lb-tab-build').waitFor({ timeout: 120000 });
    await page.locator('#lb-tab-build').click();
    await page.locator('[data-leaguebot-build]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(400);
    const fbOrder = await page.evaluate(() => {
      const find = document.querySelector('[data-find-build="build"]');
      const plan = document.querySelector('[data-build-champions]');
      return Boolean(find && plan && find.compareDocumentPosition(plan) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    const fbChamp = await oneLine('[data-build-champions] h4');
    check(fbOrder && /^CHAMPION: AHRI$/.test(fbChamp), `after a look-up FIND A BUILD heads BUILD, and the planner opened on the kept build (${fbChamp})`);
    check((await tabTo('[data-fb-ask]', 60)) > 0, "Tab reaches [ SHOW ANNIE'S BUILD ] (the last champion and lane remembered)");
    check(/^\[ SHOW ANNIE'S BUILD \]$/.test(await oneLine('[data-fb-ask]')), `it names her: ${await oneLine('[data-fb-ask]')}`);
    await page.keyboard.press('Enter');
    await page.locator('[data-find-build="build"] [data-fb-card]').waitFor({ timeout: 30000 });
    check((await page.locator('[data-find-build="build"] [data-patch-notes-key]').count()) === 1, 'PATCH NOTES stands at the foot of FIND A BUILD in BUILD too');
    check((await tabTo('[data-fb-use]', 80)) > 0, 'Tab reaches [ USE IN THE PLANNER ] in BUILD');
    await page.keyboard.press('Enter');
    const inBuild = await fbSaid();
    check(/^ANNIE'S JUNGLE BUILD FROM PATCH 26\.22 \(\d ITEMS?\) IS IN BUILD PLANNER BELOW\.$/.test(inBuild) && (await oneLine('[data-build-said]')) === inBuild, `Enter fills the planner below, and BUILD says the same: "${inBuild}"`);

    console.log('1b. ASK FOR A BUILD (push 4), on the first screen, by keyboard');
    await page.evaluate(() => localStorage.removeItem('debaser.leaguebot.v1'));
    await page.goto(`${BASE}/leaguebot`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-find-build="first"] [data-fb-ask-box]').waitFor({ timeout: 120000 });
    const askAbove = await page.evaluate(() => {
      const box = document.querySelector('[data-find-build="first"] [data-fb-ask-box]');
      const find = document.querySelector('#lb-fb-first-find');
      return Boolean(box && find && box.compareDocumentPosition(find) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    const askField = page.locator('#lb-fb-first-question');
    const example = await askField.getAttribute('placeholder');
    check(askAbove && /^(tanky ap top|adc that beats assassins|easy jungler for a new player|mid with lots of poke|support that peels|cosy farming top laner)$/.test(example ?? ''), `ASK FOR A BUILD stands above the champion search, its grey example "${example}"`);
    if (SHOTS) {
      await page.locator('[data-find-build="first"]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'ask-box-1366.png') });
    }
    const askNow = () => page.evaluate(() => Date.now());
    const askWait = async () => {
      await page.waitForTimeout(60);
      await page.waitForFunction(() => !/READING THE QUESTION/.test(document.querySelector('[data-find-build="first"] [data-fb-ask-status]')?.textContent ?? '') && !document.querySelector('[data-find-build="first"] [data-fb-ask-answer][aria-busy="true"]'), null, { timeout: 30000 });
    };
    const ask = async (words) => {
      await askField.fill(words);
      await askField.focus();
      await page.keyboard.press('Enter');
      await askWait();
    };
    const firstAsk = await askNow();
    await ask('assassin mid that roams');
    const readAs = () => linesOf('[data-find-build="first"] [data-fb-read-as] button');
    const askRows = () => page.locator('[data-find-build="first"] [data-fb-ask-row]').evaluateAll((all) => all.map((r) => r.getAttribute('data-fb-ask-row')));
    check((await readAs()).join(' | ') === 'BURST × | ROAMS × | MID LANE ×' && (await page.locator('[data-find-build="first"] [data-fb-unplaced]').count()) === 0, `"assassin mid that roams" is READ AS ${(await readAs()).join(' | ')}, nothing left unplaced`);
    check((await askRows()).join(' ') === '103:MID 84:MID 7:MID 134:MID 1:MID' && (await oneLine('[data-find-build="first"] [data-fb-ask-row]')).startsWith('AHRI · MID FITS BURST · ROAMS'), `the builds carrying both tags first, then most played: ${(await askRows()).join(' ')}`);
    check((await oneLine('[data-find-build="first"] [data-fb-answered-by]')).startsWith('ANSWERED BY: THE QUICK MATCHER.'), 'it says who answered: THE QUICK MATCHER');
    check((await tabTo('[data-fb-read-tag="roams"]', 6)) > 0, 'Tab reaches [ ROAMS × ]');
    const listTop = await topOf('[data-find-build="first"] [data-fb-ask-list]');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(40);
    check((await page.locator('[data-find-build="first"] [data-fb-ask-list]').count()) === 1 && (await topOf('[data-find-build="first"] [data-fb-ask-list]')) === listTop, 'while the take-off is read, the list stays where it is (nothing jumps)');
    await askWait();
    check((await readAs()).join(' | ') === 'BURST × | MID LANE ×' && (await focused('#lb-fb-first-read-as')) && (await oneLine('[data-find-build="first"] [data-fb-answered-by]')).startsWith('ANSWERED BY: YOUR PICKS.'), 'Enter takes ROAMS off: READ AS BURST | MID LANE, the keyboard back on READ AS, answered by YOUR PICKS');
    check((await askRows()).join(' ') === '103:MID 84:MID 134:MID 7:MID 1:MID', `the list follows, most played first: ${(await askRows()).join(' ')}`);
    if (SHOTS) {
      await page.locator('[data-find-build="first"] [data-fb-ask-answer]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'ask-read-as-taken-off-1366.png') });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    check((await across()) <= 390, `at 390 wide, with an answer listed, nothing scrolls sideways (page ${await across()} wide)`);
    if (SHOTS) {
      // The window scrolls inside itself, so a whole-page picture stays at its top: bring the box into view first.
      await page.locator('[data-find-build="first"] [data-fb-ask-box]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'ask-390.png') });
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.locator('[data-find-build="first"] [data-fb-ask-row="84:MID"]').click();
    await page.locator('[data-find-build="first"] [data-fb-card="84"]').waitFor({ timeout: 30000 });
    check(true, 'a row opens that build on the card below (AKALI)');
    // Push 5: a question the matcher isn't sure of goes to the free rungs; the mock has no keys, so it is A QUICK GUESS.
    const note = await oneLine('[data-find-build="first"] [data-fb-ask-note]').catch(() => '');
    check(note.toUpperCase() === "QUESTIONS THE QUICK MATCHER CAN'T PLACE GO, AS WORDS ONLY, TO A FREE AI SERVICE (GROQ OR CLOUDFLARE).", `the box says where unplaced questions go: "${note}"`);
    await ask('tanky top for carries');
    const guessBy = await oneLine('[data-find-build="first"] [data-fb-answered-by]').catch(() => '');
    check(guessBy.startsWith('ANSWERED BY: A QUICK GUESS: THE CLEVER MATCHERS ARE RESTING.') && (await askRows()).length > 0, `a question it isn't sure of, with no free service to ask, still lists builds as A QUICK GUESS: "${guessBy}"`);
    if (SHOTS) {
      await page.locator('[data-find-build="first"] [data-fb-ask-answer]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'ask-quick-guess-1366.png') });
    }
    await ask('wobble florp');
    const nothing = await oneLine('[data-find-build="first"] [data-fb-ask-nothing]').catch(() => '');
    check(nothing.startsWith('NOTHING IN "WOBBLE FLORP" MATCHED A TAG, A LANE OR A CHAMPION.') && (await page.locator('[data-find-build="first"] [data-fb-ask-list]').count()) === 0, `a question it can't read says so in words: "${nothing}"`);
    if (SHOTS) {
      await page.locator('[data-find-build="first"] [data-fb-ask-box]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'ask-no-match-1366.png') });
    }
    // Three asked so far (taking ROAMS off is never counted): seventeen more reach twenty, the twenty-first meets the limit.
    for (let n = 0; n < 17; n += 1) await ask('tanky top');
    check((await page.locator('[data-find-build="first"] [data-fb-ask-limit]').count()) === 0 && (await askRows()).join(' ') === '86:TOP', 'twenty questions in the hour all answered');
    await ask('tanky top');
    const limitLine = await oneLine('[data-find-build="first"] [data-fb-ask-limit="hour"]').catch(() => '');
    const lifts = await page.evaluate((at) => [0, 60_000].map((late) => new Date(at + 3_600_000 + late).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })), firstAsk);
    check(lifts.some((time) => limitLine === `20 ASKS AN HOUR: AGAIN AT ${time}. PICKING A CHAMPION OR PRESSING A TAG STILL WORKS.`), `the twenty-first answers in words, with when it lifts on the visitor's clock: "${limitLine}"`);
    if (SHOTS) {
      await page.locator('[data-find-build="first"] [data-fb-ask-box]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'ask-limit-1366.png') });
    }
    check((await across()) <= 1366, 'no sideways scroll at 1366 with ASK open');

    console.log('6. width and console');
    check((await across()) <= 1366, 'no sideways scroll at 1366 on BUILD');
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(' / ')}` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${error.message.split('\n')[0]}`);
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
