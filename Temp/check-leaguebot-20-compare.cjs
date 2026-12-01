/*
 * LEAGUEBOT's comparisons with yourself and your lane opponent (SPEC-leaguebot-20.md, push 3a: features 9 to 11),
 * offline, against numbers written out by hand. Nothing here asks the network; every name is made up.
 *   npx tsc app/lib/leaguebot/lane-race.ts app/lib/leaguebot/spans.ts app/components/LeagueLaneRace.tsx app/components/LeagueSpans.tsx --rootDir app --outDir Temp/leaguebot-20-compare-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-compare.cjs
 *
 * A. LANE RACE: you and your lane opponent at a minute (gold, CS, XP, level, who is ahead in a sign and a word); the
 *    minutes the lead went to one of you, counted only past a floor, with what happened in the minute before; the one
 *    sentence for each of gold, CS and XP
 * B. the spans your games can be cut into (the last 10, a patch, a champion, a lane), remakes left out, and the pairs
 *    offered as one key
 * C. two spans number by number: better and worse know which way is good (fewer deaths is better); FEW GAMES instead of
 *    a difference when either side rests on fewer than five games; the difference is of the numbers as printed
 * D. WINS AGAINST LOSSES: more and less, never better and worse; the one sentence names the widest gap by a fixed rule
 * E. on screen: one sentence first, the tables that never change height before the list that does, every key and field
 *    says what it does, nothing drawn when there is no lane opponent
 */
const assert = require('node:assert/strict');
const path = require('node:path');

// The runner prints one line for a failing check: make it the reason, not the first line of the stack.
process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-compare-out');
const race = require(path.join(OUT, 'lib/leaguebot/lane-race.js'));
const spans = require(path.join(OUT, 'lib/leaguebot/spans.js'));

// --- the made-up game: you (player 0) against Rival (player 5), seven minute marks ---
const player = (name, championId, team) => ({ name, tag: 'TEST', championId, team, lane: 'MID', kills: 0, deaths: 0, assists: 0, cs: 0, gold: 0, damage: 0, damageTaken: 0, vision: 0, wards: 0, level: 1, items: [], spells: [], keystone: null });
const PLAYERS = [player('Mock', 1, 100), player('Ally', 3, 100), player('Ally Two', 4, 100), player('Ally Three', 5, 100), player('Ally Four', 6, 100), player('Rival', 2, 200), player('Foe', 7, 200), player('Foe Two', 8, 200), player('Foe Three', 9, 200), player('Foe Four', 10, 200)];
const frame = (minute, gold, cs, xp) => ({ minute, gold, cs, xp });
const FRAMES = [
  frame(0, [500, 500], [0, 0], [0, 0]),
  frame(1, [600, 650], [4, 6], [300, 280]),
  frame(2, [900, 1050], [10, 14], [700, 660]),
  frame(3, [1500, 1400], [20, 18], [1100, 1200]),
  frame(4, [1700, 1650], [28, 27], [1600, 1700]),
  frame(5, [1900, 2300], [33, 40], [2000, 2400]),
  frame(6, [2600, 2600], [45, 44], [2700, 2800]),
];
const REVIEW = {
  id: 'made-up-1',
  win: false,
  durationSec: 360,
  me: PLAYERS[0],
  opponent: PLAYERS[5],
  frames: FRAMES,
  // Two start buys, then one trip back to base at 4:10 with two things bought.
  buys: [{ itemId: 1, atSec: 0 }, { itemId: 2, atSec: 30 }, { itemId: 3, atSec: 250 }, { itemId: 4, atSec: 255 }],
  skills: [],
  runes: [],
  primaryStyle: null,
  subStyle: null,
  players: PLAYERS,
  teams: [],
  events: [
    { atSec: 100, kind: 'death', team: 200, championId: 2 },
    { atSec: 150, kind: 'kill', team: 100, championId: 2 },
    { atSec: 170, kind: 'tower', team: 100, championId: null, detail: 'outer, mid lane' },
    { atSec: 175, kind: 'tower', team: null, championId: null },
    { atSec: 200, kind: 'dragon', team: 200, championId: null, detail: 'hextech' },
  ],
  wardsPlaced: 0,
  whole: {
    minutes: [],
    kills: [
      { atSec: 100, killer: 5, victim: 0, helpers: [], x: null, y: null }, // your death: already said once, by the event
      { atSec: 150, killer: 0, victim: 5, helpers: [], x: null, y: null }, // your kill: the same
      { atSec: 160, killer: 1, victim: 5, helpers: [], x: null, y: null }, // Rival dies to someone else
      { atSec: 280, killer: 5, victim: 1, helpers: [], x: null, y: null }, // Rival kills someone else
      { atSec: 290, killer: 6, victim: 2, helpers: [], x: null, y: null }, // nothing to do with the two of you
    ],
    wards: [],
  },
};

