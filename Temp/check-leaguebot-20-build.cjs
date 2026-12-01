/*
 * LEAGUEBOT's BUILD tab (SPEC-leaguebot-20.md, push 2: features 5 to 8), offline, against numbers written out by hand.
 * Nothing here asks the network: the champion and the items are a small made-up shop in Data Dragon's own shape.
 *   npx tsc app/lib/leaguebot/build.ts app/lib/leaguebot/build-store.ts app/lib/leaguebot/static-data.ts app/components/LeagueBuild.tsx --rootDir app --outDir Temp/leaguebot-20-build-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-build.cjs
 *
 * A. the shop: only what anyone can buy on Summoner's Rift (no other mode's copy, nothing tied to an ally, hidden, off
 *    the map or not for sale), one entry a name, no potions; the list opens on finished items, narrows by typed words,
 *    and by a stat puts the cheapest first
 * B. a build read back from storage is whole or nothing; why an item is refused, in words (not in the shop and the
 *    same item under another number too); an item a later patch removed drops out of a kept build
 * C. the planner: gold and the stat panel at a level, by hand; the one sentence; the build as text
 * D. spikes: the minute each item is finished on a gold curve; a game's curve and the usual curve of several games,
 *    which may dip where the longer games were the poorer ones
 * E. two builds stat by stat, in signs and words; magic pen flat against flat and per cent against per cent; the
 *    sentence never says "of 0 stats"
 * F. what an item is worth: a point of a stat priced from the cheapest basic item that gives only that stat
 * G. saved builds: in the browser's storage, by name, twelve at most; a missing, full or broken storage says why
 * H. on screen: one sentence first, four sections, every key and field says what it does, the build you left comes
 *    back, more and less are a sign and a word
 */
const assert = require('node:assert/strict');
const path = require('node:path');

// The runner prints one line for a failing check: make it the reason, not the first line of the stack.
process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-build-out');
const build = require(path.join(OUT, 'lib/leaguebot/build.js'));
const store = require(path.join(OUT, 'lib/leaguebot/build-store.js'));
const { buildStaticData } = require(path.join(OUT, 'lib/leaguebot/static-data.js'));

// --- the made-up shop, in Data Dragon's shape ---
const stats = (...lines) => `<mainText><stats>${lines.map(([n, word]) => `<attention>${n}</attention> ${word}`).join('<br>')}</stats><br><passive>Something</passive> it does.</mainText>`;
const item = (name, total, lines, over = {}) => ({ name, description: stats(...lines), image: { full: `${name}.png` }, gold: { total, purchasable: true }, tags: [], maps: { 11: true, 12: true }, ...over });
const ITEMS = {
  1001: item('Boots', 300, [[25, 'Move Speed']], { tags: ['Boots'], into: ['3006'] }),
  1028: item('Ruby Crystal', 400, [[150, 'Health']], { into: ['3000'] }),
  1036: item('Long Sword', 350, [[10, 'Attack Damage']], { into: ['1038'] }),
  1038: item('B. F. Sword', 1300, [[40, 'Attack Damage']], { into: ['3000'] }),
  1042: item('Dagger', 250, [['10%', 'Attack Speed']], { into: ['3006'] }),
  1052: item('Amplifying Tome', 400, [[20, 'Ability Power']], { into: ['3001'] }),
  1083: item('Cull', 450, [[7, 'Attack Damage']], { into: ['x'] }),
  2003: item('Potion', 50, [], { tags: ['Consumable'] }),
  3000: item('Big Blade', 3000, [[60, 'Attack Damage'], [300, 'Health'], [18, 'Lethality']], { from: ['1038', '1028'] }),
  3001: item('Wand', 2600, [[80, 'Ability Power'], [20, 'Ability Haste']], { from: ['1052'] }),
  3002: item('Passive Thing', 2500, []),
  3006: item('Greaves', 1100, [['25%', 'Attack Speed'], [45, 'Move Speed']], { tags: ['Boots'], from: ['1001', '1042'] }),
  // None of these is in the shop:
  3009: item('Ally Blade', 3100, [[70, 'Attack Damage']], { requiredAlly: 'Ornn' }),
  3010: item('Hidden Blade', 3100, [[70, 'Attack Damage']], { inStore: false }),
  3011: item('Other Map Blade', 3100, [[70, 'Attack Damage']], { maps: { 11: false, 12: true } }),
  3012: item('Not For Sale', 3100, [[70, 'Attack Damage']], { gold: { total: 3100, purchasable: false } }),
  3013: item('One Champion Only', 500, [[5, 'Attack Damage']], { requiredChampion: 'Testa' }),
  // The same name twice: the lower id is the one listed. And another mode's copy, with its six-figure id.
  9000: item('Big Blade', 3000, [[60, 'Attack Damage'], [300, 'Health'], [18, 'Lethality']], { from: ['1038', '1028'] }),
  323000: item('Big Blade', 3000, [[60, 'Attack Damage']]),
};
const CHAMPION = { data: { Testa: { key: '1', id: 'Testa', name: 'Testa', image: { full: 'Testa.png' }, partype: 'Mana', stats: { hp: 600, hpperlevel: 100, mp: 400, mpperlevel: 25, movespeed: 330, armor: 20, armorperlevel: 4, spellblock: 30, spellblockperlevel: 2, attackdamage: 50, attackdamageperlevel: 3, attackspeed: 0.6, attackspeedperlevel: 2 } } } };
const data = buildStaticData('16.23.1', CHAMPION, { data: ITEMS }, { data: {} }, []);
const names = (list) => list.map((entry) => entry.item.name);
const B = (over = {}) => ({ name: 'TEST', championId: 1, level: 1, items: [], ...over });

