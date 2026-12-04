/*
 * LEAGUEBOT's whole game (SPEC-leaguebot-20.md, push 1: features 1 to 4), offline, against numbers written out by hand.
 * Nothing here asks the network: the recorded game is `app/lib/leaguebot/fixtures/ugg-match-whole.json`, U.GG's answer
 * to REVIEW's ask as it came, with every player renamed.
 *   npx tsc app/lib/leaguebot/sources/review.ts app/lib/leaguebot/whole-game.ts app/lib/leaguebot/zones.ts app/lib/leaguebot/review-store.ts app/components/LeagueWholeGame.tsx --rootDir app --outDir Temp/leaguebot-20-whole-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-whole.cjs
 * (`node Temp/check-leaguebot-20-whole.cjs --write` after the compile line rewrites the mock site's mapped game,
 * `fixtures/match-review-whole.json`, from the recorded answer.)
 *
 * A. the asks: the light one (TIME's ten games, the top players' games) is word for word what it was; REVIEW's adds
 *    the ten players' minutes, places, helpers, ward kinds and inhibitors; neither asks for U.GG's rating of a player
 *    (`performanceScore`, `carryPercentage`), and none comes out of the mapper even when the answer carries one
 * B. the recorded game: 28 minute marks for ten players; each player's last mark is their scoreboard (gold, level, CS,
 *    damage taken), which is what proves the players were told apart; the ten in order of gold at 15:00; kills and
 *    deaths add up to the scoreboards; your six deaths with who, how many and where in words; wards by kind and phase;
 *    dragon kinds and tower tiers; the towers each team took
 * C. a small made-up game, by hand: near and outnumbered, the gold not yet spent (an item's parts taken off its
 *    price), fights, shares, ties, the sentences
 * D. places in words
 * E. a light answer maps as it always did (no whole game, no new fields); a tower minions took; an inhibitor; players
 *    told apart by the game's own order when the rows carry no names
 * F. the mock site's mapped game is the recorded answer through the mapper, and names nobody real
 * G. a second opening of a game asks nobody; six games kept, the oldest dropped; a full, broken or absent storage still
 *    answers
 * H. on screen: the four chunks, each with its one sentence; ten rows, yours marked in words; the scale is a real
 *    range input; no whole game, no chunks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// The runner prints one line for a failing check: make it the reason, not the first line of the stack.
process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});
process.on('unhandledRejection', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-whole-out');
const FIXTURES = path.join(__dirname, '..', 'app', 'lib', 'leaguebot', 'fixtures');
const { toReview, REVIEW_QUERY, WHOLE_REVIEW_QUERY } = require(path.join(OUT, 'lib/leaguebot/sources/review.js'));
const whole = require(path.join(OUT, 'lib/leaguebot/whole-game.js'));
const { placeWords, zoneOf, mapDistance } = require(path.join(OUT, 'lib/leaguebot/zones.js'));
const store = require(path.join(OUT, 'lib/leaguebot/review-store.js'));
const LeagueWholeGame = require(path.join(OUT, 'components/LeagueWholeGame.js')).default;
const { wholePlan } = require(path.join(OUT, 'components/LeagueWholeGame.js'));

const raw = () => JSON.parse(fs.readFileSync(path.join(FIXTURES, 'ugg-match-whole.json'), 'utf8'));
const MOCK = { name: 'MOCK PLAYER', tag: 'EUW' };
const GAME = '1000000001';
const plain = (value) => JSON.parse(JSON.stringify(value));
const C = (id) => `C${id}`;

if (process.argv.includes('--write')) {
  const mapped = toReview(raw(), MOCK, GAME);
  assert.ok(mapped && mapped.whole, 'the recorded answer maps to a whole game');
  fs.writeFileSync(path.join(FIXTURES, 'match-review-whole.json'), `${JSON.stringify(mapped)}\n`);
  console.log(`written fixtures/match-review-whole.json (${JSON.stringify(mapped).length} bytes)`);
  process.exit(0);
}

// --- A. the asks ---
// `statShards` joined the same ask for R1201-38 part B (the game's own three shards, real in TIME): one field, no new ask.
const LIGHT =`query($r:String!,$n:String!,$t:String!,$id:String!,$v:String!){ match(regionId:$r,riotUserName:$n,riotTagLine:$t,matchId:$id,version:$v){ winningTeam
 matchSummary { matchDuration }
 historicalData { csDifferenceFrames { timestamp youValue oppValue } goldDifferenceFrames { timestamp youValue oppValue } xpDifferenceFrames { timestamp youValue oppValue }
  itemPath { itemId timestamp type } skillPath runes primaryStyle subStyle statShards
  teamOneOverview { kills gold towerKills dragonKills baronKills riftHeraldKills bans } teamTwoOverview { kills gold towerKills dragonKills baronKills riftHeraldKills bans }
  postGameData { riotUserName riotTagLine championId teamId role kills deaths assists cs jungleCs gold damage damageTaken visionScore wardsPlaced level items summonerSpells keystone }
  timelineData { eventType timestamp riotUserName riotTagLine victimRiotUserName victimRiotTagLine monsterType buildingType teamId }
 } } }`;
assert.equal(REVIEW_QUERY.replace(/\r\n/g, '\n'), LIGHT, "the light ask (TIME's ten games) is word for word what it was");
for (const word of ['metricsData {', 'totalGold', 'totalDamageTaken', 'position', 'assistPids', 'victimId', 'wardType', 'monsterSubtype', 'towerType', 'laneType', 'inhibitorKills']) {
  assert.ok(WHOLE_REVIEW_QUERY.includes(word), `REVIEW's ask carries ${word}`);
  if (word !== 'position') assert.ok(!REVIEW_QUERY.includes(word), `the light ask does not carry ${word}`);
}
for (const rating of ['performanceScore', 'carryPercentage']) {
  assert.ok(!REVIEW_QUERY.includes(rating) && !WHOLE_REVIEW_QUERY.includes(rating), `${rating} (U.GG's rating of a player) is never asked for`);
}
{
  // An answer that carries a rating anyway: none of it comes out.
  const rated = raw();
  for (const row of rated.match.historicalData.postGameData) Object.assign(row, { performanceScore: 9.87654, carryPercentage: 87.6543 });
  for (const row of rated.match.historicalData.metricsData) Object.assign(row, { performanceScore: 9.87654, carryPercentage: 87.6543 });
  const text = JSON.stringify(toReview(rated, MOCK, GAME));
  assert.ok(!/performanceScore|carryPercentage|9\.87654|87\.6543/.test(text), "no rating of U.GG's comes out of the mapper");
  assert.ok(!/"(score|rating|grade|performance|carry)[A-Za-z]*"\s*:/i.test(text), 'no field of a review is a score or a rating');
}

{
  // R1201-38 part B: the game's own three shards come through when the answer carries them, and nothing is made up
  // when it does not (the recorded answer predates the ask), so the mapped fixture stays as it was.
  assert.equal('shards' in toReview(raw(), MOCK, GAME), false, 'an answer with no statShards gives a review with no shards');
  const sharded = raw();
  sharded.match.historicalData.statShards = [5008, 5010, 5011];
  assert.deepEqual(toReview(sharded, MOCK, GAME).shards, [5008, 5010, 5011], "the game's statShards come through as the review's shards, in order");
}

// --- B. the recorded game ---
const review = toReview(raw(), MOCK, GAME);
assert.ok(review, 'the recorded answer maps');
assert.ok(review.whole, 'and carries the whole game');
const W = review.whole;
const at = (name) => review.players.findIndex((p) => p.name === name);
const ME = whole.meIndex(review);
assert.equal(ME, at('MOCK PLAYER'));
assert.deepEqual([review.me.team, review.me.lane, review.me.championId, review.opponent.championId, review.durationSec, review.win], [200, 'MID', 103, 55, 1621, true]);
assert.equal(W.minutes.length, 28, 'minute marks 0 to 27 (a 27:01 game): the end-of-game row is the last mark, not a mark of its own');
assert.ok(W.minutes.every((row) => row.length === 10), 'ten players at every mark');
assert.equal(whole.lastWholeMinute(review), 27);
assert.deepEqual(W.minutes[0].map((row) => row.cs), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'nobody has CS at 0:00');

// Each player's last mark is their own scoreboard: this is what proves U.GG's player numbers were matched to the right people.
review.players.forEach((p, i) => {
  const end = W.minutes[27][i];
  assert.deepEqual([end.gold, end.level, end.cs, end.taken], [p.gold, p.level, p.cs, p.damageTaken], `${p.name}'s last mark is their scoreboard`);
});
assert.deepEqual([W.minutes[27][ME].gold, W.minutes[27][ME].level, W.minutes[27][ME].cs, W.minutes[27][ME].taken], [11382, 15, 210, 23150], 'your end of the game, by hand');
assert.ok(W.minutes[27][ME].damage > review.me.damage * 2, "U.GG's per-minute damage is ALL damage (far more than the scoreboard's damage to champions): the page must not call it damage to champions");

// The ten at 15:00, in order of gold (by hand, from the recorded rows).
const GOLD_15 = [['PLAYER 8', 6259], ['PLAYER 6', 5900], ['PLAYER 4', 5815], ['PLAYER 3', 5387], ['PLAYER 7', 5368], ['PLAYER 9', 5236], ['MOCK PLAYER', 5223], ['PLAYER 2', 4886], ['PLAYER 1', 4490], ['PLAYER 5', 4480]];
assert.deepEqual(
  whole.tenAt(review, 15, 'gold').map((row) => [review.players[row.player].name, row.at.gold]),
  GOLD_15,
  'all ten at 15:00, the most gold first',
);
assert.equal(
  whole.tenHeadline(review, 15, 'gold', C),
  `At 15:00 C${review.players[at('PLAYER 8')].championId} (your team) had the most gold: 6,259, 359 more than the next. You were 7th of ten with 5,223.`,
);
assert.deepEqual([W.minutes[10][ME].gold, W.minutes[10][at('PLAYER 3')].gold], [3338, 3433], 'you and your lane opponent at 10:00');
assert.deepEqual(review.frames.find((f) => f.minute === 10).gold, [3338, 3433], "which is what U.GG's own you-against-opponent list says at 10:00");
assert.equal(whole.tenAt(review, 999, 'gold')[0].at.gold, whole.tenAt(review, 27, 'gold')[0].at.gold, 'a minute past the end is the end');

// Kills: every one, and they add up to the scoreboards.
assert.equal(W.kills.length, 42);
review.players.forEach((p, i) => {
  assert.equal(W.kills.filter((k) => k.victim === i).length, p.deaths, `${p.name}'s deaths`);
  assert.equal(W.kills.filter((k) => k.killer === i).length, p.kills, `${p.name}'s kills`);
  assert.equal(W.kills.filter((k) => k.helpers.includes(i)).length, p.assists, `${p.name}'s assists`);
});
assert.ok(W.kills.every((k, i) => i === 0 || k.atSec >= W.kills[i - 1].atSec), 'in time order');

// Your six deaths, by hand: when, who, who helped, where.
const deaths = whole.deathsOf(review, null);
const names = (list) => list.map((i) => review.players[i].name).sort();
assert.deepEqual(
  deaths.map((d) => [d.atSec, review.players[d.killer].name, names(d.helpers), d.place, d.enemies]),
  [
    [525, 'PLAYER 1', ['PLAYER 3'], 'the river, top side', 2],
    [898, 'PLAYER 3', [], 'mid lane, their side', 1],
    [970, 'PLAYER 1', ['PLAYER 4', 'PLAYER 6'], 'mid lane, your side', 3],
    [1048, 'PLAYER 1', ['PLAYER 3', 'PLAYER 6'], 'mid lane, your side', 3],
    [1241, 'PLAYER 4', ['PLAYER 1', 'PLAYER 2', 'PLAYER 3', 'PLAYER 6'], 'their top-side jungle', 5],
    [1320, 'PLAYER 4', ['PLAYER 1', 'PLAYER 6'], 'their top-side jungle', 3],
  ],
  'your deaths, one by one',
);
assert.ok(deaths.every((d) => d.pocket === null), 'without item prices the unspent gold is not guessed');
assert.ok(deaths.every((d) => d.alliesNear !== null && d.outnumbered !== null), 'every death has a place, so who was near is worked out');
assert.deepEqual([deaths[1].myGold, deaths[1].myLevel, deaths[1].killerGold], [W.minutes[14][ME].gold, W.minutes[14][ME].level, W.minutes[14][at('PLAYER 3')].gold], 'you and your killer at the minute mark before the death (14:58 reads 14:00)');
assert.equal(whole.deathWords(deaths[4], review, C), `by C${review.players[at('PLAYER 4')].championId} and 4 more, in their top-side jungle`);
assert.match(whole.deathsHeadline(deaths), /^About \d of your 6 deaths (was|were) outnumbered/);

// Wards.
assert.deepEqual(whole.wardsOf(review, ME), { trinket: 10, sight: 0, control: 0, other: 0, placed: 10, cleared: 0, phases: [3, 2, 5] });
const theirs = whole.wardsOf(review, at('PLAYER 3'));
assert.deepEqual([theirs.placed, theirs.trinket, theirs.cleared], [4, 4, 5]);
assert.equal(review.wardsPlaced, 10, "the older count of your wards agrees");
assert.equal(whole.wardsHeadline(whole.wardsOf(review, ME), theirs, 'C55'), 'You placed 10 wards (0 control) and cleared 0; C55 placed 4 (0 control) and cleared 5.');
assert.ok(W.wards.some((w) => w.kind === 'control'), 'control wards are told apart');

// Objectives: kinds, tiers, and who took them.
const dragons = review.events.filter((e) => e.kind === 'dragon').map((e) => [e.atSec, e.detail, e.team]);
assert.deepEqual(dragons, [[444, 'hextech', 100], [774, 'chemtech', 200], [1091, 'cloud', 200], [1506, 'cloud', 200]], 'each dragon with its kind');
const towers = review.events.filter((e) => e.kind === 'tower');
assert.deepEqual(towers.slice(0, 3).map((e) => [e.atSec, e.detail, e.team]), [[942, 'outer, bottom lane', 200], [1032, 'outer, top lane', 200], [1054, 'outer, mid lane', 100]]);
assert.deepEqual(towers.slice(-2).map((e) => [e.atSec, e.detail, e.team]), [[1450, 'inhibitor tower, bottom lane', 200], [1525, 'inhibitor tower, mid lane', 200]]);
assert.deepEqual([towers.filter((e) => e.team === 100).length, towers.filter((e) => e.team === 200).length], [review.teams[0].towers, review.teams[1].towers], "the towers each team took are the scoreboard's 3 and 7");
assert.deepEqual([review.teams[0].towers, review.teams[1].towers, review.teams[0].inhibitors, review.teams[1].inhibitors], [3, 7, 0, 0]);
assert.equal(review.events.filter((e) => e.kind === 'grubs').length, 1, 'the grubs once');
assert.ok(!('detail' in review.events.find((e) => e.kind === 'baron')), 'a baron has no kind to add');

// Damage: the sentence, and the minute you took the most (by hand: 14,077 at 20:00 and 16,838 at 21:00).
assert.equal(whole.damageOf(review, ME).find((m) => m.minute === 21).taken, 2761);
const share = Math.round((review.me.damage / review.players.filter((p) => p.team === 200).reduce((sum, p) => sum + p.damage, 0)) * 100);
assert.equal(whole.damageHeadline(review, ME), `You dealt ${review.me.damage.toLocaleString('en-GB')} damage to champions, ${share}% of your team's; the minute you took the most was 20:00 to 21:00, with 2,761.`);
const fights = whole.fightsOf(review, ME);
assert.ok(fights.length > 0 && fights.length <= 6, 'at most six fights');
assert.ok(fights.every((f, i) => i === 0 || f.minute > fights[i - 1].minute), 'in time order');
assert.ok(fights.some((f) => f.minute === 21), 'the heaviest minute is one of them');

// --- C. a small made-up game, by hand ---
const player = (name, team, championId, over = {}) => ({ name, tag: 'T', championId, team, lane: null, kills: 0, deaths: 0, assists: 0, cs: 0, gold: 0, damage: 0, damageTaken: 0, vision: 0, wards: 0, level: 1, items: [], spells: [], keystone: null, ...over });
const mark = (gold, level, taken, x, y, damage = 0) => ({ gold, xp: gold, cs: 0, level, damage, taken, x, y });
const small = (() => {
  const players = [player('me', 100, 1, { damage: 3000 }), player('a1', 100, 2, { damage: 2000 }), player('a2', 100, 3, { damage: 1000 }), player('e1', 200, 11), player('e2', 200, 12)];
  const far = [13000, 13000];
  const minutes = [
    [mark(500, 1, 0, 600, 600), mark(500, 1, 0, 600, 600), mark(500, 1, 0, 600, 600), mark(500, 1, 0, ...far), mark(500, 1, 0, ...far)],
    [mark(900, 2, 100, 5000, 5000, 400), mark(800, 2, 0, 6000, 5000), mark(800, 2, 0, 9000, 9000), mark(900, 2, 0, ...far), mark(800, 2, 0, ...far)],
    [mark(1500, 4, 200, 5000, 5000, 900), mark(1400, 3, 0, 6000, 5000), mark(1300, 3, 0, 9000, 9000), mark(2100, 5, 0, ...far), mark(1500, 3, 0, ...far)],
    [mark(2000, 5, 1500, 5000, 5000, 1000), mark(1900, 4, 0, 9000, 5000), mark(1800, 4, 0, 9000, 9000), mark(2600, 6, 0, ...far), mark(2000, 4, 0, ...far)],
    [mark(5000, 6, 1600, 5000, 5000, 1000), mark(2400, 5, 0, 9000, 5000), mark(2300, 5, 0, 9000, 9000), mark(4200, 7, 0, ...far), mark(2500, 5, 0, ...far)],
  ];
  const kills = [
    { atSec: 30, killer: null, victim: 0, helpers: [], x: null, y: null },
    { atSec: 70, killer: 0, victim: 3, helpers: [1], x: 5000, y: 5000 },
    { atSec: 130, killer: 3, victim: 0, helpers: [4], x: 5200, y: 5000 },
    { atSec: 200, killer: 3, victim: 0, helpers: [4], x: 5200, y: 5000 },
  ];
  const wards = [
    { atSec: 599, player: 0, kind: 'trinket', cleared: false },
    { atSec: 600, player: 0, kind: 'control', cleared: false },
    { atSec: 1199, player: 0, kind: 'sight', cleared: false },
    { atSec: 1200, player: 0, kind: 'other', cleared: false },
    { atSec: 700, player: 0, kind: 'control', cleared: true },
    { atSec: 100, player: 3, kind: 'control', cleared: false },
  ];
  const buys = [{ itemId: 100, atSec: 5 }, { itemId: 200, atSec: 60 }, { itemId: 300, atSec: 100 }, { itemId: 900, atSec: 110 }, { itemId: 400, atSec: 170 }, { itemId: 777, atSec: 175 }];
  return { id: '1', win: false, durationSec: 240, me: players[0], opponent: null, frames: [], buys, skills: [], runes: [], primaryStyle: null, subStyle: null, players, teams: [], events: [], wardsPlaced: 0, whole: { minutes, kills, wards } };
})();
const facts = (gold, from = [], consumable = false) => ({ from, completed: from.length > 0, boots: false, consumable, gold });
// 300 is built from 100 and 200; 400 from 300 and 500, and 500 (never bought) from 600 (never bought); 900 is a potion; 777 is not in the book.
const book = new Map([[100, facts(400)], [200, facts(300)], [300, facts(1100, [100, 200])], [400, facts(1300, [300, 500])], [500, facts(600, [600])], [600, facts(350)], [900, facts(50, [], true)]]);
assert.equal(whole.spentAt(small.buys, 4, book), 0);
assert.equal(whole.spentAt(small.buys, 60, book), 700, 'two parts: 400 + 300');
assert.equal(whole.spentAt(small.buys, 100, book), 1100, 'the finished item costs its price less the parts held: 1,100 - 700 = 400 more');
assert.equal(whole.spentAt(small.buys, 120, book), 1150, 'a potion is paid for and not held');
assert.equal(whole.spentAt(small.buys, 180, book), 1350, '1,300 less the 1,100 item held; the part never bought takes nothing off; an item not in the book costs nothing');

const smallDeaths = whole.deathsOf(small, book);
assert.deepEqual(
  smallDeaths.map((d) => [d.atSec, d.place, d.killer, d.enemies, d.alliesNear, d.outnumbered, d.myGold, d.myLevel, d.killerGold, d.killerLevel, d.pocket]),
  [
    // 0:30: no place, nobody on it. 500 earned at 0:00, the 400 item bought at 0:05 already paid for.
    [30, null, null, 0, null, null, 500, 1, null, null, 100],
    // 2:10 reads the 2:00 mark: one teammate 1,000 away (near), one far; two of theirs against you and one: not outnumbered. 1,500 earned, 1,150 spent.
    [130, 'mid lane, your side', 3, 2, 1, false, 1500, 4, 2100, 5, 350],
    // 3:20 reads the 3:00 mark: nobody within 2,500; two against one. 2,000 earned, 1,350 spent by 3:20 (the 2:50 buy counts).
    [200, 'mid lane, your side', 3, 2, 0, true, 2000, 5, 2600, 6, 650],
  ],
  'near, outnumbered and unspent gold, by hand',
);
assert.equal(whole.NEAR, 2500);
assert.equal(whole.deathsHeadline(smallDeaths), 'About 1 of your 3 deaths was outnumbered, and in 1 no teammate was near.');
assert.equal(whole.deathsHeadline([]), "You didn't die in this game.");
assert.equal(whole.deathsHeadline([smallDeaths[0]]), "One death: the source gave no places for them, so who was near can't be told.");
assert.equal(whole.deathWords(smallDeaths[0], small, C), 'executed (a tower or a monster)');
assert.equal(whole.deathWords(smallDeaths[1], small, C), 'by C11 and 1 more, in mid lane, your side');
assert.deepEqual(whole.deathsOf(small, null).map((d) => d.pocket), [null, null, null]);

assert.deepEqual(whole.damageOf(small, 0), [{ minute: 1, dealt: 400, taken: 100 }, { minute: 2, dealt: 500, taken: 100 }, { minute: 3, dealt: 100, taken: 1300 }, { minute: 4, dealt: 0, taken: 100 }]);
assert.deepEqual(
  whole.fightsOf(small, 0),
  [
    { minute: 1, dealt: 400, taken: 100, kills: 0, assists: 0, died: true },
    { minute: 2, dealt: 500, taken: 100, kills: 1, assists: 0, died: false },
    { minute: 3, dealt: 100, taken: 1300, kills: 0, assists: 0, died: true },
    { minute: 4, dealt: 0, taken: 100, kills: 0, assists: 0, died: true },
  ],
  'a fight is a minute where the damage you took jumped (1,300 against a usual 100), or you killed, helped or died',
);
assert.deepEqual(whole.fightsOf(small, 0, 2).map((f) => f.minute), [1, 3], 'only the heaviest are kept, in time order');
assert.deepEqual(whole.fightsOf(small, 1).map((f) => [f.minute, f.assists]), [[2, 1]], 'a teammate who only helped once has that one minute');
assert.deepEqual(whole.fightsOf(small, 2), [], 'and one who did nothing has none');
assert.equal(whole.championShare(small, 0), 0.5);
assert.equal(whole.championShare(small, 3), null, 'a team with no damage has no shares');
assert.equal(whole.damageHeadline(small, 0), "You dealt 3,000 damage to champions, 50% of your team's; the minute you took the most was 2:00 to 3:00, with 1,300.");
assert.equal(whole.tenHeadline(small, 4, 'gold', C), 'At 4:00 you had the most gold of all ten: 5,000, 800 more than C11 (their team).');
assert.equal(whole.tenHeadline(small, 2, 'gold', C), 'At 2:00 C11 (their team) had the most gold: 2,100, 600 more than the next. You were 2nd of ten with 1,500.');
// The two measures that are initials keep their capitals inside a sentence; the others are in small letters.
assert.ok(/ (the most|level on|level on the most) CS[ :]/.test(whole.tenHeadline(small, 4, 'cs', C)) && / (the most|level on|level on the most) XP[ :]/.test(whole.tenHeadline(small, 4, 'xp', C)), `CS and XP stay in capitals: "${whole.tenHeadline(small, 4, 'cs', C)}"`);
assert.ok(/ (the most|level on|level on the most) all damage[ :]/.test(whole.tenHeadline(small, 4, 'damage', C)), 'the rest are in small letters');
assert.deepEqual(whole.tenAt(small, 0, 'gold').map((row) => row.player), [0, 1, 2, 3, 4], 'a tie keeps the scoreboard order');
// Level at the top: nobody "had the most" (the review's gap 1: at 0:00 everyone has the same gold).
assert.equal(whole.tenHeadline(small, 0, 'gold', C), 'At 0:00 all ten were level on gold: 500 each.', 'everyone level: no "most", no "0 more than"');
assert.equal(whole.tenHeadline(small, 1, 'gold', C), 'At 1:00 you and 1 other were level on the most gold: 900 each.', 'you level with one other at the top');
const tiedAbove = { ...small, whole: { ...small.whole, minutes: small.whole.minutes.map((row, m) => (m === 2 ? row.map((cell, p) => (p === 4 ? { ...cell, gold: 2100 } : cell)) : row)) } };
assert.equal(whole.tenHeadline(tiedAbove, 2, 'gold', C), 'At 2:00 2 players were level on the most gold: 2,100 each. You were 3rd of ten with 1,500.', 'two others level above you');
// A kill in the part-minute after the last mark belongs to the last row, which holds the end's totals (gap 3).
const lateKill = { ...small, whole: { ...small.whole, kills: [...small.whole.kills, { atSec: 250, killer: 0, victim: 4, helpers: [], x: null, y: null }] } };
assert.deepEqual(whole.fightsOf(lateKill, 0).find((f) => f.minute === 4), { minute: 4, dealt: 0, taken: 100, kills: 1, assists: 0, died: true }, 'a kill after the last whole minute counts in the last row');
assert.deepEqual(whole.fightsOf(lateKill, 0).find((f) => f.minute === 3).kills, 0, 'and in no earlier one');
assert.deepEqual(whole.wardsOf(small, 0), { trinket: 1, sight: 1, control: 1, other: 1, placed: 4, cleared: 1, phases: [1, 2, 1] }, '9:59 is the first phase, 10:00 the second, 19:59 the second, 20:00 the third; a cleared ward is not a placed one');
assert.equal(whole.wardsHeadline(whole.wardsOf(small, 0), null, null), 'You placed 4 wards (1 control) and cleared 1.');
const noWhole = { ...small, whole: undefined };
assert.deepEqual([whole.deathsOf(noWhole, book), whole.damageOf(noWhole, 0), whole.fightsOf(noWhole, 0), whole.tenAt(noWhole, 3, 'gold')], [[], [], [], []], 'no whole game, nothing made up');
assert.equal(whole.tenHeadline(noWhole, 3, 'gold', C), 'No minute-by-minute numbers for all ten players in this game.');

// --- D. places in words ---
const PLACES = [
  [1000, 1000, 100, 'your base'],
  [13800, 13800, 100, 'their base'],
  [13800, 13800, 200, 'your base'],
  [9866, 4414, 100, 'the dragon pit'],
  [5007, 10471, 200, 'the baron pit'],
  [1000, 9000, 100, 'top lane, your side'],
  [9000, 13800, 100, 'top lane, their side'],
  [9000, 1000, 100, 'bottom lane, your side'],
  [13800, 9000, 200, 'bottom lane, your side'],
  [6000, 6000, 100, 'mid lane, your side'],
  [8500, 8500, 100, 'mid lane, their side'],
  [5500, 9000, 100, 'the river, top side'],
  [9300, 5600, 100, 'the river, bottom side'],
  [4000, 7000, 100, 'your top-side jungle'],
  [7000, 4000, 200, 'their bottom-side jungle'],
  [10800, 7800, 100, 'their bottom-side jungle'],
  [7800, 10800, 200, 'your top-side jungle'],
];
for (const [x, y, team, words] of PLACES) assert.equal(placeWords(x, y, team), words, `${x},${y} for team ${team}`);
assert.equal(zoneOf(7400, 7400).kind, 'lane');
assert.equal(mapDistance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);

// --- E. the light answer, and the edges of the whole one ---
const WIDE_ONLY = ['pid', 'victimId', 'assistPids', 'killerId', 'monsterSubtype', 'towerType', 'laneType', 'wardType', 'position'];
const light = raw();
delete light.match.historicalData.metricsData;
delete light.match.historicalData.teamOneOverview.inhibitorKills;
delete light.match.historicalData.teamTwoOverview.inhibitorKills;
for (const e of light.match.historicalData.timelineData) for (const key of WIDE_ONLY) delete e[key];
const lightReview = toReview(light, MOCK, GAME);
assert.ok(lightReview && !('whole' in lightReview), 'a light answer has no whole game');
assert.ok(lightReview.events.every((e) => !('detail' in e) && e.kind !== 'inhibitor'), 'and no kinds, tiers or inhibitors');
assert.ok(lightReview.teams.every((t) => !('inhibitors' in t)));
{
  // The light answer is the whole one with the new parts left out, and nothing else different.
  const stripped = plain(review);
  delete stripped.whole;
  for (const e of stripped.events) delete e.detail;
  for (const t of stripped.teams) delete t.inhibitors;
  assert.deepEqual(plain(lightReview), stripped, 'a light answer maps exactly as it did');
  assert.deepEqual(wholePlan(lightReview), []);
}
{
  // A tower minions took (nobody on it) and an inhibitor.
  const edge = raw();
  const blank = { assistPids: null, buildingType: null, killerId: null, laneType: null, monsterSubtype: null, monsterType: null, pid: null, position: null, riotTagLine: '', riotUserName: null, teamId: null, towerType: null, victimId: null, victimRiotTagLine: '', victimRiotUserName: 'Unknown Summoner', wardType: null };
  edge.match.historicalData.timelineData.push(
    { ...blank, eventType: 'building_kill', timestamp: 1600000, buildingType: 'tower_building', towerType: 'nexus_turret', laneType: 'mid_lane', teamId: 100 },
    { ...blank, eventType: 'building_kill', timestamp: 1601000, buildingType: 'inhibitor_building', laneType: 'bot_lane', teamId: 100, killerId: 8, riotUserName: 'MOCK PLAYER', riotTagLine: 'EUW' },
    { ...blank, eventType: 'building_kill', timestamp: 1602000, buildingType: 'inhibitor_building', laneType: 'top_lane', teamId: 200 },
  );
  const mapped = toReview(edge, MOCK, GAME);
  const built = (list) => list.filter((e) => e.atSec >= 1600 && e.atSec <= 1602 && (e.kind === 'tower' || e.kind === 'inhibitor'));
  assert.deepEqual(built(mapped.events).map((e) => [e.atSec, e.kind, e.detail, e.team]), [[1600, 'tower', 'nexus tower, mid lane', 200], [1601, 'inhibitor', 'bottom lane', 200], [1602, 'inhibitor', 'top lane', 100]], 'a building nobody was on goes to the team that did not lose it');
  // The same three in a light answer: the tower as before (no team known), no inhibitors.
  const lightEdge = plain(edge);
  delete lightEdge.match.historicalData.metricsData;
  for (const e of lightEdge.match.historicalData.timelineData) for (const key of WIDE_ONLY) delete e[key];
  const lightMapped = toReview(lightEdge, MOCK, GAME);
  assert.deepEqual(built(lightMapped.events).map((e) => [e.atSec, e.kind, e.team]), [[1600, 'tower', null]], 'a light answer keeps its old reading of a tower nobody was on');
  assert.ok(lightMapped.events.every((e) => e.kind !== 'inhibitor'));
}
{
  // Rows without names: the game's own order (team 100 then 200, each top, jungle, mid, bottom, support) tells the players apart.
  const nameless = raw();
  for (const row of nameless.match.historicalData.metricsData) {
    row.riotUserName = null;
    row.riotTagLine = null;
  }
  assert.deepEqual(plain(toReview(nameless, MOCK, GAME).whole), plain(W), 'the same whole game from the order alone');
  // No names and no lanes: they can't be told apart, so no whole game is made up.
  for (const row of nameless.match.historicalData.postGameData) row.role = null;
  const lost = toReview(nameless, MOCK, GAME);
  assert.ok(lost && !('whole' in lost), 'players that cannot be told apart: no whole game');
}
{
  // A minute with no row of its own keeps the one before; a kill whose victim is not one of the ten is left out.
  const gappy = raw();
  const h = gappy.match.historicalData;
  h.metricsData = h.metricsData.filter((row) => !(row.pid === 8 && Math.round(row.timestamp / 60000) === 12 && row.timestamp < 27 * 60000));
  h.timelineData.push({ eventType: 'champion_kill', timestamp: 5000, pid: 1, victimId: 77, assistPids: [2, 99], position: [{ x: 1, y: 2 }] });
  const mapped = toReview(gappy, MOCK, GAME).whole;
  assert.deepEqual(mapped.minutes[12][ME], mapped.minutes[11][ME], 'a missing minute keeps the mark before it');
  assert.deepEqual(mapped.minutes[13][ME], W.minutes[13][ME]);
  assert.equal(mapped.kills.length, 42);
}

// --- F. the mock site's mapped game ---
const mappedText = fs.readFileSync(path.join(FIXTURES, 'match-review-whole.json'), 'utf8');
assert.deepEqual(JSON.parse(mappedText), plain(review), "the mock site's game is the recorded answer through the mapper (rewrite it with --write)");
const NAMES = ['MOCK PLAYER', 'PLAYER 1', 'PLAYER 2', 'PLAYER 3', 'PLAYER 4', 'PLAYER 5', 'PLAYER 6', 'PLAYER 7', 'PLAYER 8', 'PLAYER 9'];
assert.deepEqual(review.players.map((p) => p.name).sort(), [...NAMES].sort(), 'ten made-up names');
assert.ok(review.players.every((p) => p.tag === 'EUW'));
{
  const rawGame = raw().match.historicalData;
  const people = new Set();
  for (const row of [...rawGame.postGameData, ...rawGame.metricsData, ...rawGame.timelineData]) {
    for (const key of ['riotUserName', 'victimRiotUserName']) if (typeof row[key] === 'string' && row[key] !== '') people.add(row[key]);
  }
  // U.GG's own placeholder on an event with no victim (a ward, a monster, a tower) is not a person.
  people.delete('Unknown Summoner');
  assert.deepEqual([...people].sort(), [...NAMES].sort(), 'every name anywhere in the recorded answer is one of the ten made-up ones');
  assert.ok(!/"(matchId|puuid|summonerId|accountId|riotId)"/i.test(JSON.stringify(raw())), 'the recorded answer carries no id of the game or of a player');
}

// --- G. a second opening asks nobody ---
const shelf = () => {
  const map = new Map();
  return { map, getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => void map.set(key, String(value)) };
};
const main = async () => {
  assert.equal(store.reviewKey('EUW', ' Some One ', 'TaG', '42'), 'EUW:42:some one#tag');
  assert.equal(store.REVIEWS_KEPT, 6);
  assert.notEqual(store.REVIEWS_KEY, store.MOCK_REVIEWS_KEY, 'the mock site keeps its games apart');
  const s = shelf();
  let asked = 0;
  const ask = (id) => async () => {
    asked += 1;
    return { ...review, id };
  };
  const first = await store.reviewThrough(s, store.REVIEWS_KEY, 'k1', ask('1'));
  const second = await store.reviewThrough(s, store.REVIEWS_KEY, 'k1', ask('1'));
  assert.equal(asked, 1, 'the second opening of the same game asks nobody');
  assert.deepEqual(plain(second), plain(first), 'and shows the same game, whole game and all');
  assert.ok(second.whole.minutes.length === 28);
  await store.reviewThrough(s, store.REVIEWS_KEY, 'k2', ask('2'));
  assert.equal(asked, 2, 'another game is asked for');
  assert.equal(await store.keptReview(s, store.MOCK_REVIEWS_KEY, 'k1'), null, 'a game kept for the live site is not the mock site\'s');
  for (let n = 3; n <= 7; n += 1) await store.reviewThrough(s, store.REVIEWS_KEY, `k${n}`, ask(String(n)));
  assert.equal(store.keptReview(s, store.REVIEWS_KEY, 'k1'), null, 'six are kept: the oldest goes when a seventh comes');
  assert.deepEqual(JSON.parse(s.map.get(store.REVIEWS_KEY)).map((entry) => entry.key), ['k2', 'k3', 'k4', 'k5', 'k6', 'k7']);
  asked = 0;
  await store.reviewThrough(s, store.REVIEWS_KEY, 'k1', ask('1'));
  assert.equal(asked, 1, 'a dropped game is asked for again');
  assert.deepEqual([...s.map.keys()], [store.REVIEWS_KEY], 'one key in this browser, nothing else written');

  // A storage with room for two games keeps two; one that refuses everything, or throws on reading, still answers.
  const one = JSON.stringify([{ key: 'k1', review }]).length;
  const tight = shelf();
  const inner = tight.setItem;
  tight.setItem = (key, value) => {
    if (String(value).length > one * 2 + 200) throw new Error('QuotaExceededError');
    inner(key, value);
  };
  for (let n = 1; n <= 4; n += 1) await store.reviewThrough(tight, store.REVIEWS_KEY, `k${n}`, ask(String(n)));
  assert.deepEqual(JSON.parse(tight.map.get(store.REVIEWS_KEY)).map((entry) => entry.key), ['k3', 'k4'], 'a full storage keeps the newest that fit');
  const refusing = { getItem: () => null, setItem: () => { throw new Error('SecurityError'); } };
  assert.equal((await store.reviewThrough(refusing, store.REVIEWS_KEY, 'k1', ask('9'))).id, '9');
  const throwing = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('SecurityError'); } };
  assert.equal((await store.reviewThrough(throwing, store.REVIEWS_KEY, 'k1', ask('9'))).id, '9');
  assert.equal((await store.reviewThrough(null, store.REVIEWS_KEY, 'k1', ask('9'))).id, '9', 'no storage at all: asked, answered');
  const junk = shelf();
  junk.map.set(store.REVIEWS_KEY, '{"not":"a list"}');
  assert.equal(store.keptReview(junk, store.REVIEWS_KEY, 'k1'), null);
  junk.map.set(store.REVIEWS_KEY, JSON.stringify([{ key: 'k1', review: { id: 7 } }, 'x', null]));
  assert.equal(store.keptReview(junk, store.REVIEWS_KEY, 'k1'), null, 'something that is not a review is not handed back as one');
  await assert.rejects(store.reviewThrough(shelf(), store.REVIEWS_KEY, 'k1', async () => { throw new Error('U.GG did not answer'); }), /did not answer/, 'a failed ask is not kept and not hidden');
  assert.equal(store.browserStorage(), null, 'no browser here, no storage');
  {
    // REVIEW keeps only an answer that carries the whole game: a thin one is asked for again next time.
    const thin = shelf();
    asked = 0;
    const hasWhole = (r) => r.whole !== undefined;
    await store.reviewThrough(thin, store.REVIEWS_KEY, 'k1', async () => { asked += 1; return lightReview; }, hasWhole);
    await store.reviewThrough(thin, store.REVIEWS_KEY, 'k1', ask('1'), hasWhole);
    await store.reviewThrough(thin, store.REVIEWS_KEY, 'k1', ask('1'), hasWhole);
    assert.equal(asked, 2, 'a thin answer is not kept; the whole one that follows is');
  }

  // --- H. on screen ---
  const el = React.createElement;
  const openAll = { isOpen: () => true, isNew: () => false, flip() {}, allOpen: true, toggleAll() {} };
  const html = renderToStaticMarkup(el(LeagueWholeGame, { review, data: null, chunks: openAll }));
  const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const headline = (id) => text((html.match(new RegExp(`<p[^>]*data-headline="${id}"[^>]*>(.*?)</p>`)) || [])[1] || '');
  const N = (id) => `CHAMPION ${id}`;
  assert.deepEqual(wholePlan(review).map((p) => p.id), ['ten', 'deaths', 'wards', 'damage']);
  for (const id of ['ten', 'deaths', 'wards', 'damage']) assert.ok(html.includes(`data-chunk="review:${id}"`), `the ${id} chunk`);
  assert.equal(headline('whole-ten'), whole.tenHeadline(review, 15, 'gold', N), 'ALL TEN opens at 15:00, most gold first, with its one sentence');
  assert.equal(headline('whole-deaths'), whole.deathsHeadline(deaths));
  assert.equal(headline('whole-wards'), whole.wardsHeadline(whole.wardsOf(review, ME), theirs, N(55)));
  assert.equal(headline('whole-damage'), whole.damageHeadline(review, ME));
  assert.equal((html.match(/data-whole-row="me"/g) || []).length, 1);
  assert.equal((html.match(/data-whole-row="ally"/g) || []).length, 4);
  assert.equal((html.match(/data-whole-row="enemy"/g) || []).length, 5);
  assert.ok(/data-whole-row="me".*?\(YOU\)/.test(html), 'your row says (YOU) in words, not by colour alone');
  assert.ok(/<input[^>]*type="range"[^>]*min="0"[^>]*max="27"[^>]*value="15"/.test(html), 'the scale is a real range input (arrows, Home and End work by themselves)');
  assert.ok(/aria-label="Minute of the game, for all ten players"/.test(html) && /aria-valuetext="Minute 15"/.test(html));
  assert.ok(/<button[^>]*aria-pressed="true"[^>]*data-whole-sort="gold"/.test(html) && /<button[^>]*aria-pressed="false"[^>]*data-whole-sort="taken"/.test(html), 'the order keys say which is pressed');
  assert.deepEqual((html.match(/data-whole-stop="[^"]+"/g) || []).map((m) => m.slice(17, -1)), ['5', '10', '15', '20', '25', 'end'], 'stops inside this 27-minute game only');
  assert.ok(/<th[^>]*aria-sort="descending"[^>]*>.*?GOLD/.test(html));
  assert.equal((html.match(/data-whole-death/g) || []).length, 6);
  assert.ok(text(html).includes('BY CHAMPION ' + review.players[at('PLAYER 3')].championId + ', IN MID LANE, THEIR SIDE'), 'a death in words');
  assert.ok(text(html).includes('OUTNUMBERED') && !text(html).includes('GOLD NOT YET SPENT'), "before Riot's item prices load, unspent gold is left out rather than guessed");
  assert.equal((html.match(/<tr class="rule-pixel">/g) || []).length, 2, 'wards: you and your lane opponent');
  assert.equal((html.match(/data-whole-fight/g) || []).length, fights.length);
  assert.ok(text(html).includes('ALL DAMAGE COUNTS MINIONS AND MONSTERS TOO'), 'the page says what U.GG\'s per-minute damage really is');
  assert.ok(!/MOCK PLAYER|PLAYER \d/.test(text(html)), 'no player name is printed in these chunks: champions only');
  assert.equal(renderToStaticMarkup(el(LeagueWholeGame, { review: lightReview, data: null, chunks: openAll })), '', 'no whole game: nothing drawn');

  console.log('whole game: asks, mapper, arithmetic, places, store and screen all hold');
};
main();
