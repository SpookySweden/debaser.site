/*
 * LEAGUEBOT's THE CHAMPION'S USUAL (SPEC-leaguebot-20.md, feature 12), offline: U.GG's champion-wide minute table and
 * damage split read into the page's shape, the minute reader, the ranks and lane words U.GG accepts, and the gold curve
 * BUILD's SPIKES uses. On the recorded answer (champion-wide numbers: no player in it).
 *   npx tsc app/lib/leaguebot/champion-minutes.ts --rootDir app --outDir Temp/leaguebot-20-usual-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-usual.cjs
 *
 * A. the recorded answer: 51 minutes from the game's 500 gold, the numbers at 10:00, kills and deaths adding up, the
 *    damage split in shares of 100
 * B. what is no answer: U.GG's null table (a champion it has none for), no gold column, a broken number; a missing damage
 *    split leaves the minutes; a lane-only table says so in words
 * C. the numbers at a minute: 10:00, the level from XP, rounding, past the end and before the start
 * D. the ranks and lanes in U.GG's own words (the ones real asks accepted on 2026-12-05), and the player's tier as a rank
 * E. the gold curve is a copy; the answer holds numbers only, no player
 * F. the route's decision (the coordinator's conditions, 2026-12-05): the server's patch, never the browser's; champion,
 *    lane and rank against fixed lists, a 400 before any ask; a site-wide hourly ceiling on fresh asks, kept answers free
 */
