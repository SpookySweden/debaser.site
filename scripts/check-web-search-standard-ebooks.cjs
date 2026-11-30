/*
 * BOOKS: Standard Ebooks as the third source of free books (board card R1130-01, Luke 2026-11-30: "Yes, add it"), offline:
 *   npx tsc app/lib/web/search/providers/books.ts app/lib/web/books.ts app/lib/web/row-addresses.ts app/lib/books/standard-ebooks.ts app/lib/books/standard-ebooks-list.ts app/lib/books/types.ts app/lib/watch/up-next-books.ts --outDir Temp/out-web-search-standard-ebooks --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - the list script keeps a real book from GitHub's listing and refuses the rest of the fixture (5 repositories): a hostile
 *   homepage, a path climbing out with `..` (to /honeypot), a look-alike host, a repository that is not a book
 * - the committed list holds only entries that pass the same rules again
 * - BOOKS search gives a STANDARD EBOOKS row beside the Open Library row for the same book, with a cover and page on
 *   standardebooks.org that pass the row check, none for a LANGUAGE filter asking another language, and pages of 10
 * - the duplicate rule is one constant, and its other two settings show one row
 * - the book info and the route's EPUB come from the list only (nothing asked for the info; exactly the EPUB's address for
 *   the book, never a page, never /honeypot); a ref that isn't a listed book is refused
 * - the browser's fetch takes only a ZIP from standardebooks.org itself
 * - UP NEXT offers a Standard Ebooks book, never the finished book in its other edition
 */
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { NOW, makeAsserts, checkItem } = require('./web-search-check-kit.cjs');
const { parseRepos, listFile } = require('./standard-ebooks-list.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-web-search-standard-ebooks', 'lib');
const books = require(join(OUT, 'web', 'search', 'providers', 'books.js'));
const reading = require(join(OUT, 'web', 'books.js'));
const { rowAddresses } = require(join(OUT, 'web', 'row-addresses.js'));
const se = require(join(OUT, 'books', 'standard-ebooks.js'));
const list = require(join(OUT, 'books', 'standard-ebooks-list.js'));
const { isReadable } = require(join(OUT, 'books', 'types.js'));
const upNext = require(join(OUT, 'watch', 'up-next-books.js'));
const asserts = makeAsserts('BOOKS: Standard Ebooks');
const { ok, same } = asserts;

const TIME_MACHINE = 'standard_ebooks:h-g-wells_the-time-machine';
const EPUB = 'https://standardebooks.org/ebooks/h-g-wells/the-time-machine/downloads/h-g-wells_the-time-machine.epub?source=download';

