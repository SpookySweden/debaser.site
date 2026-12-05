/*
 * LEAGUEBOT LIVE's HOW THEY PLAY THE FIRST 15 (SPEC-leaguebot-20.md, feature 15), offline: the summary of an enemy's
 * first fifteen minutes, its sentences, and the route's decision (never before the game has started, an enemy only,
 * inside the visitor's limit and the site's hourly ceiling). On the recorded whole game (renamed, no real identifiers).
 *   npx tsc app/lib/leaguebot/first-fifteen.ts --rootDir app --outDir Temp/leaguebot-20-first15-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-first15.cjs
 *
 * A. a place in words from the player's own side: their own, or the other team's
 * B. one recorded game: the first back, gold and CS at 10:00, the two early deaths with their places, no kills
 * C. two games: the place named most often, with how many times, for kills and for deaths
 * D. games without places (not opened whole): the places say they didn't come; no games: every line says so
 * E. the route's decision: no game, a game not started, an ally, an asker not in the game, the visitor's limit, the
 *    site's ceiling, a kept answer (nothing counted), the source failing, and the enemy taken from the game itself
 * F. the answer carries numbers and places only, no player's name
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

const f = require(path.join(__dirname, 'leaguebot-20-first15-out', 'lib/leaguebot/first-fifteen.js'));
const whole = require(path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/match-review-whole.json'));
const liveGame = require(path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/live-game.json'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};
const texts = (summary) => f.firstFifteenLines(summary).map((l) => `${l.key}: ${l.text}`);

(async () => {
  // --- A ---
  assert.equal(f.ownPlaceWords(500, 500, 100), 'their own base');
  assert.equal(f.ownPlaceWords(500, 500, 200), "the other team's base");
  assert.equal(f.ownPlaceWords(7000, 1000, 100), 'bottom lane, their own side');
  assert.equal(f.ownPlaceWords(14000, 9000, 100), "bottom lane, the other team's side");
  assert.equal(f.ownPlaceWords(4000, 7500, 200), "the other team's top-side jungle");
  assert.equal(f.ownPlaceWords(9866, 4414, 100), 'the dragon pit');
  ok("a place in words from the player's own side: their own, or the other team's");

  // --- B ---
  const one = f.firstFifteen([whole]);
  assert.deepEqual(
    { back: one.firstBackSec, gold: one.goldAt10, cs: one.csAt10, deaths: one.deaths, kills: one.kills, places: one.placeGames },
    { back: 190, gold: 3338, cs: 93, deaths: [{ atSec: 525, where: 'the river, top side' }, { atSec: 898, where: "mid lane, the other team's side" }], kills: [], places: 1 },
  );
  assert.deepEqual(texts(one), [
    'back: FIRST BACK: USUALLY AT 3:10 (SEEN IN 1 OF 1 GAME)',
    'ten: AT 10:00: 3,338 GOLD AND 93 CS (THE MIDDLE OF 1 GAME)',
    'deaths: DEATHS BEFORE 15:00: 2 IN 1 GAME, EACH IN A DIFFERENT PLACE',
    'kills: KILLS BEFORE 15:00: NONE IN 1 GAME',
  ]);
  ok('one recorded game: first back 3:10, 3,338 gold and 93 CS at 10:00, two early deaths with their places, no kills');

  // --- C ---
  const asEight = { ...whole, me: whole.players[8] };
  const two = f.firstFifteen([whole, asEight]);
  assert.deepEqual(texts(two).slice(2), [
    'deaths: DEATHS BEFORE 15:00: 4 IN 2 GAMES, MOST OFTEN BOTTOM LANE, THEIR OWN SIDE (2)',
    'kills: KILLS BEFORE 15:00: 4 IN 2 GAMES, MOST OFTEN BOTTOM LANE, THEIR OWN SIDE (3)',
  ]);
  assert.deepEqual(f.mostOften([{ atSec: 1, where: 'a' }, { atSec: 2, where: 'b' }]), { where: 'a', times: 1 }, 'a tie: the first named');
  assert.ok(two.kills.every((k, i) => i === 0 || two.kills[i - 1].atSec <= k.atSec), 'in time order');
  ok('two games: the place named most often, with how many times, for deaths and for kills');

  // --- D ---
  const { whole: _gone, ...light } = whole;
  assert.deepEqual(texts(f.firstFifteen([light])).slice(2), [
    "deaths: DEATHS BEFORE 15:00: THE PLACES DIDN'T COME WITH THESE GAMES",
    "kills: KILLS BEFORE 15:00: THE PLACES DIDN'T COME WITH THESE GAMES",
  ]);
  const none = f.firstFifteen([]);
  assert.equal(none.games, 0);
  assert.deepEqual(texts(none), [
    'back: FIRST BACK: NONE SEEN BEFORE 15:00 IN 0 GAMES',
    'ten: AT 10:00: NO GAME REACHED IT',
    "deaths: DEATHS BEFORE 15:00: THE PLACES DIDN'T COME WITH THESE GAMES",
    "kills: KILLS BEFORE 15:00: THE PLACES DIDN'T COME WITH THESE GAMES",
  ]);
  ok("games not opened whole: the places say they didn't come; no games at all: every line says so");

  // --- E ---
  const asker = { name: 'MOCK PLAYER', tag: 'EUW' };
  const enemyAt = liveGame.players.findIndex((p) => p.team === 100);
  const allyAt = liveGame.players.findIndex((p) => p.team === 200 && p.name !== 'MOCK PLAYER');
  const run = async (over) => {
    const seen = { allow: 0, take: 0, read: [] };
    const answer = await f.decideFirstFifteen({
      game: liveGame,
      asker,
      index: enemyAt,
      fresh: true,
      allow: () => (seen.allow++, true),
      ceiling: { take: () => (seen.take++, true) },
      whyCeiling: 'CEILING',
      read: async (enemy) => (seen.read.push(enemy), one),
      ...over,
    });
    return { ...answer, seen };
  };
  let r = await run({ game: null });
  assert.deepEqual([r.status, r.body.error, r.seen.read.length], [409, f.WHY_NO_GAME, 0]);
  r = await run({ game: { ...liveGame, lengthSec: 0 } });
  assert.deepEqual([r.status, r.body.error, r.seen.allow, r.seen.take, r.seen.read.length], [409, f.WHY_NOT_STARTED, 0, 0, 0], 'the loading screen: nobody read, nothing counted');
  r = await run({ index: allyAt });
  assert.deepEqual([r.status, r.body.error, r.seen.read.length], [409, f.WHY_NOT_ENEMY, 0], 'an ally is not read');
  r = await run({ asker: { name: 'SOMEONE ELSE', tag: 'EUW' } });
  assert.deepEqual([r.status, r.seen.read.length], [409, 0], 'an asker not in the game reads nobody');
  r = await run({ index: 10 });
  assert.deepEqual([r.status, r.seen.read.length], [409, 0], 'no eleventh player');
  r = await run({ allow: () => false });
  assert.deepEqual([r.status, r.seen.take, r.seen.read.length], [429, 0, 0], "the visitor's limit: no hourly slot taken");
  r = await run({ ceiling: { take: () => false } });
  assert.deepEqual([r.status, r.body.error, r.seen.read.length], [429, 'CEILING', 0], "the site's hourly ceiling");
  r = await run({ fresh: false });
  assert.deepEqual([r.status, r.seen.allow, r.seen.take, r.seen.read.length], [200, 0, 0, 1], 'a kept answer counts against nothing');
  r = await run({ read: async () => Promise.reject(new Error('slow')) });
  assert.equal(r.status, 502);
  r = await run({ asker: { name: 'mock player', tag: 'euw' } });
  const enemy = liveGame.players[enemyAt];
  assert.deepEqual([r.status, r.seen.read[0]], [200, { name: enemy.name, tag: enemy.tag, championId: enemy.championId }], 'the enemy is the one at that place in the game');
  ok("the decision: no game, the loading screen, an ally, a stranger asking, the visitor's limit, the ceiling, a kept answer, a failure, the enemy from the game");

  // --- F ---
  const said = JSON.stringify(two);
  for (const p of whole.players) assert.ok(!said.includes(p.name), `no player's name in the answer (${p.name})`);
  ok('the answer carries numbers and places only');

  console.log(`check-leaguebot-20-first15: ok (${passed} sections)`);
})();
