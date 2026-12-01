/*
 * LEAGUEBOT's TIME tab (SPEC-leaguebot-timescale.md, step 1), offline, against numbers worked out by hand.
 *   npx tsc app/lib/leaguebot/timescale.ts app/lib/leaguebot/champion-stats.ts app/lib/leaguebot/static-data.ts app/lib/leaguebot/sources/top-players.ts app/lib/leaguebot/top-players-answer.ts app/lib/leaguebot/find-help.ts app/lib/leaguebot/compare.ts --rootDir app/lib --outDir Temp/leaguebot-time-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-time.cjs
 *
 * - level from XP by Riot's table, checked against a recorded game's own end level (16 at 15,264 XP)
 * - items held: parts go into the finished item (a missing part's own parts instead), consumables left out, the cheapest
 *   sold when the bag holds more than six
 * - three made-up games averaged at minute 10 and 20 (games that ended are left out, a game with no lane opponent counts
 *   for you only), items held in at least half the games, the next finished item, the most common skill order
 * - finish times and the scale's stops (level 6, 1st and 2nd item) are medians
 * - the stat panel: Riot's growth formula (Ahri's health at 1, 9 and 18), item stats read from real Data Dragon text
 *   (ability haste and lethality, which the `stats` object lacks), attack speed and mana
 * - Data Dragon's files turned into champion stats and item recipes
 * - VS TOP PLAYERS: OP.GG's leaderboard and usual build read from its answer shape, the site-wide hourly ceiling, and a
 *   source that refuses makes the sample fail (so the route answers the fallback)
 * - step 2, the kinder start: a name typed without a tag is offered with the server's usual tag, a Riot ID not found is
 *   offered on the server its tag belongs to and the nearby ones (never the one just asked), and the browser's list of
 *   players looked up keeps five, newest first, each once, and drops what isn't a Riot ID
 * - step 3: rule 14's one suggestion (the usual first item in wins against losses, 3 games a side, 90 s apart) and its
 *   absence either side of the rule; a comparison as a sign and a word, a sentence under 5 games
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const out = path.join(__dirname, 'leaguebot-time-out', 'leaguebot');
const T = require(path.join(out, 'timescale.js'));
const S = require(path.join(out, 'champion-stats.js'));
const { buildStaticData, itemBook } = require(path.join(out, 'static-data.js'));
const TP = require(path.join(out, 'sources', 'top-players.js'));
const recorded = require(path.join(__dirname, '..', 'app', 'lib', 'leaguebot', 'fixtures', 'match-review.json'));

let passed = 0;
const pending = [];
const check = (label, fn) => {
  const r = fn();
  if (r && typeof r.then === 'function') { pending.push(r.then(() => { passed += 1; console.log(`ok - ${label}`); })); return; }
  passed += 1;
  console.log(`ok - ${label}`);
};

// --- Level from XP ---
check("Riot's XP table: level 2 at 280, 6 at 2,400, 18 at 18,360", () => {
  assert.equal(T.XP_TO_LEVEL[2], 280);
  assert.equal(T.XP_TO_LEVEL[3], 660);
  assert.equal(T.XP_TO_LEVEL[6], 2400);
  assert.equal(T.XP_TO_LEVEL[18], 18360);
  assert.equal(T.levelFromXp(0), 1);
  assert.equal(T.levelFromXp(279), 1);
  assert.equal(T.levelFromXp(280), 2);
  assert.equal(T.levelFromXp(99999), 18);
});
check('a recorded game: the last minute\'s XP gives the level U.GG says it ended on', () => {
  const last = recorded.frames[recorded.frames.length - 1];
  assert.equal(T.levelFromXp(last.xp[0]), recorded.me.level);
  assert.equal(T.levelFromXp(last.xp[1]), recorded.opponent.level);
});

// --- A made-up shop ---
// 1, 2: parts. 10, 11: finished items. 20: plain boots, 21: finished boots. 30: a potion. 5: a starter.
const book = new Map([
  [1, { from: [], completed: false, boots: false, consumable: false, gold: 400 }],
  [2, { from: [], completed: false, boots: false, consumable: false, gold: 300 }],
  [10, { from: [1, 2], completed: true, boots: false, consumable: false, gold: 2800 }],
  [11, { from: [1], completed: true, boots: false, consumable: false, gold: 3000 }],
  [20, { from: [], completed: false, boots: true, consumable: false, gold: 300 }],
  [21, { from: [20], completed: true, boots: true, consumable: false, gold: 1100 }],
  [30, { from: [], completed: false, boots: false, consumable: true, gold: 50 }],
  [5, { from: [], completed: false, boots: false, consumable: false, gold: 400 }],
]);
const buy = (itemId, atSec) => ({ itemId, atSec });

check('items held: the parts go into the finished item, the potion is left out', () => {
  const buys = [buy(5, 0), buy(30, 0), buy(1, 200), buy(2, 400), buy(10, 600)];
  assert.deepEqual(T.ownedAt(buys, 599, book), [5, 1, 2]);
  assert.deepEqual(T.ownedAt(buys, 600, book), [5, 10]);
});
check("items held: a missing part's own parts are taken instead", () => {
  const deep = new Map([
    [51, { from: [53], completed: false, boots: false, consumable: false, gold: 1200 }],
    [52, { from: [], completed: false, boots: false, consumable: false, gold: 800 }],
    [53, { from: [], completed: false, boots: false, consumable: false, gold: 400 }],
    [50, { from: [51, 52], completed: true, boots: false, consumable: false, gold: 2700 }],
  ]);
  assert.deepEqual(T.ownedAt([buy(53, 0), buy(52, 100), buy(50, 200)], 300, deep), [50]);
});
check('items held: more than six, the cheapest is taken as sold', () => {
  const many = new Map([100, 200, 300, 400, 500, 600, 700].map((gold, i) => [40 + i, { from: [], completed: false, boots: false, consumable: false, gold }]));
  const held = T.ownedAt([46, 45, 44, 43, 42, 41, 40].map((id, i) => buy(id, i)), 99, many);
  assert.equal(held.length, 6);
  assert.ok(!held.includes(40), 'the 100-gold item went');
});

// --- Three made-up games ---
const frames = (last, gold, cs, xp, opponent) =>
  Array.from({ length: last + 1 }, (_, m) => ({
    minute: m,
    gold: [500 + gold * m, opponent ? 500 + opponent * m : 0],
    cs: [cs * m, opponent ? 7 * m : 0],
    xp: [xp * m, opponent ? 380 * m : 0],
  }));
const games = [
  { id: 'g1', win: true, durationSec: 1300, frames: frames(21, 300, 8, 400, 280), skills: [...'QWEQQR'],
    buys: [buy(5, 0), buy(30, 0), buy(1, 200), buy(2, 400), buy(10, 600), buy(20, 700), buy(1, 900), buy(11, 1000), buy(21, 1100)],
    events: [{ atSec: 100, kind: 'kill' }, { atSec: 500, kind: 'death' }, { atSec: 700, kind: 'kill' }] },
  { id: 'g2', win: false, durationSec: 960, frames: frames(16, 350, 9, 450, 300), skills: [...'QEWQQR'],
    buys: [buy(5, 0), buy(1, 300), buy(2, 500), buy(10, 560), buy(20, 580), buy(1, 700), buy(11, 800)],
    events: [{ atSec: 300, kind: 'death' }] },
  { id: 'g3', win: true, durationSec: 1500, frames: frames(25, 250, 7, 350, null), skills: [...'QWEQWR'],
    buys: [buy(5, 0), buy(2, 300), buy(1, 650), buy(10, 700), buy(11, 1000)],
    events: [] },
];

check('minute 10: all three games, averaged by hand', () => {
  const m = T.momentAt(games, 10, book);
  assert.equal(m.going, 3);
  assert.equal(m.total, 3);
  assert.equal(m.gold.me, 3500); // (3,500 + 4,000 + 3,000) / 3
  assert.equal(m.gold.them, 3400); // (3,300 + 3,500) / 2: g3 had no lane opponent
  assert.equal(m.cs.me, 80); // (80 + 90 + 70) / 3
  assert.equal(m.cs.them, 70);
  assert.ok(Math.abs(m.level.me - 22 / 3) < 1e-9); // XP 4,000 / 4,500 / 3,500: levels 7, 8, 7
  assert.ok(Math.abs(m.kills - 1 / 3) < 1e-9);
  assert.ok(Math.abs(m.deaths - 2 / 3) < 1e-9);
  // held: g1 [5, 10], g2 [5, 10, 20], g3 [5, 2]; in at least 2 of 3: the starter (3) and item 10 (2)
  assert.deepEqual(m.items, [{ id: 5, games: 3 }, { id: 10, games: 2 }]);
  assert.deepEqual(m.next, { id: 11, games: 2 }); // g1 and g2 buy 11 next, g3 buys 10
  assert.deepEqual(m.skills, [...'QWEQQR']);
});
check('minute 20: the game that ended at 16 is left out', () => {
  const m = T.momentAt(games, 20, book);
  assert.equal(m.going, 2);
  assert.equal(m.gold.me, (6500 + 5500) / 2);
  assert.equal(m.gold.them, 6100); // only g1 had an opponent
});
check('a minute past every game is empty; the scale ends at the longest game', () => {
  assert.equal(T.momentAt(games, 26, book), null);
  assert.equal(T.lastMinute(games), 25);
  assert.equal(T.lastMinute([{ ...games[0], frames: frames(55, 1, 1, 1, 1) }]), 40);
});
check('finish times are medians, only for items most games bought', () => {
  assert.deepEqual(T.finishTimes(games, book), [
    { id: 10, games: 3, medianSec: 600 }, // 600, 560, 700
    { id: 11, games: 3, medianSec: 1000 }, // 1,000, 800, 1,000
  ]); // the finished boots: one game only
});
check('the scale\'s stops: level 6 at 6, 1st item at 10, 2nd at 17 (medians, rounded up)', () => {
  assert.deepEqual(T.spikes(games, book), { level6: 6, firstItem: 10, secondItem: 17 });
});
check('the headline and the signed changes', () => {
  const m = T.momentAt(games, 10, book);
  const names = new Map([[5, "Doran's"], [10, 'Item Ten'], [11, 'Item Eleven']]);
  assert.equal(T.headline(m, new Set([10, 11]), (id) => names.get(id)), 'Minute 10: level 7, 3,500 gold, Item Ten done, Item Eleven next.');
  assert.equal(T.signed(2900), '+2,900');
  assert.equal(T.signed(-1.25, 1), '-1.3');
  assert.equal(T.signed(0.2), '0');
  assert.equal(T.clock(820), '13:40');
  assert.deepEqual([...T.newItems(T.momentAt(games, 10, book), T.momentAt(games, 5, book))], [10]);
});
check('a median of an even count is the middle two', () => {
  assert.equal(T.median([4, 1, 3, 2]), 2.5);
  assert.equal(T.median([]), null);
});

// --- The stat panel ---
const ahri = { hp: 590, hpperlevel: 104, mp: 418, mpperlevel: 25, movespeed: 330, armor: 21, armorperlevel: 4.2, spellblock: 30, spellblockperlevel: 1.3, attackdamage: 53, attackdamageperlevel: 0, attackspeed: 0.668, attackspeedperlevel: 2.2 };
check("Riot's growth: Ahri's health 590 at 1, 1,291 at 9, 2,358 at 18", () => {
  assert.equal(S.growth(104, 1), 0);
  assert.ok(Math.abs(S.growth(104, 9) - 700.96) < 1e-9); // 104 × 8 × (0.7025 + 0.0175 × 8)
  assert.ok(Math.abs(S.growth(104, 18) - 1768) < 1e-9); // 104 × 17 × 1
  const at = (level) => Object.fromEntries(S.statPanel(ahri, level, [], true).map((row) => [row.key, row.value]));
  assert.equal(at(1).hp, 590);
  assert.equal(at(9).hp, 1291);
  assert.equal(at(18).hp, 2358);
});
const LICH = '<mainText><stats><attention>100</attention> Ability Power<br><attention>6%</attention> Move Speed<br><attention>10</attention> Ability Haste</stats><br><br><passive>Spellblade</passive><br>After using an Ability</mainText>';
const GREAVES = '<mainText><stats><attention>30%</attention> Attack Speed<br><attention>45</attention> Move Speed</stats><br><br></mainText>';
const COLLECTOR = '<mainText><stats><attention>50</attention> Attack Damage<br><attention>10</attention> Lethality<br><attention>25%</attention> Critical Strike Chance</stats><br><br><passive>Death</passive></mainText>';
const SORC = '<mainText><stats><attention>12</attention> Magic Penetration<br><attention>45</attention> Move Speed</stats><br><br></mainText>';
check("item stats from Data Dragon's own text: haste, lethality, per cent move speed", () => {
  assert.deepEqual(S.parseItemStats(LICH), { ap: 100, msPct: 6, haste: 10 });
  assert.deepEqual(S.parseItemStats(GREAVES), { asPct: 30, msFlat: 45 });
  assert.deepEqual(S.parseItemStats(COLLECTOR), { ad: 50, lethality: 10, critPct: 25 });
  assert.deepEqual(S.parseItemStats(SORC), { magicPen: 12, msFlat: 45 });
  assert.deepEqual(S.parseItemStats('<mainText>no stats here</mainText>'), {});
});
check('the panel at 18 with Lich Bane and Sorcerer\'s Shoes', () => {
  const rows = S.statPanel(ahri, 18, [S.parseItemStats(LICH), S.parseItemStats(SORC)], true);
  const by = Object.fromEntries(rows.map((row) => [row.key, row]));
  assert.equal(by.ap.value, 100);
  assert.equal(by.haste.value, 10);
  assert.equal(by.mana.value, 418 + 425); // 25 × 17 × 1
  assert.equal(by.ms.value, Math.round((330 + 45) * 1.06)); // 397.5 -> 398
  assert.equal(by.as.text, '0.92'); // 0.668 × (1 + 37.4 / 100)
  assert.equal(by.magicPen.text, '12');
  assert.equal(by.armor.value, Math.round(21 + 4.2 * 17));
  assert.ok(!by.crit && !by.lethality, 'crit and lethality only when an item gives them');
  assert.equal(S.statPanel(ahri, 1, [], false).some((row) => row.key === 'mana'), false, 'no mana row for a champion without mana');
  assert.ok(S.PANEL_NOTE.includes('No runes'));
});

// --- Data Dragon's files ---
check('Data Dragon: champion stats and item recipes are kept', () => {
  const champion = { data: { Ahri: { key: '103', id: 'Ahri', name: 'Ahri', partype: 'Mana', image: { full: 'Ahri.png' }, stats: ahri }, Garen: { key: '86', id: 'Garen', name: 'Garen', partype: 'None', image: { full: 'Garen.png' }, stats: { hp: 1 } } } };
  const item = { data: {
    3100: { name: 'Lich Bane', image: { full: '3100.png' }, tags: ['SpellDamage'], into: [], from: ['3057', '3113', '1026'], gold: { total: 2900 }, description: LICH },
    2003: { name: 'Health Potion', image: { full: '2003.png' }, tags: ['Consumable'], gold: { total: 50 }, description: '' },
  } };
  const data = buildStaticData('16.23.1', champion, item, { data: {} }, []);
  const a = data.champions.get(103);
  assert.deepEqual(a.stats, ahri);
  assert.equal(a.usesMana, true);
  assert.equal(data.champions.get(86).stats, null, 'missing numbers: no panel, never a guess');
  const lich = data.items.get(3100);
  assert.deepEqual(lich.from, [3057, 3113, 1026]);
  assert.deepEqual(lich.stats, { ap: 100, msPct: 6, haste: 10 });
  assert.equal(lich.completed, true);
  const b = itemBook(data);
  assert.equal(b.get(2003).consumable, true);
  assert.equal(b.get(3100).gold, 2900);
});

// --- VS TOP PLAYERS ---
check("OP.GG's leaderboard: players with a full Riot ID, in rank order; broken rows skipped", () => {
  const decoded = { leaderboard: [
    { rank: 1, summoner: { game_name: 'Alpha', tagline: 'EUW' } },
    { rank: 2, summoner: { game_name: 'NoTag', tagline: '' } },
    { rank: 3, summoner: { game_name: 'Gamma', tagline: '0001' } },
    { rank: 4 },
  ] };
  assert.deepEqual(TP.toLeaderboard(decoded), [{ name: 'Alpha', tag: 'EUW' }, { name: 'Gamma', tag: '0001' }]);
  assert.deepEqual(TP.toLeaderboard(null), []);
  assert.deepEqual(TP.toLeaderboard('a changed shape'), []);
});

check("OP.GG's usual build (the fallback): starter, core, boots and skills; nothing when it has no items", () => {
  const decoded = { data: {
    starter_items: [{ ids: [1056, 2003] }],
    core_items: [{ ids: [6655, 4645, 3089] }],
    boots: [{ ids: [3020] }],
    skills: [{ order: ['Q', 'W', 'E', 'Q', 'x', 'R'] }],
  } };
  assert.deepEqual(TP.toUsualBuild(decoded, 'MID'), { lane: 'MID', starter: [1056, 2003], core: [6655, 4645, 3089], boots: 3020, skills: ['Q', 'W', 'E', 'Q', 'R'] });
  assert.equal(TP.toUsualBuild({ data: {} }, 'TOP'), null);
  assert.equal(TP.toUsualBuild(null, 'TOP'), null);
});

check('the site-wide ceiling: so many fresh champions an hour, then none until the oldest is an hour old', () => {
  let t = 0;
  const c = TP.createCeiling(2, () => t);
  assert.equal(c.take(), true);
  t = 10 * 60_000;
  assert.equal(c.take(), true);
  assert.equal(c.take(), false, 'the third in the hour is refused');
  t = 60 * 60_000 + 1;
  assert.equal(c.take(), true, 'the first has aged out');
  assert.equal(c.take(), false);
  assert.ok(TP.TOP_PLAYER_CHAMPIONS_PER_HOUR >= 1 && TP.TOP_PLAYER_CHAMPIONS_PER_HOUR <= 24, 'a small number (18 since R1201-28: about 290 asks of the sources an hour at the very most)');
});

check('a source that refuses makes the sample fail, so the route answers the fallback', () => {
  const refuse = async () => new Response('no', { status: 403 });
  const region = { id: 'EUW', ugg: 'euw1', opgg: 'euw' };
  return assert.rejects(TP.topPlayerSample(region, 103, 'AHRI', refuse, async () => {}));
});

check('the first back is the median of each game\'s first buy after the start (200, 300, 300 -> 300)', () => {
  assert.equal(T.firstBack(games), 300);
  assert.equal(T.firstBack([{ ...games[0], buys: [buy(5, 0), buy(30, 40)] }]), null);
});

check('the skill order is one a game really took, never stitched level by level', () => {
  const tie = [[...'QEW'], [...'QWE'], [...'QEQ']].map((skills, i) => ({ ...games[0], id: `s${i}`, skills }));
  const order = T.commonSkills(tie, 3).join('');
  assert.ok(['QEW', 'QWE', 'QEQ'].includes(order), `an order a game took, not ${order}`);
  assert.equal(order, 'QEQ', 'the tie goes to the closest orders, then alphabetically');
  assert.deepEqual(T.commonSkills([...tie, { ...tie[1], id: 's3' }], 3), [...'QWE'], 'two games took QWE');
  assert.deepEqual(T.commonSkills([], 3), []);
});

check('the route\'s decision: kept costs nothing; fresh counts the visitor, then a slot; B with why otherwise', async () => {
  const sample = { games: [games[0]], players: 1 };
  const build = { lane: 'MID', starter: [1], core: [2], boots: null, skills: [] };
  const counted = { allow: 0, take: 0, sample: 0, build: 0 };
  const deps = (o) => ({
    fresh: o.fresh,
    allow: () => (counted.allow++, o.allow ?? true),
    ceiling: { take: () => (counted.take++, o.take ?? true) },
    sample: async () => { counted.sample++; if (o.sampleFails) throw new Error('refused'); return sample; },
    build: async () => { counted.build++; if (o.buildFails) throw new Error('down'); return o.noBuild ? null : build; },
  });
  const kept = await TP.decideTopPlayers(deps({ fresh: false }));
  assert.deepEqual(kept, { kind: 'top', games: sample.games, players: 1 });
  assert.deepEqual(counted, { allow: 0, take: 0, sample: 1, build: 0 }, 'a kept sample asks nobody');
  assert.equal(await TP.decideTopPlayers(deps({ fresh: true, allow: false })), null, 'the visitor limit');
  assert.equal(counted.take, 0, 'no slot taken when the visitor is refused');
  const full = await TP.decideTopPlayers(deps({ fresh: true, take: false }));
  assert.deepEqual(full, { kind: 'build', build, why: TP.WHY_CEILING });
  assert.equal(counted.sample, 1, 'no sample once the slots are used up');
  const refused = await TP.decideTopPlayers(deps({ fresh: true, sampleFails: true }));
  assert.deepEqual(refused, { kind: 'build', build, why: TP.WHY_REFUSED });
  const nothing = await TP.decideTopPlayers(deps({ fresh: true, sampleFails: true, noBuild: true }));
  assert.equal(nothing.build, null);
  assert.match(nothing.why, /usual build didn't come either/);
  const down = await TP.decideTopPlayers(deps({ fresh: true, sampleFails: true, buildFails: true }));
  assert.equal(down.build, null);
});

check('past the time limit the answer is refused and the sample stops at its next gap', async () => {
  let gaps = 0;
  const work = async (wait) => {
    for (;;) {
      await wait(5);
      gaps += 1;
    }
  };
  await assert.rejects(TP.withinTime(30, work), /slow/);
  const at = gaps;
  await new Promise((r) => setTimeout(r, 60));
  assert.ok(gaps <= at + 1, `the work stopped (${at} gaps, then ${gaps})`);
  assert.equal(await TP.withinTime(1000, async (wait) => (await wait(1), 'done')), 'done');
});

// --- Step 2: the kinder start (find-help.ts) ---
const F = require(path.join(out, 'find-help.js'));
check('a name typed without a tag is offered with the chosen server\'s usual tag, and nothing that isn\'t a name is', () => {
  assert.deepEqual(F.tagFix('Some Name', 'EUW'), { id: { name: 'Some Name', tag: 'EUW' }, region: 'EUW', label: 'TRY Some Name#EUW' });
  assert.equal(F.tagFix('someone', 'NA').id.tag, 'NA1');
  assert.equal(F.tagFix('', 'EUW'), null);
  assert.equal(F.tagFix('   ', 'EUW'), null);
  assert.equal(F.tagFix('a#b', 'EUW'), null, 'a # means it had a tag');
  assert.equal(F.tagFix('x'.repeat(17), 'EUW'), null, 'longer than a Riot name');
  assert.equal(F.tagFix('bad/name', 'EUW'), null, 'a character a Riot name never has');
});
check('not found: the server its tag belongs to first, then the nearby ones, never the server just asked, two at most', () => {
  const offers = (name, tag, region) => F.serverFixes({ name, tag }, region).map((o) => o.region);
  assert.deepEqual(offers('a', 'NA1', 'EUW'), ['NA', 'EUNE'], 'the tag NA1 is NA\'s');
  assert.deepEqual(offers('a', 'XYZ', 'EUW'), ['EUNE', 'TR']);
  assert.deepEqual(offers('a', 'EUW', 'EUW'), ['EUNE', 'TR'], 'its own server\'s tag adds nothing');
  assert.deepEqual(offers('a', 'eune', 'EUW'), ['EUNE', 'TR'], 'tags are read without case, and EUNE is not offered twice');
  for (const region of F.ALL_REGIONS) {
    assert.ok(F.USUAL_TAG[region], `${region} has a usual tag`);
    const near = F.nearbyOf(region);
    assert.equal(near.length, 2, `${region} has two neighbours`);
    assert.ok(!near.includes(region), `${region} is not its own neighbour`);
    assert.ok(near.every((n) => F.ALL_REGIONS.includes(n)));
    assert.equal(F.regionOfTag(F.USUAL_TAG[region]), region, `${F.USUAL_TAG[region]} reads back as ${region}`);
  }
  const fix = F.serverFixes({ name: 'Me', tag: 'KR1' }, 'EUW')[0];
  assert.deepEqual(fix, { id: { name: 'Me', tag: 'KR1' }, region: 'KR', label: 'TRY KR' }, 'the offer keeps the Riot ID as typed');
});
check('the players looked up here: newest first, each once (case and server count), five at most, junk dropped', () => {
  let list = [];
  for (const n of ['a', 'b', 'c', 'd', 'e', 'f']) list = F.addRecent(list, { name: n, tag: 'T1', region: 'EUW' });
  assert.deepEqual(list.map((r) => r.name), ['f', 'e', 'd', 'c', 'b']);
  list = F.addRecent(list, { name: 'C', tag: 't1', region: 'EUW' });
  assert.deepEqual(list.map((r) => r.name), ['C', 'f', 'e', 'd', 'b'], 'the same player again moves to the front, once');
  list = F.addRecent(list, { name: 'C', tag: 'T1', region: 'NA' });
  assert.equal(list.filter((r) => r.name.toLowerCase() === 'c').length, 2, 'the same name on another server is another player');
  assert.deepEqual(F.cleanRecent([{ name: 'ok', tag: 'T1', region: 'EUW' }, { name: 'x', tag: 'T1', region: 'MARS' }, { name: 'a#b', tag: 'T1', region: 'EUW' }, null, 'text', { name: 'y', tag: '', region: 'NA' }]), [{ name: 'ok', tag: 'T1', region: 'EUW' }]);
  assert.deepEqual(F.cleanRecent('nonsense'), []);
  assert.equal(F.cleanRecent(Array.from({ length: 9 }, (_, i) => ({ name: `p${i}`, tag: 'T1', region: 'EUW' }))).length, 5);
});

// --- Step 3: rule 14's one suggestion, and comparisons in words ---
// A game for the suggestion: finished boots first (never counted), then the first finished item at `at`.
const sgame = (win, at, first = 10) => ({ id: `s${win}${at}`, win, durationSec: 1800, frames: [], buys: [buy(5, 0), buy(21, 300), buy(first, at)], skills: [], events: [] });
check('the suggestion: the usual first item 3:20 later in three losses than in three wins is said, in plain words', () => {
  const games = [sgame(true, 600), sgame(true, 620), sgame(true, 640), sgame(false, 800), sgame(false, 820), sgame(false, 840)];
  const s = T.suggestion(games, book);
  assert.deepEqual(s, { id: 10, winSec: 620, lossSec: 820, wins: 3, losses: 3 });
  assert.equal(T.suggestionText(s, (id) => (id === 10 ? "Luden's Echo" : String(id))), "Luden's Echo is done 3:20 later in your losses than in your wins (median 13:40 against 10:20; 3 losses, 3 wins).");
  const flipped = T.suggestion(games.map((g) => ({ ...g, win: !g.win })), book);
  assert.match(T.suggestionText(flipped, String), /^10 is done 3:20 later in your wins than in your losses/);
});
check('the suggestion stays away: two wins only (the minimum is 3 a side), or medians under 90 seconds apart', () => {
  assert.equal(T.SUGGEST_MIN_GAMES, 3);
  assert.equal(T.SUGGEST_GAP_SEC, 90);
  assert.equal(T.suggestion([sgame(true, 600), sgame(true, 620), sgame(false, 800), sgame(false, 820), sgame(false, 840)], book), null);
  assert.equal(T.suggestion([sgame(true, 600), sgame(true, 620), sgame(true, 640), sgame(false, 690), sgame(false, 709), sgame(false, 720)], book), null, '89 s apart');
  assert.ok(T.suggestion([sgame(true, 600), sgame(true, 620), sgame(true, 640), sgame(false, 690), sgame(false, 710), sgame(false, 720)], book), '90 s apart is enough');
  assert.equal(T.suggestion([], book), null);
});
check('the suggestion reads the item most games started with (a tie: the lower id), and only those games', () => {
  const games = [sgame(true, 600, 11), sgame(true, 620, 11), sgame(true, 640, 11), sgame(false, 900, 11), sgame(false, 920, 11), sgame(false, 940, 11), sgame(false, 100, 10)];
  assert.equal(T.suggestion(games, book).id, 11, 'the one game on item 10 is not mixed in');
  assert.equal(T.suggestion(games, book).lossSec, 920);
  const tie = [sgame(true, 600, 11), sgame(true, 620, 11), sgame(false, 600, 10), sgame(false, 620, 10)];
  assert.equal(T.suggestion(tie, book), null, 'a tie goes to 10, which has no wins');
});
check('a comparison is a sign and a word; under 5 games on either side it is a sentence instead', () => {
  const C = require(path.join(out, 'compare.js'));
  assert.equal(C.FEW_GAMES, 5);
  const v = { against: 'THE 30 GAMES BEFORE', value: '50%', games: 30, diff: 5, places: 0, unit: '%', higherIsBetter: true, same: 1 };
  assert.deepEqual(C.versusWords(v), { change: '+5% ▲ BETTER', words: 'THAN THE 30 GAMES BEFORE (50%, 30 GAMES)' });
  assert.deepEqual(C.versusWords({ ...v, against: 'YOUR USUAL ON AHRI', value: '5.0', unit: undefined, diff: 0.54, places: 1, higherIsBetter: false, same: 0.05 }), {
    change: '+0.5 ▼ WORSE',
    words: 'THAN YOUR USUAL ON AHRI (5.0, 30 GAMES)',
  }, 'more deaths is worse, and still carries its + sign');
  assert.equal(C.versusWords({ ...v, diff: 0.4 }).change, '= SAME');
  const few = C.versusWords({ ...v, games: 4 });
  assert.equal(few.change, null, 'no + or - on four games');
  assert.equal(few.words, 'THE 30 GAMES BEFORE COMES FROM ONLY 4 GAMES: TOO FEW TO COMPARE');
  assert.equal(C.versusWords({ ...v, ownGames: 1 }).words, 'THIS COMES FROM ONLY 1 GAME: TOO FEW TO SET AGAINST THE 30 GAMES BEFORE');
  assert.equal(C.versusWords({ ...v, games: 5, ownGames: 5 }).change, '+5% ▲ BETTER', 'five is enough');
});

// --- From the files (the behaviour is proved by scripts/drive-leaguebot-time.cjs) ---
check('the window has a TIME tab, and its scale is a real slider that says its minute in words', () => {
  const fs = require('node:fs');
  const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
  assert.match(read('app/components/LeagueBot.tsx'), /tab: 'time', label: 'TIME'/);
  const time = read('app/components/LeagueTime.tsx');
  assert.match(time, /type="range"/);
  assert.match(time, /aria-valuetext=\{`Minute \$\{at\}`\}/);
  assert.match(time, /PageUp/);
  assert.doesNotMatch(time, /setInterval|requestAnimationFrame/, 'nothing moves by itself');
  assert.match(time, /TOP PLAYERS · \{state\.answer\.games\.length\}/, 'VS TOP PLAYERS says its real number of games');
  assert.doesNotMatch(time, /typical for the champion/i);
});

Promise.all(pending).then(
  () => console.log(`\n${passed} passed`),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
