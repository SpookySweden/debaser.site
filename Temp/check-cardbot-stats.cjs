/*
 * CARDBOT's STATS (SPEC-cardbot.md, push 5, 6abcd), offline: kept matches -> every figure. Nothing here asks the network
 * or a database (the Supabase door is a fake client).
 *   npx tsc app/lib/cardbot/stats.ts app/lib/cardbot/hearthstone/card-facts.ts app/lib/cardbot/live/match-words.ts app/lib/cardbot/mock-cardbot-repository.ts app/lib/cardbot/supabase-cardbot-repository.ts app/components/CardBotStats.tsx app/components/CardBotHistory.tsx --rootDir app --outDir Temp/cardbot-stats-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --lib es2020,dom --strict
 *   node Temp/check-cardbot-stats.cjs
 *
 * - the twelve matches below, counted by hand (the answers are written beside them): each deck, each class, first and coin
 * - a concede is a loss; a draw is a game but in no rate; no game decided is "-", never 0%
 * - last 20 against all: the newest twenty by date, whatever order they come in
 * - ranked and casual count by default, every other mode only when pressed on
 * - best and worst cards: drawn or played counts once a match; a card made during the game, the opponent's, and the Coin
 *   don't count; a card needs 10 games with it and 10 without; best first, worst last; the difference adds up on screen
 * - the doors: STATS' longer list, and a deck's card lists (mock and database: named columns, the deck asked for, a limit)
 * - the page: no figure without its games; under 50 games says so; the opened match's lines drop their turn (HISTORY)
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'cardbot-stats-out');
const LIB = path.join(OUT, 'lib', 'cardbot');
function stub(rel, exports) {
  const resolved = require.resolve(path.join(OUT, rel));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
}
let account = null;
stub('components/AuthProvider.js', { default: ({ children }) => children, useAuth: () => ({ user: account, status: account ? 'signed-in' : 'anonymous' }) });

const S = require(path.join(LIB, 'stats.js'));
const { logWords } = require(path.join(LIB, 'live', 'match-words.js'));
const { createMockCardbotRepository } = require(path.join(LIB, 'mock-cardbot-repository.js'));
const { createSupabaseCardbotRepository } = require(path.join(LIB, 'supabase-cardbot-repository.js'));
const { MATCHES_COUNTED, MATCHES_LISTED, MATCH_CARDS_READ } = require(path.join(LIB, 'deck-shape.js'));
const { DeckTable, RecordTable, CardTable, default: CardBotStats } = require(path.join(OUT, 'components', 'CardBotStats.js'));
const { MatchLog } = require(path.join(OUT, 'components', 'CardBotHistory.js'));

let passed = 0;
const tests = [];
const test = (name, run) => tests.push([name, run]);

const html = (el) => renderToStaticMarkup(el);
const words = (markup) => markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();
const day = (n) => new Date(Date.UTC(2026, 11, 1, 12) + n * 86400000).toISOString();

const match = (n, deck, against, order, result, gameType = 'GT_RANKED') => ({
  id: `m${n}`, matchKey: `k${n}`, startedAt: day(n), lengthSeconds: 300, myClass: 'MAGE', opponentClass: against, playOrder: order, result,
  gameType, formatType: 'FT_STANDARD', turns: 8, deckId: deck, deckName: deck === 'big' ? 'Big Mage' : deck === 'zoo' ? 'Zoo' : null,
});

/*
 * COUNTED BY HAND:
 *   all twelve: 5 wins, 5 losses (2 of them conceded), 1 draw ... in RANKED + CASUAL: m0-m10 = 11 games. m11 is Brawl.
 *   Big Mage (m0-m5): win win loss conceded draw win = 6 games, 3 wins, 2 losses, 1 draw -> 3 of 5 = 60%
 *   Zoo (m6-m8): loss win loss = 3 games, 1 win, 2 losses -> 33%
 *   no deck (m9, m10): win, conceded = 2 games, 1 win, 1 loss -> 50%
 *   all: 11 games, 5 wins, 5 losses, 1 draw -> 50%
 *   against PRIEST: m0 win, m2 loss, m6 loss, m9 win = 4 games, 2 wins, 2 losses -> 50%
 *   against ROGUE: m1 win, m3 conceded, m4 draw, m7 win = 4 games, 2 wins, 1 loss, 1 draw -> 2 of 3 = 67%
 *   against WARRIOR: m5 win, m8 loss = 2 games -> 50%; unknown class: m10 conceded = 1 game -> 0%
 *   first: m0 win, m2 loss, m4 draw, m6 loss, m8 loss = 5 games, 1 win, 3 losses, 1 draw -> 25%
 *   coin: m1 win, m3 conceded, m5 win, m7 win, m9 win = 5 games, 4 wins, 1 loss -> 80%; order unknown: m10
 */
