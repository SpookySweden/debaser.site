/*
 * CARDBOT STATS, push 5 (SPEC-cardbot.md row 5), in a real browser against a local dev server cut off from the live site
 * (every data switch on mock, mock sign-in, the Supabase address and key empty).
 *
 *   node scripts/drive-cardbot-stats.cjs [--pictures <dir>]
 *
 * Signed in as a mock account whose kept matches are counted by hand below (60 with one deck, 12 with another, 3 with none,
 * 2 in Arena). Asserts: each deck's row, all decks first; [ SHOW ] turns the tables below to that deck: each class, first
 * against the coin, best and worst cards by name; a deck under 50 games says NEEDS 50 GAMES, HAS 12; pressing ARENA on
 * counts its games and pressing every mode off says so; HISTORY's opened match says YOU DREW under START; nothing scrolls
 * sideways at 390 wide; signed out, STATS says to sign in; no console errors.
 * Pictures: 1 all decks, 2 a deck and its cards, 3 a deck under 50 games, 4 a match opened in HISTORY.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { open, goto, capture, close, sleep } = require('./browser.cjs');
const { HUNTER } = require('./drive-cardbot-match.cjs');

const PORT = 3217;
// localhost, not 127.0.0.1: `next dev` keeps its page scripts from other origins, and the page never comes alive.
const ORIGIN = `http://localhost:${PORT}`;
const args = process.argv.slice(2);
const PICTURES = args.includes('--pictures') ? args[args.indexOf('--pictures') + 1] : null;
const ME = { id: 'cardbot-stats-reader', name: 'CARDBOT READER' };

/*
 * COUNTED BY HAND. Test Hunter, games 0 (newest) to 59:
 *   won when the game's last digit is 0 1 2 5 6 7: 36 won, 24 lost -> 60%; the newest 20: 12 of 20 -> 60%
 *   against MAGE, PRIEST, ROGUE in turn (20 each): each 12 won of 20 -> 60%
 *   going first in the even games: 18 of 30 -> 60%; with the coin 18 of 30 -> 60%
 *   Animal Companion in every won game and the games ending in 4: 42 games, 36 won -> 86%; the other 18, none won -> 0%: +86
 *   Kill Command in the games ending in 2 3 4 7 8 9: 36 games, 12 won (2s and 7s) -> 33%; the other 24 all won -> 100%: -67
 *   Arcane Shot in every game: never without it, so it can't be compared
 * Other Deck: 12 games, 3 won -> 25%. No deck: 3 games, 1 won -> 33%. Arena: 2 games, no deck, both lost (not counted at first).
 * All counted: 75 games, 40 won, 35 lost -> 53%.
 */
const CARD = (card, turn = 3, how = 'drawn') => ({ side: 'you', card, turn, how, created: false, by: null, triggered: null });
const HUNTER_DECK = 'mock-stats-hunter';
const OTHER_DECK = 'mock-stats-other';

function matches() {
  const at = (n) => new Date(Date.now() - (n + 1) * 3600000).toISOString();
  const row = (n, over) => ({
    id: `mock-match-${n}`, matchKey: `Hearthstone_stats/${n}`, startedAt: at(n), lengthSeconds: 400, myClass: 'HUNTER', opponentClass: 'MAGE', playOrder: 'first',
    result: 'loss', gameType: 'GT_RANKED', formatType: 'FT_WILD', turns: 8, deckId: null, cardLog: [], ...over,
  });
  const hunter = Array.from({ length: 60 }, (_, n) => {
    const d = n % 5;
    const won = d < 3;
    return row(n, {
      deckId: HUNTER_DECK,
      result: won ? 'win' : d === 3 ? 'loss' : 'conceded',
      opponentClass: ['MAGE', 'PRIEST', 'ROGUE'][n % 3],
      playOrder: n % 2 ? 'coin' : 'first',
      cardLog: [CARD('DS1_185', 0), ...(won || n % 10 === 4 ? [CARD('NEW1_031'), CARD('NEW1_031', 3, 'played')] : []), ...(d >= 2 ? [CARD('EX1_539', 5, 'played')] : [])],
    });
  });
  const other = Array.from({ length: 12 }, (_, i) => row(60 + i, { deckId: OTHER_DECK, result: i < 3 ? 'win' : 'loss' }));
  const none = [row(72, { result: 'win' }), row(73, {}), row(74, { gameType: 'GT_CASUAL' })];
  const arena = [row(75, { gameType: 'GT_ARENA' }), row(76, { gameType: 'GT_ARENA' })];
  return [...hunter, ...other, ...none, ...arena];
}