// --- A. the shop ---
assert.deepEqual(
  [3009, 3010, 3011, 3012, 3013, 323000].map((id) => data.items.get(id).shop),
  [false, false, false, false, false, false],
  'tied to an ally, hidden, off the map, not for sale, one champion only, another mode: none is in the shop',
);
assert.equal(data.items.get(3000).shop, true);
assert.deepEqual(names(build.shopItems(data)), ['Amplifying Tome', 'B. F. Sword', 'Big Blade', 'Boots', 'Cull', 'Dagger', 'Greaves', 'Long Sword', 'Passive Thing', 'Ruby Crystal', 'Wand'], 'the shop by name: no potion, nothing that is not for sale');
assert.equal(build.shopItems(data).find((entry) => entry.item.name === 'Big Blade').id, 3000, 'a name listed twice keeps the lower id');
assert.deepEqual(names(build.findItems(data, '')), ['Big Blade', 'Boots', 'Greaves', 'Passive Thing', 'Wand'], 'nothing typed: finished items and boots only');
assert.deepEqual(names(build.findItems(data, '  big BL ')), ['Big Blade'], 'every typed word must be in the name, any case');
assert.deepEqual(names(build.findItems(data, 'sword')), ['B. F. Sword', 'Long Sword'], 'typing finds parts too');
assert.deepEqual(names(build.findItems(data, 'zzz')), []);
assert.deepEqual(names(build.findItems(data, '', 'ad')), ['Long Sword', 'Cull', 'B. F. Sword', 'Big Blade'], 'by a stat: every item that gives it, the cheapest first');
assert.deepEqual(names(build.findItems(data, 'blade', 'ad')), ['Big Blade'], 'a stat and typed words together');
assert.deepEqual(names(build.findItems(data, '', 'magicPen')), [], 'a stat nothing in the shop gives');

// --- B. a build from storage; refusals ---
assert.equal(build.cleanBuild(null), null);
assert.equal(build.cleanBuild({ name: 'x', championId: 'Ahri', level: 3, items: [] }), null, 'a champion that is not a number is no build');
assert.equal(build.cleanBuild({ name: 'x', championId: 1, level: 3 }), null, 'no item list is no build');
assert.deepEqual(
  build.cleanBuild({ name: `  my   build ${'x'.repeat(60)}`, championId: 1, level: 99, items: [3000, 3000, 'junk', -4, 1.5, 3001, 3002, 3006, 1036, 1028, 1052], extra: true }),
  { name: `my build ${'x'.repeat(21)}`, championId: 1, level: 18, items: [3000, 3001, 3002, 3006, 1036, 1028] },
  'the name is tidied and cut to 30, the level kept inside 1 to 18, items whole, once each, six at most',
);
assert.equal(build.cleanBuild(B({ level: -3 })).level, 1);
assert.equal(build.refusal(B(), 3000, data), null, 'an empty build takes an item');
assert.equal(build.refusal(B(), 4242, data), 'That item is not in this patch.');
assert.equal(build.refusal(B({ items: [3000] }), 3000, data), 'Big Blade is already in the build.');
assert.equal(build.refusal(B({ items: [1001] }), 3006, data), 'The build already has boots: take them out first.');
assert.equal(build.refusal(B({ items: [3000, 3001, 3002, 1036, 1028, 1052] }), 1042, data), 'A build holds 6 items: take one out first.');
// START FROM lays down what players bought, which the finder never filtered: the same door refuses those too.
assert.equal(build.refusal(B(), 3009, data), "Ally Blade is not in the Summoner's Rift shop.", 'what the shop does not sell cannot go in, whoever asks');
assert.equal(build.refusal(B(), 323000, data), "Big Blade is not in the Summoner's Rift shop.", "nor another mode's copy");
assert.equal(build.refusal(B({ items: [3000] }), 9000, data), 'Big Blade is already in the build.', 'the same item under its other number is the same item');
assert.equal(build.refusal(B({ items: [9000] }), 3000, data), 'Big Blade is already in the build.');
// A build kept from an older patch: an item Riot has since removed drops out; a whole build comes back as it is.
assert.deepEqual(build.knownBuild(B({ name: 'OLD', level: 9, items: [3000, 4242, 3006] }), data), { name: 'OLD', championId: 1, level: 9, items: [3000, 3006] }, 'an item this patch does not have drops out of a kept build');
{
  const wholeBuild = B({ items: [3000, 3006] });
  assert.equal(build.knownBuild(wholeBuild, data), wholeBuild, 'nothing removed: the very same build');
}

