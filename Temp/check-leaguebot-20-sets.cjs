/*
 * LEAGUEBOT's item sets (R1201-37; SPEC-leaguebot-20.md, "Item sets"), offline: a small made-up shop in Data Dragon's
 * own shape, nothing asked of the network.
 *   npx tsc app/lib/leaguebot/items/item-sets.ts app/lib/leaguebot/build.ts app/lib/leaguebot/build-store.ts app/lib/leaguebot/static-data.ts app/components/LeagueItemSets.tsx app/components/LeagueLiveSets.tsx --rootDir app --outDir Temp/leaguebot-20-sets-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-sets.cjs
 *
 * A. both of Luke's shapes: a set of named blocks (STARTING, CORE, SITUATIONAL to begin with), free of any champion,
 *    and a plain set of up to six items; blocks are added, renamed, removed (one always stays); an item goes into a
 *    block once, only from the shop, ten at most, each refusal in words
 * B. what stops a save, in sentences: no name, a block with no name, two blocks of one name, no item anywhere
 * C. applying: the planner keeps its champion and level; its items become as many of the set's as the build's rules
 *    take, from the ticked blocks only, in order; what did not fit is said; nothing ticked applies nothing
 * D. saving: this browser only, its own place, 20 at most, no two sets of one name, copy (NAME (2)), remove, a tick
 *    kept; the mock site's shelf is another key; what comes back from storage is whole or nothing
 * E. on screen: ITEM SETS' shelf with APPLY TO the planner's champion, tick boxes for blocks, REMOVE asking first,
 *    every key and field explained; LIVE's ITEM SETS applies to the champion in the game and writes the planner's build
 */
const assert = require('node:assert/strict');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-sets-out');
const S = require(path.join(OUT, 'lib/leaguebot/items/item-sets.js'));
const { buildStaticData } = require(path.join(OUT, 'lib/leaguebot/static-data.js'));
const { BUILD_DRAFT_KEY } = require(path.join(OUT, 'lib/leaguebot/build-store.js'));

let passed = 0;
const ok = (name, run) => {
  run();
  passed += 1;
  console.log(`  ok   ${name}`);
};

const stats = (...lines) => `<mainText><stats>${lines.map(([n, word]) => `<attention>${n}</attention> ${word}`).join('<br>')}</stats></mainText>`;
const item = (name, total, lines, over = {}) => ({ name, description: stats(...lines), image: { full: `${name}.png` }, gold: { total, purchasable: true }, tags: [], maps: { 11: true }, ...over });
const ITEMS = {
  1001: item('Boots', 300, [[25, 'Move Speed']], { tags: ['Boots'] }),
  1028: item('Ruby Crystal', 400, [[150, 'Health']]),
  1036: item('Long Sword', 350, [[10, 'Attack Damage']]),
  1038: item('B. F. Sword', 1300, [[40, 'Attack Damage']]),
  1052: item('Amplifying Tome', 400, [[20, 'Ability Power']]),
  3000: item('Big Blade', 3000, [[60, 'Attack Damage']]),
  3001: item('Wand', 2600, [[80, 'Ability Power']]),
  3006: item('Greaves', 1100, [[45, 'Move Speed']], { tags: ['Boots'] }),
  3020: item('Sorc Shoes', 1100, [[45, 'Move Speed']], { tags: ['Boots'] }),
  3031: item('Edge', 3400, [[65, 'Attack Damage']]),
  3033: item('Mortal', 3000, [[35, 'Attack Damage']]),
  3036: item('Lord', 3000, [[35, 'Attack Damage']]),
  3010: item('Hidden Blade', 3100, [[70, 'Attack Damage']], { inStore: false }),
};
const CHAMPION = { data: { Testa: { key: '1', id: 'Testa', name: 'Testa', image: { full: 'Testa.png' }, partype: 'Mana', stats: { hp: 600, hpperlevel: 100, mp: 400, mpperlevel: 25, movespeed: 330, armor: 20, armorperlevel: 4, spellblock: 30, spellblockperlevel: 2, attackdamage: 50, attackdamageperlevel: 3, attackspeed: 0.6, attackspeedperlevel: 2 } } } };
const data = buildStaticData('16.23.1', CHAMPION, { data: ITEMS }, { data: {} }, []);
const memory = (start = {}) => {
  const held = { ...start };
  return { held, getItem: (key) => (key in held ? held[key] : null), setItem: (key, value) => { held[key] = String(value); } };
};
const KEY = S.itemSetsKey('supabase');
const MOCK = S.itemSetsKey('mock');
const fill = (draft, at, ids) => ids.reduce((d, id) => S.addToBlock(d, at, id, data).draft, draft);
const named = (draft, name) => ({ ...draft, name });

