/*
 * LEAGUEBOT's RUNES IN THE STATS (R1201-38; SPEC-leaguebot-20.md, "Runes in the stats"), offline, against numbers
 * worked out by hand. Nothing here asks the network: the champion and the items are made up in Data Dragon's shape;
 * the rune ids are Riot's own (game data, not a person). Whether Data Dragon has moved past the table's patch is asked
 * by its own script, never in the suite: scripts/leaguebot-rune-patch.cjs.
 *   npx tsc app/lib/leaguebot/build.ts app/lib/leaguebot/static-data.ts app/lib/leaguebot/runes/rune-stats.ts --rootDir app --outDir Temp/leaguebot-20-rune-stats-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-rune-stats.cjs
 *
 * A. the table: one line a rune, each with something to say (a stat, a number listed, or why it is not counted);
 *    a two-state rune has words for both; shards have numbers for every shard a page can hold
 * B. OFF is exactly the panel without runes; counted, the panel moves by exactly the marked amounts
 * C. the runes that vary: NONE to begin with, never past their ends, by level where Riot's text says so
 * D. the game minute: Gathering Storm's own table at 10, 20, 30 and 40 and between; a "from minute 12" rune
 * E. Adaptive Force to AP or to AD at 0.6, by the items and the champion's lean; a ranged champion's own amounts
 * F. listed numbers worked out at the level; NOT COUNTED for a rune with no number, one the table lacks, one Riot removed
 * G. the build keeps its page, ON/OFF and steps through storage, and junk is dropped
 */