// --- A. LANE RACE ---
assert.deepEqual(race.RACE_FLOOR, { gold: 100, cs: 3, xp: 100 }, 'a lead counts from 100 gold, 3 CS or 100 XP apart');
assert.deepEqual([race.firstRaceMinute(REVIEW), race.lastRaceMinute(REVIEW)], [0, 6]);
assert.deepEqual([race.firstRaceMinute({ ...REVIEW, frames: FRAMES.slice(2, 5) }), race.lastRaceMinute({ ...REVIEW, frames: FRAMES.slice(2, 5) })], [2, 4], 'the scale runs over the minutes there are numbers for');
assert.deepEqual(
  race.raceAt(REVIEW, 3).map((row) => [row.id, row.word, row.me, row.them, row.diff, row.lead]),
  [
    ['gold', 'GOLD', '1,500', '1,400', 100, '▲ 100 AHEAD'],
    ['cs', 'CS', '20', '18', 2, '▲ 2 AHEAD'],
    ['xp', 'XP', '1,100', '1,200', -100, '▼ 100 BEHIND'],
    // 660 XP is level 3 and 1,140 is level 4: you are 3, Rival 4.
    ['level', 'LEVEL', '3', '4', -1, '▼ 1 BEHIND'],
  ],
  'minute 3: each number for both of you, and who is ahead in a sign and a word',
);
assert.equal(race.raceAt(REVIEW, 0)[0].lead, '= LEVEL', 'the same number on both sides reads = LEVEL');
assert.equal(race.raceAt(REVIEW, 99), null, 'no numbers at that minute: nothing, not a guess');
{
  // A reading the source dropped from the middle: the scale can still stand there, and the table keeps its rows.
  const GAP = { ...REVIEW, frames: FRAMES.filter((frame) => frame.minute !== 3) };
  assert.deepEqual(
    race.raceAt(GAP, 3).map((row) => [row.id, row.me, row.them]),
    race.raceAt(REVIEW, 2).map((row) => [row.id, row.me, row.them]),
    'a minute missing from the middle shows the reading before it',
  );
  assert.equal(race.raceAt({ ...REVIEW, frames: FRAMES.slice(2, 5) }, 1), null, 'before the first reading: nothing');
  assert.equal(race.raceAt({ ...REVIEW, frames: [] }, 0), null, 'no readings at all: nothing');
}

const goldChanges = race.leadChanges(REVIEW, 'gold', 'Rival');
assert.deepEqual(
  goldChanges.map((c) => [c.minute, c.to, c.diff, c.first]),
  [
    [2, 'them', -150, true],
    [3, 'you', 100, false],
    [5, 'them', -400, false],
  ],
  'gold: 50 apart at minute 1 and 4 is nobody\'s lead; the lead is taken at 2, taken over at 3 and again at 5',
);
assert.deepEqual(goldChanges[0].why, ['you died at 1:40'], 'what happened in the minute before: your death, said once');
assert.deepEqual(goldChanges[1].why, ['you got a kill at 2:30', 'Rival died at 2:40', 'your team took a tower at 2:50 (outer, mid lane)'], 'your kill once, the opponent dying to someone else, a tower with its side: in time order');
assert.deepEqual(goldChanges[2].why, ['you were back at base at 4:10', 'Rival got a kill at 4:40'], 'a buy after the start is one trip back to base, however many things were bought');
assert.deepEqual(race.leadChanges({ ...REVIEW, whole: undefined }, 'gold', 'Rival')[1].why, ['you got a kill at 2:30', 'your team took a tower at 2:50 (outer, mid lane)'], 'without the whole game the opponent\'s own kills and deaths are not known, and not made up');
assert.deepEqual(race.minutesLed(REVIEW, 'gold'), { you: 2, them: 3, marks: 7 }, 'whoever has the lead keeps it until the other takes it');
assert.deepEqual(race.leadChanges(REVIEW, 'cs', 'Rival').map((c) => [c.minute, c.to, c.diff]), [[2, 'them', -4]], 'CS: 2 ahead at minute 3 is under the floor of 3, so the lead stays where it was');
assert.equal(race.changeWords(goldChanges[0], 'Rival'), '2:00 · RIVAL TOOK THE LEAD (▼ 150 BEHIND)');
assert.equal(race.changeWords(goldChanges[1], 'Rival'), '3:00 · YOU TOOK THE LEAD OVER (▲ 100 AHEAD)');