/** Runs in the page before anything else: signed in as ME (unless signed out), two decks and the matches kept. */
function seed({ me, hunter, kept, hunterDeck, otherDeck, signedOut }) {
  if (!/^localhost$/.test(window.location.hostname)) return;
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  const at = new Date(Date.now() - 5000 * 60000).toISOString();
  const user = { id: me.id, email: `${me.id}@debaser.site`, displayName: me.name, createdAt: at, salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: signedOut ? null : me.id, bannedIds: [] }));
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: { displayName: me.name, privacySeen: true, updatedAt: at } } }));
  const deck = (id, name) => ({ id, game: 'hearthstone', name, code: hunter, heroClass: 'HUNTER', format: 'WILD', addedAt: at, changedAt: at });
  window.localStorage.setItem(`debaser.cardbot.mock-decks.${me.id}`, JSON.stringify({ decks: [deck(hunterDeck, 'Test Hunter'), deck(otherDeck, 'Other Deck')] }));
  window.localStorage.setItem(`debaser.cardbot.mock-matches.${me.id}`, JSON.stringify(kept));
}
const seeding = (signedOut) => ({ me: ME, hunter: HUNTER, kept: matches(), hunterDeck: HUNTER_DECK, otherDeck: OTHER_DECK, signedOut });

async function up() {
  try {
    return (await fetch(`${ORIGIN}/cardbot`, { signal: AbortSignal.timeout(5000) })).status < 500;
  } catch {
    return false;
  }
}

/** Presses a CARDBOT tab until `selector` shows: a tab is drawn before the page's scripts are live, and a press then does nothing. */
async function tabUntil(page, tab, selector, timeout = 240000) {
  const until = Date.now() + timeout;
  for (;;) {
    await page.locator(`[data-cardbot-tab="${tab}"]`).click();
    if (await page.waitForSelector(selector, { timeout: 5000 }).then(() => true, () => false)) return;
    if (Date.now() > until) throw new Error(`${tab}: ${selector} not seen in ${timeout} ms`);
  }
}

const cells = (page, selector) => page.locator(selector).evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('th, td')].map((c) => c.textContent.replace(/\s+/g, ' ').trim())));
const section = (page, name) => cells(page, `[data-cardbot-stats-section="${name}"] tbody tr`);
const text = (page, selector) => page.locator(selector).first().evaluate((n) => n.textContent.replace(/\s+/g, ' ').trim());

