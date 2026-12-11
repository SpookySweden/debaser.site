/*
 * CARDBOT's HISTORY (SPEC-cardbot.md, push 4), offline: a finished match -> the row kept -> HISTORY. Nothing here asks the
 * network or a database (the Supabase door is a fake client).
 *   npx tsc app/lib/cardbot/hearthstone/events.ts app/lib/cardbot/hearthstone/match-record.ts app/lib/cardbot/live/keeper.ts app/lib/cardbot/live/reader.ts app/lib/cardbot/live/match-words.ts app/lib/cardbot/hearthstone/card-facts.ts app/lib/cardbot/mock-cardbot-repository.ts app/lib/cardbot/supabase-cardbot-repository.ts app/components/CardBotHistory.tsx --rootDir app --outDir Temp/cardbot-history-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --lib es2020,dom --strict
 *   node Temp/check-cardbot-history.cjs
 *
 * - the row from a real log (hslog's 176014, a ranked Standard game player 1 conceded on turn 12), each field hand-checked
 *   against the unzipped log's own lines: the key (log folder + the first line's clock), the start (the folder's date with
 *   that clock), the length, coin, conceded, mode and format, the turns, and the card list in the log's order (your
 *   opening hand at the start, your draws and plays, the opponent's reveal on turn 1)
 * - the mulligan on a real log (hslog's mulligans-10357, game 1): the two cards sent back aren't drawn, their replacements are
 * - not kept: a log cut before the end, a log with no clock, a mode with no deck, no result; past midnight
 * - the deck picked in DECKS is named only when the match fits it (class, and every starting card of yours in the list)
 * - the mock door: kept once (the same match again answers "already"), a re-read log keeps nothing new, private to its
 *   account, a deck that isn't yours refused, a put-away deck keeps its name, the newest MATCHES_KEPT kept and
 *   MATCHES_LISTED listed
 * - the database door: off (as shipped) it asks no database; on, its insert never sends an owner, the same match again is
 *   "already" (23505), a guest keeps nothing, lists name their columns and have a limit
 * - the keeper: signed out and switched off each say so without saving; kept, then already; a deck no longer yours is
 *   dropped and the match kept; the page's held list keeps one entry per match and the newest 20
 * - the reader names each finished match once, with its log folder, and names the next one when it ends
 * - HISTORY renders: the columns, the result words, no picture of anyone's; an opened match by turn; signed out
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'cardbot-history-out');
const LIB = path.join(OUT, 'lib', 'cardbot');
function stub(rel, exports) {
  const resolved = require.resolve(path.join(OUT, rel));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
}
let account = null;
stub('components/AuthProvider.js', { default: ({ children }) => children, useAuth: () => ({ user: account, status: account ? 'signed-in' : 'anonymous' }) });

const { MatchTracker, matchesIn } = require(path.join(LIB, 'hearthstone', 'events.js'));
const { matchRecord, matchStart, matchLength, deckFits } = require(path.join(LIB, 'hearthstone', 'match-record.js'));
const { MatchKeeper, TRIES, AGAIN_MS, keepFinished, heldFinished, finishedKey, deckFor, FINISHED_HELD } = require(path.join(LIB, 'live', 'keeper.js'));
const { startReader } = require(path.join(LIB, 'live', 'reader.js'));
const { logWords, historyCells, lengthWords } = require(path.join(LIB, 'live', 'match-words.js'));
const { createMockCardbotRepository } = require(path.join(LIB, 'mock-cardbot-repository.js'));
const { createSupabaseCardbotRepository, SUPABASE_MATCHES_ON } = require(path.join(LIB, 'supabase-cardbot-repository.js'));
const { MATCHES_KEPT, MATCHES_LISTED } = require(path.join(LIB, 'deck-shape.js'));
const { encode } = require(path.join(LIB, 'vendor', 'deckstrings', 'index.js'));
const { HistoryTable, MatchLog, default: CardBotHistory } = require(path.join(OUT, 'components', 'CardBotHistory.js'));

const FIXTURES = path.join(__dirname, '..', 'app', 'lib', 'cardbot', 'fixtures');
const readFixture = (name) => zlib.gunzipSync(fs.readFileSync(path.join(FIXTURES, name))).toString('latin1');

let passed = 0;
const tests = [];
const test = (name, run) => tests.push([name, run]);

const FOLDER = 'Hearthstone_2026_12_06_15_00_00';
function viewOf(text) {
  const t = new MatchTracker();
  for (const l of text.split(/\r?\n/)) t.line(l);
  t.finish();
  return t.view();
}
const LOG_176014 = readFixture('176014_opponent_sideboard.power.log.gz');
const V176 = viewOf(LOG_176014);
// Hero classes come from the card facts on the page; here a stand-in for the two heroes of this log.
const CLASS_OF = (hero) => ({ HERO_09r: 'PRIEST', HERO_11e: 'DEATHKNIGHT' })[hero] ?? null;
const R176 = matchRecord(V176, FOLDER, CLASS_OF);

/* ---------------------------------------------------------------- the row from a real log */