assert.equal(race.raceHeadline(REVIEW, 'gold', 'Rival'), "The gold lead changed hands 2 times: you held it at 2 of the game's 7 minute marks, and Rival had it from 5:00 (you were level at the end).");
assert.equal(race.raceHeadline(REVIEW, 'cs', 'Rival'), 'Rival took the CS lead at 2:00 and you never took it back: you were about level at the end (1 apart).');
assert.equal(race.raceHeadline(REVIEW, 'xp', 'Rival'), 'Rival took the XP lead at 3:00 and you never took it back: you were 100 behind at the end.');
const SHORT = { ...REVIEW, frames: [frame(0, [500, 500], [0, 0], [0, 0]), frame(1, [800, 600], [5, 4], [300, 290])] };
assert.equal(race.raceHeadline(SHORT, 'gold', 'Rival'), 'You took the gold lead at 1:00 and Rival never took it back: you were 200 ahead at the end.');
assert.deepEqual(race.leadChanges(SHORT, 'gold', 'Rival')[0].why, [], 'what you bought at the start (0:30) is not a trip back to base');
assert.equal(race.raceHeadline(SHORT, 'cs', 'Rival'), 'You and Rival were never 3 CS apart: nobody led.');
assert.equal(race.raceHeadline({ ...REVIEW, opponent: null }, 'gold', 'Rival'), 'No lane opponent is known for this game, so there is no race to show.');

// --- B. the spans ---
// 24 played games, newest first, in three groups whose numbers are the same inside a group; and one remake.
const GROUPS = {
  a: { version: '16_23', championId: 1, lane: 'MID', durationSec: 1800, kills: 6, deaths: 3, assists: 6, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60 },
  b: { version: '16_22', championId: 2, lane: 'TOP', durationSec: 1800, kills: 4, deaths: 5, assists: 4, cs: 180, gold: 10500, damage: 18000, vision: null, killParticipation: null },
  c: { version: '16_21', championId: 3, lane: 'MID', durationSec: 1200, kills: 2, deaths: 2, assists: 2, cs: 100, gold: 6000, damage: 8000, vision: 10, killParticipation: 50 },
};
let stamp = 5000;
const game = (group, win) => ({ id: `g${stamp}`, at: (stamp -= 1), win, items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [], ...GROUPS[group] });
const run = (group, wins, losses) => [...Array.from({ length: wins }, () => game(group, true)), ...Array.from({ length: losses }, () => game(group, false))];
const REMAKE = { ...game('a', false), at: 9000, durationSec: 200 };
// Group a is the newest ten (6 won, 4 lost), b the ten before (4 won, 6 lost), c the oldest four (2 won, 2 lost).
const MATCHES = [...run('c', 2, 2).reverse(), REMAKE, ...run('a', 6, 4), ...run('b', 4, 6)].map((m, i, all) => m);
// Give the three groups their order in time whatever order they were made in: a newest, then b, then c.
MATCHES.forEach((m) => {
  if (m === REMAKE) return;
  const base = m.version === '16_23' ? 3000 : m.version === '16_22' ? 2000 : 1000;
  m.at = base + (m.at % 100);
});
const NAMES = ['', 'Alpha', 'Beta', 'Gamma'];
const nameOf = (id) => NAMES[id];

