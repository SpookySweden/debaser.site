/*
 * CARDBOT HISTORY, push 4 (SPEC-cardbot.md row 4: "A finished match appears in HISTORY by itself"), in a real browser
 * against a local dev server cut off from the live site (every data switch on mock, mock sign-in, the Supabase address
 * and key empty), with the folder picker answered by a folder in the browser's private file system (as the LIVE drives do).
 *
 *   node scripts/drive-cardbot-history.cjs [--pictures <dir>]
 *
 * Signed in as a mock account with one saved deck (deckstrings' test Hunter, picked to play next) and one older match
 * already kept, LIVE reads push 3's match log (scripts/drive-cardbot-match.cjs) to its end, 9 min 41 s after it began.
 * Asserts: LIVE says the match was kept, with the deck; the account's store holds it once with the deck, the result, the
 * order and the card list; CARDBOT opened again (the whole log read again) keeps nothing new and says ALREADY IN HISTORY;
 * HISTORY lists both matches newest first with every column; [ OPEN ] shows the cards by turn (START, then each turn) and
 * [ CLOSE ] hides them; HISTORY has no picture of anyone's; signed out, HISTORY says to sign in; no console errors.
 * Pictures: 1 LIVE with the kept line, 2 HISTORY, 3 a match opened, 4 signed out.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { open, goto, capture, close, sleep } = require('./browser.cjs');
const { midMatch, theEnd, HUNTER } = require('./drive-cardbot-match.cjs');

const PORT = 3216;
// localhost, as every drive with its own `next dev` uses: the dev server keeps its page scripts from other origins
// (127.0.0.1 among them), and the page then never comes alive.
const ORIGIN = `http://localhost:${PORT}`;
const args = process.argv.slice(2);
const PICTURES = args.includes('--pictures') ? args[args.indexOf('--pictures') + 1] : null;
const ME = { id: 'cardbot-history-reader', name: 'CARDBOT READER' };
const DECK_ID = 'mock-history-hunter';

const bytes = (lines) => Buffer.from(lines.join('\r\n') + '\r\n', 'latin1');
// The match's last lines, 9 min 41 s after its first (push 3's log writes every line at 12:00:00).
const ending = () => theEnd().map((l) => l.replace(/^D 12:00:00\.0000000 /, 'D 12:09:41.0000000 '));

/** Runs in the page before anything else: signed in as ME (unless signed out), the deck saved and picked, an older match kept. */
function seed({ me, deckId, hunter, signedOut }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('picked', { create: true });
  if (window.localStorage.getItem('drive.seeded') === '1') {
    if (signedOut) {
      const auth = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
      window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...auth, sessionUserId: null }));
    }
    return;
  }
  window.localStorage.setItem('drive.seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
  const user = { id: me.id, email: `${me.id}@debaser.site`, displayName: me.name, createdAt: at(5000), salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: me.id, bannedIds: [] }));
  // PRIVACY's first look already answered (it would sit over the tabs): the mock profile store, as the profile keeps it.
  const profile = { displayName: me.name, privacySeen: true, updatedAt: at(5000) };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: profile } }));
  const deck = { id: deckId, game: 'hearthstone', name: 'Test Hunter', code: hunter, heroClass: 'HUNTER', format: 'WILD', addedAt: at(600), changedAt: at(600) };
  window.localStorage.setItem(`debaser.cardbot.mock-decks.${me.id}`, JSON.stringify({ decks: [deck] }));
  window.localStorage.setItem('debaser.cardbot.playing.v1', JSON.stringify({ code: hunter, name: 'Test Hunter', id: deckId }));
  const older = {
    id: 'mock-match-older', matchKey: 'Hearthstone_older/09:00:00.0', startedAt: at(26 * 60), lengthSeconds: 412, myClass: 'HUNTER', opponentClass: 'MAGE',
    playOrder: 'coin', result: 'loss', gameType: 'GT_RANKED', formatType: 'FT_WILD', turns: 8, deckId: null,
    cardLog: [{ side: 'opponent', card: 'CS2_029', turn: 4, how: 'played', created: false, by: null, triggered: null }],
  };
  window.localStorage.setItem(`debaser.cardbot.mock-matches.${me.id}`, JSON.stringify([older]));
}

