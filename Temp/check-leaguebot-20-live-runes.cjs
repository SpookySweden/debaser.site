/*
 * LEAGUEBOT LIVE's THEIR RUNES (R1201-38 part C; SPEC-leaguebot-20.md, "Runes in the stats"), offline. The keystone and
 * both paths come from the live answer (REAL); the rest is ASSUMED, from OP.GG's most-played page where it fits what is
 * real, else from the usual choice kept by hand. The rows below are Riot's own for 16.23.1 (game data, not a person);
 * `Temp/leaguebot-20-rune-patch-live.cjs` checks the kept choices against Riot's live list by itself.
 *   npx tsc app/lib/leaguebot/runes/live-pages.ts --rootDir app --outDir Temp/leaguebot-20-live-runes-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-live-runes.cjs
 *
 * A. OP.GG's page fits the real keystone and paths: the five runes and three shards are OP.GG's, nothing unknown
 * B. another keystone and another second path: OP.GG's page is not used at all; the usual choices kept by hand are
 * C. another keystone, the same second path: the first path's runes are kept by hand, the second path's are OP.GG's
 * D. no guide (the ask failed or there is no lane opponent): everything assumed is kept by hand (condition d)
 * E. the answer gave no keystone: OP.GG's, when its first path is the real one, marked as OP.GG's, never REAL
 * F. no paths in the answer: no page, nothing guessed
 * G. a rune that is not in its row is never shown there: OP.GG's falls back to the kept one, a kept one to "not known"
 * H. the usual choices kept by hand all sit in Riot's rows for the table's patch
 * I. the mock site's game: every player gets a page; the enemy jungler's (the guide's own matchup) is OP.GG's
 */