// --- C. the planner ---
assert.equal(build.buildGold([1036, 1028], data), 750);
assert.equal(build.buildGold([], data), 0);
const row = (panel, key) => panel.find((r) => r.key === key).text;
const level1 = build.buildPanel(B({ items: [1036, 1028] }), data);
assert.deepEqual([row(level1, 'ad'), row(level1, 'hp'), row(level1, 'armor'), row(level1, 'as'), row(level1, 'ms'), row(level1, 'mana')], ['60', '750', '20', '0.60', '330', '400'], 'level 1: base stats plus a Long Sword (10) and a Ruby Crystal (150)');
// Level 18 adds 17 x the growth (Riot's curve is exactly 1.0 a level by then): 50 + 51 attack damage, 600 + 1,700 health.
const level18 = build.buildPanel(B({ level: 18, items: [3000, 3006] }), data);
assert.deepEqual([row(level18, 'ad'), row(level18, 'hp'), row(level18, 'armor'), row(level18, 'mr'), row(level18, 'lethality')], ['161', '2600', '88', '64', '18'], 'level 18 with the Big Blade: 101 + 60, 2,300 + 300, 20 + 68, 30 + 34');
// Attack speed: 0.6 x (1 + (34 growth + 25 from the Greaves) / 100) = 0.954; move speed 330 + 45.
assert.deepEqual([row(level18, 'as'), row(level18, 'ms')], ['0.95', '375']);
assert.equal(build.buildPanel(B({ championId: 77 }), data), null, 'a champion Riot has no numbers for has no panel');
assert.equal(build.buildHeadline(B({ items: [1036, 1028] }), data), 'Testa at level 1 with 2 items: 750 gold.');
assert.equal(build.buildHeadline(B({ items: [3000] }), data), 'Testa at level 1 with 1 item: 3,000 gold.');
assert.equal(build.buildHeadline(B({ level: 5 }), data), 'Testa at level 5 with no items yet: pick up to 6.');
assert.deepEqual(build.buildText(B({ name: 'POKE', level: 18, items: [3000, 3006] }), data).split('\n'), [
  'POKE: Testa, level 18, 2 items, 4,100 gold',
  '1. Big Blade (3,000)',
  '2. Greaves (1,100)',
  'Attack damage 161 · Ability power 0 · Health 2600 · Armour 88 · Magic resist 64 · Attack speed 0.95 · Move speed 375 · Ability haste 0 · Mana 825 · Lethality 18',
  'Worked out from level and items. No runes or temporary effects.',
  'Patch 16.23.1',
]);