console.log('A. the two shapes');
ok('a new set of blocks starts with the game\'s three, ticked and empty; a six-item set takes the planner\'s items, six at most', () => {
  const blocks = S.emptyBlocks();
  assert.equal(blocks.kind, 'blocks');
  assert.deepEqual(blocks.blocks.map((b) => [b.name, b.items.length, b.ticked]), [['STARTING', 0, true], ['CORE', 0, true], ['SITUATIONAL', 0, true]]);
  const six = S.sixFrom([3000, 3031, 3033, 3036, 1038, 3006, 1036]);
  assert.equal(six.kind, 'six');
  assert.deepEqual(six.items, [3000, 3031, 3033, 3036, 1038, 3006]);
});
ok('an item goes into a block once, only from the shop, ten at most; each refusal is a sentence', () => {
  let d = S.emptyBlocks();
  d = S.addToBlock(d, 0, 1036, data).draft;
  assert.equal(S.addToBlock(d, 0, 1036, data).why, 'Long Sword is already in STARTING.');
  assert.equal(S.addToBlock(d, 0, 3010, data).why, "Hidden Blade is not in the Summoner's Rift shop.");
  assert.equal(S.addToBlock(d, 0, 9999, data).why, 'That item is not in this patch.');
  assert.equal(S.addToBlock(d, 1, 1036, data).why, null, 'the same item may sit in another block');
  const ten = fill(S.emptyBlocks(), 2, [1001, 1028, 1036, 1038, 1052, 3000, 3001, 3006, 3020, 3031]);
  assert.equal(ten.blocks[2].items.length, 10);
  assert.equal(S.addToBlock(ten, 2, 3033, data).why, 'A block holds 10 items: take one out first.');
  assert.deepEqual(S.takeFromBlock(ten, 2, 0).blocks[2].items.slice(0, 2), [1028, 1036], 'taking out closes the gap');
});
ok('blocks are added (six at most, named BLOCK n), renamed and removed; one block always stays', () => {
  let d = S.emptyBlocks();
  for (let i = 0; i < 3; i += 1) d = S.addBlock(d).draft;
  assert.deepEqual(d.blocks.map((b) => b.name), ['STARTING', 'CORE', 'SITUATIONAL', 'BLOCK 4', 'BLOCK 5', 'BLOCK 6']);
  assert.equal(S.addBlock(d).why, 'A set holds 6 blocks: remove one first.');
  d = S.renameBlock(d, 3, 'VS TANKS');
  assert.equal(d.blocks[3].name, 'VS TANKS');
  let one = S.emptyBlocks();
  one = S.removeBlock(S.removeBlock(one, 0).draft, 0).draft;
  assert.equal(one.blocks.length, 1);
  assert.equal(S.removeBlock(one, 0).why, 'A set of blocks keeps at least one block.');
});

console.log('B. what stops a save');
ok('no name, a block with no name, two blocks of one name, no item: each said, in the order the set is filled', () => {
  let d = S.emptyBlocks();
  assert.deepEqual(S.setProblems(d), ['Give the set a name first.', 'Put at least one item in a block.']);
  d = S.renameBlock(S.renameBlock(named(d, 'Bruiser'), 1, '  '), 2, 'starting');
  d = fill(d, 0, [1036]);
  assert.deepEqual(S.setProblems(d), ['Block 2 needs a name.', 'Two blocks are called starting: give one another name.']);
  assert.deepEqual(S.setProblems(named(S.sixFrom([]), 'Empty')), ['A six-item set needs at least one item: put items in the planner, then take them.']);
  assert.deepEqual(S.setProblems(named(S.sixFrom([3000]), 'One')), []);
});