async function up() {
  try {
    const r = await fetch(`${ORIGIN}/cardbot`, { signal: AbortSignal.timeout(5000) });
    return r.status < 500;
  } catch {
    return false;
  }
}

const write = (page, parts, name, data, append = false) =>
  page.evaluate(
    async ([where, file, b64, more]) => {
      let dir = await navigator.storage.getDirectory();
      for (const part of where) dir = await dir.getDirectoryHandle(part, { create: true });
      const handle = await dir.getFileHandle(file, { create: true });
      const size = more ? (await handle.getFile()).size : 0;
      const writing = await handle.createWritable({ keepExistingData: more });
      if (more) await writing.seek(size);
      const text = atob(b64);
      const out = new Uint8Array(text.length);
      for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
      await writing.write(out);
      await writing.close();
    },
    [parts, name, Buffer.from(data).toString('base64'), append],
  );

const two = (n) => String(n).padStart(2, '0');
const launchName = (d) => `Hearthstone_${d.getFullYear()}_${two(d.getMonth() + 1)}_${two(d.getDate())}_${two(d.getHours())}_${two(d.getMinutes())}_${two(d.getSeconds())}`;
const stored = (page) => page.evaluate((id) => JSON.parse(window.localStorage.getItem(`debaser.cardbot.mock-matches.${id}`) ?? '[]'), ME.id);
const text = (page, selector) => page.locator(selector).first().evaluate((n) => n.textContent.replace(/\s+/g, ' ').trim());

/** Presses a CARDBOT tab until `selector` shows: a tab is drawn before the page's scripts are live, and a press then does nothing. */
async function tabUntil(page, tab, selector, timeout = 240000) {
  const until = Date.now() + timeout;
  for (;;) {
    await page.locator(`[data-cardbot-tab="${tab}"]`).click();
    if (await page.waitForSelector(selector, { timeout: 5000 }).then(() => true, () => false)) return;
    if (Date.now() > until) throw new Error(`${tab}: ${selector} not seen in ${timeout} ms`);
  }
}

async function waitFor(page, what, selector, timeout = 60000) {
  try {
    await page.waitForSelector(selector, { timeout });
  } catch {
    throw new Error(`${what}: ${selector} not seen in ${timeout} ms`);
  }
}