// --- D. spikes by minute ---
const curve = [500, 700, 1200, 2000, 3500, 5000];
assert.deepEqual(build.finishMinutes([3000, 3001], curve, data), [{ id: 3000, gold: 3000, total: 3000, minute: 4 }, { id: 3001, gold: 2600, total: 5600, minute: null }], '3,000 is covered at minute 4 (3,500 earned); 5,600 never is');
assert.deepEqual(build.finishMinutes([1036, 1028], curve, data).map((f) => f.minute), [0, 2], '350 is covered at the start (500); 750 at minute 2 (1,200)');
assert.deepEqual(build.finishMinutes([], curve, data), []);
assert.deepEqual(build.finishMinutes([3000], [], data).map((f) => f.minute), [null], 'no curve, no minute');
const frames = (...golds) => golds.map((gold, minute) => ({ minute, gold: [gold, 0], cs: [0, 0], xp: [0, 0] }));
assert.deepEqual(build.curveOfGame([{ minute: 0, gold: [500, 9], cs: [0, 0], xp: [0, 0] }, { minute: 2, gold: [1200, 9], cs: [0, 0], xp: [0, 0] }]), [500, null, 1200], 'your gold, not the opponent\'s; a missing minute is unknown, not zero');
assert.deepEqual(build.usualCurve([{ frames: frames(500, 900, 1500) }, { frames: frames(500, 700) }, { frames: frames(500, 800, 1300, 2000) }]), [500, 800, 1400, 2000], 'the middle game at each minute, of the games still going');
assert.deepEqual(build.usualCurve([]), []);
{
  // Two short rich games and one long poor one: past minute 2 only the poor game is left, so the usual curve DIPS.
  const dipped = build.usualCurve([{ frames: frames(500, 1000, 2000) }, { frames: frames(500, 1100, 2100) }, { frames: frames(400, 600, 900, 1200, 1500) }]);
  assert.deepEqual(dipped, [500, 1000, 2000, 1200, 1500], 'the middle game of those still going: the curve may fall where the longer games were the poorer ones');
  assert.deepEqual(build.finishMinutes([1038, 1036], dipped, data).map((f) => f.minute), [2, 2], '1,300 and 1,650 are both covered at minute 2 (2,000): the FIRST minute that covers the cost, whatever the curve does after');
  assert.deepEqual(build.finishMinutes([3000], dipped, data).map((f) => f.minute), [null], 'and 3,000 never is');
}
assert.equal(build.spikesHeadline([], 'your usual gold on Testa', data), 'Put an item in the build to see when it would be finished.');
assert.equal(build.spikesHeadline(build.finishMinutes([3000], curve, data), 'your usual gold on Testa', data), 'On your usual gold on Testa, Big Blade would be finished at about 4:00.');
assert.equal(build.spikesHeadline(build.finishMinutes([1036, 1028], curve, data), 'your gold in that game', data), 'On your gold in that game, Long Sword would be finished at about 0:00, and all 2 items by about 2:00.');
assert.equal(build.spikesHeadline(build.finishMinutes([3000, 3001], curve, data), 'your gold in that game', data), 'On your gold in that game, Big Blade would be finished at about 4:00, and 1 of the 2 items before the game ended.');
assert.equal(build.spikesHeadline(build.finishMinutes([3000], [500, 700], data), 'your gold in that game', data), 'On your gold in that game, Big Blade (3,000 gold) would not be finished before the game ended.');