assert.equal(spans.playedGames(MATCHES).length, 24, 'a game under five minutes is a remake: left out, as STATS leaves it out');
assert.ok(spans.playedGames(MATCHES).every((m, i, all) => i === 0 || all[i - 1].at >= m.at), 'newest first, whatever order they came in');
const ALL = spans.spansOf(MATCHES, nameOf);
assert.deepEqual(
  ALL.map((s) => [s.id, s.label, s.games.length]),
  [
    ['last10', 'THE LAST 10', 10],
    ['prev10', 'THE 10 BEFORE', 10],
    ['last20', 'THE LAST 20', 20],
    ['before20', 'THE GAMES BEFORE THE LAST 20', 4],
    ['patch:16_23', 'THIS PATCH (16.23)', 10],
    ['patch:16_22', 'LAST PATCH (16.22)', 10],
    ['patch:16_21', 'PATCH 16.21', 4],
    ['champion:1', 'ALPHA', 10],
    ['champion:2', 'BETA', 10],
    ['champion:3', 'GAMMA', 4],
    ['lane:MID', 'MID', 14],
    ['lane:TOP', 'TOP', 10],
  ],
  'every span the games can be cut into: by recency, patch (newest first), champion (most played first) and lane; none with no games',
);
assert.deepEqual(
  spans.presetsOf(ALL).map((p) => [p.id, p.label, p.a, p.b]),
  [
    ['recent', 'LAST 10 AGAINST THE 10 BEFORE', 'last10', 'prev10'],
    ['patch', 'THIS PATCH AGAINST LAST', 'patch:16_23', 'patch:16_22'],
    ['champions', 'ALPHA AGAINST BETA', 'champion:1', 'champion:2'],
    ['lanes', 'MID AGAINST TOP', 'lane:MID', 'lane:TOP'],
  ],
  'the pairs offered as one key each',
);
assert.deepEqual(spans.firstPair(ALL), ['last10', 'prev10'], 'it opens on the last 10 against the 10 before');
const FEW = spans.spansOf(run('a', 2, 1), nameOf);
assert.deepEqual(FEW.map((s) => s.id), ['last10', 'patch:16_23', 'champion:1', 'lane:MID'], 'three games: no "10 before", no second patch');
assert.deepEqual([spans.presetsOf(FEW), spans.firstPair(FEW)], [[], ['last10', 'patch:16_23']], 'no pair to offer: the first two spans');
assert.equal(spans.firstPair(spans.spansOf([], nameOf)), null, 'no games, no pair');
// Games read from the fallback source carry no patch: they make no nameless patch part, and no patch pair is offered.
const NO_PATCH = spans.spansOf([...run('a', 6, 4), ...run('b', 4, 6)].map((m) => ({ ...m, version: '' })), nameOf);
assert.deepEqual(NO_PATCH.filter((s) => s.id.startsWith('patch:')), [], 'no patch known: no patch part');
assert.deepEqual(NO_PATCH.map((s) => s.id).slice(0, 3), ['last10', 'prev10', 'last20'], 'the other parts are still there');
assert.ok(!spans.presetsOf(NO_PATCH).some((p) => p.id === 'patch'), 'and no patch pair');
const HALF_PATCH = spans.spansOf([...run('a', 6, 4), ...run('b', 4, 6).map((m) => ({ ...m, version: '' }))], nameOf);
assert.deepEqual(HALF_PATCH.filter((s) => s.id.startsWith('patch:')).map((s) => [s.id, s.games.length]), [['patch:16_23', 10]], 'a game with no patch joins no patch part');

// --- C. two spans number by number ---
const span = (id) => ALL.find((s) => s.id === id);
const cells = (rows) => rows.map((row) => [row.id, row.a, row.b, row.change]);
const recent = spans.compareSpans(span('last10'), span('prev10'), 'better');
assert.deepEqual(
  cells(recent),
  [
    ['winRate', '60%', '40%', '+20% ▲ BETTER'],
    // (60 + 60) / 30 against (40 + 40) / 50
    ['kda', '4.00', '1.60', '+2.40 ▲ BETTER'],
    ['kills', '6.0', '4.0', '+2.0 ▲ BETTER'],
    ['deaths', '3.0', '5.0', '-2.0 ▲ BETTER'],
    ['assists', '6.0', '4.0', '+2.0 ▲ BETTER'],
    // 210 CS in 30 minutes against 180 in 30
    ['cs', '7.0', '6.0', '+1.0 ▲ BETTER'],
    ['gold', '400', '350', '+50 ▲ BETTER'],
    ['damage', '800', '600', '+200 ▲ BETTER'],
    // The ten before come from a source with no vision score and no kill share: a dash, and no difference.
    ['vision', '1.00', '—', 'FEW GAMES'],
    ['kp', '60%', '—', 'FEW GAMES'],
    ['minutes', '30.0', '30.0', '= SAME'],
  ],
  'the last 10 against the 10 before: fewer deaths is BETTER, and a number one side does not have is not compared',
);
assert.deepEqual([recent[8].aGames, recent[8].bGames, recent[8].diff], [10, 0, null]);
assert.deepEqual(recent.map((row) => row.label), ['Win rate', 'KDA', 'Kills a game', 'Deaths a game', 'Assists a game', 'CS a minute', 'Gold a minute', 'Damage a minute', 'Vision a minute', 'Kill participation', 'Min a game'], "the words LEAGUEBOT already prints, so each takes the icon it has everywhere else");
assert.equal(spans.spansHeadline(span('last10'), span('prev10'), recent), 'THE LAST 10 (10 games) against THE 10 BEFORE (10 games): better in 8 of 9 numbers, worse in 0.');

