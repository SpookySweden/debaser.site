/*
 * What a thread is about, and a highlight read back (docs/lanes/board-cards/BRIEF.md; app/lib/forum/thread-thing.ts). From the root:
 *   npx tsc app/lib/forum/thread-thing.ts --rootDir app/lib --outDir Temp/thread-thing-check --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-thread-thing.cjs
 *
 * The threads and the replies are built by the site's own makers (`bookThreadAnchor`, `highlightPost`, `docAnchor`...), so a
 * change to how one is written is caught here. The cards themselves in a browser: scripts/drive-board-cards.cjs.
 */
const assert = require('node:assert/strict');
const { threadThing, highlightIn, bookIsListed, THING_WORDS } = require('./thread-thing-check/forum/thread-thing.js');
const { bookThreadAnchor, highlightPost } = require('./thread-thing-check/books/types.js');
const { backLinkOf } = require('./thread-thing-check/books/copies.js');
const { recommendationAnchor } = require('./thread-thing-check/recommendations/address.js');

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n').slice(0, 6).join(' ')}`);
  }
}

const PERSON = '6f1c2a7e-0000-4000-8000-000000000001';
const thingOf = (anchor) => threadThing({ anchor });
const book = (ref, label = 'Dracula') => thingOf(bookThreadAnchor(PERSON, ref, label));
const CFI = 'epubcfi(/6/14!/4/2/10,/1:0,/1:45)';
const made = (quote, comment, bookRef = 'books:OL85892W', cfi = CFI, back) => highlightPost({ quote, comment, bookRef, cfi }, back);

test('a book: every copy the reader opens gets READ', () => {
  const cid = `bafybei${'a'.repeat(52)}`;
  for (const ref of ['books:OL85892W', 'books:OL85892W-pg345', 'internet_archive:dracula_00stok', `shadow:${'0a'.repeat(16)}`, `ipfs:${cid}`]) {
    assert.deepEqual(book(ref), { kind: 'book', ref, title: 'Dracula', href: `/read/${ref}`, readable: true });
  }
});
test("a book with only a page on MEDIA: that page, not the reader", () => {
  for (const ref of ['audiobooks:123', 'edition:OL123M']) assert.deepEqual(book(ref), { kind: 'book', ref, title: 'Dracula', href: `/media/book/${ref}`, readable: false });
});
test("a reader's own file, and a ref that is none: nothing", () => {
  for (const ref of [`own:${'a'.repeat(64)}`, 'books:nonsense', 'https://example.org/x', 'books:OL85892W/../../account', '']) assert.equal(book(ref), null, ref);
});
test('a book with no name left is still a book', () => assert.equal(book('books:OL85892W', '  ').title, 'A BOOK'));
test('which books the catalogue is asked about', () => {
  assert.equal(bookIsListed('books:OL85892W'), true);
  assert.equal(bookIsListed(`shadow:${'0a'.repeat(16)}`), false);
  assert.equal(bookIsListed('ipfs:abc'), false);
});
test('a recommendation', () => {
  assert.deepEqual(thingOf(recommendationAnchor(PERSON)), { kind: 'recommendation', id: PERSON, href: `/recommendations?open=${PERSON}` });
  for (const id of ['recommendation:', 'recommendation:a b', 'recommendation:x&y=1', 'my recommendation:abc']) assert.equal(thingOf({ kind: 'board', id, label: '' }), null, id);
});
test('a document, by its id alone: nothing of it is claimed before it is read', () => {
  assert.deepEqual(thingOf({ kind: 'doc', id: PERSON, label: 'DOC // PLANS', href: '/docs/x' }), { kind: 'doc', id: PERSON });
});
test('a MEDIA item: its search on MEDIA, or a book\'s own page', () => {
  assert.deepEqual(thingOf({ kind: 'web', id: 'youtube:abc123', label: 'A & B' }), { kind: 'media', id: 'youtube:abc123', title: 'A & B', href: '/media?q=A%20%26%20B' });
  assert.equal(thingOf({ kind: 'web', id: 'books:OL85892W', label: 'Dracula' }).href, '/media/book/books:OL85892W');
  assert.equal(thingOf({ kind: 'web', id: 'javascript:alert(1)', label: 'x' }), null);
});
test('every other thread is about nothing', () => {
  for (const [kind, id] of [['board', 'board-general'], ['board', 'watch:room-1'], ['board', `made:${PERSON}:2026-12-22`], ['board', 'private-record:1'], ['track', 'x'], ['profile', 'profile:x'], ['asset', 'book:x:books:OL1W']]) {
    assert.equal(thingOf({ kind, id, label: '' }), null, `${kind} ${id}`);
  }
});
test('each kind has its one word', () => assert.deepEqual(THING_WORDS, { book: 'BOOK', recommendation: 'RECOMMENDED', doc: 'DOC', media: 'MEDIA' }));

