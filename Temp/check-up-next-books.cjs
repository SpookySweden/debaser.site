/*
 * UP NEXT in the reader (SPEC-up-next.md step 5; Luke, 2026-11-28: "three books when you finish reading one"): which
 * books are offered. Offline: pure rules, no browser, no network.
 *   npx tsc app/lib/watch/up-next-books.ts --outDir Temp/out-up-next-books --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');

const { freeBook, bookCandidates, bookQueries, sameWork } = require('./out-up-next-books/lib/watch/up-next-books.js');
const { pickCards } = require('./out-up-next-books/lib/watch/up-next-pick.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const item = (id, more = {}) => {
  const [platform, externalId] = id.split(/:(.+)/);
  return { id, platform, externalId, kind: 'text', url: `https://example.test/${externalId}`, canonicalUrl: `https://example.test/${externalId}`, title: more.title ?? id, creator: more.creator ?? 'Somebody', fetchedAt: '2026-11-30T00:00:00Z', ...more };
};
const ended = { ref: 'books:OL1W-pg11', title: 'Alice in Wonderland', author: 'Lewis Carroll' };
const nothing = { played: new Set(), barred: new Set(), recentMakers: [] };
const clues = { ref: ended.ref, title: ended.title, inReader: true };

check('only books the reader opens free are offered: Gutenberg, library scans; no borrow-only, no link-only', () => {
  assert.equal(freeBook(item('books:OL2W-pg5')), true);
  assert.equal(freeBook(item('books:OL3W', { book: { editions: 4, scan: true } })), true);
  assert.equal(freeBook(item('books:OL4W', { book: { editions: 9 } })), false, 'an Open Library work with no free copy');
  assert.equal(freeBook(item('internet_archive:scanned-book')), true);
  assert.equal(freeBook(item('internet_archive:a-film', { kind: 'video' })), false);
  assert.equal(freeBook(item('audiobooks:271', { kind: 'audio' })), false);
  assert.equal(freeBook(item('shadow:0123456789abcdef0123456789abcdef')), false, 'never a shadow copy');
});

check('CARRY ON is the same author; the book just read is never offered', () => {
  const found = [
    { job: 'carry', item: item('books:OL5W-pg6', { title: 'Sylvie and Bruno', creator: 'Carroll, Lewis' }) },
    { job: 'carry', item: item('books:OL6W-pg7', { title: 'Emma', creator: 'Jane Austen' }) },
    { job: 'carry', item: item('books:OL1W', { title: 'Alice in Wonderland', creator: 'Lewis Carroll' }) },
  ];
  const cards = bookCandidates(ended, found);
  assert.deepEqual(cards.map((card) => card.ref), ['books:OL5W-pg6']);
  assert.ok(sameWork('books:OL1W-pg11', 'books:OL1W'));
});

check('SOMETHING ELSE is another author; the three come out as one card a job, all books', () => {
  const found = [
    { job: 'carry', item: item('books:OL5W-pg6', { creator: 'Lewis Carroll' }) },
    { job: 'like', item: item('books:OL8W-pg9', { title: 'Peter Pan', creator: 'J. M. Barrie' }) },
    { job: 'else', item: item('books:OL5W-pg66', { creator: 'Lewis Carroll' }) },
    { job: 'else', item: item('internet_archive:scan-two', { title: 'Moby Dick', creator: 'Herman Melville' }) },
  ];
  const cards = pickCards(clues, bookCandidates(ended, found), nothing);
  assert.deepEqual(cards.map((card) => [card.job, card.ref]), [['carry', 'books:OL5W-pg6'], ['like', 'books:OL8W-pg9'], ['else', 'internet_archive:scan-two']]);
  assert.ok(cards.every((card) => card.add.kind === 'web'));
});

check('a book read in the last 30 days, or thumbed down, is not offered again', () => {
  const found = [{ job: 'like', item: item('books:OL8W-pg9', { title: 'Peter Pan' }) }, { job: 'like', item: item('books:OL9W-pg10', { title: 'Heidi' }) }];
  const cands = bookCandidates(ended, found);
  assert.equal(pickCards(clues, cands, { ...nothing, played: new Set(['books:OL8W-pg9']) })[0].ref, 'books:OL9W-pg10');
  assert.equal(pickCards(clues, cands, { ...nothing, thumbs: [{ ref: 'books:OL8W-pg9', format: 'book', title: 'Peter Pan', maker: '', up: false }, { ref: 'books:OL9W-pg10', format: 'book', title: 'Heidi', maker: '', up: false }] }).length, 0, 'fewer than three shows fewer, none shows none');
});

check('the searches: the author for CARRY ON, the title’s words for LIKE THIS, a taste word not in the title for SOMETHING ELSE', () => {
  const asked = bookQueries(ended, ['wonderland', 'detective', 'gothic']);
  assert.deepEqual(asked, [{ job: 'carry', query: 'Lewis Carroll' }, { job: 'like', query: 'alice wonderland' }, { job: 'else', query: 'detective' }]);
  assert.deepEqual(bookQueries({ ...ended, author: '' }, []).map((one) => one.job), ['like']);
});

console.log(`${passed} passed`);