test('176014: the kept row, every field hand-checked against the log', () => {
  // HAND-CHECKED (CARDBOT builder session local_4b3917e3, 2026-12-06, the unzipped log's own line numbers):
  //   line 1      D 15:03:14.6646150 ... CREATE_GAME                      -> key and start clock
  //   line 9324   D 15:11:12.8340680 ... GameEntity tag=STATE value=COMPLETE -> the last line: 478 s
  //   line 386    TAG_CHANGE Entity=3 tag=FIRST_PLAYER value=1             -> player 2 first: you (player 1) had the coin
  //   lines 503-4 GameType=GT_RANKED, FormatType=FT_STANDARD
  //   lines 9315-6 AndrewIsLive#1973 (player 1, you) PLAYSTATE CONCEDED, then LOST -> conceded
  assert.ok(R176, 'a finished ranked game is kept');
  assert.equal(R176.matchKey, `${FOLDER}/15:03:14.6646150`);
  assert.equal(R176.startedAt, new Date(2026, 11, 6, 15, 3, 14, 665).toISOString(), 'the folder date with the clock, this computer\'s time');
  assert.equal(R176.lengthSeconds, 478);
  assert.equal(R176.playOrder, 'coin');
  assert.equal(R176.result, 'conceded');
  assert.equal(R176.gameType, 'GT_RANKED');
  assert.equal(R176.formatType, 'FT_STANDARD');
  assert.equal(R176.turns, 12);
  assert.equal(R176.myClass, 'PRIEST');
  assert.equal(R176.opponentClass, 'DEATHKNIGHT');
});

test('176014: the card list in the log\'s order: your opening hand at the start, your draws and plays, their reveal', () => {
  // HAND-CHECKED: lines 390, 411, 435, 457 show your four opening cards (entities 14, 21, 24, 15; no mulligan: no card of
  // player 1 goes back to the deck before STEP MAIN_READY at line 601); line 571 shows REV_018 from their deck (Prince
  // Renathal shows itself at the start); line 686 your turn-1 draw CORE_CS3_014; line 730 you play TSC_827.
  const first = R176.cardLog.slice(0, 7).map((e) => [e.side, e.card, e.how, e.turn]);
  assert.deepEqual(first, [
    ['you', 'TSC_823', 'drawn', 0],
    ['you', 'TSC_052', 'drawn', 0],
    ['you', 'TSC_827', 'drawn', 0],
    ['you', 'REV_290', 'drawn', 0],
    ['opponent', 'REV_018', 'revealed', 1],
    ['you', 'CORE_CS3_014', 'drawn', 1],
    ['you', 'TSC_827', 'played', 1],
  ]);
  for (const e of R176.cardLog) assert.deepEqual(Object.keys(e).sort(), ['by', 'card', 'created', 'how', 'side', 'triggered', 'turn'], 'no reader-only field is kept');
  assert.equal(R176.cardLog.filter((e) => e.side === 'opponent').length, V176.opponent.seen.length + V176.opponent.summoned.length, 'every card of theirs seen is kept');
  assert.ok(Buffer.byteLength(JSON.stringify(R176.cardLog)) < 256 * 1024, 'under the table\'s 256 KB card_log limit');
});

test('mulligans-10357 game 1: the cards sent back are not drawn; their replacements are', () => {
  // HAND-CHECKED: you are player 2. Line 1166 shows GVG_014 (entity 46) dealt from the deck, line 1176 hides Wailing
  // Soul (FP1_016, entity 55) back into the deck, line 1179 shows CS2_003 (entity 64), line 1187 hides Gelbin Mekkatorque
  // (EX1_112, entity 54); STEP MAIN_READY comes at line 1274.
  const [game1] = matchesIn(readFixture('mulligans-10357.log.gz'));
  const mine = game1.you.mine.map((m) => [m.card, m.how, m.turn]);
  assert.ok(!mine.some(([c]) => c === 'FP1_016' || c === 'EX1_112'), `sent back: ${JSON.stringify(mine)}`);
  assert.ok(mine.some(([c, how, turn]) => c === 'GVG_014' && how === 'drawn' && turn === 0));
  assert.ok(mine.some(([c, how, turn]) => c === 'CS2_003' && how === 'drawn' && turn === 0));
});