(async () => {
  /* The list script --------------------------------------------------------------------------- */
  const fixture = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'web', 'search-standard-ebooks.json'), 'utf8'));
  same(fixture.length, 5, 'the fixture is five repositories');
  const kept = parseRepos(fixture);
  same(kept, [{ id: 'h-g-wells_the-time-machine', path: 'h-g-wells/the-time-machine', title: 'The Time Machine', author: 'H. G. Wells', released: '2015-05-12' }], 'only the real book is kept: hostile homepage, `..`, look-alike host and non-book refused');
  same(parseRepos([{ ...fixture[0], homepage: 'https://standardebooks.org/ebooks/h-g-wells/the-time-machine?x=1' }]).length, 0, 'a homepage with a query is refused');
  same(parseRepos([{ ...fixture[0], homepage: 'http://standardebooks.org/ebooks/h-g-wells/the-time-machine' }]).length, 0, 'plain http is refused');
  same(parseRepos([{ ...fixture[0], homepage: 'https://standardebooks.org/ebooks/h-g-wells/%2e%2e/honeypot' }]).length, 0, 'an encoded `..` is refused');
  same(parseRepos([{ ...fixture[0], name: 'h-g-wells_another-book' }]).length, 0, 'a name that is not the page path is refused');
  same(parseRepos([{ ...fixture[0], fork: true }]).length, 0, 'a fork is refused');
  same(
    parseRepos([{ name: 'anonymous_beowulf_john-lesslie-hall', description: 'Epub source for the Standard Ebooks edition of Beowulf. Translated by John Lesslie Hall', homepage: 'https://standardebooks.org/ebooks/anonymous/beowulf/john-lesslie-hall', created_at: '2019-12-01T00:00:00Z' }])[0]?.author,
    'Anonymous',
    'an anonymous work is kept as Anonymous',
  );

  /* The committed list ------------------------------------------------------------------------ */
  const raw = require(join(OUT, 'books', 'standard-ebooks-data.js')).STANDARD_EBOOKS_DATA;
  // A TypeScript file, not JSON: the many checks that compile the books code have no JSON imports (the first checks:changed
  // caught `standard-ebooks.json` failing two of them).
  ok(!existsSync(join(__dirname, '..', 'app', 'lib', 'books', 'standard-ebooks.json')), 'the list is not a JSON file the other checks cannot compile');
  same(listFile(raw.slice(0, 2)).split('\n').filter((line) => line.startsWith('  {')).length, 2, 'the script writes the list one book a line');
  ok(raw.length > 1000, `the committed list holds the catalogue (${raw.length})`);
  same(list.STANDARD_EBOOKS.length, raw.length, 'every committed entry passes the rules again');
  ok(raw.every((book) => !book.path.includes('..') && !/honeypot/.test(book.path)), 'no entry climbs out or names /honeypot');
  ok(!list.usableStandardEbook({ id: 'a_b', path: 'a/../b', title: 'T', author: 'A', released: '2020-01-01' }), 'the server refuses a bad entry on its own');
  ok(!list.usableStandardEbook({ id: 'x_y', path: 'a/b', title: 'T', author: 'A', released: '2020-01-01' }), 'and an id that is not its path');

  /* BOOKS search ------------------------------------------------------------------------------ */
  const openLibrary = {
    numFound: 1,
    docs: [{ key: '/works/OL52267W', title: 'The Time Machine', author_name: ['H. G. Wells'], first_publish_year: 1895, id_project_gutenberg: ['35'], edition_count: 900 }],
  };
  const urls = [];
  const fetch = async (url) => {
    urls.push(url);
    const host = new URL(url).hostname;
    const body = host === 'openlibrary.org' ? openLibrary : { response: { numFound: 0, docs: [] } };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const deps = (lang) => ({ fetch, now: () => new Date(NOW), ...(lang ? { lang } : {}) });
  const page = await books.booksSearch.search('time machine', null, deps());
  ok(!urls.some((url) => /standardebooks|github/.test(url)), 'nothing is asked of Standard Ebooks or GitHub while searching');
  const ids = page.items.map((item) => item.id);
  const at = ids.indexOf(TIME_MACHINE);
  ok(at > 0 && ids[at - 1] === 'books:OL52267W-pg35', `the STANDARD EBOOKS row sits right after the Open Library row for the same book (${ids.join(', ')})`);
  const row = page.items[at];
  checkItem(asserts, rowAddresses, row, row.title);
  same(row.platform, 'standard_ebooks', 'its own source');
  same(row.url, 'https://standardebooks.org/ebooks/h-g-wells/the-time-machine', 'its page on standardebooks.org');
  same(row.thumbnailUrl, 'https://standardebooks.org/ebooks/h-g-wells/the-time-machine/downloads/cover-thumbnail.jpg', 'its cover');
  same(row.creator, 'H. G. Wells', 'its author');
  ok(row.embedUrl === undefined, 'no player');
  ok(isReadable(row.id), 'READ opens it in the reader');
  ok(!isReadable('standard_ebooks:../honeypot') && !isReadable('standard_ebooks:a/b') && !isReadable('standard_ebooks:'), 'a hostile ref is not a book');
  const hostile = rowAddresses({ ...row, url: 'https://standardebooks.org/honeypot', thumbnailUrl: 'https://evil.example/ebooks/a/b/downloads/cover-thumbnail.jpg' });
  ok(hostile.link === null && hostile.thumb === null, 'the row check refuses /honeypot and another host');
  same((await books.booksSearch.search('time machine', null, deps('fr'))).items.filter((item) => item.platform === 'standard_ebooks').length, 0, 'none for a LANGUAGE filter asking French');
  same((await books.booksSearch.search('time machine', null, deps('en'))).items.filter((item) => item.platform === 'standard_ebooks').length, 1, 'one when it asks English');
  same((await books.booksSearch.search('time machine', null, deps(), '', 'video')).items.length, 0, 'none when the TYPE is not text');

  // An author with many books: pages of ten, and a next page while any are left.
  const many = list.findStandardEbooks('', 'dickens');
  ok(many.length > 10, `Dickens has more than ten (${many.length})`);
  const first = await books.booksSearch.search('', null, deps(), 'dickens');
  same(first.items.filter((item) => item.platform === 'standard_ebooks').length, 10, 'ten on the first page');
  ok(first.next === 2, 'and a second page');
  const second = await books.booksSearch.search('', 2, deps(), 'dickens');
  const secondIds = second.items.filter((item) => item.platform === 'standard_ebooks').map((item) => item.id);
  ok(secondIds.length > 0 && secondIds.every((id) => !first.items.some((item) => item.id === id)), 'the second page has the next ones');
  same(list.findStandardEbooks('machine time', '', [{ id: 'a_b', path: 'a/b', title: 'Time and the Machine', author: 'Z', released: '2020-01-01' }, { id: 'c_d', path: 'c/d', title: 'Other', author: 'Machine Time', released: '2020-01-01' }]).map((book) => book.id), ['a_b', 'c_d'], 'a title holding every word comes first');

  /* The duplicate rule ------------------------------------------------------------------------ */
  same(books.STANDARD_EBOOKS_DUPLICATES, 'beside', 'the default (not answered by Luke): its own row beside the other');
  const work = page.items[at - 1];
  same(books.placeStandardEbooks([work], [row], 'open-library-only').map((item) => item.id), [work.id], 'one setting keeps only Open Library`s row');
  same(books.placeStandardEbooks([work], [row], 'standard-ebooks-only').map((item) => item.id), [row.id], 'the other only Standard Ebooks`');
  same(books.placeStandardEbooks([{ ...work, title: 'Another Book' }], [row]).map((item) => item.id), [work.id, row.id], 'a book with no partner follows the Open Library rows');
  // Across pages (the code review's case): Open Library's first page has Oliver Twist, whose edition is on Standard Ebooks'
  // second page by title; it still sits beside it, and isn't also in that first page's tail.
  const twistDoc = { key: '/works/OL15442W', title: 'Oliver Twist', author_name: ['Charles Dickens'], first_publish_year: 1838, edition_count: 900 };
  const twistFetch = async (url) => {
    const body = new URL(url).hostname === 'openlibrary.org' ? { numFound: 1, docs: [twistDoc] } : { response: { numFound: 0, docs: [] } };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const TWIST = 'standard_ebooks:charles-dickens_oliver-twist';
  ok(list.findStandardEbooks('', 'dickens').findIndex((book) => book.id === 'charles-dickens_oliver-twist') >= books.STANDARD_EBOOKS_PAGE_SIZE, 'Oliver Twist is past the first ten by title');
  const twistIds = (await books.booksSearch.search('', null, { fetch: twistFetch, now: () => new Date(NOW) }, 'dickens')).items.map((item) => item.id);
  const twistAt = twistIds.indexOf(TWIST);
  ok(twistAt > 0 && twistIds[twistAt - 1].startsWith('books:OL15442W'), `an edition from a later page sits beside its Open Library row on this one (${twistIds.join(', ')})`);
  same(twistIds.filter((id) => id === TWIST).length, 1, 'once');
  same(twistIds.filter((id) => id.startsWith('standard_ebooks:')).length, 11, 'beside the page`s own ten');
  same(books.placeStandardEbooks([work], [], 'open-library-only', [row]).map((item) => item.id), [work.id], 'one row only, when the edition is on another page');

  /* The book info and the route's EPUB -------------------------------------------------------- */
  const asked = [];
  const noFetch = async (url) => {
    asked.push(url);
    throw new Error('nothing should be asked');
  };
  const info = await reading.readBookInfo(TIME_MACHINE, noFetch, new Date(NOW));
  same(info?.title, 'The Time Machine', 'the book info comes from the list');
  same(asked.length, 0, 'with nothing asked');
  same(await reading.readBookInfo('standard_ebooks:not-a-listed-book', noFetch, new Date(NOW)), null, 'an unlisted id has no info');
  same(await reading.readBookInfo('standard_ebooks:../honeypot', noFetch, new Date(NOW)), null, 'nor a hostile one');
  same(se.standardEbookPathFromPage(info.url, 'h-g-wells_the-time-machine'), 'h-g-wells/the-time-machine', 'the reader takes the path from the info');
  same(se.standardEbookPathFromPage('https://evil.example/ebooks/h-g-wells/the-time-machine', 'h-g-wells_the-time-machine'), null, 'never from another host');
  same(se.standardEbookPathFromPage('https://standardebooks.org/ebooks/h-g-wells/the-time-machine', 'someone_else'), null, 'nor for another id');
  same(se.standardEbookPathFromPage('https://standardebooks.org/ebooks/h-g-wells/../honeypot', 'h-g-wells_honeypot'), null, 'nor with `..`');

  const epubAsked = [];
  const epubFetch = async (url) => {
    epubAsked.push(String(url));
    return new Response(new Uint8Array([0x50, 0x4b, 3, 4]), { status: 200, headers: { 'content-type': 'application/epub+zip', 'content-length': '4' } });
  };
  const opened = await reading.openBookEpub(TIME_MACHINE, epubFetch);
  ok(opened && 'body' in opened, 'the route passes the EPUB through');
  same(epubAsked, [EPUB], 'asked exactly the EPUB`s address, built from the list');
  same(await reading.openBookEpub('standard_ebooks:not-a-listed-book', epubFetch), null, 'an unlisted book is refused');
  same(epubAsked.length, 1, 'and nothing is asked for it');
  ok(!epubAsked.some((url) => /honeypot/.test(url)), 'never /honeypot');

  /* The browser's fetch ----------------------------------------------------------------------- */
  const answer = (bytes, url, type) => async (address) => {
    const response = new Response(new Uint8Array(bytes), { status: 200, headers: { 'content-type': type, 'content-length': String(bytes.length) } });
    Object.defineProperty(response, 'url', { value: url ?? address });
    return response;
  };
  const blob = await se.fetchStandardEbook('h-g-wells/the-time-machine', { fetchImpl: answer([0x50, 0x4b, 3, 4], null, 'application/epub+zip') });
  same(blob.size, 4, 'a ZIP from standardebooks.org is the book');
  await assert.rejects(() => se.fetchStandardEbook('h-g-wells/the-time-machine', { fetchImpl: answer([0x3c, 0x21], null, 'text/html') }), /not-a-book/, 'a thank-you page is not the book');
  ok(true, 'a thank-you page is refused');
  await assert.rejects(() => se.fetchStandardEbook('h-g-wells/the-time-machine', { fetchImpl: answer([0x50, 0x4b], 'https://evil.example/x.epub', 'application/epub+zip') }), /refused/, 'a redirect off standardebooks.org is refused');
  ok(true, 'a redirect off the host is refused');
  await assert.rejects(() => se.fetchStandardEbook('../honeypot', { fetchImpl: answer([0x50, 0x4b], null, 'application/epub+zip') }), /not-a-book/);
  ok(true, 'a hostile path is never fetched');
  await assert.rejects(() => se.fetchStandardEbook('h-g-wells/the-time-machine', { maxBytes: 3, fetchImpl: answer([0x50, 0x4b, 3, 4], null, 'application/epub+zip') }), /TOO BIG/);
  ok(true, 'a file past the cap stops');
  ok(!se.onStandardEbooks('https://standardebooks.org.evil.example/x') && !se.onStandardEbooks('http://standardebooks.org/x') && se.onStandardEbooks(EPUB), 'only standardebooks.org itself, on https');

  /* UP NEXT ----------------------------------------------------------------------------------- */
  ok(upNext.freeBook(row), 'a Standard Ebooks book is a free book for UP NEXT');
  const ended = { ref: 'books:OL52267W-pg35', title: 'The Time Machine', author: 'H. G. Wells' };
  const other = { ...row, id: 'standard_ebooks:h-g-wells_the-war-of-the-worlds', externalId: 'h-g-wells_the-war-of-the-worlds', title: 'The War of the Worlds' };
  const cards = upNext.bookCandidates(ended, [
    { job: 'carry', item: row },
    { job: 'carry', item: other },
  ]);
  same(cards.map((card) => card.ref), [other.id], 'UP NEXT offers another Standard Ebooks book, never the finished one in its other edition');
  same(cards[0].add.item.id, other.id, 'its key opens that book');

  asserts.done();
})().catch((error) => {
  console.log(`FAIL ${error.stack ?? error}`);
  process.exit(1);
});
