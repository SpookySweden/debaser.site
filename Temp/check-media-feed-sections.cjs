/*
 * MEDIA's feed as NAMED SECTIONS (SPEC-media-redesign.md, phase 4: DISCOVERY; l2-discovery-1): the pure grouping in app/lib/web/feed-sections.ts.
 *   npx tsc app/lib/web/feed-sections.ts app/lib/web/feed-assumption.ts --outDir Temp/out-media-feed-sections --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --strictNullChecks
 *
 * What it holds: every ranker lane lands in exactly one named section; BROWSER's browsed and kept cards are CONTINUE; ALL is everything; a section
 * shows its rows in their ranked order; the counts add up; a section with nothing in it has no key unless it is the one pressed.
 */
const assert = require('node:assert/strict');
const { join } = require('node:path');

const s = require(join(__dirname, 'out-media-feed-sections', 'lib', 'web', 'feed-sections.js'));
const a = require(join(__dirname, 'out-media-feed-sections', 'lib', 'web', 'feed-assumption.js'));

let steps = 0;
const step = (name, fn) => {
  fn();
  steps += 1;
  console.log(`  ok  ${name}`);
};

const feed = (lane, id) => ({ kind: 'feed', row: { lane, id } });
const entries = [
  feed('you', 'a1'),
  feed('new', 'n1'),
  feed('youtube', 'y1'),
  { kind: 'browsed', card: { key: 'b1' }, block: 0 },
  feed('people', 'p1'),
  feed('reading', 'r1'),
  feed('you', 'a2'),
  feed('live', 'l1'),
  { kind: 'kept', card: { id: 'k1' }, block: 0 },
  feed('new', 'n2'),
];

step('every ranker lane is in exactly one named section', () => {
  const lanes = ['you', 'new', 'youtube', 'people', 'reading', 'live'];
  const found = lanes.map((lane) => s.sectionOf(feed(lane, 'x')));
  assert.deepEqual(found, ['picked', 'new', 'youtube', 'community', 'reading', 'live']);
  assert.equal(new Set(found).size, lanes.length);
});

step("BROWSER's browsed and kept cards are CONTINUE", () => {
  assert.equal(s.sectionOf({ kind: 'browsed', card: {}, block: 0 }), 'continue');
  assert.equal(s.sectionOf({ kind: 'kept', card: {}, block: 0 }), 'continue');
});

step('the counts add up to ALL', () => {
  const counts = s.sectionCounts(entries);
  assert.equal(counts.all, 10);
  assert.deepEqual([counts.picked, counts.new, counts.youtube, counts.community, counts.continue, counts.reading, counts.live], [2, 2, 1, 1, 2, 1, 1]);
  assert.equal(counts.picked + counts.new + counts.youtube + counts.community + counts.continue + counts.reading + counts.live, counts.all);
});

step('a section shows only its rows, in their ranked order; ALL shows everything', () => {
  assert.deepEqual(s.inSection(entries, 'picked').map((entry) => entry.row.id), ['a1', 'a2']);
  assert.deepEqual(s.inSection(entries, 'new').map((entry) => entry.row.id), ['n1', 'n2']);
  assert.deepEqual(s.inSection(entries, 'continue').map((entry) => entry.kind), ['browsed', 'kept']);
  assert.equal(s.inSection(entries, 'all').length, entries.length);
});

step('a section with nothing in it has no key, unless it is the one pressed (so it can be put off)', () => {
  const few = s.sectionCounts([feed('you', 'a1'), feed('people', 'p1')]);
  assert.deepEqual(s.sectionsShown(few, 'all').map((one) => one.id), ['all', 'picked', 'community']);
  assert.deepEqual(s.sectionsShown(few, 'live').map((one) => one.id), ['all', 'picked', 'community', 'live']);
  assert.equal(s.sectionsShown(few, 'all').find((one) => one.id === 'picked').count, 1);
});

step('a screen without the keys (the dock\'s MEDIA window) ranks by BALANCED whatever the store holds; a screen with the keys by the choice', () => {
  for (const stored of ['balanced', 'familiar', 'new']) {
    assert.equal(a.assumptionFor(false, stored), 'balanced');
    assert.equal(a.assumptionFor(true, stored), stored);
  }
});

console.log(`${steps} steps passed`);