const flipped = spans.compareSpans(span('prev10'), span('last10'), 'better');
assert.deepEqual(
  cells(flipped).slice(0, 4),
  [
    ['winRate', '40%', '60%', '-20% ▼ WORSE'],
    ['kda', '1.60', '4.00', '-2.40 ▼ WORSE'],
    ['kills', '4.0', '6.0', '-2.0 ▼ WORSE'],
    ['deaths', '5.0', '3.0', '+2.0 ▼ WORSE'],
  ],
  'the other way round: more deaths is WORSE, with a sign and a word',
);
assert.equal(spans.spansHeadline(span('prev10'), span('last10'), flipped), 'THE 10 BEFORE (10 games) against THE LAST 10 (10 games): better in 0 of 9 numbers, worse in 8.');

const thin = spans.compareSpans(span('last10'), span('before20'), 'better');
assert.ok(thin.every((row) => row.diff === null && row.change === 'FEW GAMES'), 'four games on one side: FEW GAMES on every row, never a difference');
assert.deepEqual([thin[2].a, thin[2].b, thin[2].aGames, thin[2].bGames], ['6.0', '2.0', 10, 4], 'the numbers themselves are still shown, with how many games each rests on');
assert.equal(spans.spansHeadline(span('last10'), span('before20'), thin), 'THE LAST 10 (10 games) against THE GAMES BEFORE THE LAST 20 (4 games): THE GAMES BEFORE THE LAST 20 has too few games to compare yet (5 needed on each side).');
assert.equal(spans.spansHeadline(span('last10'), span('last10'), spans.compareSpans(span('last10'), span('last10'), 'better')), 'THE LAST 10 against itself: pick a second span to see a difference.');

// The length of a game is neither better nor worse: MORE or LESS. Mid is (10 × 30 + 4 × 20) / 14 = 27.1 minutes.
const lanes = spans.compareSpans(span('lane:MID'), span('lane:TOP'), 'better');
assert.deepEqual(cells(lanes)[10], ['minutes', '27.1', '30.0', '▼ 2.9 LESS']);
assert.ok(!cells(lanes)[10][3].includes('BETTER') && !cells(lanes)[10][3].includes('WORSE'));