// --- E. two builds side by side ---
const panelA = build.buildPanel(B({ items: [1036, 1042] }), data);
const panelB = build.buildPanel(B({ items: [3000] }), data);
const diffs = build.comparePanels(panelA, panelB);
const diff = (key) => { const d = diffs.find((r) => r.key === key); return [d.a, d.b, d.change]; };
assert.deepEqual(diff('ad'), ['60', '110', '▲ 50 MORE']);
assert.deepEqual(diff('hp'), ['600', '900', '▲ 300 MORE']);
assert.deepEqual(diff('armor'), ['20', '20', '= SAME']);
assert.deepEqual(diff('as'), ['0.66', '0.60', '▼ 0.06 LESS'], 'attack speed to two places');
assert.deepEqual(diff('lethality'), ['0', '18', '▲ 18 MORE'], 'a stat only one build has reads 0 on the other');
assert.equal(diffs[diffs.length - 1].key, 'lethality', 'and comes after the rows both have');
assert.deepEqual(build.comparePanels(panelB, panelA).find((r) => r.key === 'lethality'), { key: 'lethality', label: 'Lethality', a: '18', b: '0', diff: -18, change: '▼ 18 LESS' });
assert.equal(build.compareHeadline('A', 600, 'B', 3000, diffs), 'B costs 2,400 gold more than A and has more of 3 stats, less of 1 stat.');
assert.equal(build.compareHeadline('A', 3000, 'B', 600, build.comparePanels(panelB, panelA)), 'B costs 2,400 gold less than A and has more of 1 stat, less of 3 stats.');
assert.equal(build.compareHeadline('A', 600, 'B', 600, build.comparePanels(panelA, panelA)), 'B costs the same as A and gives the same stats.');
{
  // Only what there is: one build that just has more is never said to have "less of 0 stats".
  const bare = build.buildPanel(B(), data);
  const sword = build.buildPanel(B({ items: [1036] }), data);
  assert.equal(build.compareHeadline('A', 0, 'B', 350, build.comparePanels(bare, sword)), 'B costs 350 gold more than A and has more of 1 stat.');
  assert.equal(build.compareHeadline('A', 350, 'B', 0, build.comparePanels(sword, bare)), 'B costs 350 gold less than A and has less of 1 stat.');
  for (const [x, y] of [[bare, sword], [sword, bare], [panelA, panelB], [panelB, panelA], [bare, bare]]) assert.ok(!/ of 0 stats/.test(build.compareHeadline('A', 1, 'B', 2, build.comparePanels(x, y))), 'never "of 0 stats"');
}
{
  // Magic pen is flat, per cent or both, and the two are different things: 18 is not 18%, and they are never added.
  const penData = buildStaticData('16.23.1', CHAMPION, { data: { ...ITEMS, 4001: item('Pen Stick', 1000, [[18, 'Magic Penetration']]), 4002: item('Pen Staff', 2000, [['18%', 'Magic Penetration']]), 4003: item('Pen Both', 3000, [[10, 'Magic Penetration'], ['5%', 'Magic Penetration']]) } }, { data: {} }, []);
  const pen = (...items) => build.buildPanel(B({ items }), penData);
  const penRow = (a, b) => { const d = build.comparePanels(a, b).find((r) => r.key === 'magicPen'); return [d.a, d.b, d.diff, d.change]; };
  assert.deepEqual(penRow(pen(4001), pen(4002)), ['18', '18%', 0, '≠ 18 LESS, 18% MORE'], '18 flat against 18 per cent is not the same: less one way, more the other');
  assert.deepEqual(penRow(pen(4002), pen(4002)), ['18%', '18%', 0, '= SAME']);
  assert.deepEqual(penRow(pen(), pen(4003)), ['0', '10 + 5%', 15, '▲ 10 + 5% MORE'], 'both kinds more: each said in its own unit');
  assert.deepEqual(penRow(pen(4003), pen(4001)), ['10 + 5%', '18', 0, '≠ 8 MORE, 5% LESS']);
  assert.deepEqual(penRow(pen(4001), pen()), ['18', '0', -18, '▼ 18 LESS']);
  assert.deepEqual(penRow(pen(4002), pen(4003)).slice(2), [0, '≠ 10 MORE, 13% LESS']);
  assert.equal(build.compareHeadline('A', 1000, 'B', 2000, build.comparePanels(pen(4001), pen(4002))), 'B costs 1,000 gold more than A and has 1 stat more one way and less the other.', 'and the sentence counts it as neither more nor less');
  assert.equal(build.compareHeadline('A', 1350, 'B', 2000, build.comparePanels(pen(4001, 1036), pen(4002))), 'B costs 650 gold more than A and has less of 1 stat, 1 stat more one way and less the other.');
}

// --- F. what an item is worth ---
const rates = build.statRates(data);
assert.deepEqual([...rates.keys()].sort(), ['ad', 'ap', 'asPct', 'hp', 'msFlat'], 'only stats a basic item gives alone have a price');
assert.deepEqual([rates.get('ad'), rates.get('ap'), rates.get('asPct'), rates.get('msFlat')], [
  { key: 'ad', perPoint: 35, itemId: 1036 },
  { key: 'ap', perPoint: 20, itemId: 1052 },
  { key: 'asPct', perPoint: 25, itemId: 1042 },
  { key: 'msFlat', perPoint: 12, itemId: 1001 },
], 'the cheapest item that gives only that stat: the Long Sword (350 for 10), not the B. F. Sword (cheaper a point, dearer to buy) or Cull');
assert.equal(Math.round(rates.get('hp').perPoint * 150), 400);
const blade = build.itemWorth(data.items.get(3000), rates);
assert.deepEqual([blade.price, Math.round(blade.worth), blade.parts.map((p) => [p.key, p.amount, Math.round(p.gold), p.itemId]), blade.unpriced], [3000, 2900, [['ad', 60, 2100, 1036], ['hp', 300, 800, 1028]], ['lethality']], '60 x 35 + 300 x 2.67 = 2,900; lethality has no price');
assert.equal(build.worthHeadline('Big Blade', blade), 'Big Blade costs 3,000 gold and its stats alone are worth 2,900 (97%): the rest of the price is what else it does. Lethality could not be priced.');
assert.equal(build.worthHeadline('Long Sword', build.itemWorth(data.items.get(1036), rates)), 'Long Sword costs 350 gold and its stats alone are worth 350 (100%): its stats alone pay for it, before anything else it does.');
assert.equal(build.worthHeadline('Passive Thing', build.itemWorth(data.items.get(3002), rates)), 'Passive Thing costs 2,500 gold and none of its stats can be priced from a basic item: what you pay for is what it does.');
const wand = build.itemWorth(data.items.get(3001), rates);
assert.deepEqual([Math.round(wand.worth), wand.unpriced], [1600, ['haste']]);
assert.deepEqual(build.STAT_KEYS.filter((key) => !build.STAT_NAMES[key].label), [], 'every item stat has a name');