test('not kept: a log cut before the end, no clock, a mode with no deck, no result; past midnight', () => {
  // 23576's log stops on turn 3, before anyone wins (its answer file: over false).
  assert.equal(matchRecord(viewOf(readFixture('23576_debugprintgame.power.log.gz')), FOLDER), null);
  // double_secret.log has no `D hh:mm:ss` clock on its lines.
  assert.equal(matchRecord(viewOf(readFixture('double_secret.log.gz')), FOLDER), null);
  assert.equal(matchRecord({ ...V176, tracked: false }, FOLDER), null, 'Battlegrounds, Mercenaries: not tracked, not kept');
  assert.equal(matchRecord({ ...V176, result: null }, FOLDER), null);
  assert.equal(matchRecord({ ...V176, over: false }, FOLDER), null);
  assert.equal(matchRecord(V176, 'Logs'), null, 'a folder that isn\'t a launch folder gives no date');
  assert.equal(matchRecord({ ...V176, conceded: false }, FOLDER).result, 'loss');
  assert.equal(matchRecord({ ...V176, conceded: false, result: 'WON' }, FOLDER).result, 'win');
  assert.equal(matchRecord({ ...V176, conceded: false, result: 'TIED' }, FOLDER).result, 'draw');
  assert.equal(matchStart('Hearthstone_2026_12_06_23_50_00', '00:10:00.5'), new Date(2026, 11, 7, 0, 10, 0, 500).toISOString());
  assert.equal(matchLength('23:59:50.0', '00:00:10.0'), 20);
  // A game left open past a midnight: later on the clock than the launch, but on the next day.
  assert.equal(matchStart('Hearthstone_2026_12_06_19_00_00', '19:30:00.0', 1), new Date(2026, 11, 7, 19, 30).toISOString());
  assert.equal(matchStart('Hearthstone_2026_12_06_23_50_00', '00:10:00.0', 2), new Date(2026, 11, 8, 0, 10).toISOString());
});

/* ---------------------------------------------------------------- the deck picked in DECKS */

// A stand-in card index: each of your starting cards in 176014 gets a number; the hero card is PRIEST.
const yours = [...new Set(R176.cardLog.filter((e) => e.side === 'you' && !e.created && e.card).map((e) => e.card))];
const facts = yours.map((id, i) => ({ id, dbfId: 100 + i, name: id, cost: 1, cardClass: 'PRIEST', classes: null, rarity: 'COMMON', set: null, type: 'MINION', text: null, collectible: true }));
const hero = { id: 'HERO_09', dbfId: 813, name: 'Anduin', cost: 0, cardClass: 'PRIEST', classes: null, rarity: 'FREE', set: null, type: 'HERO', text: null, collectible: true };
const INDEX = { byId: new Map([...facts, hero].map((f) => [f.id, f])), byDbf: new Map([...facts, hero].map((f) => [f.dbfId, f])) };
const codeOf = (cards, heroDbf = 813) => encode({ cards: cards.map((f) => [f.dbfId, 1]), heroes: [heroDbf], format: 2 });

test('the deck: named when its class and every starting card of yours fit; else not', () => {
  assert.ok(yours.length >= 10, `${yours.length} starting cards of yours seen`);
  assert.equal(deckFor(R176, { code: codeOf(facts), name: 'Big Priest', id: 'deck-1' }, INDEX), 'deck-1');
  assert.equal(deckFor(R176, { code: codeOf(facts.slice(1)), name: 'Other', id: 'deck-2' }, INDEX), null, 'one of your cards isn\'t in it');
  assert.equal(deckFor(R176, { code: codeOf(facts), name: 'Pasted' }, INDEX), null, 'a pasted deck that was never saved has no id');
  assert.equal(deckFits(R176, 'MAGE', () => true, () => true), false, 'another class');
  assert.equal(deckFits(R176, 'PRIEST', (c) => c !== 'TSC_823', (c) => c !== 'TSC_823'), true, 'a card no deck can hold is skipped');
});

/* ---------------------------------------------------------------- the mock door */

function memory() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), size: () => m.size };
}

test('mock: kept once; a re-read log keeps nothing new; private; a deck not yours refused; a put-away deck keeps its name', async () => {
  const store = memory();
  const repo = createMockCardbotRepository(store, () => new Date('2026-12-06T20:00:00Z'));
  assert.equal(repo.matchesOn, true);
  assert.deepEqual(await repo.saveMatch('user-a', { ...R176, deckId: null }), { ok: true, value: 'saved' });
  assert.deepEqual(await repo.saveMatch('user-a', { ...R176, deckId: null }), { ok: true, value: 'already' });
  const again = matchRecord(viewOf(LOG_176014), FOLDER, CLASS_OF);
  assert.deepEqual(await repo.saveMatch('user-a', { ...again, deckId: null }), { ok: true, value: 'already' }, 'the same log read again');
  const listed = await repo.listMatches('user-a');
  assert.equal(listed.value.length, 1);
  assert.equal(listed.value[0].cardLog, undefined, 'the list leaves the cards out');
  assert.equal(listed.value[0].result, 'conceded');
  const opened = await repo.openMatch('user-a', listed.value[0].id);
  assert.equal(opened.value.cardLog.length, R176.cardLog.length);
  assert.deepEqual((await repo.listMatches('user-b')).value, [], 'another account sees none');
  assert.equal((await repo.openMatch('user-b', listed.value[0].id)).ok, false);

  const refused = await repo.saveMatch('user-a', { ...R176, matchKey: 'k2', deckId: 'someone-elses' });
  assert.deepEqual(refused, { ok: false, why: "THAT DECK ISN'T ONE OF YOURS." });
  const deck = await repo.saveDeck('user-a', { name: 'Big Priest', code: codeOf(facts), heroClass: 'PRIEST', format: 'STANDARD' });
  await repo.saveMatch('user-a', { ...R176, matchKey: 'k3', startedAt: '2026-12-07T10:00:00.000Z', deckId: deck.value.id });
  await repo.putAwayDeck('user-a', deck.value.id);
  const rows = (await repo.listMatches('user-a')).value;
  assert.deepEqual(rows.map((r) => r.deckName), ['Big Priest', null], 'newest first; the put-away deck keeps its name');
});

