/*
 * Check for the profile as blocks (SPEC-profile-pages.md, part 1; R1205-11), run from the root:
 *   npx tsc app/lib/profile/layout.ts app/components/ProfileBlocks.tsx --outDir Temp/profile-blocks-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-profile-blocks.cjs
 *
 * What it holds:
 * 1. The default layout is valid: in the grid, no overlaps, every size in range, the NAME CARD on it, gaps left.
 * 2. The rules refuse what would break a page: two blocks overlapping, a block outside the 12 columns or below row 60,
 *    a size outside its kind's range, a page without its NAME CARD (REPORT and BLOCK must always be reachable), a kind
 *    placed twice, an unknown kind, too many blocks, something that is not a list.
 * 3. Reading order is top to bottom, then left to right, and the drawn page writes its blocks in that order (Tab,
 *    screen readers and the stacked phone page follow the markup).
 * 4. A stored layout the rules refuse falls back to the default rather than drawing a broken page.
 * 5. The drawn blocks carry their place for the grid, a framed block is a window the materials reach, a bare one
 *    (the room) is not framed twice, a kind with no content is not drawn.
 * 6. The stylesheet stacks the blocks below the same width the rules name (`PROFILE_GRID.stackBelow`), and clears the
 *    window only while it holds a profile.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = join(__dirname, 'profile-blocks-render');
const {
  PROFILE_GRID,
  PROFILE_BLOCKS,
  DEFAULT_PROFILE_LAYOUT,
  checkLayout,
  readingOrder,
  layoutOrDefault,
  layoutRows,
} = require(join(OUT, 'lib/profile/layout.js'));
const ProfileBlocks = require(join(OUT, 'components/ProfileBlocks.js')).default;

const clone = (layout) => layout.map((block) => ({ ...block }));
const refused = (layout, why, pattern) => {
  const result = checkLayout(layout);
  assert.equal(result.ok, false, `refused: ${why}`);
  if (pattern) assert.ok(result.problems.some((p) => pattern.test(p)), `${why}: says so (${result.problems.join('; ')})`);
};

// 1. The default layout.
const defaults = checkLayout(DEFAULT_PROFILE_LAYOUT);
assert.equal(defaults.ok, true, `the default layout is valid${defaults.ok ? '' : `: ${defaults.problems.join('; ')}`}`);
assert.equal(DEFAULT_PROFILE_LAYOUT.length, Object.keys(PROFILE_BLOCKS).length, 'every block of today\'s page is on it');
assert.ok(layoutRows(DEFAULT_PROFILE_LAYOUT) <= PROFILE_GRID.maxRows, 'and it fits the grid');
const cells = DEFAULT_PROFILE_LAYOUT.reduce((sum, b) => sum + b.w * b.h, 0);
const area = PROFILE_GRID.columns * layoutRows(DEFAULT_PROFILE_LAYOUT);
assert.ok(cells < area * 0.85, `it leaves empty space for the background (${cells} of ${area} cells used)`);
assert.equal(readingOrder(DEFAULT_PROFILE_LAYOUT)[0].kind, 'name', 'the NAME CARD is read first');

// 2. What the rules refuse.
const moved = (id, change) => clone(DEFAULT_PROFILE_LAYOUT).map((b) => (b.id === id ? { ...b, ...change } : b));
refused(moved('tags', { x: 6 }), 'two blocks overlapping', /overlaps/);
refused(moved('tags', { x: 9 }), 'a block past the 12th column', /outside the grid/);
refused(moved('room', { y: 55 }), 'a block below row 60', /outside the grid/);
refused(moved('tags', { x: -1 }), 'a block left of the grid', /outside the grid/);
refused(moved('picture', { h: 1 }), 'a block smaller than its kind may be', /smaller/);
refused(moved('room', { w: 6 }), 'a room squashed narrower than 8 columns', /smaller/);
refused(moved('wire', { h: 5 }), 'a block bigger than its kind may be', /bigger/);
refused(moved('bio', { x: 8.5 }), 'a block between cells', /whole-cell/);
refused(clone(DEFAULT_PROFILE_LAYOUT).filter((b) => b.kind !== 'name'), 'a page without its NAME CARD', /NAME CARD is missing/);
refused([...clone(DEFAULT_PROFILE_LAYOUT), { id: 'bio-2', kind: 'bio', x: 0, y: 40, w: 4, h: 3 }], 'a kind placed twice', /twice/);
refused([...clone(DEFAULT_PROFILE_LAYOUT), { id: 'bio', kind: 'tags', x: 0, y: 40, w: 4, h: 3 }], 'a repeated id', /repeats/);
refused([...clone(DEFAULT_PROFILE_LAYOUT), { id: 'x', kind: 'guestbook', x: 0, y: 40, w: 4, h: 3 }], 'an unknown kind', /unknown kind/);
refused(Array.from({ length: 25 }, (_, i) => ({ id: `n${i}`, kind: 'name', x: 0, y: i * 2, w: 4, h: 2 })), 'more than 24 blocks', /more than 24/);
refused({ name: 'not a list' }, 'something that is not a list', /not a list/);
// A name every object inherits is not a kind (code review, 2026-12-05: `in` let it through and the page threw).
for (const inherited of ['constructor', 'toString', '__proto__']) {
  refused([...clone(DEFAULT_PROFILE_LAYOUT), { id: 'x', kind: inherited, x: 0, y: 40, w: 4, h: 3 }], `the inherited name ${inherited} as a kind`, /unknown kind/);
  assert.equal(layoutOrDefault([{ id: 'x', kind: inherited, x: 0, y: 0, w: 4, h: 3 }]), DEFAULT_PROFILE_LAYOUT, `${inherited}: the default, not a crash`);
}
refused(moved('name', { h: 2 }), 'a NAME CARD too short for its lines', /smaller/);

// A layout with nothing but the NAME CARD is a page, and so is one with a gap left anywhere: nothing packs upward.
assert.equal(checkLayout([{ id: 'name', kind: 'name', x: 4, y: 30, w: 4, h: 3 }]).ok, true, 'a page of one card, far down, is fine');
const cleaned = checkLayout([{ id: 'name', kind: 'name', x: 0, y: 0, w: 4, h: 3, colour: 'red', words: 'x' }]);
assert.equal(cleaned.ok, true, 'extra fields do not refuse a layout');
assert.deepEqual(Object.keys(cleaned.layout[0]).sort(), ['h', 'id', 'kind', 'w', 'x', 'y'], 'but are not carried');

// 3. Reading order: top to bottom, then left to right.
const shuffled = [
  { id: 'b', kind: 'bio', x: 8, y: 0, w: 4, h: 2 },
  { id: 'name', kind: 'name', x: 0, y: 3, w: 4, h: 3 },
  { id: 't', kind: 'tags', x: 0, y: 0, w: 4, h: 2 },
];
assert.deepEqual(readingOrder(shuffled).map((b) => b.id), ['t', 'b', 'name'], 'rows first, then columns');
assert.deepEqual(shuffled.map((b) => b.id), ['b', 'name', 't'], 'and the layout itself is left as it was');

// 4. A stored layout the rules refuse falls back to the default.
assert.equal(layoutOrDefault(null), DEFAULT_PROFILE_LAYOUT, 'nothing stored: the default');
assert.equal(layoutOrDefault(undefined), DEFAULT_PROFILE_LAYOUT, 'nothing stored at all: the default');
assert.equal(layoutOrDefault(moved('tags', { x: 6 })), DEFAULT_PROFILE_LAYOUT, 'a broken layout: the default');
assert.deepEqual(layoutOrDefault(shuffled), shuffled, 'a valid one is drawn as stored');

// 5. Drawn.
const text = (words) => React.createElement('p', null, words);
const html = renderToStaticMarkup(
  React.createElement(ProfileBlocks, {
    layout: shuffled,
    blocks: {
      name: { node: text('THE NAME') },
      bio: { title: 'BIO', node: text('THE BIO') },
      tags: { bare: true, node: text('THE TAGS') },
      room: { node: text('NOT ON THIS LAYOUT') },
    },
  }),
);
const at = (words) => html.indexOf(words);
assert.ok(at('THE TAGS') !== -1 && at('THE TAGS') < at('THE BIO') && at('THE BIO') < at('THE NAME'), 'blocks are written in reading order');
assert.doesNotMatch(html, /NOT ON THIS LAYOUT/, 'a kind the layout does not place is not drawn');
assert.match(html, /data-profile-block="name"[^>]*class="profile-block frame bg-sun-pale"[^>]*style="--bx:1;--by:4;--bw:4;--bh:3"/, 'a block carries its place for the grid');
assert.match(html, /role="group" aria-label="NAME CARD" data-profile-block="name" data-surface="window"/, 'and is a window the materials reach');
assert.match(html, /aria-label="TAGS" data-profile-block="tags" class="profile-block"/, 'a bare block is not framed again');
assert.match(html, /--profile-rows:6/, 'the grid is as tall as the layout reaches');
assert.match(html, /<span>BIO<\/span>/, 'a titled block carries its title line');

const empty = renderToStaticMarkup(
  React.createElement(ProfileBlocks, { layout: [{ id: 'bio', kind: 'bio', x: 0, y: 0, w: 4, h: 2 }], blocks: { bio: { title: 'BIO', node: null } } }),
);
assert.match(empty, /<div class="profile-block-body" data-block-body="true"><\/div>/, 'a block whose content draws nothing has an empty body (the stylesheet hides it)');

// 6. The stylesheet.
const css = readFileSync(join(__dirname, '..', 'app', 'globals.css'), 'utf8');
assert.ok(css.includes(`@container profile-page (width >= ${PROFILE_GRID.stackBelow}px)`), 'the grid starts at the width the rules name');
assert.match(css, /\.profile-block:has\(> \[data-block-body\]:empty\) \{\s*display: none;/, 'an empty block is not shown');
assert.match(css, /\[data-site-window='frame'\]:has\(\[data-profile-page\]\)[^{]*\{\s*background-color: transparent;/, 'the window is clear only while it holds a profile');
assert.match(css, /grid-template-columns: repeat\(12, minmax\(0, 1fr\)\)/, 'on 12 columns');

console.log('profile blocks: default layout valid, refusals, reading order, fallback, drawing and stylesheet hold.');