const TWELVE = [
  match(0, 'big', 'PRIEST', 'first', 'win'),
  match(1, 'big', 'ROGUE', 'coin', 'win'),
  match(2, 'big', 'PRIEST', 'first', 'loss'),
  match(3, 'big', 'ROGUE', 'coin', 'conceded'),
  match(4, 'big', 'ROGUE', 'first', 'draw'),
  match(5, 'big', 'WARRIOR', 'coin', 'win', 'GT_CASUAL'),
  match(6, 'zoo', 'PRIEST', 'first', 'loss'),
  match(7, 'zoo', 'ROGUE', 'coin', 'win'),
  match(8, 'zoo', 'WARRIOR', 'first', 'loss'),
  match(9, null, 'PRIEST', 'coin', 'win'),
  match(10, null, null, null, 'conceded', 'GT_CASUAL'),
  match(11, 'big', 'PRIEST', 'first', 'loss', 'GT_TAVERNBRAWL'),
];
const COUNTED = S.inModes(TWELVE, new Set(S.COUNTED_MODES));
const short = (t) => [t.games, t.wins, t.losses, t.draws, S.rateWords(t)];

test('ranked and casual count; the others are there to press on, with how many', () => {
  assert.equal(COUNTED.length, 11);
  assert.deepEqual(S.modesIn(TWELVE), [{ mode: 'RANKED', games: 9 }, { mode: 'CASUAL', games: 2 }, { mode: 'TAVERN BRAWL', games: 1 }]);
  assert.deepEqual(S.modesIn([]).map((m) => m.mode), ['RANKED', 'CASUAL'], 'both always there');
  assert.deepEqual(S.inModes(TWELVE, new Set(['TAVERN BRAWL'])).map((m) => m.id), ['m11']);
  assert.equal(S.modeOf({ gameType: null }), 'UNKNOWN MODE');
});

test('(a) each deck, counted by hand: most games first, no saved deck last', () => {
  const rows = S.deckRows(COUNTED);
  assert.deepEqual(rows.map((r) => [r.key, r.name, ...short(r.all)]), [
    ['all', 'ALL DECKS', 11, 5, 5, 1, '50%'],
    ['big', 'BIG MAGE', 6, 3, 2, 1, '60%'],
    ['zoo', 'ZOO', 3, 1, 2, 0, '33%'],
    ['none', 'NO SAVED DECK', 2, 1, 1, 0, '50%'],
  ]);
  const many = [...Array.from({ length: 5 }, (_, i) => match(20 + i, null, 'MAGE', 'first', 'win')), match(30, 'zoo', 'MAGE', 'first', 'win')];
  assert.deepEqual(S.deckRows(many).map((r) => r.key), ['all', 'zoo', 'none'], 'no saved deck last even with the most games');
});

test('(a) last 20 against all: the newest twenty by date', () => {
  // 30 games: days 0-9 all lost, days 10-29 fifteen won and five lost. All: 15 of 30 = 50%; the last 20: 15 of 20 = 75%.
  const thirty = Array.from({ length: 30 }, (_, i) => match(i, 'big', 'MAGE', 'first', i < 10 ? 'loss' : i % 4 === 0 ? 'loss' : 'win'));
  const shuffled = [...thirty.slice(13), ...thirty.slice(0, 13)];
  const [, big] = S.deckRows(shuffled);
  assert.deepEqual(short(big.all), [30, 15, 15, 0, '50%']);
  assert.deepEqual(short(big.last), [20, 15, 5, 0, '75%']);
});

