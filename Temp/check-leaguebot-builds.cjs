/*
 * LEAGUEBOT's FIND A BUILD (SPEC-leaguebot-builds.md, push 1), offline, on two recorded U.GG files (Ahri, patches 16_23
 * and 16_22, cut down by the same `sliceOverview` the per-patch script runs; champion-wide numbers: nobody is named).
 *   npx tsc app/lib/leaguebot/builds/ugg-overview.ts app/lib/leaguebot/display/compact.ts app/lib/leaguebot/display/stat-words.ts --rootDir app --outDir Temp/leaguebot-builds-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-builds.cjs
 *
 * A. the decoder: Ahri mid, Emerald and above, 16_23 gives what U.GG's own page shows for that file (322,581 games; start
 *    Doran's Ring and two potions; core Luden's, Sorcerer's Shoes, Shadowflame; max Q > W > E; Flash and Ignite; shards
 *    attack speed, adaptive, health); only the world, our ranks and lanes are kept; a changed shape reads as nothing
 * B. the patch names both ways: Riot 26.23 = Data Dragon 16.23.1 = U.GG 16_23, and last patch across a year's turn
 * C. the thin-patch rule: under 1,000 games the card opens on last patch when last patch has more, and back above it
 * D. the route's decision: champion, lane and rank against fixed shapes, a 400 before any file is read; no run yet, no
 *    champion, and the found answer with both patches
 * E. the display's compact numbers and stat lines in their families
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

const out = path.join(__dirname, 'leaguebot-builds-out', 'lib/leaguebot');
const o = require(path.join(out, 'builds/ugg-overview.js'));
const { compact, full } = require(path.join(out, 'display/compact.js'));
const { statLines } = require(path.join(out, 'display/stat-words.js'));
const fixtures = path.join(__dirname, '..', 'app/lib/leaguebot/fixtures/builds');
const now = require(path.join(fixtures, 'ahri-16_23.json'));
const before = require(path.join(fixtures, 'ahri-16_22.json'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};

// A. the decoder
{
  const b = o.buildOf(now, 'MID', 'emerald_plus');
  assert.ok(b, 'Ahri mid emerald_plus reads');
  assert.equal(b.games, 322581);
  assert.ok(b.wins > 0 && b.wins < b.games);
  assert.deepEqual(b.start.items, [1056, 2003, 2003]);
  assert.deepEqual(b.core.items, [3118, 3020, 3100]);
  assert.deepEqual(b.skills.max, ['Q', 'W', 'E']);
  assert.equal(b.skills.order.length, 18);
  assert.ok(b.skills.order.every((s) => 'QWER'.includes(s)));
  assert.deepEqual([...b.spells.ids].sort((x, y) => x - y), [4, 14]);
  assert.deepEqual(b.shards.ids, [5005, 5008, 5011]);
  assert.equal(b.runes.perks.length, 6);
  assert.ok([8000, 8100, 8200, 8300, 8400].includes(b.runes.primary) && [8000, 8100, 8200, 8300, 8400].includes(b.runes.secondary) && b.runes.primary !== b.runes.secondary);
  assert.equal(b.later.length, 3);
  for (const slot of b.later) {
    assert.ok(slot.length > 0);
    for (let i = 1; i < slot.length; i += 1) assert.ok(slot[i - 1].games >= slot[i].games, 'each slot most played first');
    for (const c of slot) assert.ok(c.wins <= c.games);
  }
  ok('A1 Ahri mid, Emerald and above, 16_23: games, start, core, skills, spells, shards, runes and three later slots as U.GG shows them');

  assert.equal(now.ugg, '16_23');
  assert.equal(now.championId, 103);
  for (const lane of Object.keys(now.entries)) {
    assert.ok(['TOP', 'JUNGLE', 'MID', 'BOTTOM', 'SUPPORT'].includes(lane), `lane ${lane}`);
    for (const rank of Object.keys(now.entries[lane])) assert.ok(Object.keys(o.UGG_RANK_NUMBER).includes(rank), `rank ${rank}`);
  }
  assert.equal(Object.keys(o.UGG_RANK_NUMBER).length, 11);
  assert.ok(JSON.stringify(now).length < 40000, 'the cut-down file stays small');
  ok('A2 the cut-down file keeps only the world, our 11 ranks and the 5 lanes, and stays small');

  const raw = JSON.parse(JSON.stringify(now.entries.MID.emerald_plus));
  assert.ok(o.readEntry(raw));
  const broken = JSON.parse(JSON.stringify(raw));
  broken[3] = 'core';
  assert.equal(o.readEntry(broken), null);
  const short = JSON.parse(JSON.stringify(raw));
  short[4][2] = ['Q', 'X'];
  assert.equal(o.readEntry(short), null);
  assert.equal(o.readEntry(null), null);
  assert.equal(o.sliceOverview({ 1: {} }, '16_23', 103), null, 'no world region: nothing');
  // A file with another region listed before the world (rank 17 = Emerald and above, role 5 = mid): only the world counts.
  const elsewhere = JSON.parse(JSON.stringify(raw));
  elsewhere[0][0] = 7;
  elsewhere[0][1] = 3;
  const two = o.sliceOverview({ 1: { 17: { 5: [elsewhere, '2026-12-01T00:00:00Z'] } }, 12: { 17: { 5: [raw, '2026-12-02T00:00:00Z'] } } }, '16_23', 103);
  assert.equal(o.buildOf(two, 'MID', 'emerald_plus').runes.games, raw[0][0], 'the world region, not the first one listed');
  assert.equal(o.buildOf(null, 'MID', 'gold'), null);
  ok('A3 a changed shape reads as nothing (a slot not a list, an unknown skill letter, no world region)');
}

// B. patch names
{
  assert.equal(o.uggOfDdragon('16.23.1'), '16_23');
  assert.equal(o.ddragonOfUgg('16_23'), '16.23.1');
  assert.equal(o.riotOfUgg('16_23'), '26.23');
  assert.equal(o.uggOfRiot('26.23'), '16_23');
  assert.equal(o.uggOfRiot(o.riotOfUgg('15_1')), '15_1');
  assert.equal(o.uggOfDdragon('nonsense'), null);
  assert.equal(o.riotOfUgg('16.23'), null);
  const known = ['15_23', '15_24', '16_1', '16_2', '14_9'];
  assert.equal(o.previousUgg('16_1', known), '15_24', 'last patch across the year');
  assert.equal(o.previousUgg('16_2', known), '16_1');
  assert.equal(o.previousUgg('14_9', known), null);
  assert.equal(o.newestUgg(known), '16_2');
  assert.equal(o.newestUgg(['16_9', '16_10']), '16_10', 'numbers, not letters');
  ok('B Riot 26.23 = Data Dragon 16.23.1 = U.GG 16_23 both ways; last patch and the newest found by number, across a year');
}

// C. the thin-patch rule
{
  assert.equal(o.THIN_GAMES, 1000);
  const pick = (lane, rank, least) => o.pickPatch(o.buildOf(now, lane, rank), o.buildOf(before, lane, rank), least);
  assert.deepEqual(pick('MID', 'emerald_plus'), { open: 'current', thin: false });
  assert.deepEqual(pick('JUNGLE', 'platinum'), { open: 'previous', thin: true }, '98 games now, 149 last patch');
  assert.deepEqual(pick('JUNGLE', 'emerald_plus'), { open: 'current', thin: true }, '122 now, 77 last patch: stays');
  assert.deepEqual(pick('JUNGLE', 'grandmaster'), { open: 'current', thin: true }, 'no last patch: stays');
  const mid = o.buildOf(now, 'MID', 'emerald_plus').games;
  assert.deepEqual(pick('MID', 'emerald_plus', mid + 1).thin, true, 'one game short of the line is thin');
  assert.deepEqual(pick('MID', 'emerald_plus', mid).thin, false, 'on the line is enough');
  assert.deepEqual(o.pickPatch(null, o.buildOf(before, 'MID', 'gold')), { open: 'previous', thin: true });
  ok('C under 1,000 games the card opens on last patch only when it has more; on the line and above it stays');
}

// D. the route's decision
(async () => {
  const asked = { latest: 0, slice: 0 };
  const deps = (latest, slices) => ({
    latest: async () => {
      asked.latest += 1;
      return latest;
    },
    slice: async (ugg, id) => {
      asked.slice += 1;
      return slices[`${ugg}:${id}`] ?? null;
    },
  });
  const params = (q) => new URLSearchParams(q);
  const LATEST = { current: '16_23', previous: '16_22', read: '2026-12-05T09:00:00Z' };
  const SLICES = { '16_23:103': now, '16_22:103': before };
  for (const q of ['lane=MID&rank=gold', 'champion=abc&lane=MID&rank=gold', 'champion=0&lane=MID&rank=gold', 'champion=12345&lane=MID&rank=gold', 'champion=-1&lane=MID&rank=gold', 'champion=103&lane=MIDDLE&rank=gold', 'champion=103&rank=gold', 'champion=103&lane=MID&rank=gold_plus', 'champion=103&lane=MID', 'champion=..%2F103&lane=MID&rank=gold']) {
    const got = await o.decideBuilds({ params: params(q), ...deps(LATEST, SLICES) });
    assert.equal(got.status, 400, q);
    assert.ok(typeof got.body.error === 'string' && got.body.error.length > 0);
  }
  assert.deepEqual(asked, { latest: 0, slice: 0 }, 'nothing read for a refused ask');
  ok('D1 a champion not 1-4 digits, a lane or rank not in the lists: 400 in words, before any file is read');

  assert.deepEqual((await o.decideBuilds({ params: params('champion=103&lane=MID&rank=gold'), ...deps(null, SLICES) })).body, { kind: 'none', why: 'not-read' });
  assert.equal(asked.slice, 0, 'no run yet: no champion file opened');
  assert.deepEqual((await o.decideBuilds({ params: params('champion=799&lane=MID&rank=gold'), ...deps(LATEST, SLICES) })).body, { kind: 'none', why: 'no-champion' });
  ok('D2 before the first run: none/not-read; a champion with neither file: none/no-champion');

  const found = await o.decideBuilds({ params: params('champion=103&lane=JUNGLE&rank=platinum'), ...deps(LATEST, SLICES) });
  assert.equal(found.status, 200);
  const b = found.body;
  assert.equal(b.kind, 'found');
  assert.equal(b.championId, 103);
  assert.equal(b.current.riot, '26.23');
  assert.equal(b.previous.riot, '26.22');
  assert.equal(b.current.build.games, 98);
  assert.equal(b.previous.build.games, 149);
  assert.equal(b.open, 'previous');
  assert.equal(b.thin, true);
  const lonely = await o.decideBuilds({ params: params('champion=103&lane=MID&rank=emerald_plus'), ...deps({ ...LATEST, previous: null }, SLICES) });
  assert.equal(lonely.body.previous, null);
  assert.equal(lonely.body.open, 'current');
  assert.equal(lonely.body.thin, false);
  assert.ok(!/"(summonerName|riotId|gameName|puuid)"/i.test(JSON.stringify(found.body)), 'no player in the answer');
  ok('D3 found: both patches by Riot name, the thin rule applied, no last patch when none was read; nobody named');

  // E. display
  assert.equal(compact(48912), '48.9K');
  assert.equal(compact(1332417), '1.3M');
  assert.equal(compact(999), '999');
  assert.equal(compact(999950), '1M');
  assert.equal(compact(1000), '1K');
  assert.equal(full(48912), '48,912');
  assert.deepEqual(
    statLines({ ap: 80, msPct: 5, hp: 0, armor: 30 }).map((l) => [l.word, l.value, l.family]),
    [
      ['ABILITY POWER', '+80', 'magic'],
      ['HEALTH', '+0', 'defence'],
      ['ARMOUR', '+30', 'defence'],
      ['MOVE SPEED', '+5%', 'utility'],
    ].filter((row) => row[1] !== '+0'),
  );
  ok('E compact numbers (48.9K, 1.3M, 999) with the full one kept; stat lines in their words, values and families');

  console.log(`\n${passed} passed`);
})();
