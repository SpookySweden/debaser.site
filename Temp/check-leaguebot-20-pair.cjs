/*
 * (16 TWO PLAYERS SIDE BY SIDE is held back until the push that mounts it: its parts of this check come back with it.)
 * LEAGUEBOT 20, features 14 and 16 (SPEC-leaguebot-20.md, push 4): YOU HAVE MET BEFORE and TWO PLAYERS SIDE BY SIDE,
 * offline, against numbers worked out by hand. No real person's name, Riot ID or player id: all made here.
 *   npx tsc app/lib/leaguebot/met/met-before.ts app/lib/leaguebot/stats.ts --rootDir app/lib --outDir Temp/leaguebot-20-pair-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-pair.cjs
 *
 * - 14 the champions: games, wins, losses against each enemy champion; a sign with words and a whole per cent from five
 *   games up; FEW GAMES and NO per cent under five; NOT MET; the champion on his own team is not "against"; a remade
 *   game is left out; a champion named twice is listed once; the sentence first
 * - 14 the players: with him and against him counted apart, and how HE did; the last time; matched by the stable id when
 *   both sides carry one (a changed name is still found, the same name under another id is not); without ids by name AND
 *   tag together (never the name alone, never a hidden name); he is not in his own list; the reviewed game is not
 *   "before"; a remade game is left out
 * - 16: the same champions and lanes lined up from two players' STATS numbers; a sign AND the word MORE / LESS / = SAME;
 *   FEW GAMES where either side is thin (no sign); NO NUMBER; never BETTER or WORSE, never a score, never a verdict;
 *   champions only one plays are named and not compared; swapping the sides turns every sign round
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const out = path.join(__dirname, 'leaguebot-20-pair-out', 'leaguebot');
const M = require(path.join(out, 'met', 'met-before.js'));
const S = require(path.join(out, 'stats.js'));

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};

const DAY = 24 * 3600 * 1000;
const T0 = Date.UTC(2026, 10, 20, 12);
const NAMES = { 103: 'Ahri', 89: 'Leona', 238: 'Zed', 86: 'Garen', 157: 'Yasuo', 99: 'Lux', 22: 'Ashe' };
const nameOf = (id) => NAMES[id] ?? `Champion ${id}`;

// --- made-up people ---
const ME = { name: 'Tin Whistle', tag: 'OAK' };
const meIn = { championId: 103, name: 'Tin Whistle', tag: 'OAK', lane: 'MID', team: 100 };
const enemy = (championId, name = `Stranger ${championId}`, tag = 'NOPE', over = {}) => ({ championId, name, tag, lane: null, team: 200, ...over });
const mate = (championId, name, tag, over = {}) => ({ championId, name, tag, lane: null, team: 100, ...over });

/** A made-up game of his, `days` before T0. */
const game = (n, days, win, players, over = {}) => ({
  id: `G${n}`, version: '16_23', at: T0 - days * DAY, durationSec: 1800, win, championId: 103, lane: 'MID',
  kills: 8, deaths: 3, assists: 10, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60,
  items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [meIn, ...players], ...over,
});

const history = [
  // Zed on the other team six times: four wins, two losses. Leona with him twice: one win, one loss.
  game(1, 1, true, [enemy(238, 'Moss Kettle', 'TEA1'), enemy(89)]),
  game(2, 2, true, [enemy(238, 'Moss Kettle', 'ZZZ9')]), // the same display name, another tag: another person
  game(3, 3, true, [enemy(238, 'Old Name', 'OLD', { id: 'P-77' })]),
  game(4, 4, true, [enemy(238, 'Paper Lantern', 'OWL', { id: 'P-99' })]),
  game(5, 5, false, [enemy(238, '', ''), enemy(89)]), // a hidden name
  game(6, 6, false, [enemy(238)]),
  // Zed on HIS team: not "against".
  game(7, 7, true, [mate(238, 'moss  kettle', 'tea1'), enemy(22)]),
  // A remade game: no real result.
  game(8, 8, false, [enemy(238, 'Moss Kettle', 'TEA1')], { durationSec: 200 }),
  // Yasuo five times: one win, four losses.
  game(9, 9, true, [enemy(157)]),
  game(10, 10, false, [enemy(157, 'Moss Kettle', 'TEA1')]),
  game(11, 11, false, [enemy(157)]),
  game(12, 12, false, [enemy(157)]),
  game(13, 13, false, [enemy(157)]),
  // Lux six times: three and three.
  game(14, 14, true, [enemy(99)]),
  game(15, 15, true, [enemy(99)]),
  game(16, 16, true, [enemy(99)]),
  game(17, 17, false, [enemy(99)]),
  game(18, 18, false, [enemy(99)]),
  game(19, 19, false, [enemy(99)]),
];
const rec = (result, id) => result.rows.find((r) => r.championId === id);

