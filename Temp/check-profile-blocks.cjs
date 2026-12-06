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
 * 7. Push 5a, TEXT BOX and PICTURE FRAME: up to four boxes and one frame; a box keeps its plain-text words within their
 *    caps (title 40, words 400), a frame keeps a picture id; nothing else is carried; the worst layout the rules allow
 *    is still under the 12 KB save cap, and the cap itself refuses an oversized one; a report copies at most 440
 *    characters; two boxes on one page draw their own words.
 * Red proof: node Temp/red-profile-blocks.cjs (after the compile line).
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = process.env.PROFILE_BLOCKS_CHECK_OUT || join(__dirname, 'profile-blocks-render');
const {
  PROFILE_GRID,
  PROFILE_BLOCKS,
  DEFAULT_PROFILE_LAYOUT,
  checkLayout,
  readingOrder,
  layoutOrDefault,
  layoutRows,
  placeBlock,
  withBoxWords,
  withFramePicture,
  textBoxReportWords,
  layoutSaveProblem,
  MAX_LAYOUT_BYTES,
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
// Every block of the page before push 5a; the TEXT BOX and the PICTURE FRAME start off it (the owner adds them).
assert.equal(DEFAULT_PROFILE_LAYOUT.length, Object.keys(PROFILE_BLOCKS).length - 3, 'every block of today\'s page is on it');
assert.ok(!DEFAULT_PROFILE_LAYOUT.some((b) => b.kind === 'textbox' || b.kind === 'frame' || b.kind === 'showcase'), 'and no TEXT BOX, PICTURE FRAME or SHOWCASE');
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

// 7. TEXT BOX and PICTURE FRAME (push 5a).
const box = (n, text, at = {}) => ({ id: `textbox-${n}`, kind: 'textbox', x: (n - 1) * 3, y: 38, w: 3, h: 3, text, ...at });
const four = [1, 2, 3, 4].map((n) => box(n, { title: `BOX ${n}`, words: 'hello' }));
const withFour = [...clone(DEFAULT_PROFILE_LAYOUT), ...four];
const fourOk = checkLayout(withFour);
assert.equal(fourOk.ok, true, `four TEXT BOXes are allowed${fourOk.ok ? '' : `: ${fourOk.problems.join('; ')}`}`);
refused([...withFour, box(5, { title: '', words: '' }, { x: 0, y: 41 })], 'a fifth TEXT BOX', /TEXT BOX is placed more than 4 times/);
const frame = (id, pictureId, at = {}) => ({ id, kind: 'frame', x: 0, y: 45, w: 2, h: 3, ...(pictureId === undefined ? {} : { pictureId }), ...at });
refused([...clone(DEFAULT_PROFILE_LAYOUT), frame('frame', 'p1'), frame('frame-2', 'p2', { x: 4 })], 'two PICTURE FRAMEs', /PICTURE FRAME is placed twice/);

const kept = checkLayout([...clone(DEFAULT_PROFILE_LAYOUT), box(1, { title: 'HI', words: 'line one\r\nline two\u0007\u0000' }, { colour: 'red' }), frame('frame', 'v-123', { src: 'x' })]);
assert.equal(kept.ok, true, `a box and a frame pass${kept.ok ? '' : `: ${kept.problems.join('; ')}`}`);
const keptBox = kept.layout.find((b) => b.kind === 'textbox');
assert.deepEqual(keptBox.text, { title: 'HI', words: 'line one\nline two' }, 'a box keeps its words as plain text: one kind of line end, no control characters');
assert.deepEqual(Object.keys(keptBox).sort(), ['h', 'id', 'kind', 'text', 'w', 'x', 'y'], 'and nothing else a request added');
const keptFrame = kept.layout.find((b) => b.kind === 'frame');
assert.deepEqual(Object.keys(keptFrame).sort(), ['h', 'id', 'kind', 'pictureId', 'w', 'x', 'y'], 'a frame keeps its picture id and nothing else');
assert.equal(keptFrame.pictureId, 'v-123', 'the picture id as given');
const stray = checkLayout([{ id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4, text: { title: 'x', words: 'y' }, pictureId: 'p1' }]);
assert.equal(stray.ok, true, 'words or a picture on another kind do not refuse it');
assert.deepEqual(Object.keys(stray.layout[0]).sort(), ['h', 'id', 'kind', 'w', 'x', 'y'], 'but are not carried');
refused([...clone(DEFAULT_PROFILE_LAYOUT), frame('frame', 'has a space')], 'a picture id that is not one', /picture that is not one/);
refused([...clone(DEFAULT_PROFILE_LAYOUT), frame('frame', '<script>')], 'a picture id with angle brackets', /picture that is not one/);
refused([...clone(DEFAULT_PROFILE_LAYOUT), box(1, 'just words')], 'words of the wrong shape', /wrong shape/);
refused([...clone(DEFAULT_PROFILE_LAYOUT), box(1, { title: 5, words: '' })], 'a title that is not words', /wrong shape/);
refused([...clone(DEFAULT_PROFILE_LAYOUT), box(1, { title: 'x'.repeat(41), words: '' })], 'a title past 40', /title longer than 40/);
assert.equal(checkLayout([...clone(DEFAULT_PROFILE_LAYOUT), box(1, { title: 'x'.repeat(40), words: 'y'.repeat(400) })]).ok, true, 'a title of 40 and words of 400 are fine');

// The 12 KB save cap: no layout the rules allow comes near it (every kind is capped), and the cap still refuses an
// oversized one if the words cap ever goes. Before the words-cap refusal, so a plant on that cap alone fails there.
const wide = '語'.repeat(400);
const worst = [
  ...clone(DEFAULT_PROFILE_LAYOUT),
  ...[1, 2, 3, 4].map((n) => box(n, { title: '語'.repeat(40), words: wide })),
  frame('frame', 'p'.repeat(100), { x: 0, y: 41 }),
  // Push 5b: a SHOWCASE of four of the longest song ids (300 characters each).
  { id: 'showcase', kind: 'showcase', x: 4, y: 41, w: 8, h: 7, picks: [1, 2, 3, 4].map((n) => ({ kind: 'song', id: `${n}${'s'.repeat(290)}/a.mp3` })) },
];
const worstChecked = checkLayout(worst);
assert.equal(worstChecked.ok, true, `the fullest layout the rules allow is valid${worstChecked.ok ? '' : `: ${worstChecked.problems.join('; ')}`}`);
const worstBytes = Buffer.byteLength(JSON.stringify(worstChecked.layout), 'utf8');
assert.ok(worstBytes < MAX_LAYOUT_BYTES, `and under the save cap (${worstBytes} of ${MAX_LAYOUT_BYTES} bytes)`);
assert.equal(layoutSaveProblem(worst), undefined, 'so it saves');
const huge = [...clone(DEFAULT_PROFILE_LAYOUT), ...[1, 2, 3, 4].map((n) => box(n, { title: '', words: '語'.repeat(3000) }))];
assert.ok(layoutSaveProblem(huge) !== undefined, 'four boxes of 3000 characters each are refused');

refused([...clone(DEFAULT_PROFILE_LAYOUT), box(1, { title: '', words: 'y'.repeat(401) })], 'words past 400', /words longer than 400/);

// The editor's helpers.
let page = clone(DEFAULT_PROFILE_LAYOUT);
const ids = [];
for (let n = 0; n < 4; n += 1) {
  page = placeBlock(page, 'textbox');
  assert.ok(page !== null, `TEXT BOX ${n + 1} is placed`);
  ids.push(page[page.length - 1].id);
}
assert.deepEqual(ids, ['textbox-1', 'textbox-2', 'textbox-3', 'textbox-4'], 'each new box gets its own id');
const firstBox = page.find((b) => b.id === 'textbox-1');
assert.deepEqual({ w: firstBox.w, h: firstBox.h }, { w: 4, h: 4 }, 'at its starting size, not its smallest');
refused([...clone(DEFAULT_PROFILE_LAYOUT), box(1, { title: '', words: '' }, { w: 2 })], 'a TEXT BOX narrower than 3 columns', /smaller/);
assert.equal(placeBlock(page, 'textbox'), null, 'and there is no fifth');
assert.deepEqual(page.find((b) => b.id === 'textbox-1').text, { title: '', words: '' }, 'a new box starts with no words');
const typed = withBoxWords(page, 'textbox-2', { title: 't'.repeat(60), words: 'a\r\nb' + 'w'.repeat(500) });
const typedBox = typed.find((b) => b.id === 'textbox-2');
assert.equal(typedBox.text.title.length, 40, 'typed words are cut to their caps');
assert.equal(typedBox.text.words.length, 400, 'both of them');
assert.ok(typedBox.text.words.startsWith('a\nb'), 'and made plain');
// An emoji is two UTF-16 units: a cut at the cap must not leave half of one, which the database's JSON refuses.
const halved = withBoxWords(page, 'textbox-2', { title: 'x'.repeat(39) + '\u{1F600}', words: 'ok' }).find((b) => b.id === 'textbox-2').text.title;
assert.equal(halved, 'x'.repeat(39), 'an emoji cut in half at the cap is dropped whole');
assert.doesNotMatch(JSON.stringify(halved), /\\ud8/i, 'and no half of it is stored');
const lone = checkLayout([...clone(DEFAULT_PROFILE_LAYOUT), box(1, { title: 'a\uD83D', words: '\uDE00b\u{1F600}' })]);
assert.deepEqual(lone.ok && lone.layout.find((b) => b.kind === 'textbox').text, { title: 'a', words: 'b\u{1F600}' }, 'a stored half emoji is dropped, a whole one kept');
assert.equal(typed.find((b) => b.id === 'textbox-1').text.words, '', 'one box\'s words do not touch another\'s');
assert.equal(checkLayout(typed).ok, true, 'and the result passes the rules');
const framed = withFramePicture(placeBlock(page, 'frame'), 'frame', 'v-9');
assert.equal(framed.find((b) => b.kind === 'frame').pictureId, 'v-9', 'a frame takes a picture');
assert.ok(!('pictureId' in withFramePicture(framed, 'frame', null).find((b) => b.kind === 'frame')), 'and NONE empties it');
const report = textBoxReportWords({ title: 'x'.repeat(40), words: 'y'.repeat(400) });
assert.ok(report.length <= 440, `a report copies at most 440 characters (${report.length})`);
assert.equal(textBoxReportWords({ title: '  T ', words: ' W ' }), 'T\nW', 'its title and its words, trimmed');
assert.ok(`ON THEIR PROFILE, A TEXT BOX:\n${report}`.length <= 500, 'and the report form takes it whole (500)');

// Two boxes on one page draw their own words.
const two = [{ id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 }, box(1, { title: 'ONE', words: 'first' }, { y: 5 }), box(2, { title: 'TWO', words: 'second' }, { x: 4, y: 5 })];
const twoHtml = renderToStaticMarkup(
  React.createElement(ProfileBlocks, {
    layout: two,
    blocks: { name: { node: text('THE NAME') } },
    own: (block) => (block.kind === 'textbox' ? { title: block.text.title, node: text(block.text.words) } : undefined),
  }),
);
assert.ok(twoHtml.includes('<p>first</p>') && twoHtml.includes('<p>second</p>'), 'each box draws its own words');
assert.equal((twoHtml.match(/data-profile-block="textbox"/g) || []).length, 2, 'as two blocks');
assert.match(css, /\.profile-frame \{/, 'a frame\'s picture has its rule in the stylesheet');

console.log(`profile blocks: default layout valid, refusals, reading order, fallback, drawing, stylesheet, text boxes and frames hold (fullest layout ${worstBytes} bytes).`);