// --- G. saved builds ---
const shelf = (limit = Infinity) => {
  const held = new Map();
  return { held, getItem: (key) => (held.has(key) ? held.get(key) : null), setItem: (key, value) => { if (value.length > limit) throw new Error('full'); held.set(key, value); } };
};
{
  const s = shelf();
  assert.deepEqual(store.savedBuilds(s), []);
  assert.deepEqual(store.saveBuild(s, B({ name: '   ' })), { ok: false, why: 'Give the build a name first.' });
  const first = store.saveBuild(s, B({ name: 'Poke', items: [3000] }));
  assert.deepEqual([first.ok, first.replaced, first.builds.map((b) => b.name)], [true, false, ['Poke']]);
  assert.ok(s.held.has('debaser.leaguebot.builds.v1'), 'kept under its own key in this browser');
  const again = store.saveBuild(s, B({ name: ' poke ', items: [3001] }));
  assert.deepEqual([again.ok, again.replaced, again.builds.length, again.builds[0].items], [true, true, 1, [3001]], 'the same name (any case) replaces that build');
  for (let n = 2; n <= 12; n += 1) assert.equal(store.saveBuild(s, B({ name: `B${n}` })).ok, true);
  assert.deepEqual(store.saveBuild(s, B({ name: 'B13' })), { ok: false, why: '12 builds are saved already: delete one first.' });
  assert.equal(store.saveBuild(s, B({ name: 'B12', level: 9 })).ok, true, 'a full shelf still takes a build under a name it has');
  assert.deepEqual(store.deleteBuild(s, 'POKE').map((b) => b.name)[0], 'B2', 'deleted by name, any case');
  assert.equal(store.savedBuilds(s).length, 11);
  assert.equal(store.saveBuild(s, B({ name: 'B13' })).ok, true, 'and then there is room');
}
{
  const junk = shelf();
  junk.held.set(store.BUILDS_KEY, JSON.stringify([{ name: 'ok', championId: 1, level: 3, items: [3000] }, 'nonsense', { name: '', championId: 1, level: 3, items: [] }, { name: 'OK', championId: 2, level: 3, items: [] }, null]));
  assert.deepEqual(store.savedBuilds(junk), [{ name: 'ok', championId: 1, level: 3, items: [3000] }], 'anything in storage that is not a whole, named build is left out; a name twice is kept once');
  junk.held.set(store.BUILDS_KEY, '{not json');
  assert.deepEqual(store.savedBuilds(junk), []);
  assert.deepEqual(store.savedBuilds(null), []);
  assert.equal(store.saveBuild(null, B({ name: 'x' })).ok, false, 'no storage: says so, does not throw');
  assert.match(store.saveBuild(shelf(10), B({ name: 'x' })).why, /no room left/);
  assert.equal(store.deleteBuild(null, 'x'), null);
}