const assert = require('node:assert/strict');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-live-runes-out');
const lp = require(path.join(OUT, 'lib/leaguebot/runes/live-pages.js'));
const liveGame = require(path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/live-game.json'));
const guideFixture = require(path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/matchup-guide.json'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};

// Riot's rows, 16.23.1 (Data Dragon's runesReforged.json): a path, its keystones, three rows below them.
const rows = (id, ...lists) => ({ id, name: String(id), icon: '', rows: lists.map((list) => list.map((r) => ({ id: r, name: String(r), icon: '' }))) });
const PATHS = [
  rows(8100, [8112, 8128, 9923], [8126, 8139, 8143], [8137, 8140, 8141], [8135, 8105, 8106]),
  rows(8300, [8351, 8360, 8369], [8306, 8304, 8321], [8313, 8352, 8345], [8347, 8410, 8316]),
  rows(8000, [8005, 8008, 8021, 8010], [9101, 9111, 8009], [9104, 9105, 9103], [8014, 8017, 8299]),
  rows(8400, [8437, 8439, 8465], [8446, 8463, 8401], [8429, 8444, 8473], [8451, 8453, 8242]),
  rows(8200, [8214, 8229, 8230, 8992], [8224, 8226, 8275], [8210, 8234, 8233], [8237, 8232, 8236]),
];
const GUIDE = guideFixture.runes; // Conqueror: Precision [8010, 9111, 9104, 8014], Inspiration [8304, 8347], shards [5005, 5008, 5001]
const view = (page) => ({
  keystone: page.keystone && [page.keystone.id, page.keystone.mark],
  minors: page.minors.map((p) => p && [p.id, p.mark]),
  second: page.second.map((p) => [p.id, p.mark]),
  shards: page.shards.map((p) => p && [p.id, p.mark]),
});

// --- A. OP.GG's page fits ---
{
  assert.deepEqual(GUIDE, { primaryStyle: 8000, primary: [8010, 9111, 9104, 8014], subStyle: 8300, secondary: [8304, 8347], shards: [5005, 5008, 5001] }, 'the recorded guide is the page these lines expect');
  const page = lp.livePage({ keystone: 8010, primaryStyle: 8000, subStyle: 8300 }, GUIDE, PATHS);
  assert.deepEqual(view(page), {
    keystone: [8010, 'real'],
    minors: [[9111, 'opgg'], [9104, 'opgg'], [8014, 'opgg']],
    second: [[8304, 'opgg'], [8347, 'opgg']],
    shards: [[5005, 'opgg'], [5008, 'opgg'], [5001, 'opgg']],
  });
  assert.equal(lp.unknownPlaces(page), 0);
  assert.deepEqual(lp.marked(page, 'real').map((r) => r.id), [8010], 'REAL is the keystone alone (the paths are said in words)');
  ok("OP.GG's page fits the real keystone and paths: its five runes and three shards, marked as OP.GG's; the keystone REAL");
}

// --- B. nothing of OP.GG's fits ---
{
  const page = lp.livePage({ keystone: 8229, primaryStyle: 8200, subStyle: 8400 }, GUIDE, PATHS);
  assert.deepEqual(view(page), {
    keystone: [8229, 'real'],
    minors: [[8226, 'kept'], [8210, 'kept'], [8237, 'kept']],
    second: [[8473, 'kept'], [8451, 'kept']],
    shards: [[5008, 'kept'], [5008, 'kept'], [5011, 'kept']],
  });
  assert.equal(lp.marked(page, 'opgg').length, 0, "not one of OP.GG's runes on a page it doesn't fit");
  ok("another keystone and second path: OP.GG's page is not used; Arcane Comet's usual three and Resolve's usual two, kept by hand");
}

// --- C. only the second path fits ---
{
  const page = lp.livePage({ keystone: 8005, primaryStyle: 8000, subStyle: 8300 }, GUIDE, PATHS);
  assert.deepEqual(view(page).minors, [[9111, 'kept'], [9104, 'kept'], [8014, 'kept']], "OP.GG's first-path runes go with its keystone (Conqueror), not this one (Press the Attack)");
  assert.deepEqual(view(page).second, [[8304, 'opgg'], [8347, 'opgg']], "the second path is the guide's: its two are OP.GG's");
  assert.deepEqual(view(page).shards, [[5008, 'kept'], [5008, 'kept'], [5011, 'kept']], "the shards go with OP.GG's whole first path: kept by hand here");
  ok("another keystone on the same second path: the first path's runes kept by hand, the second path's OP.GG's");
}

// --- D. no guide ---
{
  const page = lp.livePage({ keystone: 8010, primaryStyle: 8000, subStyle: 8300 }, null, PATHS);
  assert.deepEqual(view(page), {
    keystone: [8010, 'real'],
    minors: [[9111, 'kept'], [9104, 'kept'], [8299, 'kept']],
    second: [[8304, 'kept'], [8347, 'kept']],
    shards: [[5008, 'kept'], [5008, 'kept'], [5011, 'kept']],
  });
  ok('no guide (the ask failed, or no lane opponent): every guess is the usual choice kept by hand, never nothing');
}

// --- E. no keystone in the answer ---
{
  const page = lp.livePage({ keystone: null, primaryStyle: 8000, subStyle: 8300 }, GUIDE, PATHS);
  assert.deepEqual(view(page).keystone, [8010, 'opgg'], "the guide's keystone, marked as OP.GG's");
  assert.equal(lp.marked(page, 'real').length, 0, 'nothing is called REAL that the game did not give');
  assert.deepEqual(view(page).minors, [[9111, 'opgg'], [9104, 'opgg'], [8014, 'opgg']]);
  const none = lp.livePage({ keystone: null, primaryStyle: 8200, subStyle: 8300 }, GUIDE, PATHS);
  assert.equal(none.keystone, null, 'the guide on another first path gives no keystone');
  assert.deepEqual(none.minors, [null, null, null], 'and with no keystone, no usual three: not known');
  assert.equal(lp.unknownPlaces(none), 4, 'the keystone and its three counted as not known');
  ok("no keystone in the answer: OP.GG's when its first path is the real one (marked OP.GG's), else not known");
}

// --- F. no paths ---
{
  assert.equal(lp.livePage({ keystone: 8010, primaryStyle: null, subStyle: 8300 }, GUIDE, PATHS), null);
  assert.equal(lp.livePage({ keystone: 8010, primaryStyle: 8000, subStyle: null }, GUIDE, PATHS), null);
  assert.equal(lp.livePage({ keystone: 8010, primaryStyle: 8000, subStyle: 8000 }, GUIDE, PATHS), null, 'one path twice is no page');
  ok('no paths in the answer: no page, nothing guessed');
}

// --- G. a rune not in its row ---
{
  const odd = { ...GUIDE, primary: [8010, 9999, 9104, 8014], secondary: [8304, 8306] };
  const page = lp.livePage({ keystone: 8010, primaryStyle: 8000, subStyle: 8300 }, odd, PATHS);
  assert.deepEqual(view(page).minors, [[9111, 'kept'], [9104, 'opgg'], [8014, 'opgg']], "a rune of OP.GG's not on Riot's rows: that row falls back to the kept one");
  assert.deepEqual(view(page).second, [[8304, 'opgg'], [8347, 'kept']], "two of OP.GG's from one row: the second is not taken; the kept one from another row is");
  const gone = lp.livePage({ keystone: 8010, primaryStyle: 8000, subStyle: 8300 }, null, PATHS.map((p) => (p.id === 8000 ? { ...p, rows: [p.rows[0], p.rows[1], p.rows[2], [{ id: 8017, name: '', icon: '' }]] } : p)));
  assert.equal(gone.minors[2], null, 'a kept rune Riot moved out of its row is not shown there: not known');
  assert.equal(lp.unknownPlaces(gone), 1);
  ok('a rune is never shown in a row it is not in: OP.GG falls back to the kept one, a kept one to "not known"');
}

// --- H. the kept choices sit in Riot's rows ---
{
  for (const path of PATHS) {
    for (const keystone of path.rows[0]) {
      const three = lp.KEPT_MINORS[keystone.id];
      assert.ok(three, `${keystone.id} has its usual three`);
      three.forEach((id, i) => assert.equal(lp.rowIn(PATHS, path.id, id), i + 1, `${id}, kept for ${keystone.id}, sits in row ${i + 1}`));
    }
    const two = lp.KEPT_SECOND[path.id];
    const at = two.map((id) => lp.rowIn(PATHS, path.id, id));
    assert.ok(at.every((row) => row >= 1) && at[0] !== at[1], `${path.id}'s usual two sit in two lower rows`);
  }
  assert.equal(Object.keys(lp.KEPT_MINORS).length, 17, 'seventeen keystones, no more');
  ok("the usual choices kept by hand all sit in Riot's rows for 16.23.1 (17 keystones, 5 paths)");
}

// --- I. the mock site's game ---
{
  const pages = liveGame.players.map((p) => lp.livePage(p, null, PATHS));
  assert.ok(pages.every((page) => page !== null && page.keystone && page.keystone.mark === 'real'), 'every player in the mock game: a page with a REAL keystone');
  const lee = liveGame.players.find((p) => p.team === 200 && p.lane === 'JUNGLE');
  const enemy = lp.livePage(lee, GUIDE, PATHS);
  assert.equal(lp.marked(enemy, 'opgg').length, 8, "the enemy jungler (the recorded guide's own matchup): eight of OP.GG's");
  const mid = liveGame.players.find((p) => p.team === 200 && p.lane === 'MID');
  assert.equal(lp.marked(lp.livePage(mid, GUIDE, PATHS), 'opgg').length, 0, "the enemy mid laner: the guide does not fit, none of OP.GG's");
  ok("the mock site's game: every player a page; the enemy jungler's from OP.GG, the enemy mid laner's kept by hand");
}

console.log(`check-leaguebot-20-live-runes: ok (${passed} sections)`);