test('(b) each class and (c) first against the coin, counted by hand; one deck on its own', () => {
  assert.deepEqual(S.classRows(COUNTED).map((r) => [r.name, ...short(r.all)]), [
    ['PRIEST', 4, 2, 2, 0, '50%'],
    ['ROGUE', 4, 2, 1, 1, '67%'],
    ['WARRIOR', 2, 1, 1, 0, '50%'],
    ['UNKNOWN CLASS', 1, 0, 1, 0, '0%'],
  ]);
  assert.deepEqual(S.orderRows(COUNTED).map((r) => [r.name, ...short(r.all)]), [
    ['GOING FIRST', 5, 1, 3, 1, '25%'],
    ['WITH THE COIN', 5, 4, 1, 0, '80%'],
    ['ORDER UNKNOWN', 1, 0, 1, 0, '0%'],
  ]);
  const zoo = S.ofDeck(COUNTED, 'zoo');
  assert.deepEqual(zoo.map((m) => m.id), ['m6', 'm7', 'm8']);
  assert.deepEqual(S.classRows(zoo).map((r) => r.name), ['PRIEST', 'ROGUE', 'WARRIOR']);
  assert.deepEqual(S.orderRows(zoo).map((r) => short(r.all)), [[2, 0, 2, 0, '0%'], [1, 1, 0, 0, '100%']]);
  assert.deepEqual(S.ofDeck(COUNTED, S.NO_DECK).map((m) => m.id), ['m9', 'm10']);
  assert.equal(S.ofDeck(COUNTED, S.ALL_DECKS).length, 11);
});

test('no game decided is "-", never 0%: none at all, or only draws', () => {
  assert.equal(S.rateWords(S.tally([])), '-');
  assert.equal(S.winRate(S.tally([{ result: 'draw' }])), null);
  assert.equal(S.rateWords(S.tally([{ result: 'draw' }])), '-');
  assert.deepEqual(S.orderRows([]).map((r) => [r.name, r.all.games]), [['GOING FIRST', 0], ['WITH THE COIN', 0]]);
});

/* ---------------------------------------------------------------- (d) best and worst cards */

const entry = (card, over = {}) => ({ side: 'you', card, turn: 3, how: 'drawn', created: false, by: null, triggered: null, ...over });
const DECKABLE = (card) => card !== 'GAME_005';

test('(d) a card counts once a match, and only your own deck\'s', () => {
  const log = [
    entry('A'), entry('A', { how: 'played' }), entry('B', { how: 'played' }),
    entry('C', { created: true }), entry('D', { side: 'opponent', how: 'played' }), entry('GAME_005'), entry(null, { side: 'opponent', how: 'secret' }),
  ];
  assert.deepEqual([...S.ownCards(log, DECKABLE)].sort(), ['A', 'B']);
});

test('(d) with it against without it, counted by hand: best first, worst last, too few games apart', () => {
  // 50 games. A in games 0-29 (24 won), not in 30-49 (6 won): 80% against 30% -> +50.
  // B in games 20-49: 0-23 and 30-35 are the 30 wins, so B's 30 games hold 20-23 and 30-35 = 10 won (33%); its other 20
  // games, 0-19, are all won (100%) -> -67.
  // C in every game (never without), D in game 0 alone: too few on one side.
  const games = Array.from({ length: 50 }, (_, i) => ({
    result: i < 24 || (i >= 30 && i < 36) ? 'win' : i % 2 ? 'loss' : 'conceded',
    cardLog: [entry('C'), ...(i < 30 ? [entry('A'), entry('A', { how: 'played' })] : []), ...(i >= 20 ? [entry('B', { how: 'played' })] : []), ...(i === 0 ? [entry('D')] : [])],
  }));
  const { ranked, few } = S.cardRows(games, DECKABLE);
  assert.deepEqual(ranked.map((r) => [r.card, short(r.with), short(r.without), S.differenceWords(r)]), [
    ['A', [30, 24, 6, 0, '80%'], [20, 6, 14, 0, '30%'], '+50'],
    ['B', [30, 10, 20, 0, '33%'], [20, 20, 0, 0, '100%'], '-67'],
  ]);
  assert.deepEqual(few.map((r) => [r.card, r.with.games, r.without.games]), [['C', 50, 0], ['D', 1, 49]]);
});