// --- H. on screen ---
{
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const LeagueBuild = require(path.join(OUT, 'components/LeagueBuild.js')).default;
  const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  const headline = (html, id) => text((html.match(new RegExp(`<p[^>]*data-headline="${id}"[^>]*>(.*?)</p>`)) || [])[1] || '');
  const count = (html, pattern) => (html.match(pattern) || []).length;
  const game = (over = {}) => ({ id: 'g1', version: '16_23', at: 1, durationSec: 1800, win: true, championId: 1, lane: 'MID', kills: 1, deaths: 1, assists: 1, cs: 100, gold: 9000, damage: 9000, vision: 10, killParticipation: 50, items: [3000, 3006], spells: [4, 14], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [], ...over });
  const draw = (over = {}) => renderToStaticMarkup(React.createElement(LeagueBuild, { who: 'euw:MOCK#TEST', id: { gameName: 'MOCK', tagLine: 'TEST' }, region: 'euw', matches: [game()], data, ...over }));

  // Before Riot's item list has loaded: one sentence, no sections.
  const waiting = draw({ data: null });
  assert.ok(/data-build-waiting/.test(waiting) && !/data-chunk=/.test(waiting), 'no item list yet: it says so and draws nothing to press');

  // A first visit, nothing kept in this browser: the most-played champion, level 11, no items.
  const fresh = draw();
  assert.equal(headline(fresh, 'build'), 'Testa at level 11 with no items yet: pick up to 6.');
  assert.ok(fresh.indexOf('data-headline="build"') < fresh.indexOf('data-chunk='), 'the one sentence comes before every section');
  for (const id of ['plan', 'spikes', 'versus', 'worth', 'runes', 'sets']) assert.ok(fresh.includes(`data-chunk="build:${id}"`), `the ${id} section`);
  assert.deepEqual((fresh.match(/data-chunk="build:[a-z]+"/g) || []).map((m) => m.slice(18, -1)), ['plan', 'spikes', 'versus', 'worth', 'runes', 'sets'], 'RUNE PAGES then ITEM SETS come last: the four before them keep their places');
  assert.ok(/data-item-sets/.test(fresh) && /SAVED SETS: 0 OF 20/.test(fresh), 'ITEM SETS is on BUILD with its shelf');
  assert.ok(/data-runes-waiting/.test(fresh), 'no rune paths in this made-up patch: RUNE PAGES says so and offers nothing to press');
  assert.deepEqual((fresh.match(/data-build-result="\d+"/g) || []).map((m) => Number(m.slice(19, -1))), [3000, 1001, 3006, 3002, 3001], 'the list opens on finished items and boots, by name');
  assert.ok(!/data-build-more/.test(fresh), 'five found, eight shown at a time: no MORE key');
  assert.ok(/<input[^>]*type="range"[^>]*min="1"[^>]*max="18"[^>]*value="11"/.test(fresh) && /aria-valuetext="Level 11"/.test(fresh), 'the level is a real range input (arrows, Home and End work by themselves)');
  assert.deepEqual([count(fresh, /data-build-slot="empty"/g), count(fresh, /data-build-slot="full"/g)], [6, 0], 'six places, each saying EMPTY: the list is as tall empty as full, so adding an item moves nothing');
  assert.ok(fresh.indexOf('data-build-champion-find') < fresh.indexOf('data-build-champion="1"'), 'the champion field comes before its keys, so typing never moves it');
  assert.ok(/data-build-start="mine"/.test(fresh), 'games on this champion in the history: YOUR USUAL is offered');
  assert.ok(!/data-build-start="mine"/.test(draw({ matches: [] })), 'none: it is not');
  assert.ok(/<button[^>]*aria-pressed="true"[^>]*data-build-champion="1"/.test(fresh), 'the champion key says it is pressed');
  assert.equal(count(fresh, /<button/g), count(fresh, /<button[^>]*data-explain="/g), 'every key says what it does');
  assert.equal(count(fresh, /<(input|select)/g), count(fresh, /<(input|select)[^>]*data-explain="/g), 'and every field');
  assert.equal(headline(fresh, 'build-versus'), 'Save a build in the planner first: then it can be set beside the one on screen.');
  assert.equal(headline(fresh, 'build-worth'), 'Press WORTH on any item in the planner to see what its stats are worth in gold.');
  assert.equal(headline(fresh, 'build-spikes'), 'Press the key below to lay this build against your usual gold on Testa.');
  assert.ok(/role="status"[^>]*aria-live="polite"[^>]*data-build-said/.test(fresh), 'what a press did is said where a screen reader hears it');

  // A build and a saved one already in this browser.
  const held = shelf();
  const mine = B({ name: 'POKE', level: 18, items: [3000, 3006] });
  const tank = B({ name: 'Tank', level: 18, items: [1028] });
  held.held.set('debaser.leaguebot.build.draft.v1', JSON.stringify(mine));
  held.held.set(store.BUILDS_KEY, JSON.stringify([tank]));
  globalThis.window = { localStorage: held };
  let kept;
  try {
    kept = draw();
  } finally {
    delete globalThis.window;
  }
  assert.equal(headline(kept, 'build'), 'Testa at level 18 with 2 items: 4,100 gold.', 'the build you left is the build you come back to');
  assert.deepEqual((kept.match(/data-build-item="\d+"/g) || []).map((m) => Number(m.slice(17, -1))), [3000, 3006], 'the items in their order');
  assert.deepEqual([count(kept, /data-build-slot="empty"/g), count(kept, /data-build-slot="full"/g)], [4, 2], 'two places full, four empty');
  assert.ok(/<button[^>]*disabled=""[^>]*data-build-move="0:-1"/.test(kept) && !/<button[^>]*disabled=""[^>]*data-build-move="0:1"/.test(kept), 'the first item cannot go earlier, but can go later');
  assert.ok(/<button[^>]*disabled=""[^>]*data-build-move="1:1"/.test(kept) && !/<button[^>]*disabled=""[^>]*data-build-move="1:-1"/.test(kept), 'the last cannot go later, but can go earlier');
  assert.ok(/<button[^>]*data-build-delete="ask"[^>]*>\[ DELETE \]/.test(kept) && !/data-build-delete-keep/.test(kept), 'deleting a saved build asks first: one key, pressed twice');
  const panelHtml = (kept.match(/<dl[^>]*data-build-panel[^>]*>(.*?)<\/dl>/) || [])[1] || '';
  assert.ok(/Attack damage.*?161/.test(text(panelHtml)) && /Lethality.*?18/.test(text(panelHtml)), 'the stat panel at level 18 with these items');
  assert.ok(/raw\.communitydragon\.org[^"]*"/.test(panelHtml) && !/<svg/.test(kept), "the stats carry Riot's own icons; nothing is drawn here");
  assert.equal(count(kept, /data-build-saved-row/g), 1);
  assert.ok(text(kept).includes('TANK · TESTA · LEVEL 18 · 1 ITEM · 400'), 'a saved build in words');
  const sideDiffs = build.comparePanels(build.buildPanel(mine, data), build.buildPanel(tank, data));
  assert.equal(headline(kept, 'build-versus'), build.compareHeadline('THIS BUILD (Testa, level 18)', 4100, 'TANK (Testa, level 18)', 400, sideDiffs));
  assert.equal(count(kept, /data-build-versus-row=/g), sideDiffs.length);
  assert.ok(text(kept).includes('▼ 60 LESS') && text(kept).includes('▼ 150 LESS') && text(kept).includes('= SAME'), 'more, less and the same in a sign and a word, never colour alone');
  assert.equal(headline(kept, 'build-worth'), build.worthHeadline('Big Blade', build.itemWorth(data.items.get(3000), rates)), 'WORTH opens on the first item of the build');
  assert.equal(count(kept, /data-build-worth-part=/g), 2);
  assert.ok(text(kept).includes('B. F. SWORD (1,300)') && text(kept).includes('PRICED FROM LONG SWORD'), 'what it builds from, and which basic item priced each stat');
  assert.ok(text(kept).includes('RAW STATS ONLY'), 'and it says what it does not price');

  // A build and a saved one kept from an older patch, each holding an item this patch no longer has (4242).
  const aged = shelf();
  aged.held.set('debaser.leaguebot.build.draft.v1', JSON.stringify(B({ name: 'OLD', level: 18, items: [3000, 4242, 3006] })));
  aged.held.set(store.BUILDS_KEY, JSON.stringify([B({ name: 'Gone', level: 3, items: [4242, 1028] })]));
  globalThis.window = { localStorage: aged };
  let old;
  try {
    old = draw();
  } finally {
    delete globalThis.window;
  }
  assert.equal(headline(old, 'build'), 'Testa at level 18 with 2 items: 4,100 gold.', 'the removed item is not counted or paid for');
  assert.deepEqual((old.match(/data-build-item="\d+"/g) || []).map((m) => Number(m.slice(17, -1))), [3000, 3006], 'and takes no place');
  assert.deepEqual([count(old, /data-build-slot="empty"/g), count(old, /data-build-slot="full"/g)], [4, 2]);
  assert.ok(text(old).includes('GONE · TESTA · LEVEL 3 · 1 ITEM · 400'), 'a saved build loses it too');
  assert.ok(!text(old).includes('4242') && !/item 4242/i.test(old), 'its number is nowhere on the page');
}

console.log('build: shop, planner, spikes, side by side, worth, saved builds and screen all hold');
