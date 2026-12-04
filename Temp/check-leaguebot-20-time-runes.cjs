/*
 * LEAGUEBOT's RUNES IN THE STATS on TIME (R1201-38 part B; SPEC-leaguebot-20.md, "Runes in the stats"), offline. The
 * player's own pages are read from each game's own record (U.GG's `runes`, `primaryStyle`, `subStyle`, `statShards`);
 * nothing here asks the network, and the rune ids are Riot's own (game data, not a person).
 *   npx tsc app/lib/leaguebot/runes/game-pages.ts app/lib/leaguebot/runes/rune-stats.ts app/lib/leaguebot/fixtures/mock-answers.ts --rootDir app --outDir Temp/leaguebot-20-time-runes-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-time-runes.cjs
 *
 * A. a game's own page: keystone, the first path's three, the second path's two, both paths and the three shards, in
 *    the game's order; no page from a record that holds fewer than six runes or no path; shards absent = none, said so
 * B. the pages of a sample: the same page twice is one, counted with its wins; the most taken first, a tie going to
 *    the newer; two pages on one keystone told apart by a number; the id the same on every reading
 * C. a game page counted on TIME: the time-based rune follows the timeline's minute (Gathering Storm's own table), the
 *    shards count, the runes that vary start at NONE
 * D. the mock site's ten games offer two real pages, 7 and 3, so TIME can be driven locally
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

const OUT = path.join(__dirname, 'leaguebot-20-time-runes-out');
const { pageOfGame, gamePages, gamePageId } = require(path.join(OUT, 'lib/leaguebot/runes/game-pages.js'));
const rs = require(path.join(OUT, 'lib/leaguebot/runes/rune-stats.js'));
const { mockTimeGames } = require(path.join(OUT, 'lib/leaguebot/fixtures/mock-answers.js'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};

const NAMES = new Map([
  [8112, { name: 'Electrocute' }],
  [8229, { name: 'Arcane Comet' }],
  [8226, { name: 'Manaflow Band' }],
  [8210, { name: 'Transcendence' }],
  [8236, { name: 'Gathering Storm' }],
  [8139, { name: 'Taste of Blood' }],
  [8106, { name: 'Ultimate Hunter' }],
  [8140, { name: 'Grisly Mementos' }],
  [8237, { name: 'Scorch' }],
]);
const ELECTRO = { runes: [8112, 8139, 8140, 8106, 8226, 8237], primaryStyle: 8100, subStyle: 8200, shards: [5008, 5008, 5011], win: true };
const COMET = { runes: [8229, 8226, 8210, 8236, 8139, 8106], primaryStyle: 8200, subStyle: 8100, shards: [5008, 5010, 5011], win: false };

// --- A. a game's own page ---
{
  const page = pageOfGame(ELECTRO);
  assert.deepEqual(page, { primary: 8100, keystone: 8112, minors: [8139, 8140, 8106], secondary: 8200, second: [8226, 8237], shards: [5008, 5008, 5011] });
  ok('a game gives its whole page in the game order: keystone, three, the second path two, both paths, three shards');
  assert.equal(pageOfGame({ ...ELECTRO, runes: [8112] }), null, 'a record with only a keystone (as for the other nine) gives no page');
  assert.equal(pageOfGame({ ...ELECTRO, runes: [8112, 8139, 8140, 8106, 8226] }), null, 'five runes is not a page');
  assert.equal(pageOfGame({ ...ELECTRO, subStyle: null }), null, 'no second path, no page');
  ok('no page from a record with fewer than six runes or a path missing: nothing is guessed on TIME');
  const unsharded = pageOfGame({ ...ELECTRO, shards: undefined });
  assert.deepEqual(unsharded.shards, [], 'an answer kept before the shards were asked for: no shard, none made up');
  const [one] = gamePages([{ ...ELECTRO, shards: undefined }], NAMES);
  assert.equal(one.shardsKnown, false, 'and the page says its shards are not known');
  assert.equal(gamePages([ELECTRO], NAMES)[0].shardsKnown, true, 'three shards: known');
  ok('shards missing from a record count as none, and the page says so');
}

// --- B. the pages of a sample ---
{
  const games = [COMET, ELECTRO, ELECTRO, { ...ELECTRO, win: false }, COMET, ELECTRO];
  const pages = gamePages(games, NAMES);
  assert.deepEqual(pages.map((p) => [p.page.name, p.games, p.wins]), [['Electrocute', 4, 3], ['Arcane Comet', 2, 0]]);
  ok('the same page is one page, counted with its wins, the most taken first (Electrocute 4 with 3 wins, Arcane Comet 2)');
  const tie = gamePages([COMET, ELECTRO], NAMES);
  assert.deepEqual(tie.map((p) => p.page.name), ['Arcane Comet', 'Electrocute'], 'a tie goes to the newer page (the games come newest first)');
  ok('a tie goes to the newer');
  const other = { ...ELECTRO, runes: [8112, 8139, 8140, 8106, 8226, 8236] };
  const two = gamePages([ELECTRO, ELECTRO, other], NAMES);
  assert.deepEqual(two.map((p) => p.page.name), ['Electrocute', 'Electrocute 2']);
  assert.notEqual(two[0].page.id, two[1].page.id, 'two pages on one keystone are two ids');
  ok('two pages on one keystone are told apart: "Electrocute", "Electrocute 2"');
  assert.equal(gamePages([ELECTRO], NAMES)[0].page.id, gamePages([COMET, ELECTRO], NAMES)[1].page.id, "a page's id is the same in any sample");
  assert.equal(gamePages([ELECTRO], NAMES)[0].page.id, gamePageId(pageOfGame(ELECTRO)));
  assert.notEqual(gamePageId(pageOfGame(ELECTRO)), gamePageId(pageOfGame({ ...ELECTRO, shards: [5005, 5008, 5011] })), 'other shards, another page');
  ok("a page's id names every rune and shard, so the page counted is the same on the next visit");
  const mixed = gamePages([ELECTRO, { ...ELECTRO, shards: undefined, win: false }, ELECTRO], NAMES);
  assert.deepEqual(mixed.map((p) => [p.page.name, p.games, p.wins, p.shardsKnown]), [['Electrocute', 3, 2, true]], 'a game with no shards joins the same runes with shards: one page, not "Electrocute 2"');
  const alone = gamePages([{ ...ELECTRO, shards: undefined }, { ...ELECTRO, shards: undefined }], NAMES);
  assert.deepEqual(alone.map((p) => [p.games, p.shardsKnown]), [[2, false]], 'with no sharded twin it stays, saying its shards are not known');
  ok('a game U.GG kept no shards for joins the same page that has them, so one page is never shown twice');
}

// --- C. a game page counted on TIME ---
{
  const [comet] = gamePages([COMET], NAMES);
  const at = (minute, steps = {}) => rs.runeLayer(comet.page, { level: 11, minute, steps, ranged: false, adaptiveAp: true }, NAMES);
  const storm = (layer) => layer.rows.filter((r) => r.id === 8236).reduce((sum, r) => sum + r.amount, 0);
  assert.equal(storm(at(5)), 0, 'Gathering Storm gives nothing before 10:00');
  assert.equal(storm(at(10)), 8, 'at 10:00, 8 AP');
  assert.equal(storm(at(25)), 24, 'at 25:00, 24 AP (its 20-minute step)');
  assert.equal(storm(at(30)), 48, 'at 30:00, 48 AP');
  ok("Gathering Storm follows the timeline's minute: 0 at 5:00, 8 at 10:00, 24 at 25:00, 48 at 30:00");
  const shards = at(5).rows.filter((r) => r.id >= 5000 && r.id < 6000);
  assert.deepEqual(shards.map((r) => [r.id, r.key, r.amount]), [[5008, 'ap', 9], [5010, 'msPct', 2.5], [5011, 'hp', 65]]);
  ok("the game's own shards count: 9 AP, 2.5% move speed, 65 health");
  const band = at(20).varying.find((v) => v.id === 8226);
  assert.equal(band.step, 0, 'Manaflow Band starts at NONE');
  assert.equal(at(20).rows.some((r) => r.id === 8226), false, 'and gives nothing at NONE');
  assert.ok(at(20, { 8226: 10 }).rows.some((r) => r.id === 8226 && r.key === 'mana' && r.amount === 250), 'FULL: 250 mana');
  ok('a rune that varies starts at NONE on TIME too, and counts only when raised (Manaflow Band FULL: 250 mana)');
  assert.equal(rs.runesMoved('ap', at(30).adds), true);
  assert.equal(rs.runesMoved('armor', at(30).adds), false);
  ok('the panel rows the runes moved are the ones marked *');
}

// --- D. the mock site's games ---
(async () => {
  const sample = await mockTimeGames({ name: 'MOCK PLAYER', tag: 'EUW' }, 103);
  const pages = gamePages(sample.games, NAMES);
  assert.deepEqual(pages.map((p) => [p.page.name, p.games]), [['Electrocute', 7], ['Arcane Comet', 3]]);
  assert.ok(pages.every((p) => p.shardsKnown), 'both with their shards');
  ok('the mock site offers two real pages from the ten games, Electrocute 7 and Arcane Comet 3, both with shards');
  console.log(`check-leaguebot-20-time-runes: ok (${passed} sections)`);
})();