// --- D. WINS AGAINST LOSSES ---
const [wins, losses] = spans.winLossSpans(MATCHES);
assert.deepEqual([wins.label, wins.games.length, losses.label, losses.games.length], ['WINS', 12, 'LOSSES', 12], 'the remake is in neither');
const winRows = spans.compareSpans(wins, losses, 'more', ['winRate']);
assert.deepEqual(
  cells(winRows),
  [
    // Wins: 6 of a, 4 of b, 2 of c. Losses: 4 of a, 6 of b, 2 of c.
    // (56 + 56) / 42 against (52 + 52) / 46
    ['kda', '2.67', '2.26', '▲ 0.41 MORE'],
    ['kills', '4.7', '4.3', '▲ 0.4 MORE'],
    ['deaths', '3.5', '3.8', '▼ 0.3 LESS'],
    ['assists', '4.7', '4.3', '▲ 0.4 MORE'],
    // 2,180 CS in 340 minutes against 2,120 in 340
    ['cs', '6.4', '6.2', '▲ 0.2 MORE'],
    ['gold', '371', '362', '▲ 9 MORE'],
    ['damage', '682', '647', '▲ 35 MORE'],
    // Only the games that have a vision score: 200 in 220 minutes (8 games) against 140 in 160 (6 games).
    ['vision', '0.91', '0.88', '▲ 0.03 MORE'],
    ['kp', '58%', '57%', '▲ 1% MORE'],
    ['minutes', '28.3', '28.3', '= SAME'],
  ],
  'wins against losses, by hand: MORE and LESS, and no win rate row (it would be 100% against 0%)',
);
assert.ok(winRows.every((row) => !/BETTER|WORSE/.test(row.change)), 'never BETTER or WORSE between wins and losses');
assert.deepEqual([winRows[7].aGames, winRows[7].bGames], [8, 6], 'a number says how many games it rests on, not how many the span has');
assert.equal(spans.winLossHeadline(wins, losses, winRows), 'Your 12 wins against 12 losses: the widest gap is KDA, 2.67 in wins and 2.26 in losses.', 'the widest gap for its size, by a fixed rule');
{
  const [w, l] = spans.winLossSpans([...run('a', 3, 8)]);
  assert.equal(spans.winLossHeadline(w, l, spans.compareSpans(w, l, 'more', ['winRate'])), 'Your 3 wins against 8 losses: too few wins to set the two against each other yet (5 needed on each side).');
  const [w1, l1] = spans.winLossSpans([...run('a', 6, 1)]);
  assert.equal(spans.winLossHeadline(w1, l1, spans.compareSpans(w1, l1, 'more', ['winRate'])), 'Your 6 wins against 1 loss: too few losses to set the two against each other yet (5 needed on each side).');
  const [w2, l2] = spans.winLossSpans([...run('a', 5, 5)]);
  assert.equal(spans.winLossHeadline(w2, l2, spans.compareSpans(w2, l2, 'more', ['winRate'])), 'Your 5 wins against 5 losses: every number reads the same in both.');
}