test(`mock: the newest ${MATCHES_KEPT} are kept, the newest ${MATCHES_LISTED} listed`, async () => {
  const store = memory();
  const repo = createMockCardbotRepository(store);
  const base = { ...R176, cardLog: [], deckId: null };
  for (let i = 0; i < MATCHES_KEPT + 5; i += 1) {
    await repo.saveMatch('user-a', { ...base, matchKey: `k${i}`, startedAt: new Date(Date.UTC(2026, 0, 1) + i * 60000).toISOString() });
  }
  const kept = JSON.parse(store.getItem('debaser.cardbot.mock-matches.user-a'));
  assert.equal(kept.length, MATCHES_KEPT);
  const listed = (await repo.listMatches('user-a')).value;
  assert.equal(listed.length, MATCHES_LISTED);
  assert.equal(listed[0].matchKey, `k${MATCHES_KEPT + 4}`, 'newest first');
});

/* ---------------------------------------------------------------- the database door */

function fakeClient({ error = null, anonymous = false, rows = [] } = {}) {
  const calls = [];
  const chain = {
    insert(v) { calls.push(['insert', v]); return Promise.resolve({ error }); },
    select(c) { calls.push(['select', c]); return chain; },
    eq(k, v) { calls.push(['eq', k, v]); return chain; },
    order(k) { calls.push(['order', k]); return chain; },
    limit(n) { calls.push(['limit', n]); return Promise.resolve({ data: rows, error: null }); },
    single: async () => ({ data: rows[0] ?? null, error: rows[0] ? null : { code: 'PGRST116' } }),
  };
  const client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u', is_anonymous: anonymous } } } }) },
    from: (t) => { calls.push(['from', t]); return chain; },
  };
  return { client, calls };
}

test('database: on as shipped; off, it asks no database; on, the insert sends no owner; 23505 is "already"; a guest keeps nothing', async () => {
  assert.equal(SUPABASE_MATCHES_ON, true, 'on since 2026-12-11');
  assert.equal(createSupabaseCardbotRepository(fakeClient().client).matchesOn, true);
  const asked = [];
  const nobody = new Proxy({}, { get: (_t, prop) => { asked.push(prop); throw new Error('a database was asked'); } });
  const off = createSupabaseCardbotRepository(nobody, true, false);
  assert.equal(off.matchesOn, false);
  assert.deepEqual(await off.saveMatch('u', { ...R176, deckId: null }), { ok: false, why: 'MATCH HISTORY IS SWITCHED ON SOON.' });
  assert.deepEqual((await off.listMatches('u')).value, []);
  assert.equal((await off.openMatch('u', 'x')).ok, false);
  assert.deepEqual(asked, []);

  const on = fakeClient();
  const repo = createSupabaseCardbotRepository(on.client, true, true);
  assert.deepEqual(await repo.saveMatch('u', { ...R176, deckId: 'deck-1' }), { ok: true, value: 'saved' });
  assert.deepEqual(on.calls.find((c) => c[0] === 'from'), ['from', 'card_matches']);
  const row = on.calls.find((c) => c[0] === 'insert')[1];
  assert.deepEqual(Object.keys(row).sort(), ['card_log', 'deck_id', 'format_type', 'game', 'game_type', 'length_seconds', 'match_key', 'my_class', 'opponent_class', 'play_order', 'result', 'started_at', 'turns']);
  assert.equal(row.deck_id, 'deck-1');
  assert.equal(row.card_log.length, R176.cardLog.length);

  const dup = createSupabaseCardbotRepository(fakeClient({ error: { code: '23505' } }).client, true, true);
  assert.deepEqual(await dup.saveMatch('u', { ...R176, deckId: null }), { ok: true, value: 'already' });
  const broken = createSupabaseCardbotRepository(fakeClient({ error: { code: '42501', message: 'policy' } }).client, true, true);
  const why = await broken.saveMatch('u', { ...R176, deckId: null });
  assert.equal(why.ok, false);
  assert.ok(!/policy|42501/.test(why.why), 'no database words reach the page');

  const guest = fakeClient({ anonymous: true });
  const g = await createSupabaseCardbotRepository(guest.client, true, true).saveMatch('u', { ...R176, deckId: null });
  assert.deepEqual(g, { ok: false, why: 'SIGN IN WITH AN ACCOUNT TO KEEP YOUR MATCHES.' });
  assert.equal(guest.calls.length, 0, 'nothing sent for a guest');

  // Signed in as someone else by the time the match is saved: the row would go to them.
  const other = fakeClient();
  assert.equal((await createSupabaseCardbotRepository(other.client, true, true).saveMatch('someone-before', { ...R176, deckId: null })).ok, false);
  assert.equal(other.calls.length, 0, 'nothing sent for an account that isn\'t signed in any more');

  const list = fakeClient();
  await createSupabaseCardbotRepository(list.client, true, true).listMatches('u');
  const columns = list.calls.find((c) => c[0] === 'select')[1];
  assert.ok(!/\*/.test(columns) && !/card_log/.test(columns), 'the list names its columns and leaves the cards out');
  assert.ok(list.calls.some((c) => c[0] === 'limit'), 'the list has a limit');
});