const assert = require('node:assert/strict');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});
process.on('unhandledRejection', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const out = path.join(__dirname, 'leaguebot-20-usual-out', 'lib/leaguebot');
const c = require(path.join(out, 'champion-minutes.js'));
const t = require(path.join(out, 'timescale.js'));
const recorded = require(path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/champion-minutes.json'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};
const read = (data, lane = 'JUNGLE', rank = 'emerald_plus') => c.toChampionMinutes(data, 64, lane, rank);

// --- A ---
const a = read({ minutes: recorded.minutes, damage: recorded.damage });
assert.equal(a.kind, 'minutes', 'the recorded answer is minutes');
const m = a.minutes;
assert.equal(m.gold.length, 51, '51 minutes, 0 to 50');
assert.equal(m.gold[0], 500, 'minute 0 is the game\'s starting 500 gold');
assert.equal(Math.round(m.gold[10]), 3760, 'gold at 10:00 is the recorded 3,760');
assert.equal(Math.round(m.cs[10]), 57, 'CS at 10:00 is the recorded 57');
assert.equal(m.cs.length, 51, 'every column is as long as the gold');
// Averages over the games still going: late in the game (few games) a column can dip, so only the first 30 minutes.
for (const key of ['kills', 'deaths', 'wards', 'cs', 'gold']) {
  for (let i = 1; i <= 30; i += 1) assert.ok(m[key][i] >= m[key][i - 1] - 1e-9, `${key} adds up over the first 30 minutes (minute ${i})`);
}
assert.deepEqual(m.damage, { physical: 77, magic: 14, true: 9 }, 'damage split in shares of 100 (14,544 / 2,683 / 1,676)');
assert.equal(m.damage.physical + m.damage.magic + m.damage.true, 100, 'the shares make 100');
assert.equal(m.laneOnly, false, 'a champion with enough games is not lane-only');
assert.equal(m.championId, 64);
assert.equal(m.lane, 'JUNGLE');
assert.equal(m.rank, 'emerald_plus');
ok('A. the recorded answer: 51 minutes from 500 gold, 3,760 gold and 57 CS at 10:00, adding up, damage 77/14/9');

// --- B ---
assert.deepEqual(read({ minutes: null, damage: recorded.damage }), { kind: 'none' }, "U.GG's null table (Ambessa, 2026-12-05) is none");
assert.deepEqual(read({}), { kind: 'none' }, 'no table at all is none');
assert.deepEqual(read({ minutes: { csMinuteData: [0, 1] } }), { kind: 'none' }, 'no gold column is none');
assert.deepEqual(read({ minutes: { goldMinuteData: [500] } }), { kind: 'none' }, 'one minute is not a table');
assert.deepEqual(read({ minutes: { goldMinuteData: [500, 'x', 700] } }), { kind: 'none' }, 'a broken gold number is none');
const noDamage = read({ minutes: recorded.minutes, damage: null });
assert.equal(noDamage.kind, 'minutes', 'no damage split still gives the minutes');
assert.equal(noDamage.minutes.damage, null, 'and the split is null');
assert.equal(c.damageShares(0, 0, 0), null, 'nothing to share is null');
const short = read({ minutes: { goldMinuteData: [500, 600, 700], csMinuteData: [0, 2] } });
assert.deepEqual(short.minutes.cs, [0, 2, 0], 'a shorter column is filled to the gold\'s length with 0');
const laneOnly = read({ minutes: { ...recorded.minutes, isRoleOnly: true }, damage: recorded.damage });
assert.equal(laneOnly.minutes.laneOnly, true, 'U.GG\'s isRoleOnly is laneOnly');
assert.equal(c.usualWho(laneOnly.minutes, 'Lee Sin'), 'LEE SIN, JUNGLE, EMERALD AND ABOVE (TOO FEW GAMES: EVERY JUNGLE PLAYER)', 'and the words say whose numbers they really are');
assert.equal(c.usualWho(m, 'Lee Sin'), 'LEE SIN, JUNGLE, EMERALD AND ABOVE');
ok('B. none for a null table, no gold, one minute or a broken number; the minutes without a split; lane-only said in words');

// --- C ---
const at10 = c.usualAt(m, 10);
assert.equal(at10.minute, 10);
assert.equal(Math.round(at10.gold), 3760);
assert.equal(at10.level, t.levelFromXp(m.xp[10]), 'the level is Riot\'s table read from the usual XP');
assert.ok(at10.level >= 1 && at10.level <= 18 && Number.isInteger(at10.level), 'a whole level');
assert.equal(c.usualAt(m, 9.6).minute, 10, 'a minute rounds to the nearest');
assert.equal(c.usualAt(m, 50).minute, 50, 'the last minute U.GG gives');
assert.equal(c.usualAt(m, 51), null, 'past the end is null');
assert.equal(c.usualAt(m, -1), null, 'before the start is null');
ok('C. the numbers at 10:00, the level from XP, rounding, null past the end and before the start');

// --- D ---
assert.deepEqual(
  c.RANKS.map((r) => r.id),
  ['iron', 'bronze', 'silver', 'gold', 'platinum', 'emerald', 'diamond', 'master', 'grandmaster', 'challenger', 'emerald_plus'],
  "the ranks are U.GG's own tier words that real asks accepted",
);
assert.equal(c.isRankId('overall'), false, 'a word U.GG refused (500) is not a rank');
assert.equal(c.isRankId('GOLD'), false, 'U.GG\'s words are lower case');
assert.deepEqual(c.UGG_ROLE, { TOP: 'top', JUNGLE: 'jungle', MID: 'mid', BOTTOM: 'adc', SUPPORT: 'supp' }, "the lanes in U.GG's words (bottom, bot, middle and support were refused)");
assert.deepEqual(c.UGG_ROLE_NUMBER, { JUNGLE: 1, SUPPORT: 2, BOTTOM: 3, TOP: 4, MID: 5 }, "the damage split's lane numbers");
assert.equal(c.rankOfTier('GOLD'), 'gold', "STATS' tier is a rank");
assert.equal(c.rankOfTier(null), 'emerald_plus', 'unranked compares with Emerald and above');
assert.equal(c.rankOfTier('UNRANKED'), 'emerald_plus');
assert.equal(c.rankWord('master'), 'MASTER');
ok('D. ranks and lanes in the words U.GG accepts, the tier as a rank, the default');

// --- E ---
const curve = c.usualGoldCurve(m);
assert.deepEqual(curve, m.gold, 'the curve is the usual gold, minute by minute');
curve[10] = 0;
assert.notEqual(m.gold[10], 0, 'changing the curve leaves the answer as it was');
assert.deepEqual(Object.keys(m).sort(), ['championId', 'cs', 'damage', 'deaths', 'gold', 'kills', 'lane', 'laneOnly', 'rank', 'wards', 'xp'], 'numbers, the champion, lane and rank: nothing about a player');
ok('E. the gold curve is a copy; the answer names nobody');

// --- F: the route's decision (the coordinator's three conditions, 2026-12-05) ---
(async () => {
  const BOOK = { patch: '15.24.1', champions: new Set([64, 103]) };
  // A stand-in for the route: what was asked of U.GG, the book, the visitor's minute and the site's hour.
  const world = ({ kept = new Set(), allowed = true, hour = 2, bookFails = false, readFails = false } = {}) => {
    const w = { reads: [], books: 0, allows: 0, takes: 0, left: hour };
    w.decide = (query) =>
      c.decideChampionMinutes({
        params: new URLSearchParams(query),
        book: async () => {
          w.books += 1;
          if (bookFails) throw new Error('no patch');
          return BOOK;
        },
        fresh: (patch, id, lane, rank) => !kept.has(`${patch}:${id}:${lane}:${rank}`),
        allow: () => {
          w.allows += 1;
          return allowed;
        },
        ceiling: {
          take: () => {
            w.takes += 1;
            if (w.left <= 0) return false;
            w.left -= 1;
            return true;
          },
        },
        read: async (patch, id, lane, rank) => {
          // As the keeper: a kept answer comes back without asking U.GG; only a fresh one is an ask.
          const key = `${patch}:${id}:${lane}:${rank}`;
          if (kept.has(key)) return { kind: 'none' };
          if (readFails) throw new Error('U.GG down');
          w.reads.push(key);
          kept.add(key);
          return { kind: 'none' };
        },
      });
    return w;
  };

  // 1) the patch is the server's own
  const one = world();
  const asked = await one.decide('champion=64&lane=JUNGLE&rank=emerald_plus&patch=1.1.1');
  assert.equal(asked.status, 200);
  assert.deepEqual(one.reads, ['15.24.1:64:JUNGLE:emerald_plus'], "a patch the browser sends is ignored: U.GG is asked for the server's patch");
  await one.decide('champion=64&lane=JUNGLE&rank=emerald_plus&patch=9.9.9');
  assert.deepEqual(one.reads, ['15.24.1:64:JUNGLE:emerald_plus'], 'a second patch from the browser is the same kept answer, no new ask');
  ok("F1. the patch is the server's: a browser's patch neither reaches U.GG nor makes a new kept answer");

  // 2) fixed lists, 400 before anything is asked
  for (const [query, why, bookTouched] of [
    ['champion=abc&lane=JUNGLE&rank=gold', 'a champion that is not a number', false],
    ['champion=64&lane=BOT&rank=gold', 'a lane outside the five', false],
    ['champion=64&lane=jungle&rank=gold', 'a lane in the wrong case', false],
    ['champion=64&lane=JUNGLE&rank=overall', 'a rank outside the eleven', false],
    ['lane=JUNGLE&rank=gold', 'no champion', false],
    ['champion=9999&lane=JUNGLE&rank=gold', "a number that is not on the patch's champion list", true],
  ]) {
    const w = world();
    const answer = await w.decide(query);
    assert.equal(answer.status, 400, `${why} is a 400`);
    assert.deepEqual(w.reads, [], `${why}: U.GG is asked nothing`);
    assert.equal(w.allows + w.takes, 0, `${why}: neither the minute nor the hour is spent`);
    assert.equal(w.books, bookTouched ? 1 : 0, `${why}: ${bookTouched ? 'only the champion list is read' : 'not even the champion list is read'}`);
  }
  ok('F2. champion, lane and rank checked against fixed lists: anything else is a 400 before any ask');

  // 3) the site's hourly ceiling on fresh asks; kept answers don't count
  const three = world({ hour: 2 });
  assert.equal((await three.decide('champion=64&lane=JUNGLE&rank=gold')).status, 200);
  assert.equal((await three.decide('champion=64&lane=MID&rank=gold')).status, 200);
  const third = await three.decide('champion=103&lane=MID&rank=gold');
  assert.equal(third.status, 429, 'the third fresh ask past a ceiling of two is refused');
  assert.equal(third.body.error, c.WHY_CHAMPION_MINUTES_CEILING, 'and says why in words');
  assert.equal(three.reads.length, 2, 'U.GG was asked twice, not three times');
  const takesBefore = three.takes;
  const allowsBefore = three.allows;
  assert.equal((await three.decide('champion=64&lane=JUNGLE&rank=gold')).status, 200, 'a kept answer still comes back with the hour used up');
  assert.equal(three.takes, takesBefore, 'a kept answer takes nothing from the hour');
  assert.equal(three.allows, allowsBefore, "nor from the visitor's minute");
  assert.equal(c.CHAMPION_MINUTES_ASKS_PER_HOUR, 300, "the site's ceiling is 300 fresh asks an hour (SPEC table)");
  const busy = world({ allowed: false });
  assert.equal((await busy.decide('champion=64&lane=JUNGLE&rank=gold')).status, 429, "past the visitor's look-ups a minute is a 429");
  assert.equal(busy.takes, 0, "and doesn't spend the site's hour");
  assert.deepEqual(busy.reads, []);
  ok('F3. a site-wide ceiling on fresh asks (300 an hour); kept answers spend neither it nor the minute');

  // failures in plain words
  const noBook = await world({ bookFails: true }).decide('champion=64&lane=JUNGLE&rank=gold');
  assert.equal(noBook.status, 502, "Riot's champion list not loading is a 502");
  const noUgg = await world({ readFails: true }).decide('champion=64&lane=JUNGLE&rank=gold');
  assert.equal(noUgg.status, 502, "U.GG not answering is a 502");
  assert.match(noUgg.body.error, /^U\.GG didn't answer/);
  assert.deepEqual(c.championNumbers({ data: { LeeSin: { key: '64' }, Ahri: { key: '103' }, Odd: { key: 'x' } } }), new Set([64, 103]), "Data Dragon's champion list as numbers");
  ok('F4. a missing champion list or U.GG not answering is a 502 in words; the champion list read as numbers');

  console.log(`\n${passed} passed`);
})();