const assert = require('node:assert/strict');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-rune-stats-out');
const build = require(path.join(OUT, 'lib/leaguebot/build.js'));
const { buildStaticData } = require(path.join(OUT, 'lib/leaguebot/static-data.js'));
const { statPanel } = require(path.join(OUT, 'lib/leaguebot/champion-stats.js'));
const numbers = require(path.join(OUT, 'lib/leaguebot/runes/rune-numbers.js'));
const rs = require(path.join(OUT, 'lib/leaguebot/runes/rune-stats.js'));
const { SHARD_ROWS } = require(path.join(OUT, 'lib/leaguebot/runes/rune-page.js'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};

// --- made-up champions and items, in Data Dragon's shape ---
const STATS = { hp: 600, hpperlevel: 100, mp: 400, mpperlevel: 25, movespeed: 330, armor: 20, armorperlevel: 4, spellblock: 30, spellblockperlevel: 2, attackdamage: 50, attackdamageperlevel: 3, attackspeed: 0.6, attackspeedperlevel: 2, attackrange: 125 };
const CHAMPION = {
  data: {
    Testa: { key: '1', id: 'Testa', name: 'Testa', image: { full: 'Testa.png' }, partype: 'Mana', info: { attack: 8, magic: 2 }, stats: STATS },
    Magis: { key: '2', id: 'Magis', name: 'Magis', image: { full: 'Magis.png' }, partype: 'Mana', info: { attack: 2, magic: 9 }, stats: { ...STATS, attackrange: 550 } },
  },
};
const item = (name, lines) => ({ name, description: `<mainText><stats>${lines.map(([n, w]) => `<attention>${n}</attention> ${w}`).join('<br>')}</stats></mainText>`, image: { full: `${name}.png` }, gold: { total: 3000, purchasable: true }, tags: [], maps: { 11: true } });
const ITEMS = { 3000: item('Big Blade', [[60, 'Attack Damage']]), 3001: item('Wand', [[80, 'Ability Power']]) };
const data = buildStaticData('16.23.1', CHAMPION, { data: ITEMS }, { data: {} }, []);
const NONE = new Map();

// A page: Conqueror; Triumph, Legend: Alacrity, Coup de Grace; Gathering Storm, Absolute Focus; shards AF, AF, Health Scaling.
const PAGE = { id: 'p1', name: 'TEST PAGE', primary: 8000, keystone: 8010, minors: [9111, 9104, 8014], secondary: 8200, second: [8236, 8233], shards: [5008, 5008, 5001] };
const S = (over = {}) => ({ level: 1, minute: 0, steps: {}, ranged: false, adaptiveAp: false, ...over });
const sum = (rows, key) => Math.round(rows.filter((r) => r.key === key).reduce((t, r) => t + r.amount, 0) * 10) / 10;

// --- A. the table ---
{
  const ids = numbers.RUNE_NUMBERS.map((line) => line.id);
  assert.equal(new Set(ids).size, ids.length, 'one line a rune');
  for (const line of numbers.RUNE_NUMBERS) {
    const says = ['gives', 'steps', 'levels', 'minute', 'listed', 'none'].filter((key) => line[key] !== undefined);
    assert.ok(says.length > 0, `${line.name} says nothing`);
    if (line.none) assert.equal(says.length, 1, `${line.name} is NOT COUNTED and yet has numbers`);
    if (line.steps) {
      assert.ok(line.steps.max >= 1, `${line.name}: a rune that varies has at least one step`);
      if (line.steps.states) assert.equal(line.steps.max, 1, `${line.name}: words for two states only on a two-state rune`);
    }
  }
  const counted = numbers.RUNE_NUMBERS.filter((line) => !line.none).length;
  assert.ok(counted >= 40, `about 45 runes with a number (Luke's "Every rune that can be a number"): ${counted}`);
  for (const row of SHARD_ROWS) for (const shard of row) assert.ok(numbers.SHARD_NUMBERS.has(shard.id), `shard ${shard.id} has a number line`);
  assert.equal(numbers.RUNE_NUMBERS_PATCH, '16.23.1');
  // The shards brought from 14.10 to the table's patch by Riot's official patch notes 14.11 to 26.23 (the
  // coordinator's ruling, 2026-12-04): the only Summoner's Rift shard changes were in 25.22, Movement Speed 2% to 2.5%
  // and Tenacity and Slow Resist 10% to 15%.
  assert.equal(numbers.SHARD_NUMBERS_PATCH, numbers.RUNE_NUMBERS_PATCH, 'the shards are on the same patch as the runes, so the patch script covers both');
  assert.deepEqual(numbers.SHARD_NUMBERS.get(5010).gives[0].amount, { flat: 2.5 }, 'Movement Speed shard: 2.5% since 25.22');
  assert.match(numbers.SHARD_NUMBERS.get(5013).listed, /^15% tenacity and 15% slow resist$/, 'Tenacity shard: 15% since 25.22');
  ok(`A. the table: ${ids.length} runes, ${counted} with a number, every shard; patch ${numbers.RUNE_NUMBERS_PATCH} written on it, shards on it too`);
}

// --- B. OFF is the panel without runes; counted moves it by the marked amounts ---
{
  const b = { name: 'T', championId: 1, level: 1, items: [3000], minute: 20 };
  const plain = build.buildPanel(b, data);
  assert.deepEqual(build.buildPanel(b, data, {}), plain, 'no runes: the same panel');
  assert.equal(build.buildRunes({ ...b, runePage: 'p1', runesOn: false }, data, [PAGE]), null, 'RUNES COUNTED: OFF counts nothing');
  assert.equal(build.buildRunes({ ...b, runePage: 'gone', runesOn: true }, data, [PAGE]), null, 'a page since removed counts nothing');
  assert.equal(build.buildRunes({ ...b, runesOn: true }, data, [PAGE]), null, 'no page picked counts nothing');
  const on = build.buildRunes({ ...b, runePage: 'p1', runesOn: true }, data, [PAGE]);
  assert.ok(on, 'ON with a page counts it');
  const panel = build.buildPanel(b, data, on.layer.adds);
  const at = (rows, key) => rows.find((r) => r.key === key).value;
  // AD champion with a Big Blade: shards 9+9 AF -> 10.8 AD; Gathering Storm at 20:00 -> 14 AD; Absolute Focus at NONE.
  assert.equal(sum(on.layer.rows, 'ad'), 24.8, 'marked AD: two AF shards (10.8) and Gathering Storm at 20:00 (14)');
  assert.equal(at(panel, 'ad'), at(plain, 'ad') + 25, 'the panel AD moves by the marked amount (rounded)');
  assert.equal(at(panel, 'hp'), at(plain, 'hp') + 10, 'Health Scaling shard at level 1: +10 health');
  assert.equal(Math.round((at(panel, 'as') - at(plain, 'as')) * 100) / 100, 0.02, 'Legend: Alacrity at NONE still gives its 3% attack speed');
  assert.ok(on.layer.rows.every((r) => / · [A-Z]/.test(r.text)), 'every amount carries its rune’s name');
  assert.ok(on.layer.rows.some((r) => r.text === '+14 AD · GATHERING STORM'), 'in the rune’s own words, e.g. "+14 AD · GATHERING STORM"');
  ok('B. OFF, no page and a removed page all give the panel without runes; ON moves it by exactly the marked amounts');
}

// --- C. the runes that vary ---
{
  const at0 = rs.runeLayer(PAGE, S(), NONE);
  const conq = at0.varying.find((v) => v.id === 8010);
  assert.equal(conq.said, 'CONQUEROR STACKS 0 OF 12', 'begins at NONE');
  assert.equal(at0.rows.filter((r) => r.id === 8010).length, 0, 'NONE shows no number for it');
  const focus = at0.varying.find((v) => v.id === 8233);
  assert.equal(focus.said, 'ABSOLUTE FOCUS: BELOW 70% HEALTH', 'a two-state rune says its state in words');
  const six = rs.runeLayer(PAGE, S({ steps: { 8010: 6 } }), NONE);
  assert.equal(sum(six.rows.filter((r) => r.id === 8010), 'ad'), 6.5, 'Conqueror 6 stacks at level 1: 6 x 1.8 AF = 10.8 -> 6.5 AD');
  const full18 = rs.runeLayer(PAGE, S({ level: 18, steps: { 8010: 12 }, adaptiveAp: true }), NONE);
  assert.equal(sum(full18.rows.filter((r) => r.id === 8010), 'ap'), 48, 'Conqueror full at level 18: 12 x 4 = 48 AP');
  const over = rs.runeLayer(PAGE, S({ steps: { 8010: 40 } }), NONE);
  assert.equal(over.varying.find((v) => v.id === 8010).said, 'CONQUEROR STACKS 12 OF 12', 'a step past the end is held at the end');
  assert.equal(rs.stepAfter(12, 12, 'more'), 12);
  assert.equal(rs.stepAfter(0, 12, 'less'), 0);
  assert.equal(rs.stepAfter(5, 12, 'none'), 0);
  assert.equal(rs.stepAfter(5, 12, 'full'), 12);
  assert.equal(rs.stepAfter(5, 12, 'more'), 6);
  const legend = rs.runeLayer(PAGE, S({ steps: { 9104: 10 } }), NONE);
  assert.equal(sum(legend.rows.filter((r) => r.id === 9104), 'asPct'), 18, 'Legend: Alacrity at 10: 3% + 10 x 1.5%');
  ok('C. stacks begin at NONE, say themselves in words, never pass their ends, and follow the level');
}

// --- D. the game minute ---
{
  const storm = (minute, ap) => sum(rs.runeLayer(PAGE, S({ minute, adaptiveAp: ap }), NONE).rows.filter((r) => r.id === 8236), ap ? 'ap' : 'ad');
  assert.deepEqual([9, 10, 20, 25, 30, 40, 60].map((m) => storm(m, false)), [0, 5, 14, 14, 29, 48, 101], 'Gathering Storm as AD by the minute, Riot’s own table');
  assert.deepEqual([10, 20, 30, 40].map((m) => storm(m, true)), [8, 24, 48, 80], 'and as AP');
  const table = rs.runeLayer(PAGE, S({ minute: 25 }), NONE).timed.find((t) => t.id === 8236);
  assert.deepEqual(table.at.map((a) => `${a.minute}:00 ${a.text}`), ['10:00 +5 AD', '20:00 +14 AD', '30:00 +29 AD', '40:00 +48 AD'], 'the small table at 10, 20, 30 and 40 whatever the minute');
  const cond = { ...PAGE, second: [8429, 8444], secondary: 8400 };
  const before = rs.runeLayer(cond, S({ minute: 11 }), NONE);
  const after = rs.runeLayer(cond, S({ minute: 12 }), NONE);
  assert.equal(before.rows.filter((r) => r.id === 8429).length, 0, 'Conditioning gives nothing before 12:00');
  assert.deepEqual(after.rows.filter((r) => r.id === 8429).map((r) => r.text), ['+8 ARMOUR · CONDITIONING', '+8 MAGIC RESIST · CONDITIONING', '+3% ARMOUR · CONDITIONING', '+3% MAGIC RESIST · CONDITIONING'], 'and its four amounts from 12:00');
  const base = { ...STATS };
  // At level 18 (armour 20 + 68 from growth), where 3% of the whole and 3% of the base alone round apart.
  const a = statPanel(base, 18, [], true, {}).find((r) => r.key === 'armor').value;
  const b = statPanel(base, 18, [], true, after.adds).find((r) => r.key === 'armor').value;
  assert.equal(b, Math.round((20 + 68 + 8) * 1.03), 'the 3% is of the whole armour, growth and flat included');
  assert.notEqual(a, b);
  ok('D. Gathering Storm follows the minute by Riot’s table (10/20/30/40 shown), Conditioning from 12:00');
}

// --- E. Adaptive Force, ranged champions ---
{
  assert.equal(rs.adaptiveIsAp(60, 0, true), false, 'more AD from items: AD, whatever the lean');
  assert.equal(rs.adaptiveIsAp(0, 80, false), true, 'more AP from items: AP');
  assert.equal(rs.adaptiveIsAp(0, 0, true), true, 'a tie goes the champion’s way');
  assert.equal(rs.adaptiveIsAp(0, 0, false), false);
  assert.equal(data.champions.get(2).leansAp, true, 'Riot’s rating: magic over attack leans AP');
  assert.equal(data.champions.get(2).ranged, true, 'attack range over 300 is ranged');
  assert.equal(data.champions.get(1).ranged, false);
  // At 0:00, so Gathering Storm gives nothing yet and only the shards count.
  const magis = build.buildRunes({ name: 'M', championId: 2, level: 1, items: [], minute: 0, runePage: 'p1', runesOn: true }, data, [PAGE]);
  assert.equal(sum(magis.layer.rows, 'ap'), 18, 'Magis with no items: the two AF shards as 18 AP');
  const testaWand = build.buildRunes({ name: 'T', championId: 1, level: 1, items: [3001], minute: 0, runePage: 'p1', runesOn: true }, data, [PAGE]);
  assert.equal(sum(testaWand.layer.rows, 'ap'), 18, 'an AD-leaning champion holding a Wand: AP');
  const hail = { ...PAGE, primary: 8100, keystone: 9923, minors: [8126, 8137, 8135] };
  assert.equal(sum(rs.runeLayer(hail, S({ steps: { 9923: 1 } }), NONE).rows, 'asPct'), 90, 'Hail of Blades, melee: 90%');
  assert.equal(sum(rs.runeLayer(hail, S({ steps: { 9923: 1 }, ranged: true }), NONE).rows, 'asPct'), 60, 'and ranged: 60%');
  ok('E. Adaptive Force by items, then the champion’s lean; a ranged champion gets its own amounts');
}

// --- F. listed numbers, NOT COUNTED ---
{
  assert.equal(rs.listedAt('[70-240] damage', 1), '70 damage');
  assert.equal(rs.listedAt('[70-240] damage', 18), '240 damage');
  assert.equal(rs.listedAt('[16-40] health, then [2-20]', 18), '40 health, then 20');
  const hail = { ...PAGE, primary: 8100, keystone: 9923, minors: [8126, 8137, 8135] };
  const layer = rs.runeLayer(hail, S({ level: 18 }), NONE);
  assert.ok(layer.listed.some((l) => l.id === 8126 && l.text.startsWith('45 true damage')), 'Cheap Shot at level 18: listed, not added');
  assert.ok(!layer.rows.some((r) => r.id === 8126), 'and never added to a stat');
  assert.deepEqual(layer.uncounted.filter((u) => u.id === 8137 || u.id === 8135).map((u) => u.why), ['wards, not a stat', 'gold, not a stat'], 'NOT COUNTED with the reason in words');
  const odd = { ...PAGE, minors: [1, 9104, 8014] };
  const known = new Map([[1, { name: 'New Rune' }]]);
  assert.equal(rs.runeLayer(odd, S(), known).uncounted.find((u) => u.id === 1).why, 'not in the table yet', 'a rune Riot has that the table lacks');
  assert.equal(rs.runeLayer(odd, S(), NONE).uncounted.find((u) => u.id === 1).why, 'no longer in the game this patch', 'a rune Riot has removed');
  ok('F. damage and healing listed at the level; NOT COUNTED says why');
}

// --- G. through storage ---
{
  const kept = build.cleanBuild({ name: 'x', championId: 1, level: 3, items: [], runePage: 'p1', runesOn: true, runeSteps: { 8010: 6, 9104: 'x', abc: 2, 8236: -1, 8233: 1 } });
  assert.deepEqual([kept.runePage, kept.runesOn, kept.runeSteps], ['p1', true, { 8010: 6, 8233: 1 }], 'the page, ON and whole steps kept; junk dropped');
  const junk = build.cleanBuild({ name: 'x', championId: 1, level: 3, items: [], runePage: 42, runesOn: 'yes', runeSteps: 'lots' });
  assert.deepEqual([junk.runePage, junk.runesOn, junk.runeSteps], [undefined, undefined, undefined], 'a broken page, switch or steps is left off');
  ok('G. the planner’s page, ON/OFF and steps survive storage; junk does not');
}

console.log(`rune-stats: ${passed} passed`);