console.log('C. applying');
const base = { name: 'MINE', championId: 1, level: 13, items: [3001] };
ok('the planner keeps its champion and level; the items become the ticked blocks\' in order, as the rules take them', () => {
  let d = named(S.emptyBlocks(), 'AD');
  d = fill(d, 0, [1036, 1001]);
  d = fill(d, 1, [3000, 3006, 3031, 3033]);
  d = fill(d, 2, [3036, 3020, 1038]);
  const all = S.applySet(d, base, data);
  assert.equal(all.build.championId, 1);
  assert.equal(all.build.level, 13);
  assert.equal(all.build.name, 'MINE');
  assert.deepEqual(all.build.items, [1036, 1001, 3000, 3031, 3033, 3036], 'six places; Greaves and Sorc Shoes refused while Boots are held');
  assert.equal(all.left, 3);
  assert.equal(S.appliedWords(d, 'Testa', all), 'AD applied to Testa: 6 of 6 places filled. 3 more did not fit (six places, one pair of boots, nothing twice).');
  const coreOnly = S.applySet(S.tickBlock(S.tickBlock(d, 0, false), 2, false), base, data);
  assert.deepEqual(coreOnly.build.items, [3000, 3006, 3031, 3033], 'only the ticked block');
  assert.equal(S.appliedWords(S.tickBlock(S.tickBlock(d, 0, false), 2, false), 'Testa', coreOnly), 'AD applied to Testa: 4 of 6 places filled.');
  const none = [0, 1, 2].reduce((x, at) => S.tickBlock(x, at, false), d);
  assert.equal(S.applySet(none, base, data).placed, 0);
  assert.equal(S.appliedWords(none, 'Testa', S.applySet(none, base, data)), 'AD has no block ticked, so nothing was applied.');
});
ok('a six-item set applies as it is, minus what this patch no longer sells', () => {
  const six = named(S.sixFrom([3000, 7777, 3031]), 'Old');
  const done = S.applySet(six, base, data);
  assert.deepEqual(done.build.items, [3000, 3031]);
  assert.equal(done.left, 1);
});

console.log('D. saving');
ok('saved in this browser with a place of its own; no two of one name; 20 at most; over its own place when saved again', () => {
  const box = memory();
  const first = S.saveSet(box, fill(named(S.emptyBlocks(), 'AD'), 1, [3000]), KEY);
  assert.equal(first.ok, true);
  assert.equal(first.set.id, 's1');
  const clash = S.saveSet(box, named(S.sixFrom([3001]), ' ad '), KEY);
  assert.deepEqual(clash, { ok: false, why: ['Another set is already called ad: give this one another name.'] });
  const again = S.saveSet(box, { ...S.draftOfSet(first.set), name: 'AD core' }, KEY);
  assert.equal(again.ok && again.sets.length, 1, 'saved over its own place');
  for (let n = 2; n <= 20; n += 1) assert.equal(S.saveSet(box, named(S.sixFrom([3000]), `Set ${n}`), KEY).ok, true);
  assert.deepEqual(S.saveSet(box, named(S.sixFrom([3000]), 'One more'), KEY), { ok: false, why: ['20 sets are saved already: remove one first.'] });
  assert.deepEqual(S.saveSet(box, S.emptyBlocks(), KEY), { ok: false, why: ['Give the set a name first.', 'Put at least one item in a block.'] }, 'the rules come first');
});
ok('copy (NAME (2)), remove, a tick kept; the mock shelf is another key; no storage says why', () => {
  const box = memory();
  const a = S.saveSet(box, fill(named(S.emptyBlocks(), 'AP'), 1, [3001]), MOCK);
  const copy = S.copySet(box, a.set.id, MOCK);
  assert.equal(copy.ok && copy.set.name, 'AP (2)');
  assert.equal(copy.set.id, 's2');
  const ticked = S.tickSaved(box, a.set.id, 0, false, MOCK);
  assert.equal(ticked[0].blocks[0].ticked, false);
  assert.equal(S.savedSets(box, MOCK)[0].blocks[0].ticked, false, 'the tick is kept');
  assert.deepEqual(S.removeSet(box, 's2', MOCK).map((s) => s.name), ['AP']);
  assert.equal(box.held[KEY], undefined, 'the mock site never touched the real shelf');
  assert.notEqual(KEY, MOCK);
  assert.deepEqual(S.saveSet(null, named(S.sixFrom([3000]), 'X'), KEY), { ok: false, why: ['This browser keeps nothing for the site, so the set could not be saved.'] });
});
ok('what comes back from storage is whole or nothing', () => {
  const good = { id: 's1', name: 'Good', kind: 'six', blocks: [], items: [3000, 3000, 3031] };
  const list = [good, { id: 's2', name: 'good', kind: 'six', blocks: [], items: [3000] }, { id: 'x', name: 'Bad id', kind: 'six', blocks: [], items: [1] }, { id: 's3', name: 'Empty', kind: 'six', blocks: [], items: [] }, { id: 's4', name: 'No kind', blocks: [], items: [1] }, { id: 's5', name: 'Blocks', kind: 'blocks', blocks: [{ name: 'CORE', items: [3000], ticked: 'yes' }], items: [] }, 'junk'];
  const back = S.savedSets(memory({ [KEY]: JSON.stringify(list) }), KEY);
  assert.deepEqual(back.map((s) => [s.name, s.items]), [['Good', [3000, 3031]]]);
  assert.deepEqual(S.savedSets(memory({ [KEY]: '{not json' }), KEY), []);
});