async function drive({ page, log }) {
  const shoot = async (name) => {
    if (PICTURES !== null) await capture(page, { out: path.join(PICTURES, name) });
  };
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="live"]', timeout: 240000 });
  // A second visit, as the LIVE drive does: the first one compiles the page (the dev server may reload it once), and a
  // press before it is live is lost.
  await goto(page, `${ORIGIN}/cardbot`, { settle: 3000, waitFor: '[data-cardbot-tab="live"]', timeout: 120000 });
  for (let attempt = 1; ; attempt += 1) {
    try {
      await page.evaluate(async () => {
        const root = await navigator.storage.getDirectory();
        for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
      });
      break;
    } catch (error) {
      if (attempt >= 3 || !/context was destroyed|navigation/i.test(error.message)) throw error;
      await page.waitForLoadState('load');
      await sleep(3000);
    }
  }
  // The tab is drawn before the page's scripts are live (a press then does nothing; a loaded machine compiles slowly):
  // press it again every few seconds until LIVE answers, for up to 4 minutes.
  try {
    await tabUntil(page, 'live', '[data-cardbot-key="CONNECT LOGS FOLDER"]');
  } catch {
    const seen = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 1500));
    if (PICTURES !== null) await capture(page, { out: path.join(PICTURES, '0-no-connect-key.png') });
    const errors = [...log.errors, ...log.console.filter((m) => m.type === 'error').map((m) => m.text)].slice(0, 5);
    throw new Error(`no CONNECT LOGS FOLDER key; console errors: ${JSON.stringify(errors)}; the page read: ${seen.slice(0, 300)}`);
  }
  await page.locator('[data-cardbot-key="CONNECT LOGS FOLDER"]').click();

  // The match, written as the game writes it, then its end.
  const folder = launchName(new Date(Date.now() - 15 * 60 * 1000));
  await write(page, ['picked', folder], 'Power.log', bytes(midMatch()));
  await waitFor(page, 'in a match', '[data-cardbot-match="playing"]');
  assert.equal(await page.locator('[data-cardbot-kept]').count(), 0, 'nothing kept while the match is on');
  await write(page, ['picked', folder], 'Power.log', bytes(ending()), true);
  await waitFor(page, 'kept', '[data-cardbot-kept]');
  const keptLine = await text(page, '[data-cardbot-kept]');
  assert.equal(await page.locator('[data-cardbot-kept]').getAttribute('data-cardbot-kept'), 'saved', keptLine);
  assert.equal(keptLine, 'KEPT IN HISTORY WITH TEST HUNTER.');
  console.log(`ok   LIVE: ${keptLine}`);
  await page.waitForFunction(() => [...document.querySelectorAll('[data-cardbot-match] img')].every((i) => i.complete), null, { timeout: 30000 }).catch(() => undefined);
  await shoot('1-live-kept.png');

  let kept = await stored(page);
  assert.equal(kept.length, 2, 'the new match and the older one');
  const mine = kept.find((m) => m.matchKey.startsWith(folder));
  assert.ok(mine, `kept under its log folder: ${kept.map((m) => m.matchKey).join(', ')}`);
  assert.equal(mine.matchKey, `${folder}/12:00:00.0000000`);
  assert.equal(mine.deckId, DECK_ID);
  assert.equal(mine.result, 'win', 'they conceded: your win');
  assert.equal(mine.playOrder, 'first');
  assert.equal(mine.lengthSeconds, 581);
  assert.equal(mine.myClass, 'HUNTER');
  // The mock card data (fixtures/cards-sample.json, the test decks' cards) has no Priest hero: the live site's full data names it.
  assert.equal(mine.opponentClass, null);
  assert.equal(mine.gameType, 'GT_RANKED');
  assert.equal(mine.formatType, 'FT_WILD');
  const yours = mine.cardLog.filter((e) => e.side === 'you');
  const theirs = mine.cardLog.filter((e) => e.side === 'opponent');
  assert.ok(yours.some((e) => e.how === 'drawn' && e.turn === 0) && yours.some((e) => e.how === 'played'), 'your opening hand, your plays');
  assert.ok(theirs.length >= 10, `${theirs.length} of theirs`);
  console.log(`ok   kept once: ${mine.matchKey}, ${mine.result}, ${mine.playOrder}, ${mine.lengthSeconds} s, ${yours.length} of yours and ${theirs.length} of theirs, deck ${mine.deckId}`);

  // CARDBOT opened again: the reader reads the whole log again and names the match again; nothing new is kept.
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="live"]', timeout: 120000 });
  await tabUntil(page, 'live', '[data-cardbot-key], [data-cardbot-kept]');
  await waitFor(page, 'the match read again', '[data-cardbot-kept]');
  const again = await text(page, '[data-cardbot-kept]');
  assert.equal(again, 'ALREADY IN HISTORY.');
  kept = await stored(page);
  assert.equal(kept.length, 2, 'still two');
  console.log(`ok   read again: ${again} (${kept.length} kept)`);

  // HISTORY.
  await page.locator('[data-cardbot-tab="history"]').click();
  await waitFor(page, 'HISTORY listed', '[data-cardbot-history="list"]');
  const rows = await page.locator('[data-cardbot-history-row]').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent.replace(/\s+/g, ' ').trim())));
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].slice(1), ['TEST HUNTER', 'HUNTER VS UNKNOWN CLASS', 'WENT FIRST', 'WIN', '5', '9:41', '[ OPEN ]']);
  assert.deepEqual(rows[1].slice(1), ['NO SAVED DECK', 'HUNTER VS MAGE', 'HAD THE COIN', 'LOSS', '8', '6:52', '[ OPEN ]']);
  assert.match(await text(page, '[data-cardbot-history-rows] caption'), /^YOUR LAST 2 MATCHES, NEWEST FIRST · 1 WIN$/);
  console.log(`ok   HISTORY: ${rows.map((r) => r.slice(0, 7).join(' | ')).join(' // ')}`);
  await shoot('2-history.png');

  await page.locator('[data-cardbot-history-row]').first().locator('[data-cardbot-history-open]').click();
  await waitFor(page, 'opened', '[data-cardbot-history-log]');
  const turns = await page.locator('[data-cardbot-history-turn]').evaluateAll((ds) => ds.map((d) => d.getAttribute('data-cardbot-history-turn')));
  assert.equal(turns[0], '0', 'START first');
  assert.ok(turns.length >= 5, `${turns.length} turn groups`);
  const lines = await page.locator('[data-cardbot-history-line]').evaluateAll((ls) => ls.map((l) => l.textContent.trim()));
  assert.equal(lines.length, mine.cardLog.length, 'every kept card shown');
  assert.ok(lines.some((l) => /^START YOU DREW /.test(l)), 'your opening hand');
  assert.ok(lines.some((l) => / THEY PUT UP A SECRET: /.test(l)), 'their secret');
  const byId = lines.filter((l) => /\b[A-Z0-9]{2,6}_[A-Z0-9_]+\b/.test(l));
  console.log(`ok   opened: ${lines.length} lines in ${turns.length} turn groups; first "${lines[0]}"; ${byId.length} shown by id (not in the mock card data)`);
  await page.locator('[data-cardbot-history-log]').scrollIntoViewIfNeeded();
  await shoot('3-history-opened.png');
  assert.equal(await page.locator('[data-cardbot-history] img, [data-cardbot-history] canvas').count(), 0, 'no picture in HISTORY');
  await page.locator('[data-cardbot-history-row]').first().locator('[data-cardbot-history-open]').click();
  await page.waitForSelector('[data-cardbot-history-log]', { state: 'detached', timeout: 10000 });
  console.log('ok   [ CLOSE ] hides it; no picture in HISTORY');

  const errors = [...log.errors, ...log.console.filter((m) => m.type === 'error').map((m) => m.text)];
  assert.deepEqual(errors, [], 'no console errors');
  console.log('ok   no console errors');
}

async function signedOut({ page }) {
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="history"]', timeout: 120000 });
  await tabUntil(page, 'history', '[data-cardbot-history="signed-out"]');
  console.log(`ok   signed out: ${await text(page, '[data-cardbot-history="signed-out"] p')}`);
  if (PICTURES !== null) await capture(page, { out: path.join(PICTURES, '4-history-signed-out.png') });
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
    await session.context.addInitScript(seed, { me: ME, deckId: DECK_ID, hunter: HUNTER, signedOut: false });
    await drive(session);
    await close(session);
    session = await open({ size: [1366, 900] });
    await session.context.addInitScript(seed, { me: ME, deckId: DECK_ID, hunter: HUNTER, signedOut: true });
    // First visit seeds, the second signs out.
    await goto(session.page, `${ORIGIN}/cardbot`, { settle: 500, waitFor: '[data-cardbot-tab="history"]', timeout: 120000 });
    await signedOut(session);
    console.log('drive-cardbot-history: passed');
  } catch (error) {
    console.log(`FAIL ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (session !== null) await close(session);
    server.kill();
  }
})();