// --- E. on screen ---
{
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const LaneRace = require(path.join(OUT, 'components/LeagueLaneRace.js'));
  const Spans = require(path.join(OUT, 'components/LeagueSpans.js'));
  const el = React.createElement;
  const openAll = { isOpen: () => true, isNew: () => false, flip() {}, allOpen: true, toggleAll() {} };
  const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  const headline = (html, id) => text((html.match(new RegExp(`<p[^>]*data-headline="${id}"[^>]*>(.*?)</p>`)) || [])[1] || '');
  const count = (html, pattern) => (html.match(pattern) || []).length;
  const said = (html) => {
    assert.equal(count(html, /<button/g), count(html, /<button[^>]*data-explain="/g), 'every key says what it does');
    assert.equal(count(html, /<(input|select)/g), count(html, /<(input|select)[^>]*data-explain="/g), 'and every field');
  };

  // LANE RACE under an opened game. With no item list loaded the opponent is CHAMPION 2.
  assert.deepEqual(LaneRace.racePlan(REVIEW), [{ id: 'race', mark: '7' }]);
  assert.deepEqual(LaneRace.racePlan({ ...REVIEW, opponent: null }), [], 'no lane opponent: no section in the plan');
  assert.equal(renderToStaticMarkup(el(LaneRace.default, { review: { ...REVIEW, opponent: null }, data: null, chunks: openAll })), '', 'and nothing drawn');
  const raceHtml = renderToStaticMarkup(el(LaneRace.default, { review: REVIEW, data: null, chunks: openAll }));
  assert.ok(raceHtml.includes('data-chunk="review:race"'), 'the race section');
  assert.equal(headline(raceHtml, 'review-race'), race.raceHeadline(REVIEW, 'gold', 'CHAMPION 2'), 'it opens on gold, one sentence first');
  assert.ok(raceHtml.indexOf('data-headline="review-race"') < raceHtml.indexOf('data-race-slider'), 'the sentence comes before the scale');
  assert.equal(count(raceHtml, /<p class="invisible[^"]*" aria-hidden="true">/g), 3, 'the sentence box holds all three measures unseen, so picking another moves nothing');
  assert.ok(/<input[^>]*type="range"[^>]*min="0"[^>]*max="6"[^>]*value="6"/.test(raceHtml) && /aria-valuetext="Minute 6"/.test(raceHtml), 'a real range input (arrows, Home and End work by themselves); a game shorter than ten minutes opens at its end');
  assert.deepEqual((raceHtml.match(/data-race-row="\w+"/g) || []).map((m) => m.slice(15, -1)), ['gold', 'cs', 'xp', 'level'], 'always the same four rows');
  assert.ok(text(raceHtml).includes('= LEVEL'), 'level at the end, in a sign and a word');
  assert.deepEqual((raceHtml.match(/data-race-change="\d+"/g) || []).map((m) => Number(m.slice(18, -1))), [2, 3, 5]);
  assert.ok(raceHtml.indexOf('data-race-table') < raceHtml.indexOf('data-race-changes'), 'the table, which never changes height, stands before the list, which does');
  assert.ok(/<button[^>]*aria-pressed="true"[^>]*data-race-measure="gold"/.test(raceHtml) && /<button[^>]*aria-pressed="false"[^>]*data-race-measure="cs"/.test(raceHtml), 'the measure key says it is pressed');
  assert.ok(text(raceHtml).includes('IN THE MINUTE BEFORE: YOU DIED AT 1:40.'), 'what had just happened, beside the change');
  said(raceHtml);
  // A game where nobody led on gold says so instead of an empty list.
  const flat = renderToStaticMarkup(el(LaneRace.default, { review: { ...REVIEW, frames: FRAMES.slice(0, 2) }, data: null, chunks: openAll }));
  assert.ok(/data-race-none/.test(flat) && !/data-race-changes/.test(flat) && text(flat).includes('NOBODY LED ON GOLD IN THIS GAME.'));

  // STATS: wins against losses, and any two spans.
  assert.deepEqual(Spans.spanPlan(MATCHES).map((p) => p.id), ['winloss', 'spans']);
  assert.notEqual(Spans.spanPlan(MATCHES)[0].mark, Spans.spanPlan(MATCHES.slice(1))[0].mark, 'the mark changes when the games do');
  const data = { champions: new Map(NAMES.map((name, id) => [id, { name }])) };
  const html = renderToStaticMarkup(el(Spans.default, { matches: MATCHES, data, chunks: openAll }));
  for (const id of ['winloss', 'spans']) assert.ok(html.includes(`data-chunk="stats:${id}"`), `the ${id} section`);
  assert.equal(headline(html, 'stats-winloss'), spans.winLossHeadline(wins, losses, winRows));
  assert.equal(headline(html, 'stats-spans'), spans.spansHeadline(span('last10'), span('prev10'), recent), 'it opens on the last 10 against the 10 before');
  assert.equal(count(html, /data-span-row="/g), 10 + 11, 'ten rows for wins and losses, eleven for two spans: the same rows whatever is picked');
  assert.deepEqual((html.match(/data-span-preset="\w+"/g) || []).map((m) => m.slice(18, -1)), ['recent', 'patch', 'champions', 'lanes']);
  assert.ok(/<button[^>]*aria-pressed="true"[^>]*data-span-preset="recent"/.test(html) && /<button[^>]*aria-pressed="false"[^>]*data-span-preset="patch"/.test(html), 'the pair on screen is the pressed key');
  assert.equal(count(html, /<option /g), 24, 'two pickers, each with all twelve spans');
  assert.ok(text(html).includes('THE LAST 10 (10)') && text(html).includes('GAMMA (4)'), 'each span in a picker says how many games it holds');
  assert.ok(text(html).includes('FEW GAMES (10 AND 0)') && text(html).includes('FEWER THAN 5 GAMES ON EITHER SIDE'), 'a row that cannot be compared says so with both counts, and the rule is said under the table');
  assert.ok(!/<th[^>]*>(?:<!-- -->)?THE LAST 10/.test(html), 'the column heads are fixed words, never a span\'s name: picking another pair cannot wrap a head and push the rows down');
  assert.ok(html.indexOf('data-headline="stats-spans"') < html.indexOf('data-span-presets') && html.indexOf('data-span-presets') < html.indexOf('data-span-table="spans"'), 'sentence, then the keys, then the table');
  said(html);
  const none = renderToStaticMarkup(el(Spans.default, { matches: [], data, chunks: openAll }));
  assert.equal(headline(none, 'stats-spans'), 'Not enough games yet to set one part of them against another.');
  assert.equal(headline(none, 'stats-winloss'), 'Your 0 wins against 0 losses: too few wins to set the two against each other yet (5 needed on each side).');
}

console.log('compare: lane race, spans, two spans number by number, wins against losses and screen all hold');