// --- 14, the champions ---
check('14 champions: six games against Zed, four won: a sign, the counts in words and a whole per cent', () => {
  const r = M.recordAgainst(history, [238, 89, 86], nameOf);
  assert.equal(r.games, 18);
  const zed = rec(r, 238);
  assert.deepEqual([zed.games, zed.wins, zed.losses, zed.few, zed.winPct], [6, 4, 2, false, 67]);
  assert.equal(zed.word, '▲ 4 WINS, 2 LOSSES · 67% WON');
});

check('14 champions: two games is FEW GAMES with the counts and never a percentage', () => {
  const leona = rec(M.recordAgainst(history, [238, 89, 86], nameOf), 89);
  assert.deepEqual([leona.games, leona.wins, leona.losses, leona.few, leona.winPct], [2, 1, 1, true, null]);
  assert.equal(leona.word, 'FEW GAMES · 1 WIN, 1 LOSS');
  assert.ok(!leona.word.includes('%'));
});

check('14 champions: never met says NOT MET; more losses is the down sign; level is the equals sign', () => {
  const r = M.recordAgainst(history, [86, 157, 99], nameOf);
  assert.deepEqual([rec(r, 86).games, rec(r, 86).word], [0, 'NOT MET']);
  assert.equal(rec(r, 157).word, '▼ 1 WIN, 4 LOSSES · 20% WON');
  assert.equal(rec(r, 99).word, '= 3 WINS, 3 LOSSES · 50% WON');
});

check('14 champions: the champion on his own team is not "against", and a remade game is left out', () => {
  // Zed: games 1 to 6 only. Game 7 has Zed on his team, game 8 was remade.
  assert.equal(rec(M.recordAgainst(history, [238], nameOf), 238).games, 6);
  // Ashe was on the other team once (game 7).
  assert.equal(rec(M.recordAgainst(history, [22], nameOf), 22).word, 'FEW GAMES · 1 WIN, 0 LOSSES');
});

check('14 champions: the order given is kept, a champion named twice is listed once', () => {
  const r = M.recordAgainst(history, [99, 238, 99, 86], nameOf);
  assert.deepEqual(r.rows.map((row) => row.championId), [99, 238, 86]);
});

check('14 champions: the sentence first, for some met, none met, few, no games and no enemies', () => {
  assert.equal(M.recordAgainst(history, [238, 89, 86], nameOf).headline, 'You have played against 2 of these 3 champions in your last 18 games. Most often Zed: 4 wins, 2 losses in 6 games.');
  assert.equal(M.recordAgainst(history, [86], nameOf).headline, 'You have not played against any of these champions in your last 18 games.');
  assert.equal(M.recordAgainst(history, [89, 86], nameOf).headline, 'You have played against 1 of these 2 champions in your last 18 games. Most often Leona: 2 games, too few for a percentage.');
  assert.equal(M.recordAgainst([], [238], nameOf).headline, 'No games read yet, so there is no record against these champions.');
  assert.equal(M.recordAgainst(history, [], nameOf).headline, 'No enemy champions to look up yet.');
});

// --- 14, the players ---
const live = (name, tag, championId, team, over = {}) => ({ name, tag, championId, team, ...over });
const NOW = { now: T0 };

check('14 players: with him and against him counted apart, how HE did, and the last time', () => {
  const r = M.metPlayers(history, ME, [live('Tin Whistle', 'OAK', 103, 100), live('Moss Kettle', 'TEA1', 103, 200)], nameOf, NOW);
  assert.equal(r.lines.length, 1);
  const line = r.lines[0];
  assert.deepEqual(line.withHim, { games: 1, wins: 1, losses: 0 });
  assert.deepEqual(line.againstHim, { games: 2, wins: 1, losses: 1 });
  assert.deepEqual(line.last, { gameId: 'G1', at: T0 - DAY, withHim: false, win: true, theirChampionId: 238 });
  assert.equal(line.by, 'riot-id');
  assert.equal(line.text, 'Moss Kettle#TEA1 (Ahri): WITH YOU 1 GAME (YOU WON 1, LOST 0) · AGAINST YOU 2 GAMES (YOU WON 1, LOST 1) · LAST TIME YESTERDAY: AGAINST YOU ON ZED, YOU WON');
  assert.equal(r.headline, '1 player in this game was in your last 18 games.');
});

