/*
 * MEDIA search, phase 2: chips, the READ AS line, ADVANCED's writes and RECENT, offline (SPEC-media-redesign.md; run by `npm run checks:web`):
 *   npx tsc app/lib/web/search-panel.ts --outDir Temp/out-web-search-panel --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - every filter in the box is one chip; one chip's `removed` box drops that filter and nothing else, and the ADDRESS it makes (the
 *   one the page writes) loses just that parameter
 * - CLEAR ALL keeps the words and drops every filter
 * - an ADVANCED creator is added with its quotes, once, words and other filters kept
 * - the READ AS line is built from `parseWebSearch`; a pasted link says what it was recognised as
 * - RECENT: newest first, one entry per search whatever its case, capped, never empty
 * The stale-answer rule (a quick second search never shows the first one's rows, and the first one's request is cancelled) needs
 * a browser: scripts/drive-media-search-panel.cjs holds it.
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'Temp', 'out-web-search-panel', 'lib', 'web');
const p = require(join(OUT, 'search-panel.js'));
const f = require(join(OUT, 'web-filters.js'));
const { ok, same, done } = makeAsserts('MEDIA search panel');

const address = (box) => f.searchAddress(f.parseWebSearch(box));
const BOX = 'cats in:youtube type:video from:"Some Person" lang:fr sort:newest vibe:on is:live';

/* ---------------------------------------------------------------- chips */
const chips = p.chipsOf(BOX);
same(chips.map((chip) => chip.id), ['in', 'type', 'from:Some Person', 'lang', 'sort', 'vibe', 'live'], 'every filter is one chip, in a steady order');
same(p.chipsOf('just words'), [], 'words alone make no chip');
same(p.chipsOf(''), [], 'an empty box makes no chip');

const withoutParam = {
  in: 'in',
  type: 'type',
  'from:Some Person': 'from',
  lang: 'lang',
  sort: 'sort',
  vibe: 'vibe',
  live: 'live',
};
const full = new URL(`http://x${address(BOX)}`).searchParams;
for (const chip of chips) {
  const rest = f.parseWebSearch(chip.removed);
  ok(rest.text === 'cats', `removing ${chip.id} keeps the words`);
  const left = p.chipsOf(chip.removed).map((one) => one.id);
  same(left, chips.map((one) => one.id).filter((id) => id !== chip.id), `removing ${chip.id} removes only ${chip.id}`);
  // The address the page writes for the box without this chip: it loses this parameter and keeps every other one.
  const params = new URL(`http://x${address(chip.removed)}`).searchParams;
  const gone = withoutParam[chip.id];
  ok(!params.has(gone) || (gone === 'sort' && !params.has('sort')), `the address loses ${gone} when ${chip.id} is removed`);
  for (const key of ['in', 'type', 'from', 'lang', 'sort', 'vibe', 'live']) {
    if (key === gone) continue;
    ok(params.get(key) === full.get(key), `the address keeps ${key} when ${chip.id} is removed`);
  }
  ok(params.get('q') === 'cats', `the address keeps the words when ${chip.id} is removed`);
}

same(p.clearedChips(BOX), 'cats', 'CLEAR ALL leaves the words alone');
same(address(p.clearedChips(BOX)), '/media?q=cats', 'and the address is only the words');

/* ---------------------------------------------------------------- ADVANCED writes */
same(p.withAddedAuthor('cats in:youtube', 'Some Person'), 'cats in:youtube from:"Some Person"', 'a creator with a space is quoted, filters kept');
same(p.withAddedAuthor('cats from:"Some Person"', 'some  person'), 'cats from:"Some Person"', 'the same creator twice is one');
same(p.withAddedAuthor('cats', '  '), 'cats', 'a blank name adds nothing');
same(p.withAddedAuthor('cats', '!!!'), 'cats', 'a name with no letter or digit adds nothing');
same(f.withFilter('cats', 'sort', 'newest'), 'cats sort:newest', 'the ORDER picker writes sort:');
same(f.withFilter('cats sort:newest', 'sort', 'best'), 'cats', 'BEST MATCH takes sort: out');

/* ---------------------------------------------------------------- READ AS */
same(p.readAsLine(''), null, 'an empty box is not read');
same(p.readAsLine('cats'), 'WORDS "CATS" · ALL SOURCES · ALL KINDS · BEST MATCH', 'words alone');
same(p.readAsLine('cats in:youtube type:video sort:newest'), 'WORDS "CATS" · YOUTUBE ONLY · VIDEO ONLY · NEWEST FIRST', 'a filtered search, in the order typed');
ok(/BY SOME PERSON/.test(p.readAsLine('from:"Some Person"')), 'a creator is named');
ok(/ON NOW ONLY/.test(p.readAsLine('is:live')) && /IN FRENCH/.test(p.readAsLine('cats lang:fr')), 'on now and language are named');
same(p.readAsLine('https://youtu.be/dQw4w9WgXcQ'), 'A LINK TO YOUTUBE: MEDIA WILL FETCH THAT ONE ITEM.', 'a pasted YouTube link');
ok(/A LINK TO ARCHIVE/i.test(p.readAsLine('https://archive.org/details/x')) || /INTERNET ARCHIVE/i.test(p.readAsLine('https://archive.org/details/x')), 'a pasted Internet Archive link');
ok(/A LINK TO EXAMPLE\.TEST/.test(p.readAsLine('https://example.test/a')), 'any other link names its host');
ok(!/A LINK/.test(p.readAsLine('cats in:youtube')), 'words are not read as a link');

/* ---------------------------------------------------------------- RECENT */
let list = [];
for (const box of ['one', 'two', 'three']) list = p.withRecent(list, box);
same(list, ['three', 'two', 'one'], 'newest first');
same(p.withRecent(list, 'ONE'), ['ONE', 'three', 'two'], 'the same search in another case is one entry, moved first');
same(p.withRecent(list, '   '), list, 'a blank search is not kept');
same(p.withRecent(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b'], 'the list is capped');
same(p.withoutRecent(['a', 'b'], 'a'), ['b'], 'one entry can be forgotten');
ok(p.RECENT_MAX === 8, 'eight are kept');

done();