test('(d) ten games on each side is enough, nine is not', () => {
  const of = (n) => Array.from({ length: 40 }, (_, i) => ({ result: i % 2 ? 'win' : 'loss', cardLog: i < n ? [entry('A')] : [] }));
  for (const [n, ranked] of [[9, 0], [10, 1], [30, 1], [31, 0]]) assert.equal(S.cardRows(of(n), DECKABLE).ranked.length, ranked, `${n} of 40`);
});

test('(d) the difference is the two percents shown, taken apart: 5 of 9 (56%) less 4 of 9 (44%) is +12, not +11', () => {
  const t = (wins, losses) => ({ games: wins + losses, wins, losses, draws: 0 });
  assert.equal(S.differenceWords({ with: t(5, 4), without: t(4, 5) }), '+12');
  assert.equal(S.differenceWords({ with: t(1, 1), without: t(2, 2) }), '0');
  assert.equal(S.differenceWords({ with: t(0, 1), without: t(1, 0) }), '-100');
});

/* ---------------------------------------------------------------- the doors */

test('mock door: a longer list for STATS, and one deck\'s card lists, newest first, its own account only', async () => {
  const kept = new Map();
  const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  const repo = createMockCardbotRepository(storage);
  const log = [entry('A')];
  const many = Array.from({ length: MATCHES_LISTED + 30 }, (_, i) => ({ ...match(i, i % 2 ? 'big' : null, 'MAGE', 'first', 'win'), cardLog: log }));
  kept.set('debaser.cardbot.mock-matches.me', JSON.stringify(many));
  assert.equal((await repo.listMatches('me')).value.length, MATCHES_LISTED, 'HISTORY\'s list');
  assert.equal((await repo.listMatches('me', MATCHES_COUNTED)).value.length, MATCHES_LISTED + 30, 'STATS\' list');
  const cards = (await repo.listMatchCards('me', 'big')).value;
  assert.equal(cards.length, (MATCHES_LISTED + 30) / 2);
  assert.deepEqual(Object.keys(cards[0]).sort(), ['cardLog', 'id']);
  assert.deepEqual(cards[0], { id: `m${MATCHES_LISTED + 29}`, cardLog: log }, 'newest first');
  assert.deepEqual((await repo.listMatchCards('you', 'big')).value, []);
});

function fakeClient({ error = null, rows = [] } = {}) {
  const calls = [];
  const chain = {
    select(c) { calls.push(['select', c]); return chain; },
    eq(k, v) { calls.push(['eq', k, v]); return chain; },
    order(k, o) { calls.push(['order', k, o]); return chain; },
    limit(n) { calls.push(['limit', n]); return Promise.resolve({ data: error ? null : rows, error }); },
  };
  return { client: { from: (t) => { calls.push(['from', t]); return chain; } }, calls };
}

test('database door: STATS\' list has its own limit; a deck\'s card lists ask for that deck, the id and cards alone, a limit', async () => {
  const list = fakeClient();
  await createSupabaseCardbotRepository(list.client, true, true).listMatches('u', MATCHES_COUNTED);
  assert.deepEqual(list.calls.find((c) => c[0] === 'limit'), ['limit', MATCHES_COUNTED]);
  assert.ok(MATCHES_COUNTED <= 1000, 'the database hands over 1000 rows at most');
  const history = fakeClient();
  await createSupabaseCardbotRepository(history.client, true, true).listMatches('u');
  assert.deepEqual(history.calls.find((c) => c[0] === 'limit'), ['limit', MATCHES_LISTED]);

  const cards = fakeClient({ rows: [{ id: 'a', card_log: [entry('A')] }, { id: 'b', card_log: null }] });
  const got = await createSupabaseCardbotRepository(cards.client, true, true).listMatchCards('u', 'deck-1');
  assert.deepEqual(got, { ok: true, value: [{ id: 'a', cardLog: [entry('A')] }, { id: 'b', cardLog: [] }] });
  assert.deepEqual(cards.calls, [
    ['from', 'card_matches'], ['select', 'id, card_log'], ['eq', 'game', 'hearthstone'], ['eq', 'deck_id', 'deck-1'],
    ['order', 'started_at', { ascending: false }], ['limit', MATCH_CARDS_READ],
  ]);
  const broken = await createSupabaseCardbotRepository(fakeClient({ error: { code: '42501', message: 'policy' } }).client, true, true).listMatchCards('u', 'd');
  assert.equal(broken.ok, false);
  assert.ok(!/policy|42501/.test(broken.why), 'no database words reach the page');
  const nobody = new Proxy({}, { get: () => { throw new Error('a database was asked'); } });
  assert.deepEqual(await createSupabaseCardbotRepository(nobody, true, false).listMatchCards('u', 'd'), { ok: true, value: [] });
});

