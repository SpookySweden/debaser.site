/*
 * The PC's guard service and its night watch pause for exactly the games Luke named (2026-12-18: "when crimson desert or
 * leage of legends is booted on the pc or server, they respectively pause their work, with leauge, continue if its just the
 * client"): a League MATCH (League of Legends.exe) and Crimson Desert (CrimsonDesert.exe) however it was started, and nothing else (the
 * older any-Steam-game rule is gone: D20, 2026-12-19, "just those games"). The League client alone, or any other program, does not pause it.
 * scripts/free-models/pc-guard/guard-service.cjs (decide, gamesIn) and night-watch.cjs (gamesIn).
 *   node Temp/check-pc-guard-games.cjs
 * CHECK_GUARD_DIR: another folder holding the two files (the red-first proof against the old ones).
 */
const assert = require('node:assert/strict');
const { join } = require('node:path');

const DIR = process.env.CHECK_GUARD_DIR || join(__dirname, '..', 'scripts', 'free-models', 'pc-guard');
const guard = require(join(DIR, 'guard-service.cjs'));
const watch = require(join(DIR, 'night-watch.cjs'));

const list = (...names) => names.map((n) => `"${n}","1234","Console","1","50,000 K"`).join('\r\n');
const quiet = list('System', 'explorer.exe', 'LeagueClient.exe', 'LeagueClientUx.exe', 'steam.exe');

for (const [name, mod] of [['the guard service', guard], ['the night watch', watch]]) {
  assert.equal(typeof mod.gamesIn, 'function', `${name} reads the process list through gamesIn`);
  assert.deepEqual(mod.gamesIn(quiet), { league: false, crimson: false }, `${name}: the League client alone and Steam itself are not a game`);
  assert.deepEqual(mod.gamesIn(list('League of Legends.exe', 'LeagueClient.exe')), { league: true, crimson: false }, `${name}: a League match counts`);
  assert.deepEqual(mod.gamesIn(list('CrimsonDesert.exe')), { league: false, crimson: true }, `${name}: Crimson Desert counts by its process, whatever launcher started it`);
  assert.deepEqual(mod.gamesIn(list('crimsondesert.exe')), { league: false, crimson: true }, `${name}: the name is not case sensitive`);
  assert.deepEqual(mod.gamesIn(list('NotCrimsonDesert.exe', 'CrimsonDesertLauncher.exe')), { league: false, crimson: false }, `${name}: a program that only has the words in its name is not the game`);
  assert.deepEqual(mod.gamesIn(''), { league: false, crimson: false }, `${name}: an empty list is quiet`);
}
const plan = (more) => guard.decide({ steam: 0, league: false, off: false, lent: false, ...more });
assert.equal(plan({ crimson: true }).state, 'paused-for-game', 'Crimson Desert stops the free models');
assert.equal(plan({ crimson: true }).stop, 'all', 'and every Ollama');
assert.equal(plan({ crimson: true }).serve, false);
assert.match(plan({ crimson: true }).why, /Crimson Desert/, 'saying which game');
assert.equal(plan({ league: true, crimson: true }).why, 'a League match', 'a League match is named first when both are up');
assert.equal(plan({ steam: 570 }).state, 'free', 'a Steam game that is neither League nor Crimson Desert does NOT stop them (Luke D20: "just those games")');
assert.equal(plan({}).serve, true, 'no game: free');
assert.equal(plan({ league: false, crimson: false }).state, 'free', 'the League client alone changes nothing');
console.log('ok: the PC guard service and the night watch pause for a League match and for Crimson Desert by process name, not for the League client alone or look-alikes; other Steam games do not');
