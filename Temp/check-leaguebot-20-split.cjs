/*
 * LEAGUEBOT 12b, THE DAMAGE SPLIT (SPEC-leaguebot-20.md), offline: OP.GG's site rows read into the split, the REVIEW game
 * found in a page of games by champion, start and length (OP.GG's ids are not Riot's), the lane opponent by champion on
 * the other team, the percents and the headline words, and the one page asked. Made-up rows: no player in them.
 *   npx tsc app/lib/leaguebot/opgg-site.ts --rootDir app --outDir Temp/leaguebot-20-split-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-split.cjs
 *
 * A. the split: physical, magic, true as what is left (never below 0), towers, objectives, taken, mitigated
 * B. the match: a wrong champion, a start 6 minutes off, a length 60 seconds off and a remake are all refused; a start
 *    4 minutes off and a length 25 seconds off are taken; of two that fit, the closer start wins
 * C. a game without the split's numbers is "bare", not a split of zeros
 * D. the lane opponent: by champion on the OTHER team only; none known, none shown
 * E. percents add up to 100; the headline's words (MOSTLY, MIXED, none)
 * F. one page: ended_at just after the game's start (with the slack), on OP.GG's site host
 * G. the answer holds numbers and champion ids only: no name
 */
const assert = require('node:assert/strict');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const s = require(path.join(__dirname, 'leaguebot-20-split-out', 'lib/leaguebot', 'opgg-site.js'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};

const START = Date.parse('2026-12-05T12:00:00Z');
const TARGET = { championId: 103, opponentChampionId: 7, startedAt: START, durationSec: 1800 };
const stats = (physical, magic, total, more = {}) => ({
  physical_damage_dealt_to_champions: physical,
  magic_damage_dealt_player: magic,
  total_damage_dealt_to_champions: total,
  damage_dealt_to_turrets: 3000,
  damage_dealt_to_objectives: 9000,
  total_damage_taken: 20000,
  damage_self_mitigated: 11000,
  ...more,
});
const player = (champion, team, st, name = 'MADE UP') => ({ champion_id: champion, team_key: team, position: 'MID', summoner: { game_name: name, tagline: 'XX' }, stats: st });
const game = (over = {}) => ({
  created_at: new Date(START + 90_000).toISOString(),
  game_length_second: 1804,
  is_remake: false,
  participants: [player(103, 'BLUE', stats(4800, 15200, 21400)), player(7, 'RED', stats(13100, 2200, 16900)), player(1, 'BLUE', stats(9000, 3000, 12500)), player(2, 'RED', stats(9000, 3000, 12500))],
  ...over,
});
const page = (...games) => ({ data: games });
const read = (answer, target = TARGET) => s.toOpggDamageSplit(answer, target);

// A. the split
{
  const a = read(page(game()));
  assert.equal(a.kind, 'split');
  assert.deepEqual([a.split.me.physical, a.split.me.magic, a.split.me.true, a.split.me.total], [4800, 15200, 1400, 21400]);
  assert.deepEqual([a.split.me.turrets, a.split.me.objectives, a.split.me.taken, a.split.me.mitigated], [3000, 9000, 20000, 11000]);
  assert.equal(a.split.opponent.true, 1600);
  const over = read(page(game({ participants: [player(103, 'BLUE', stats(9000, 9000, 17000))] })));
  assert.equal(over.split.me.true, 0, 'true is never below 0');
  const none = read(page(game({ participants: [player(103, 'BLUE', { physical_damage_dealt_to_champions: 1, magic_damage_dealt_player: 1, total_damage_dealt_to_champions: 2 })] })));
  assert.equal(none.split.me.turrets, null, 'a missing tower number is null, not 0');
  ok('A. physical, magic, true as the remainder (never below 0), towers, objectives, taken, mitigated');
}

// B. the match
{
  assert.equal(read(page(game({ participants: [player(55, 'BLUE', stats(1, 1, 2))] }))).kind, 'missing', 'a wrong champion is refused');
  assert.equal(read(page(game({ created_at: new Date(START + 6 * 60_000).toISOString() }))).kind, 'missing', 'a start 6 minutes off is refused');
  assert.equal(read(page(game({ created_at: new Date(START - 6 * 60_000).toISOString() }))).kind, 'missing', 'a start 6 minutes early is refused');
  assert.equal(read(page(game({ game_length_second: 1860 }))).kind, 'missing', 'a length 60 seconds off is refused');
  assert.equal(read(page(game({ is_remake: true }))).kind, 'missing', 'a remake is refused');
  assert.equal(read(page(game({ created_at: new Date(START + 4 * 60_000).toISOString() }))).kind, 'split', 'a start 4 minutes off is taken');
  assert.equal(read(page(game({ game_length_second: 1775 }))).kind, 'split', 'a length 25 seconds off is taken');
  const near = game({ created_at: new Date(START + 30_000).toISOString(), participants: [player(103, 'BLUE', stats(100, 200, 400))] });
  const far = game({ created_at: new Date(START + 4 * 60_000).toISOString() });
  assert.equal(read(page(far, near)).split.me.total, 400, 'of two that fit, the closer start wins');
  assert.equal(read(page()).kind, 'missing');
  assert.equal(read(null).kind, 'missing');
  ok('B. champion, start (5 minutes) and length (30 seconds) must all agree; remakes out; the closest start wins');
}

// C. bare
{
  const bare = read(page(game({ participants: [player(103, 'BLUE', { total_damage_dealt_to_champions: 21400 })] })));
  assert.equal(bare.kind, 'bare');
  ok('C. a game without physical/magic is "bare", never a split of zeros');
}

// D. the lane opponent
{
  const mirror = read(page(game({ participants: [player(103, 'BLUE', stats(1, 1, 2)), player(7, 'BLUE', stats(5, 5, 10))] })));
  assert.equal(mirror.split.opponent, null, 'the opponent champion on my own team is not my lane opponent');
  assert.equal(read(page(game()), { ...TARGET, opponentChampionId: null }).split.opponent, null, 'no opponent known, none shown');
  assert.equal(read(page(game()), { ...TARGET, opponentChampionId: 99 }).split.opponent, null, 'an opponent not in the game, none shown');
  ok('D. the lane opponent only by champion on the other team');
}

// E. percents and the headline
{
  assert.deepEqual(s.splitPercents({ physical: 4800, magic: 15200, true: 1400 }), { physical: 22, magic: 71, true: 7 });
  assert.deepEqual(s.splitPercents({ physical: 13100, magic: 2200, true: 1600 }), { physical: 78, magic: 13, true: 9 });
  assert.deepEqual(s.splitPercents({ physical: 1, magic: 1, true: 1 }), { physical: 34, magic: 33, true: 33 });
  assert.deepEqual(s.splitPercents({ physical: 0, magic: 0, true: 0 }), { physical: 0, magic: 0, true: 0 });
  for (const [p, m, t] of [[1, 2, 3], [999, 1, 0], [123, 456, 789], [5, 5, 0]]) {
    const pct = s.splitPercents({ physical: p, magic: m, true: t });
    assert.equal(pct.physical + pct.magic + pct.true, 100);
  }
  assert.equal(s.splitHeadline({ physical: 4800, magic: 15200, true: 1400 }), 'MOSTLY MAGIC: 71% MAGIC, 22% PHYSICAL, 7% TRUE');
  assert.equal(s.splitHeadline({ physical: 45, magic: 40, true: 15 }), 'MIXED: 45% PHYSICAL, 40% MAGIC, 15% TRUE');
  assert.equal(s.splitHeadline({ physical: 0, magic: 0, true: 0 }), 'NO DAMAGE TO CHAMPIONS');
  ok('E. percents add up to 100; MOSTLY over half, MIXED otherwise, words and numbers together');
}

// F. one page
{
  const region = { opgg: 'euw' };
  const url = new URL(s.opggSplitPageUrl(region, 'abcdefghijKLMNOP_-12', TARGET));
  assert.equal(url.hostname, s.OPGG_SITE_HOST);
  assert.equal(url.searchParams.get('game_type'), 'soloranked');
  const ended = Date.parse(url.searchParams.get('ended_at'));
  assert.ok(ended > START + s.SPLIT_START_SLACK_MS, 'the page begins after the latest start that could still match');
  assert.ok(ended - START <= s.SPLIT_START_SLACK_MS + 2 * 60_000, 'and not long after, so the game is in its first rows');
  assert.throws(() => s.opggSplitPageUrl(region, '../../x', TARGET), /summoner id/);
  ok('F. one page of games, starting just after this game, on OP.GG\'s site host; a bad summoner id refused');
}

// G. no name
{
  const answer = JSON.stringify(read(page(game())));
  assert.ok(!answer.includes('MADE UP') && !answer.includes('game_name') && !answer.includes('XX'), 'no name in the answer');
  ok('G. the answer holds numbers and champion ids only');
}

console.log(`\n${passed}/7 parts passed`);