/* ---------------------------------------------------------------- the page */

test('the tables: every rate stands beside its games; the draws column only when there is one; the shown deck is marked', () => {
  const rows = S.deckRows(COUNTED);
  const markup = html(React.createElement(DeckTable, { rows, shown: 'big', onShow: () => undefined }));
  const row = (key) => words(markup.split(`data-cardbot-stats-deck="${key}"`)[1].split('</tr>')[0].replace(/^[^>]*>/, ''));
  assert.equal(row('big'), 'BIG MAGE 6 3 2 1 60% 60% OF 6 GAMES [ SHOWN ]');
  assert.equal(row('zoo'), 'ZOO 3 1 2 0 33% 33% OF 3 GAMES [ SHOW ]');
  assert.equal((markup.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.ok(/DRAWS/.test(words(markup)));
  assert.ok(!/DRAWS/.test(words(html(React.createElement(RecordTable, { rows: S.classRows(S.ofDeck(COUNTED, 'zoo')), head: 'AGAINST', caption: 'x' })))));
  assert.ok(!/<img|<canvas|<svg/.test(markup), 'no picture');
});

test('the cards: named, best first, each rate with its games; too few said in words', () => {
  const t = (wins, losses) => ({ games: wins + losses, wins, losses, draws: 0 });
  const ranked = [{ card: 'CS2_029', with: t(24, 6), without: t(6, 14), difference: 0.5 }];
  const few = [{ card: 'CS2_024', with: t(1, 0), without: t(29, 20), difference: 0.4 }];
  const said = words(html(React.createElement(CardTable, { ranked, few, nameOf: (c) => ({ CS2_029: 'Fireball', CS2_024: 'Frostbolt' })[c] })));
  assert.ok(said.includes('Fireball 80% OF 30 GAMES 30% OF 20 GAMES +50'), said);
  assert.ok(/UNDER 10 \): Frostbolt|\(UNDER 10\): Frostbolt/.test(said), said);
});

test('signed out, STATS says to sign in and asks nothing', () => {
  account = null;
  const markup = html(React.createElement(CardBotStats, { newlyKept: 0 }));
  assert.ok(markup.includes('data-cardbot-stats="signed-out"'));
  assert.ok(/SIGN IN TO KEEP YOUR MATCHES/.test(words(markup)));
});

test('HISTORY\'s opened match: the lines under START and TURN n drop their own START and Tn', () => {
  const e = entry('CS2_029');
  const name = { id: () => 'Fireball' };
  assert.equal(logWords(e, name), 'YOU DREW Fireball');
  const markup = html(React.createElement(MatchLog, { match: { ...TWELVE[0], cardLog: [entry('CS2_029', { turn: 0 }), e, entry('CS2_029', { side: 'opponent', how: 'secret', triggered: 6 })] }, name }));
  const lines = [...markup.matchAll(/<li[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(lines, ['YOU DREW Fireball', 'YOU DREW Fireball', 'THEY PUT UP A SECRET: Fireball (triggered T6)']);
  assert.deepEqual([...markup.matchAll(/<h3[^>]*>([^<]*)</g)].map((m) => m[1]), ['START', 'TURN 3']);
});

(async () => {
  for (const [name, run] of tests) {
    try {
      await run();
      passed += 1;
      console.log(`ok   ${name}`);
    } catch (error) {
      console.log(`FAIL ${name}\n     ${error.message}`);
      process.exitCode = 1;
    }
  }
  console.log(`${passed}/${tests.length} passed`);
})();