test('a highlight: the quote, the comment, the spot', () => {
  const read = highlightIn(made('It was a dark night.', 'I like **this**.'));
  assert.equal(read.quote, 'It was a dark night.');
  assert.equal(read.comment, 'I like **this**.');
  assert.equal(decodeURIComponent(read.href), `/read/books:OL85892W?at=${CFI}`);
});
test('a highlight with no comment', () => assert.equal(highlightIn(made('It was a dark night.', '')).comment, ''));
test('a highlight with no spot opens the book', () => assert.equal(highlightIn(made('Night.', '', 'internet_archive:drac', null)).href, '/read/internet_archive:drac'));
test('quotation marks and blank lines inside the quote and the comment', () => {
  for (const [quote, comment] of [
    ['"Go," he said.', 'Yes.'],
    ['He said "go"\n\nand left', 'Yes.'],
    ['"Go."\n\n"No."', ''],
    ['"Go."\n\n"No."', 'He "means" it.\n\nTruly.'],
    ['Plain.', 'I love "this"\n\nand that.'],
    ['Plain.', '"Quoted back"'],
    ['A 5" nail', 'Ouch.'],
  ]) {
    const read = highlightIn(made(quote, comment));
    assert.deepEqual([read.quote, read.comment], [quote, comment], JSON.stringify(quote));
  }
});
test("a reader's own file: the way back is the matched book's page, or no key", () => {
  const own = `own:${'a'.repeat(64)}`;
  assert.equal(highlightIn(made('Night.', '', own, CFI, backLinkOf(own, 'books:OL85892W'))).href, '/media/book/books:OL85892W');
  assert.equal(highlightIn(made('Night.', '', own, CFI, backLinkOf(own, null))).href, null);
});
test('near misses stay plain words', () => {
  const good = made('Night.', 'Mine.');
  assert.notEqual(highlightIn(good), null);
  for (const body of [
    '', 'READ IT THERE: /read/books:OL85892W', '"Night."', 'Night.\n\nREAD IT THERE: /read/books:OL85892W',
    '"Night." READ IT THERE: /read/books:OL85892W', '"Night.\n\nREAD IT THERE: /read/books:OL85892W', '""\n\nREAD IT THERE: /read/books:OL85892W',
    `${good} and more`, `${good}\n\nPS`, `Look:\n\n${good}`, good.replace('READ IT THERE', 'Read it there'), `"${'x'.repeat(301)}"\n\nREAD IT THERE: /read/books:OL85892W`,
  ]) assert.equal(highlightIn(body), null, JSON.stringify(body.slice(0, 60)));
});
test("only the site's own addresses become a key, matched whole", () => {
  for (const to of [
    'https://example.org/read/books:OL85892W', 'https://debaser.site.example.org/read/books:OL85892W', '//example.org/read/books:OL85892W', '/read//example.org', 'javascript:alert(1)',
    '/account', '/read/books:OL85892W/../../account', '/read/books:OL85892W?at=x', '/read/books:OL85892W?at=%', `/read/books:OL85892W?at=${CFI}&next=https://example.org`,
    '/read/books:OL85892W#x', `/read/own:${'a'.repeat(64)}`, '/media/book/nonsense', '/media/book/books:OL85892W?x=1', '/reader',
  ]) assert.equal(highlightIn(`"Night."\n\nREAD IT THERE: ${to}`), null, to);
});

console.log(failures === 0 ? '\nALL OK' : `\n${failures} FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