/* ---------------------------------------------------------------- the keeper */

test('keeper: signed out, switched off, kept, already; a deck no longer yours is dropped and the match kept', async () => {
  const f = { folder: FOLDER, view: V176 };
  const store = memory();
  const repo = createMockCardbotRepository(store);
  const out = await keepFinished(f, { repo, userId: null, index: null, playing: null });
  assert.deepEqual(out, { key: R176.matchKey, state: 'refused', line: "SIGN IN TO KEEP YOUR MATCHES IN HISTORY. THIS ONE ISN'T KEPT." });
  assert.equal(store.size(), 0, 'nothing written when signed out');
  const off = await keepFinished(f, { repo: createSupabaseCardbotRepository(null, true, false), userId: 'u', index: null, playing: null });
  assert.equal(off.line, "MATCH HISTORY IS SWITCHED ON SOON. THIS ONE ISN'T KEPT.");

  // A deck picked under another account in this browser: its id isn't one of this account's.
  const playing = { code: codeOf(facts), name: 'Big Priest', id: 'not-this-accounts' };
  const kept = await keepFinished(f, { repo, userId: 'user-a', index: INDEX, playing });
  assert.deepEqual(kept, { key: R176.matchKey, state: 'saved', line: 'KEPT IN HISTORY.' });
  assert.equal((await repo.listMatches('user-a')).value[0].deckId, null);
  assert.deepEqual(await keepFinished(f, { repo, userId: 'user-a', index: INDEX, playing }), { key: R176.matchKey, state: 'already', line: 'ALREADY IN HISTORY.' });

  const store2 = memory();
  const repo2 = createMockCardbotRepository(store2);
  const deck = await repo2.saveDeck('user-a', { name: 'Big Priest', code: codeOf(facts), heroClass: 'PRIEST', format: 'STANDARD' });
  const named = await keepFinished(f, { repo: repo2, userId: 'user-a', index: INDEX, playing: { ...playing, id: deck.value.id } });
  assert.equal(named.line, 'KEPT IN HISTORY WITH BIG PRIEST.');
  assert.equal((await repo2.listMatches('user-a')).value[0].deckName, 'Big Priest');
  assert.equal(await keepFinished({ folder: FOLDER, view: { ...V176, tracked: false } }, { repo, userId: 'user-a', index: null, playing: null }), null);

  // The card facts didn't load (the review's case): nothing kept yet, so the next read keeps it whole, classes and deck.
  const store3 = memory();
  const repo3 = createMockCardbotRepository(store3);
  const waiting = await keepFinished(f, { repo: repo3, userId: 'user-a', index: null, playing });
  assert.equal(waiting.state, 'refused');
  assert.match(waiting.line, /CARD FACTS DIDN'T LOAD.*TRIED AGAIN/);
  assert.equal((await repo3.listMatches('user-a')).value.length, 0, 'nothing written without the card facts');
  assert.equal((await keepFinished(f, { repo: repo3, userId: 'user-a', index: INDEX, playing: null })).state, 'saved');
  assert.equal((await repo3.listMatches('user-a')).value.length, 1, 'kept on the read that has the card facts');
});

test('keeper: a match refused for a reason that may pass is tried again, and only then; stopped, it stops', async () => {
  const settle = async () => { for (let i = 0; i < 20; i += 1) await new Promise((r) => setImmediate(r)); };
  const f = { folder: FOLDER, view: V176 };
  const keeperOf = (over) => {
    const said = [];
    const waiting = [];
    const keeper = new MatchKeeper({
      repo: createMockCardbotRepository(memory()), userId: 'user-a', cards: async () => INDEX, playing: () => null,
      say: (word) => said.push(word.state), later: (run, ms) => { assert.equal(ms, AGAIN_MS); waiting.push(run); return run; },
      cancel: (run) => waiting.splice(waiting.indexOf(run), 1), ...over,
    });
    const again = async () => { for (const run of waiting.splice(0)) run(); await settle(); };
    return { keeper, said, waiting, again };
  };
  // The card facts fail once, then load.
  let loads = 0;
  const facts = keeperOf({ cards: async () => ((loads += 1) === 1 ? null : INDEX) });
  facts.keeper.keep([f]);
  facts.keeper.keep([f]);
  await settle();
  assert.deepEqual(facts.said, ['refused'], 'handed over once, however often the page names it');
  await facts.again();
  assert.deepEqual(facts.said, ['refused', 'saved']);
  assert.equal(facts.waiting.length, 0, 'kept: not tried again');
  // A save that never works: tried TRIES times, not for ever.
  const down = keeperOf({ repo: { ...createMockCardbotRepository(memory()), saveMatch: async () => ({ ok: false, why: 'DOWN' }) } });
  down.keeper.keep([f]);
  await settle();
  for (let i = 0; i < TRIES + 5; i += 1) await down.again();
  assert.equal(down.said.length, TRIES);
  // Signed out: waiting doesn't help.
  const out = keeperOf({ userId: null });
  out.keeper.keep([f]);
  await settle();
  assert.deepEqual([out.said, out.waiting.length], [['refused'], 0]);
  // The window closes (or the account changes) while a try is waiting.
  const shut = keeperOf({ cards: async () => null });
  shut.keeper.keep([f]);
  await settle();
  assert.equal(shut.waiting.length, 1);
  shut.keeper.stop();
  assert.equal(shut.waiting.length, 0);
});

test('reader: a game left open past midnight is dated the next day; a watched game is named but never kept', async () => {
  const read = async (text) => {
    const bytes = Buffer.from(text, 'latin1');
    const file = { kind: 'file', name: 'Power.log', getFile: async () => ({ size: bytes.length, lastModified: 1, slice: (a, b) => ({ arrayBuffer: async () => bytes.subarray(a, b) }) }) };
    const launch = { kind: 'directory', name: FOLDER, async *values() { yield file; }, getFileHandle: async () => file };
    const folder = { kind: 'directory', name: 'Hearthstone-Logs', async *values() { yield launch; }, getDirectoryHandle: async () => launch };
    const said = [];
    const reader = startReader(folder, 'Hearthstone-Logs', (m) => said.push(m), { now: () => 0, later: () => 1, cancel: () => undefined }, () => null, async () => undefined);
    for (let i = 0; i < 200 && said.length < 1; i += 1) await new Promise((r) => setImmediate(r));
    reader.stop();
    return said[0];
  };
  const late = LOG_176014.replace(/^D 15:/gm, 'D 22:');
  const two = await read(`${late}\r\n${LOG_176014}\r\n`);
  assert.deepEqual(two.finished.map((f) => matchRecord(f.view, f.folder).startedAt), [new Date(2026, 11, 6, 22, 3, 14, 665).toISOString(), new Date(2026, 11, 7, 15, 3, 14, 665).toISOString()]);
  // The lines the game writes round a watched game (hslog's tokens.py).
  const watched = await read(`D 14:59:00.0000000 ================== Start Spectator Game ==================\r\n${LOG_176014}\r\nD 15:59:00.0000000 ================== End Spectator Game ==================\r\n${LOG_176014.replace(/^D 15:/gm, 'D 16:')}\r\n`);
  assert.deepEqual(watched.finished.map((f) => [f.view.tracked, f.view.mode === 'SPECTATING', matchRecord(f.view, f.folder) !== null]), [[false, true, false], [true, false, true]]);
});

test(`held: one entry per match (named again, replaced), the newest ${FINISHED_HELD}`, () => {
  const at = (clock) => ({ folder: FOLDER, view: { ...V176, clock: { start: clock, end: clock } } });
  let held = heldFinished([], [at('10:00:00.0'), at('10:10:00.0')]);
  held = heldFinished(held, [at('10:00:00.0')]);
  assert.deepEqual(held.map(finishedKey), [`${FOLDER}/10:10:00.0`, `${FOLDER}/10:00:00.0`]);
  // A long session read at once (the review's case): every match of a 150-match launch is held until it is kept.
  assert.ok(FINISHED_HELD >= 150, `held ${FINISHED_HELD}`);
  const clockOf = (i) => `${String(10 + Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00.0`;
  const session = heldFinished([], Array.from({ length: 150 }, (_, i) => at(clockOf(i))));
  assert.equal(session.length, 150, 'none cut');
  for (let i = 0; i < FINISHED_HELD + 10; i += 1) held = heldFinished(held, [at(`x${i}`)]);
  assert.equal(held.length, FINISHED_HELD);
  assert.equal(finishedKey(held[held.length - 1]), `${FOLDER}/x${FINISHED_HELD + 9}`);
});

/* ---------------------------------------------------------------- the reader names each finished match once */

test('reader: each finished match named once, with its folder; the next one named when it ends', async () => {
  // The fixture's last line (STATE COMPLETE) has no line end, and the reader rightly waits for one; the game ends every line.
  let bytes = Buffer.from(`${LOG_176014}\r\n`, 'latin1');
  let modified = 1;
  const file = { kind: 'file', name: 'Power.log', getFile: async () => ({ size: bytes.length, lastModified: modified, slice: (a, b) => ({ arrayBuffer: async () => bytes.subarray(a, b) }) }) };
  const launch = { kind: 'directory', name: FOLDER, async *values() { yield file; }, getFileHandle: async () => file };
  const folder = { kind: 'directory', name: 'Hearthstone-Logs', async *values() { yield launch; }, getDirectoryHandle: async () => launch };
  const said = [];
  const clock = { now: () => 0, later: () => 1, cancel: () => undefined };
  const reader = startReader(folder, 'Hearthstone-Logs', (m) => said.push(m), clock, () => null, async () => undefined);
  const settle = async (n) => {
    for (let i = 0; i < 200 && said.length < n; i += 1) await new Promise((r) => setImmediate(r));
    assert.ok(said.length >= n, `the reader said ${said.length} of ${n}`);
  };
  await settle(1);
  assert.deepEqual(said[0].finished.map((f) => [f.folder, f.view.clock.start]), [[FOLDER, '15:03:14.6646150']]);
  reader.wake();
  await settle(2);
  assert.deepEqual(said[1].finished, [], 'not named again');
  // A second match: the same game an hour later (its clock moved on), first only its opening, then the rest.
  const second = LOG_176014.replace(/^D 15:/gm, 'D 16:').split(/\r?\n/);
  bytes = Buffer.concat([bytes, Buffer.from(second.slice(0, 700).join('\r\n') + '\r\n', 'latin1')]);
  modified += 1;
  reader.wake();
  await settle(3);
  assert.deepEqual(said[2].finished, [], 'the first match isn\'t named again when the next begins; the next isn\'t over');
  bytes = Buffer.concat([bytes, Buffer.from(second.slice(700).join('\r\n') + '\r\n', 'latin1')]);
  modified += 1;
  reader.wake();
  await settle(4);
  reader.stop();
  assert.deepEqual(said[3].finished.map((f) => [f.folder, f.view.clock.start]), [[FOLDER, '16:03:14.6646150']]);
});

test('reader: a game restarted into a new launch folder names its match with the new folder, even inside one tick', async () => {
  // Found by the push 4 review: the folder was the last tick's, so a whole match read in the tick that found the new
  // launch was keyed (and dated) by the old one.
  const fileOf = (text) => {
    const bytes = Buffer.from(`${text}\r\n`, 'latin1');
    return { kind: 'file', name: 'Power.log', getFile: async () => ({ size: bytes.length, lastModified: 1, slice: (a, b) => ({ arrayBuffer: async () => bytes.subarray(a, b) }) }) };
  };
  const launchOf = (name, file) => ({ kind: 'directory', name, async *values() { yield file; }, getFileHandle: async () => file });
  const LATER = 'Hearthstone_2026_12_06_16_00_00';
  const launches = [launchOf(FOLDER, fileOf(LOG_176014))];
  const folder = {
    kind: 'directory', name: 'Hearthstone-Logs',
    async *values() { yield* launches; },
    getDirectoryHandle: async (name) => launches.find((l) => l.name === name),
  };
  const said = [];
  const clock = { now: () => 0, later: () => 1, cancel: () => undefined };
  const reader = startReader(folder, 'Hearthstone-Logs', (m) => said.push(m), clock, () => null, async () => undefined);
  const settle = async (n) => {
    for (let i = 0; i < 200 && said.length < n; i += 1) await new Promise((r) => setImmediate(r));
    assert.ok(said.length >= n, `the reader said ${said.length} of ${n}`);
  };
  await settle(1);
  assert.deepEqual(said[0].finished.map((f) => f.folder), [FOLDER]);
  launches.push(launchOf(LATER, fileOf(LOG_176014.replace(/^D 15:/gm, 'D 16:'))));
  reader.wake();
  await settle(2);
  reader.stop();
  assert.deepEqual(said[1].finished.map((f) => [f.folder, f.view.clock.start]), [[LATER, '16:03:14.6646150']]);
});

/* ---------------------------------------------------------------- HISTORY renders */

test('HISTORY renders: the columns and words; no picture; an opened match by turn; signed out', () => {
  const saved = (over) => ({
    id: 'm1', matchKey: R176.matchKey, startedAt: R176.startedAt, lengthSeconds: 478, myClass: 'PRIEST', opponentClass: 'DEATHKNIGHT',
    playOrder: 'coin', result: 'conceded', gameType: 'GT_RANKED', formatType: 'FT_STANDARD', turns: 12, deckId: null, deckName: null, ...over,
  });
  const rows = [saved({ id: 'm2', result: 'win', playOrder: 'first', deckId: 'd', deckName: 'Big Priest', lengthSeconds: 3725 }), saved({})];
  assert.deepEqual(historyCells(rows[1]), {
    when: `${new Date(R176.startedAt).getDate()} DEC 2026 ${String(new Date(R176.startedAt).getHours()).padStart(2, '0')}:03`,
    deck: 'NO SAVED DECK', classes: 'PRIEST VS DEATH KNIGHT', order: 'HAD THE COIN', result: 'CONCEDED', turns: '12', length: '7:58',
  });
  assert.equal(lengthWords(3725), '1:02:05');
  const html = renderToStaticMarkup(React.createElement(HistoryTable, { matches: rows, openedId: 'm1', onOpen: () => {} }, 'ITS CARDS'));
  // [ CLOSE ] says what it opened, and the cards are straight under its row (docs/design.md, THIS IS OPEN).
  assert.deepEqual(html.match(/aria-expanded="\w+"/g), ['aria-expanded="false"', 'aria-expanded="true"']);
  assert.match(html, /\[ CLOSE \][^]*<td colSpan="8" id="cb-match-m1"[^>]*>ITS CARDS/i);
  assert.match(html, /aria-controls="cb-match-m1"/);
  for (const head of ['DATE', 'DECK', 'CLASSES', 'ORDER', 'RESULT', 'TURNS', 'LENGTH']) assert.match(html, new RegExp(`<th scope="col"[^>]*>${head}</th>`));
  assert.match(html, /YOUR LAST 2 MATCHES, NEWEST FIRST · 1 WIN/);
  assert.match(html, /BIG PRIEST/);
  assert.match(html, /WENT FIRST/);
  assert.match(html, /1:02:05/);
  assert.match(html, /data-cardbot-history-result="win"[^>]*>WIN</);
  assert.match(html, /\[ CLOSE \]/, 'the opened row\'s key closes it');
  assert.equal((html.match(/<button/g) ?? []).length, 2);
  assert.equal((html.match(/data-explain="/g) ?? []).length, 2, 'every key says what it does');
  assert.ok(!/<img/.test(html), 'HISTORY shows no picture of anyone\'s');

  const name = { id: (c) => ({ REV_018: 'Prince Renathal', TSC_823: 'Murkwater Scribe' })[c] ?? c };
  const log = renderToStaticMarkup(React.createElement(MatchLog, { match: { ...rows[1], cardLog: R176.cardLog }, name }));
  assert.match(log, /data-cardbot-history-turn="0"><h3[^>]*>START<\/h3>/);
  assert.match(log, />YOU DREW Murkwater Scribe/);
  assert.match(log, />REVEALED IN THEIR DECK: Prince Renathal/);
  assert.match(log, />YOU PLAYED TSC_827/, 'a card the data doesn\'t know shows its id');
  assert.ok(!/<img/.test(log));
  const ownCount = R176.cardLog.filter((e) => e.side === 'you').length;
  assert.match(log, new RegExp(`${ownCount} OF YOURS DRAWN OR PLAYED · ${R176.cardLog.length - ownCount} OF THEIRS SEEN`));

  assert.equal(logWords({ side: 'opponent', card: null, turn: 4, how: 'secret', created: false, by: null, triggered: null }, name), 'THEY PUT UP A SECRET: never shown');
  assert.equal(logWords({ side: 'opponent', card: 'X', turn: 5, how: 'secret', created: true, by: 'REV_018', triggered: 6 }, name), 'THEY PUT UP A SECRET: X (triggered T6) (created by Prince Renathal)');

  account = null;
  assert.match(renderToStaticMarkup(React.createElement(CardBotHistory, { newlyKept: 0 })), /data-cardbot-history="signed-out"[^]*SIGN IN TO KEEP YOUR MATCHES/);
  account = { id: 'user-a' };
  assert.match(renderToStaticMarkup(React.createElement(CardBotHistory, { newlyKept: 0 })), /data-cardbot-history="loading"/);
  account = null;
});

(async () => {
  for (const [name, run] of tests) {
    try {
      await run();
      passed += 1;
      console.log(`ok   ${name}`);
    } catch (error) {
      console.log(`FAIL ${name}\n     ${error.message.split('\n').join('\n     ')}`);
      process.exitCode = 1;
    }
  }
  console.log(`\n${passed} passed, ${tests.length - passed} failed`);
})();