check('14 players: never the name alone (another tag is another person); case and spaces do not matter', () => {
  const other = M.metPlayers(history, ME, [live('Moss Kettle', 'ZZZ9', 103, 200)], nameOf, NOW).lines[0];
  assert.equal(other.againstHim.games + other.withHim.games, 1); // game 2 only
  assert.equal(M.metPlayers(history, ME, [live('Moss Kettle', 'QQQ', 103, 200)], nameOf, NOW).lines.length, 0);
  assert.equal(M.metPlayers(history, ME, [live('MOSS KETTLE', 'Tea1', 103, 200)], nameOf, NOW).lines[0].againstHim.games, 2);
});

check('14 players: the stable id decides when both carry one (a new name is found, the same name under another id is not)', () => {
  const renamed = M.metPlayers(history, ME, [live('New Name', 'NEW', 86, 200, { id: 'P-77' })], nameOf, NOW);
  assert.equal(renamed.lines.length, 1);
  assert.deepEqual([renamed.lines[0].by, renamed.lines[0].last.gameId], ['id', 'G3']);
  assert.equal(M.metPlayers(history, ME, [live('Paper Lantern', 'OWL', 86, 200, { id: 'P-88' })], nameOf, NOW).lines.length, 0);
  // No id on the live side: name and tag together still find the player whose past entry has one.
  assert.equal(M.metPlayers(history, ME, [live('Paper Lantern', 'OWL', 86, 200)], nameOf, NOW).lines[0].by, 'riot-id');
  assert.equal(M.samePlayer({ id: 'A', name: 'x', tag: 'y' }, { id: 'A', name: 'z', tag: 'w' }), 'id');
  assert.equal(M.samePlayer({ id: 'A', name: 'x', tag: 'y' }, { id: 'B', name: 'x', tag: 'y' }), null);
  assert.equal(M.samePlayer({ id: '  ', name: 'x', tag: 'yy' }, { id: 'B', name: 'X', tag: 'YY' }), 'riot-id');
});

check('14 players: a hidden name matches nobody; he is not in his own list; nobody met says so', () => {
  assert.equal(M.metPlayers(history, ME, [live('', '', 238, 200)], nameOf, NOW).lines.length, 0);
  assert.equal(M.metPlayers(history, ME, [live('tin whistle', 'oak', 103, 100)], nameOf, NOW).lines.length, 0);
  assert.equal(M.metPlayers(history, ME, [live('Quiet Harbour', 'SEA', 86, 200)], nameOf, NOW).headline, 'Nobody in this game was in your last 18 games.');
  assert.equal(M.metPlayers([], ME, [live('Moss Kettle', 'TEA1', 103, 200)], nameOf, NOW).headline, 'No earlier games read yet, so nobody here can be placed.');
});

check('14 players: the game being reviewed is not "before"; a remade game is left out; no clock, no day written', () => {
  const r = M.metPlayers(history, ME, [live('Moss Kettle', 'TEA1', 238, 200)], nameOf, { exceptGameId: 'G1', now: T0 });
  assert.deepEqual([r.games, r.lines[0].againstHim.games, r.lines[0].withHim.games], [17, 1, 1]);
  assert.deepEqual([r.lines[0].last.gameId, r.lines[0].last.withHim], ['G7', true]);
  assert.ok(r.lines[0].text.endsWith('LAST TIME 7 DAYS AGO: WITH YOU ON ZED, YOU WON'));
  // Game 8 (remade) holds Moss Kettle too: three real games in all, never four.
  const all = M.metPlayers(history, ME, [live('Moss Kettle', 'TEA1', 238, 200)], nameOf).lines[0];
  assert.equal(all.withHim.games + all.againstHim.games, 3);
  assert.ok(all.text.includes('LAST TIME: AGAINST YOU ON ZED, YOU WON'));
  assert.deepEqual([M.daysAgo(T0, T0 - 3600000), M.daysAgo(T0, T0 - DAY), M.daysAgo(T0, T0 - 3 * DAY), M.daysAgo(null, T0)], ['TODAY', 'YESTERDAY', '3 DAYS AGO', '']);
});

check('14 players: most games together first', () => {
  const r = M.metPlayers(history, ME, [live('Moss Kettle', 'ZZZ9', 86, 200), live('Moss Kettle', 'TEA1', 99, 200)], nameOf, NOW);
  assert.deepEqual(r.lines.map((l) => l.player.tag), ['TEA1', 'ZZZ9']);
  assert.equal(r.headline, '2 players in this game were in your last 18 games.');
});

console.log(`${passed} checks passed: LEAGUEBOT 20, features 14 and 16 (met before, two players side by side).`);
