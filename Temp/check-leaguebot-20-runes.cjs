/*
 * LEAGUEBOT's rune pages (R1201-36; SPEC-leaguebot-20.md, "Rune pages"): the rules and the saving, offline. Nothing here
 * asks the network: the paths are three made-up ones in Data Dragon's own shape (`runesReforged.json`).
 *   npx tsc app/lib/leaguebot/runes/rune-page.ts app/lib/leaguebot/runes/rune-store.ts app/lib/leaguebot/static-data.ts app/components/LeagueRunePages.tsx --rootDir app --outDir Temp/leaguebot-20-runes-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-runes.cjs
 *
 * A. the paths keep Riot's shape: a path, its keystones, three rows below them; a path that is not whole is not offered
 * B. choosing: a rune goes to the one place the game has for it; the second path is never the first; in the second
 *    path a rune in a used row takes that row's place and a third choice takes the earlier one's place
 * C. a page that breaks a rule cannot be saved and every reason is in words: no name, an empty place, two runes of one
 *    row in the second path, a keystone in the second path, a shard from another row, a rune the patch no longer has
 * D. the stat shards: ten hand-kept lines, the patch written on them, three rows of three
 * E. saving: in the browser's storage, a place of its own, 20 at most, no two pages of one name; rename, copy
 *    (NAME (2)), remove; the mock site's shelf is another key; a missing, full or broken storage says why
 * F. what comes back from storage is whole or nothing
 * G. on screen (RUNE PAGES on BUILD): nothing to press before the paths load; every key and field says what it does;
 *    every rune keeps its name beside Riot's picture; the first path cannot also be the second; the saved pages come
 *    back with their keystone; REMOVE asks before it removes; what is left before a save is said in words
 */
const assert = require('node:assert/strict');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const OUT = path.join(__dirname, 'leaguebot-20-runes-out');
const rules = require(path.join(OUT, 'lib/leaguebot/runes/rune-page.js'));
const store = require(path.join(OUT, 'lib/leaguebot/runes/rune-store.js'));
const { buildStaticData } = require(path.join(OUT, 'lib/leaguebot/static-data.js'));

let passed = 0;
const ok = (name, run) => {
  run();
  passed += 1;
  console.log(`  ok   ${name}`);
};

// --- three made-up paths in Data Dragon's shape: ids 100, 200, 300; a rune's id is path + row * 10 + place ---
const rune = (id, name) => ({ id, key: name.replace(/\s/g, ''), icon: `perk-images/Styles/${name.replace(/\s/g, '')}.png`, name, shortDesc: 'x', longDesc: 'x' });
const tree = (id, name, perRow = [3, 3, 3, 3]) => ({
  id,
  key: name,
  icon: `perk-images/Styles/${id}.png`,
  name,
  slots: perRow.map((count, row) => ({ runes: Array.from({ length: count }, (_, place) => rune(id + row * 10 + place + 1, `${name} ${row === 0 ? 'Keystone' : `Row ${row}`} ${place + 1}`)) })),
});
const TREES = [tree(100, 'Alpha', [4, 3, 3, 3]), tree(200, 'Beta'), tree(300, 'Gamma'), tree(400, 'Broken', [3, 3, 0, 3]), { id: 500, key: 'Short', icon: 'x.png', name: 'Short', slots: [{ runes: [rune(501, 'Lonely')] }] }];
const data = buildStaticData('99.1.1', { data: {} }, { data: {} }, { data: {} }, TREES);
const paths = data.runePaths;

const memory = (start = {}) => {
  const held = { ...start };
  return { held, getItem: (key) => (key in held ? held[key] : null), setItem: (key, value) => { held[key] = String(value); } };
};
const KEY = store.runePagesKey('supabase');
const MOCK = store.runePagesKey('mock');

// A whole page by the rules: Alpha first (keystone 101; rows 111, 122, 133), Beta second (211 and 232), shards one a row.
const whole = (over = {}) => ({ id: null, name: 'Burst', primary: 100, keystone: 101, minors: [111, 122, 133], secondary: 200, second: [211, 232], shards: [5008, 5010, 5011], ...over });