async function drive({ page, log }) {
  const shoot = async (name) => {
    if (PICTURES !== null) await capture(page, { out: path.join(PICTURES, name) });
  };
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="stats"]', timeout: 240000 });
  await goto(page, `${ORIGIN}/cardbot`, { settle: 3000, waitFor: '[data-cardbot-tab="stats"]', timeout: 120000 });
  await tabUntil(page, 'stats', '[data-cardbot-stats="list"]');

  assert.deepEqual(await cells(page, '[data-cardbot-stats-deck]'), [
    ['ALL DECKS', '75', '40', '35', '53%', '60% OF 20 GAMES', '[ SHOWN ]'],
    ['TEST HUNTER', '60', '36', '24', '60%', '60% OF 20 GAMES', '[ SHOW ]'],
    ['OTHER DECK', '12', '3', '9', '25%', '25% OF 12 GAMES', '[ SHOW ]'],
    ['NO SAVED DECK', '3', '1', '2', '33%', '33% OF 3 GAMES', '[ SHOW ]'],
  ]);
  assert.match(await text(page, '[data-cardbot-stats-cards-say="pick"]'), /^PRESS \[ SHOW \]/);
  console.log('ok   all decks: every row as counted by hand');
  await shoot('1-all-decks.png');

  await page.locator(`[data-cardbot-stats-show="${HUNTER_DECK}"]`).click();
  await page.waitForSelector('[data-cardbot-stats-cards="2"]', { timeout: 60000 });
  assert.deepEqual(await section(page, 'classes'), [['MAGE', '20', '12', '8', '60%'], ['PRIEST', '20', '12', '8', '60%'], ['ROGUE', '20', '12', '8', '60%']]);
  assert.deepEqual(await section(page, 'order'), [['GOING FIRST', '30', '18', '12', '60%'], ['WITH THE COIN', '30', '18', '12', '60%']]);
  assert.deepEqual(await section(page, 'cards'), [
    ['Animal Companion', '86% OF 42 GAMES', '0% OF 18 GAMES', '+86'],
    ['Kill Command', '33% OF 36 GAMES', '100% OF 24 GAMES', '-67'],
  ]);
  assert.match(await text(page, '[data-cardbot-stats-few]'), /: Arcane Shot$/);
  console.log('ok   Test Hunter: each class, first and coin, best and worst cards as counted by hand');
  await page.locator('[data-cardbot-stats-section="cards"]').scrollIntoViewIfNeeded();
  await shoot('2-a-deck.png');

  await page.locator(`[data-cardbot-stats-show="${OTHER_DECK}"]`).click();
  await page.waitForSelector('[data-cardbot-stats-cards-say="floor"]', { timeout: 10000 });
  assert.equal(await text(page, '[data-cardbot-stats-cards-say="floor"]'), 'NEEDS 50 GAMES, HAS 12.');
  console.log('ok   Other Deck: NEEDS 50 GAMES, HAS 12.');
  await shoot('3-under-fifty.png');

  const mode = (name) => page.locator(`[data-cardbot-stats-mode="${name}"]`);
  assert.deepEqual(await page.locator('[data-cardbot-stats-mode]').evaluateAll((bs) => bs.map((b) => `${b.textContent.replace(/\s+/g, ' ').trim()} ${b.getAttribute('aria-pressed')}`)), [
    '[ RANKED 74 ] true', '[ CASUAL 1 ] true', '[ ARENA 2 ] false',
  ]);
  await mode('ARENA').click();
  assert.deepEqual((await cells(page, '[data-cardbot-stats-deck="all"]'))[0].slice(1, 5), ['77', '40', '37', '52%']);
  for (const name of ['ARENA', 'RANKED', 'CASUAL']) await mode(name).click();
  await page.waitForSelector('[data-cardbot-stats="none-counted"]', { timeout: 10000 });
  console.log('ok   ARENA pressed on counts its 2 games; every mode off says so');
  await mode('RANKED').click();

  await page.setViewportSize({ width: 390, height: 800 });
  await sleep(500);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 0, `390 wide scrolls sideways by ${wide}px`);
  await page.setViewportSize({ width: 1366, height: 900 });
  console.log('ok   nothing scrolls sideways at 390 wide');

  await page.locator('[data-cardbot-tab="history"]').click();
  await page.waitForSelector('[data-cardbot-history="list"]', { timeout: 60000 });
  await page.locator('[data-cardbot-history-open]').first().click();
  await page.waitForSelector('[data-cardbot-history-log]', { timeout: 60000 });
  await page.waitForFunction(() => /Arcane Shot/.test(document.querySelector('[data-cardbot-history-log]')?.textContent ?? ''), null, { timeout: 30000 });
  const lines = await page.locator('[data-cardbot-history-line]').allTextContents();
  assert.deepEqual(lines, ['YOU DREW Arcane Shot', 'YOU DREW Animal Companion', 'YOU PLAYED Animal Companion']);
  console.log(`ok   HISTORY opened: ${lines.join(' / ')}`);
  await page.locator('[data-cardbot-history-log]').scrollIntoViewIfNeeded();
  await shoot('4-history-opened.png');

  const errors = [...log.errors, ...log.console.filter((m) => m.type === 'error').map((m) => m.text)];
  assert.deepEqual(errors, [], 'no console errors');
  console.log('ok   no console errors');
}

if (require.main === module) (async () => {
  const switches = 'AQUARIUM BEATBOX BOOKS CARDBOT COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const server = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
  let session = null;
  try {
    for (let i = 0; i < 180 && !(await up()); i += 1) await sleep(1000);
    if (!(await up())) throw new Error(`nothing serving ${ORIGIN}`);
    session = await open({ size: [1366, 900] });
    await session.context.addInitScript(seed, seeding(false));
    await drive(session);
    await close(session);
    session = await open({ size: [1366, 900] });
    await session.context.addInitScript(seed, seeding(true));
    await goto(session.page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="stats"]', timeout: 120000 });
    await tabUntil(session.page, 'stats', '[data-cardbot-stats="signed-out"]');
    console.log(`ok   signed out: ${await text(session.page, '[data-cardbot-stats="signed-out"] p')}`);
    console.log('drive-cardbot-stats: passed');
  } catch (error) {
    console.log(`FAIL ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (session !== null) await close(session);
    server.kill();
  }
})();

module.exports = { seed, seeding, tabUntil, text };