console.log('E. on screen');
{
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const LeagueItemSets = require(path.join(OUT, 'components/LeagueItemSets.js')).default;
  const LeagueLiveSets = require(path.join(OUT, 'components/LeagueLiveSets.js')).default;
  const withStorage = (held, draw) => {
    globalThis.window = { localStorage: held };
    try {
      return draw();
    } finally {
      delete globalThis.window;
    }
  };
  const explained = (html) => (html.match(/<(button|input)\b[^>]*>/g) || []).every((tag) => /data-explain="/.test(tag));
  const box = memory();
  S.saveSet(box, fill(named(S.emptyBlocks(), 'Bruiser'), 1, [3000, 3031]), MOCK);
  S.saveSet(box, named(S.sixFrom([3001, 3020]), 'Mage six'), MOCK);

  ok('the shelf: each set with APPLY TO the planner\'s champion, EDIT, COPY, REMOVE (not yet asking); blocks as tick boxes', () => {
    const html = withStorage(box, () => renderToStaticMarkup(React.createElement(LeagueItemSets, { data, build: base, champion: 'Testa', onApply: () => {} })));
    assert.match(html, /SAVED SETS: 2 OF 20, IN THIS BROWSER ONLY/);
    assert.equal((html.match(/data-sets-apply="/g) || []).length, 2);
    assert.match(html, /\[ APPLY TO TESTA \]/);
    assert.match(html, /BRUISER<\/span><span>· 3 BLOCKS, 3 TICKED/);
    assert.match(html, /MAGE SIX<\/span><span>· 2 ITEMS/);
    assert.equal((html.match(/data-sets-tick="/g) || []).length, 3, 'one tick box a block, only for the set of blocks');
    assert.ok(!/PRESS AGAIN TO REMOVE/.test(html), 'REMOVE asks only once pressed');
    assert.match(html, /role="status" aria-live="polite" data-sets-said/);
    assert.ok(explained(html), 'every key and field says what it does');
    assert.ok(!/data-sets-editor/.test(html), 'no set is open until one is asked for');
  });
  ok('an empty shelf says how a set is saved; the real shelf is not read on the mock site', () => {
    const html = withStorage(memory({ [KEY]: box.held[MOCK] }), () => renderToStaticMarkup(React.createElement(LeagueItemSets, { data, build: base, champion: 'Testa', onApply: () => {} })));
    assert.match(html, /SAVED SETS: 0 OF 20/);
    assert.match(html, /NONE YET\. A SET IS SAVED ONCE IT HAS A NAME AND AN ITEM\./);
  });
  ok('LIVE: each saved set applies to the champion in the game; none saved says where to make one', () => {
    const html = withStorage(box, () => renderToStaticMarkup(React.createElement(LeagueLiveSets, { data, championId: 1, champion: 'Testa', onGo: () => {} })));
    assert.equal((html.match(/data-live-sets-apply="/g) || []).length, 2);
    assert.match(html, /\[ APPLY TO TESTA \]/);
    assert.match(html, /\[ OPEN BUILD PLANNER \]/);
    assert.ok(explained(html));
    const empty = withStorage(memory(), () => renderToStaticMarkup(React.createElement(LeagueLiveSets, { data, championId: 1, champion: 'Testa', onGo: () => {} })));
    assert.match(empty, /NO ITEM SET IS SAVED YET\. MAKE ONE ON BUILD, UNDER ITEM SETS\./);
    assert.match(empty, /\[ MAKE ONE ON BUILD \]/);
    assert.equal(BUILD_DRAFT_KEY, 'debaser.leaguebot.build.draft.v1', 'LIVE writes the key the planner reads');
  });
}

console.log(`\n${passed} passed`);