console.log('A. the paths keep their shape');
ok('three whole paths in Riot\'s order; a path with an empty row or too few rows is not offered', () => {
  assert.deepEqual(paths.map((p) => p.name), ['Alpha', 'Beta', 'Gamma']);
  assert.deepEqual(paths[0].rows.map((row) => row.length), [4, 3, 3, 3]);
  assert.equal(paths[1].rows[2][1].id, 222);
  assert.equal(paths[1].rows[2][1].name, 'Beta Row 2 2');
  assert.match(paths[1].rows[2][1].icon, /^https:\/\/ddragon\.leagueoflegends\.com\/cdn\/img\/perk-images\//);
  assert.match(paths[1].icon, /^https:\/\/ddragon\.leagueoflegends\.com\/cdn\/img\/perk-images\/Styles\/200\.png$/);
});
ok('the old id-to-name map still holds every rune and path, the unoffered ones too', () => {
  assert.equal(data.runes.get(222).name, 'Beta Row 2 2');
  assert.equal(data.runes.get(200).name, 'Beta');
  assert.equal(data.runes.get(501).name, 'Lonely');
  assert.equal(data.runes.get(400).name, 'Broken');
});

console.log('B. choosing');
ok('an empty page: every place empty, nothing saved yet', () => {
  assert.deepEqual(rules.emptyDraft(), { id: null, name: '', primary: null, keystone: null, minors: [null, null, null], secondary: null, second: [], shards: [null, null, null] });
});
ok('first path: a rune goes to its own place, the keystone or its row, and a second choice in a row replaces the first', () => {
  let d = rules.pickFirstPath(rules.emptyDraft(), 100, paths).draft;
  d = rules.pickRune(d, 104, paths).draft;
  d = rules.pickRune(d, 123, paths).draft;
  d = rules.pickRune(d, 111, paths).draft;
  d = rules.pickRune(d, 121, paths).draft;
  assert.equal(d.keystone, 104);
  assert.deepEqual(d.minors, [111, 121, null]);
  d = rules.pickRune(d, 102, paths).draft;
  assert.equal(d.keystone, 102);
});
ok('a rune of neither path is refused in words and nothing changes', () => {
  const d = rules.pickFirstPath(rules.emptyDraft(), 100, paths).draft;
  const step = rules.pickRune(d, 311, paths);
  assert.equal(step.why, 'That rune is in neither path of this page.');
  assert.equal(step.draft, d);
  assert.equal(rules.pickFirstPath(d, 400, paths).why, 'That path is not in this patch.');
});
ok('the second path is never the first; choosing the first path again changes nothing', () => {
  const d = rules.pickFirstPath(rules.emptyDraft(), 100, paths).draft;
  const refused = rules.pickSecondPath(d, 100, paths);
  assert.equal(refused.why, 'The second path must be a different path from the first.');
  assert.equal(refused.draft.secondary, null);
  const kept = rules.pickRune(d, 101, paths).draft;
  assert.equal(rules.pickFirstPath(kept, 100, paths).draft.keystone, 101);
});
ok('second path: two runes of two rows; a used row is replaced; a third choice takes the earlier one\'s place; no keystone', () => {
  let d = rules.pickSecondPath(rules.pickFirstPath(rules.emptyDraft(), 100, paths).draft, 200, paths).draft;
  d = rules.pickRune(d, 211, paths).draft;
  d = rules.pickRune(d, 212, paths).draft;
  assert.deepEqual(d.second, [212], 'the same row replaces');
  d = rules.pickRune(d, 221, paths).draft;
  assert.deepEqual(d.second, [212, 221]);
  d = rules.pickRune(d, 233, paths).draft;
  assert.deepEqual(d.second, [221, 233], 'the earlier choice goes');
  d = rules.pickRune(d, 222, paths).draft;
  assert.deepEqual(d.second, [233, 222], 'row 2 replaced, row 3 kept');
  const key = rules.pickRune(d, 201, paths);
  assert.equal(key.why, 'A keystone comes from the first path only.');
  assert.deepEqual(key.draft.second, [233, 222]);
});
ok('a new first path starts its runes again, and empties a second path that is now the same one', () => {
  const d = rules.draftOf({ ...whole(), id: 'p1' });
  const other = rules.pickFirstPath(d, 300, paths).draft;
  assert.deepEqual([other.primary, other.keystone, other.minors, other.secondary, other.second], [300, null, [null, null, null], 200, [211, 232]]);
  const clash = rules.pickFirstPath(d, 200, paths).draft;
  assert.deepEqual([clash.primary, clash.secondary, clash.second], [200, null, []]);
  assert.deepEqual(rules.pickSecondPath(d, 300, paths).draft.second, [], 'a new second path starts its two again');
});
ok('shards: one a row, only from that row', () => {
  let d = rules.pickShard(rules.emptyDraft(), 0, 5005).draft;
  d = rules.pickShard(d, 2, 5013).draft;
  assert.deepEqual(d.shards, [5005, null, 5013]);
  const wrong = rules.pickShard(d, 0, 5011);
  assert.equal(wrong.why, 'That shard is not in shard row 1.');
  assert.deepEqual(wrong.draft.shards, [5005, null, 5013]);
  assert.equal(rules.pickShard(d, 3, 5008).why, 'There are three rows of shards.');
});

console.log('C. a page that breaks a rule, in words');
const problems = (over) => rules.pageProblems(whole(over), paths);
ok('a whole page has no problem and is finished as it stands, its name tidied', () => {
  assert.deepEqual(problems({}), []);
  const done = rules.finishPage(whole({ name: '  Burst   mid  ' }), paths);
  assert.equal(done.ok, true);
  assert.deepEqual(done.page, { name: 'Burst mid', primary: 100, keystone: 101, minors: [111, 122, 133], secondary: 200, second: [211, 232], shards: [5008, 5010, 5011] });
});
ok('an empty page lists every place, in the order it is filled', () => {
  assert.deepEqual(rules.pageProblems(rules.emptyDraft(), paths), ['Give the page a name first.', 'Choose a first path.', 'Choose a second path.', 'Choose a shard for shard row 1.', 'Choose a shard for shard row 2.', 'Choose a shard for shard row 3.']);
});
ok('each empty place is named with its path and row', () => {
  assert.deepEqual(problems({ keystone: null }), ['Choose a keystone from Alpha.']);
  assert.deepEqual(problems({ minors: [111, null, 133] }), ['Choose a rune from row 2 of Alpha.']);
  assert.deepEqual(problems({ second: [211] }), ['Choose two runes from Beta: 1 chosen.']);
  assert.deepEqual(problems({ second: [] }), ['Choose two runes from Beta: 0 chosen.']);
  assert.deepEqual(problems({ shards: [5008, null, 5011] }), ['Choose a shard for shard row 2.']);
  assert.deepEqual(problems({ name: '   ' }), ['Give the page a name first.']);
});
ok('the game\'s rules: two rows in the second path, no keystone there, a different path, the right row everywhere', () => {
  assert.deepEqual(problems({ second: [211, 213] }), ['The two runes from Beta must come from different rows.']);
  assert.deepEqual(problems({ second: [201, 211] }), ['A keystone comes from the first path only.']);
  assert.deepEqual(problems({ second: [211, 222, 233] }), ['The second path gives two runes: 3 are chosen.']);
  assert.deepEqual(problems({ secondary: 100 }), ['The second path must be a different path from the first.']);
  assert.deepEqual(problems({ keystone: 111 }), ['The keystone of this page is not a keystone of Alpha in this patch: choose another.']);
  assert.deepEqual(problems({ minors: [122, 111, 133] }), ['The rune in row 1 is not in that row of Alpha in this patch: choose another.', 'The rune in row 2 is not in that row of Alpha in this patch: choose another.']);
  assert.deepEqual(problems({ shards: [5011, 5010, 5011] }), ['The shard in shard row 1 is not in that row: choose another.']);
});
ok('a page kept from an older patch: a path or rune the game no longer has is said, never drawn', () => {
  assert.deepEqual(problems({ primary: 900 }), ['The first path of this page is not in this patch: choose a first path.']);
  assert.deepEqual(problems({ secondary: 900 }), ['The second path of this page is not in this patch: choose a second path.']);
  assert.deepEqual(problems({ second: [211, 999] }), ['A rune of the second path is not in Beta in this patch: choose another.']);
  assert.deepEqual(problems({ minors: [111, 122, 999] }), ['The rune in row 3 is not in that row of Alpha in this patch: choose another.']);
  const refused = rules.finishPage(whole({ keystone: null, name: '' }), paths);
  assert.deepEqual(refused, { ok: false, why: ['Give the page a name first.', 'Choose a keystone from Alpha.'] });
});

console.log('D. the stat shards');
ok('three rows of three, every one named, the patch written on them', () => {
  assert.match(rules.SHARDS_PATCH, /^\d+\.\d+$/);
  assert.equal(rules.SHARD_ROWS.length, 3);
  for (const row of rules.SHARD_ROWS) {
    assert.equal(row.length, 3);
    assert.equal(new Set(row.map((s) => s.id)).size, 3, 'no shard twice in a row');
    for (const shard of row) assert.ok(shard.id >= 5000 && shard.id < 5100 && shard.name.length > 3);
  }
  const names = new Map();
  for (const shard of rules.SHARD_ROWS.flat()) {
    if (names.has(shard.id)) assert.equal(names.get(shard.id), shard.name, 'one number, one name');
    names.set(shard.id, shard.name);
  }
});

console.log('E. saving');
ok('a new page gets a place of its own; saving it again writes over it, under a new name too', () => {
  const s = memory();
  const first = store.savePage(s, whole(), paths, KEY);
  assert.equal(first.ok, true);
  assert.equal(first.page.id, 'p1');
  const second = store.savePage(s, whole({ name: 'Scaling' }), paths, KEY);
  assert.equal(second.page.id, 'p2');
  const again = store.savePage(s, { ...rules.draftOf(first.page), name: 'Burst top', keystone: 103 }, paths, KEY);
  assert.equal(again.ok, true);
  assert.deepEqual(again.pages.map((p) => [p.id, p.name, p.keystone]), [['p1', 'Burst top', 103], ['p2', 'Scaling', 101]]);
  assert.deepEqual(store.savedPages(s, KEY), again.pages, 'what was written is what is read');
  assert.deepEqual(Object.keys(s.held), [KEY]);
});
ok('a page that breaks a rule is not saved and nothing is written', () => {
  const s = memory();
  const refused = store.savePage(s, whole({ second: [211, 213] }), paths, KEY);
  assert.deepEqual(refused, { ok: false, why: ['The two runes from Beta must come from different rows.'] });
  assert.deepEqual(s.held, {});
});
ok('no two pages of one name, whatever the capitals; twenty at most', () => {
  const s = memory();
  store.savePage(s, whole(), paths, KEY);
  assert.deepEqual(store.savePage(s, whole({ name: 'BURST ' }), paths, KEY).why, ['Another page is already called BURST: give this one another name.']);
  for (let n = 2; n <= 20; n += 1) assert.equal(store.savePage(s, whole({ name: `Page ${n}` }), paths, KEY).ok, true);
  assert.equal(store.savedPages(s, KEY).length, 20);
  assert.deepEqual(store.savePage(s, whole({ name: 'One more' }), paths, KEY).why, ['20 pages are saved already: remove one first.']);
  assert.deepEqual(store.copyPage(s, 'p1', KEY).why, ['20 pages are saved already: remove one first.']);
  assert.equal(store.savePage(s, { ...whole({ name: 'Burst again' }), id: 'p1' }, paths, KEY).ok, true, 'a full shelf still takes a change to a page on it');
});
ok('rename: another name, never an empty one, never another page\'s', () => {
  const s = memory();
  store.savePage(s, whole(), paths, KEY);
  store.savePage(s, whole({ name: 'Scaling' }), paths, KEY);
  assert.deepEqual(store.renamePage(s, 'p1', '  Lane   bully ', KEY).pages.map((p) => p.name), ['Lane bully', 'Scaling']);
  assert.deepEqual(store.renamePage(s, 'p1', 'scaling', KEY).why, ['Another page is already called scaling: give this one another name.']);
  assert.deepEqual(store.renamePage(s, 'p1', '  ', KEY).why, ['Give the page a name first.']);
  assert.deepEqual(store.renamePage(s, 'p9', 'X', KEY).why, ['That page is no longer saved.']);
  assert.equal(store.renamePage(s, 'p1', 'LANE BULLY', KEY).ok, true, 'its own name in other capitals is fine');
});
ok('copy: the same runes in a new place, named NAME (2), then NAME (3); a long name still fits', () => {
  const s = memory();
  store.savePage(s, whole(), paths, KEY);
  const two = store.copyPage(s, 'p1', KEY);
  assert.deepEqual([two.page.id, two.page.name, two.page.keystone, two.page.second], ['p2', 'Burst (2)', 101, [211, 232]]);
  assert.equal(store.copyPage(s, 'p2', KEY).page.name, 'Burst (3)');
  const long = store.savePage(s, whole({ name: 'A'.repeat(30) }), paths, KEY);
  const copy = store.copyPage(s, long.page.id, KEY);
  assert.equal(copy.page.name, `${'A'.repeat(26)} (2)`);
  assert.equal(copy.page.name.length, 30);
  assert.deepEqual(store.copyPage(s, 'p99', KEY).why, ['That page is no longer saved.']);
});
ok('remove: that page only; its place is free for the next page', () => {
  const s = memory();
  store.savePage(s, whole(), paths, KEY);
  store.savePage(s, whole({ name: 'Scaling' }), paths, KEY);
  assert.deepEqual(store.removePage(s, 'p1', KEY).map((p) => p.id), ['p2']);
  assert.equal(store.savePage(s, whole({ name: 'New' }), paths, KEY).page.id, 'p1');
});
ok('the mock site keeps its own shelf', () => {
  assert.notEqual(KEY, MOCK);
  assert.match(KEY, /^debaser\.leaguebot\.runepages\./);
  const s = memory();
  store.savePage(s, whole(), paths, MOCK);
  assert.deepEqual(store.savedPages(s, KEY), []);
  assert.equal(store.savedPages(s, MOCK).length, 1);
});
ok('a missing, full or broken storage says why', () => {
  assert.deepEqual(store.savePage(null, whole(), paths, KEY).why, ['This browser keeps nothing for the site, so the page could not be saved.']);
  assert.deepEqual(store.savedPages(null, KEY), []);
  assert.equal(store.removePage(null, 'p1', KEY), null);
  const full = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  assert.deepEqual(store.savePage(full, whole(), paths, KEY).why, ['This browser has no room left, so the page could not be saved.']);
  assert.equal(store.removePage(full, 'p1', KEY), null);
  assert.deepEqual(store.savedPages(memory({ [KEY]: '{not json' }), KEY), []);
  assert.deepEqual(store.savedPages(memory({ [KEY]: '{"a":1}' }), KEY), []);
});

console.log('F. what comes back from storage is whole or nothing');
ok('a page with a wrong shape is left out; a repeated place or name is left out; the rest stay', () => {
  const good = { ...whole(), id: 'p1' };
  const junk = [
    good,
    { ...good, id: 'p2', name: 'Other', minors: [111, 122] },
    { ...good, id: 'p3', name: 'Other', second: [211, 232, 233] },
    { ...good, id: 'p4', name: 'Other', shards: [5008, '5010', 5011] },
    { ...good, id: 'x5', name: 'Other' },
    { ...good, id: 'p6', name: '   ' },
    { ...good, id: 'p7', name: 'Other', keystone: 1.5 },
    { ...good, id: 'p1', name: 'Same place' },
    { ...good, id: 'p8', name: 'burst' },
    null,
    'text',
    { ...good, id: 'p9', name: `  Kept   ${'x'.repeat(40)}` },
  ];
  const back = store.savedPages(memory({ [KEY]: JSON.stringify(junk) }), KEY);
  assert.deepEqual(back.map((p) => p.id), ['p1', 'p9']);
  assert.equal(back[1].name.length, 30);
  assert.equal(rules.cleanPage({ ...good, extra: 'dropped' }).extra, undefined);
});

console.log('G. on screen');
{
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const LeagueRunePages = require('./leaguebot-20-runes-out/components/LeagueRunePages.js').default;
  const count = (html, pattern) => (html.match(pattern) || []).length;
  const drawWith = (held, given = paths) => {
    globalThis.window = { localStorage: held };
    try {
      return renderToStaticMarkup(React.createElement(LeagueRunePages, { paths: given }));
    } finally {
      delete globalThis.window;
    }
  };
  ok('before the paths load: one sentence, nothing to press', () => {
    const waiting = drawWith(memory(), []);
    assert.ok(/data-runes-waiting/.test(waiting) && !/<button/.test(waiting));
  });
  ok('a first visit: no page saved, the empty page, every path offered with its picture and its name', () => {
    const html = drawWith(memory());
    assert.ok(/NONE YET/.test(html));
    assert.deepEqual((html.match(/data-runes-first-path="\d+"/g) || []).map((m) => Number(m.slice(23, -1))), [100, 200, 300]);
    assert.ok(/<img[^>]*src="https:\/\/ddragon\.leagueoflegends\.com\/cdn\/img\/perk-images\/Styles\/100\.png"[^>]*\/?>ALPHA/.test(html), 'Riot\'s picture, then the name in words');
    assert.ok(/<img[^>]*alt=""/.test(html), 'the picture is skipped by a screen reader: the name beside it is read');
    assert.equal(count(html, /data-runes-rune=/g), 0, 'no rune keys before a path is chosen');
    assert.equal(count(html, /<button/g), count(html, /<button[^>]*data-explain="/g), 'every key says what it does');
    assert.equal(count(html, /<input/g), count(html, /<input[^>]*data-explain="/g), 'and the name field');
    assert.ok(/role="status"[^>]*aria-live="polite"[^>]*data-runes-said/.test(html), 'what a press did is said where a screen reader hears it');
    assert.ok(/data-runes-left="6"/.test(html) && html.includes('Give the page a name first.') && html.includes('Choose a first path.'), 'what is left before a save, in words');
    assert.ok(new RegExp(`PATCH ${rules.SHARDS_PATCH.replace('.', '\\.')}`).test(html), 'the shards say which patch they were set out in');
    assert.equal(count(html, /data-runes-shard="/g), 9, 'nine shard keys, words only');
  });
  ok('saved pages come back, each with its keystone in words and its own OPEN, COPY and REMOVE', () => {
    // This check runs as the mock site, so the page reads the mock shelf.
    const s = memory();
    store.savePage(s, whole(), paths, MOCK);
    store.savePage(s, whole({ name: 'Scaling', keystone: 104 }), paths, MOCK);
    const html = drawWith(s);
    assert.ok(/SAVED PAGES: 2 OF 20/.test(html));
    assert.deepEqual((html.match(/data-runes-open="p\d"/g) || []).length, 2);
    assert.ok(/>BURST<\/button><span[^>]*>ALPHA KEYSTONE 1<\/span>/.test(html.replace(/<img[^>]*>/g, '')), 'the page and its keystone, in words');
    assert.ok(/>SCALING<\/button><span[^>]*>ALPHA KEYSTONE 4<\/span>/.test(html.replace(/<img[^>]*>/g, '')));
    assert.equal(count(html, /data-runes-remove="p\d"[^>]*>\[ REMOVE \]/g), 2, 'REMOVE asks first: nothing reads PRESS AGAIN before a press');
    assert.ok(/data-explain-note="CAN&#x27;T BE UNDONE\."/.test(html) || /data-explain-note="CAN'T BE UNDONE\."/.test(html), 'and says it cannot be undone');
  });
  ok('the mock site\'s pages are not shown on the real shelf\'s page, and the other way round', () => {
    const s = memory();
    store.savePage(s, whole(), paths, MOCK);
    // This check runs as the mock site (no data source set): the page reads the mock shelf.
    assert.ok(/SAVED PAGES: 1 OF 20/.test(drawWith(s)));
    const real = memory();
    store.savePage(real, whole(), paths, KEY);
    assert.ok(/SAVED PAGES: 0 OF 20/.test(drawWith(real)));
  });
}

console.log(`\n${passed} checks passed`);
