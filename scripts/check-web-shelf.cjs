/*
 * WEB: the shelves the phone's MEDIA shows before a search, offline (run by `npm run checks:web`):
 *   npx tsc app/lib/web/shelf-read.ts --outDir Temp/out-web-shelf --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - a shelf asks only its one source, for things that open here: a free English scan, never an access-restricted item
 * - no count is asked back or answered: it decides the order at the source and no more
 * - a book's words are its own first ones, in English, never an introduction's
 * - a newspaper wears the day it came out
 * - a source that fails is one line, and nothing of its error
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-web-shelf', 'lib', 'web');
const { BOOK_SORTS, isBookSort, isPaperDay, isSoundSort, SOUND_SORTS } = require(join(OUT, 'shelf.js'));
const { bookShelfUrl, firstWords, latinName, paperShelfUrl, readShelf, soundShelfUrl } = require(join(OUT, 'shelf-read.js'));
const asserts = makeAsserts('MEDIA shelves');
const { ok, same } = asserts;
const NOW = () => new Date('2027-01-02T12:00:00.000Z');
const ASK = { of: 'books', sort: 'loved', day: '1927-01-02', decade: 1930, words: '', page: 1 };
const answering = (body, asked = []) => async (url) => {
  asked.push(String(url));
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
};
const q = (url) => new URL(url).searchParams.get('q');

/* ---------------------------------------------------------------- what may be asked */
ok(BOOK_SORTS.every((each) => isBookSort(each.id)) && !isBookSort('anything'), 'only the sorts on the list');
same(['1927-01-02', '1799-01-02', '2001-01-02', '1927-13-02', '1927-01-02" OR x'].map(isPaperDay), [true, false, false, false, false], 'a day is a whole day of 1800 to 1999');

/* ---------------------------------------------------------------- books */
ok(/ebook_access:public language:eng$/.test(q(bookShelfUrl('horror', 1))) && q(bookShelfUrl('horror', 1)).startsWith('subject:"horror tales"'), 'books that open here, in English, of one subject');
ok(!/readinglog|rating|count/.test(new URL(bookShelfUrl('horror', 1)).searchParams.get('fields').replace('edition_count', '')), 'no count of people is asked back');
same(firstWords(['Anna Karénine commence ainsi, et la suite est connue de tous.', 'ALL happy families are alike; each unhappy family is unhappy in its own way.'], 'Leo Tolstoy'), 'All happy families are alike; each unhappy family is unhappy in its own way.', 'the English sentence among the others');
same(firstWords(['Born in Dublin in November 1847, Abraham Stoker, known as Bram, was the contemporary of Thomas Hardy.', 'H. G. Wells was an astonishingly versatile and prolific writer.'], 'Bram Stoker'), null, 'never an introduction about the writer');
same(firstWords(['Call me Ishmael.', 7, null], 'Herman Melville'), null, 'too short to choose by, or no sentence at all');
same(firstWords('a string', 'y'), null, 'a wrong shape is no words');
same([latinName('Jane Austen', []), latinName('孙武 (Sun Tzu)', []), latinName('Фёдор Достоевский', ['Fyodor Dosteovs']), latinName('Михаил Булгаков', ['Булгаков', 'Boulgakov', 'Mikhaïl Boulgakov', 'Mikhail Bulgakov']), latinName('魯迅', undefined)], ['Jane Austen', 'Sun Tzu', 'Fyodor Dostoyevsky', 'Mikhail Bulgakov', '魯迅'], "a writer's name in letters one can read");
same(firstWords(['IT IS A truth universally acknowledged that a single man is in want of a wife.'], 'Jane Austen'), 'It is a truth universally acknowledged that a single man is in want of a wife.', 'a first line in capitals is read as words');

(async () => {
  const asked = [];
  const doc = { key: '/works/OL1W', title: 'Преступление и наказание', author_name: ['Fyodor Dostoyevsky'], first_publish_year: 1866, cover_i: 5, edition_count: 9, editions: { docs: [{ title: 'Crime and Punishment', cover_i: 7 }] }, first_sentence: ['On an exceptionally hot evening early in July a young man came out of the garret in which he lodged.'] };
  const shelf = await readShelf(ASK, { fetch: answering({ numFound: 60, docs: [doc, { ...doc, key: '/works/OL2W', first_publish_year: 0 }, { ...doc, key: '/works/OL3W', cover_i: undefined, editions: undefined }, { nothing: true }] }, asked), now: NOW });
  same(shelf.items.map((item) => [item.id, item.title, item.publishedAt.slice(0, 4)]), [['books:OL1W', 'Crime and Punishment', '1866'], ['books:OL2W', 'Crime and Punishment', '1000']], 'the English name; a book of no known year stays; one without a cover does not');
  ok(shelf.items[0].thumbnailUrl.endsWith('/7-M.jpg') && shelf.items[0].description.startsWith('On an exceptionally hot'), 'the English cover, and its first words');
  same([shelf.next, shelf.problem, asked.length], ['2', null, 1], 'one question, and the next page');

  /* ---------------------------------------------------------------- old papers */
  const paper = { identifier: 'sim_new-york-times_1927-01-02', title: 'The New York Times 1927-01-02: Vol 76 Iss 25180', mediatype: 'texts', publicdate: '2021-09-29T00:00:00Z', date: '1927-01-02T00:00:00Z', language: 'English' };
  const day = await readShelf({ ...ASK, of: 'day' }, { fetch: answering({ response: { numFound: 1, docs: [paper, paper, { ...paper, identifier: 'locked', 'access-restricted-item': 'true' }] } }), now: NOW });
  same(day.items.map((item) => [item.id, item.publishedAt]), [['internet_archive:sim_new-york-times_1927-01-02', '1927-01-02T00:00:00.000Z']], 'a newspaper once, with its own day; a locked one never');
  const undated = await readShelf({ ...ASK, of: 'magazines' }, { fetch: answering({ response: { numFound: 1, docs: [{ ...paper, date: undefined }] } }), now: NOW });
  same(undated.items, [], 'one of no known date does not stand there as new');
  for (const of of ['day', 'magazines', 'papers']) ok(/NOT access-restricted-item:true/.test(q(paperShelfUrl({ ...ASK, of, words: 'weird tales' }))), `${of}: locked items are not asked for`);
  ok(q(paperShelfUrl({ ...ASK, of: 'day' })).startsWith('title:"1927-01-02"'), 'a day is asked by the name');
  ok(q(paperShelfUrl({ ...ASK, of: 'magazines' })).includes('date:[1930-01-01 TO 1939-12-31]'), 'a decade by the date');
  ok(q(paperShelfUrl({ ...ASK, of: 'papers', words: 'weird tales' })).startsWith('title:(weird AND tales)'), 'and a name by every word of it');
  ok(q(paperShelfUrl({ ...ASK, of: 'papers', words: 'number' })).includes('date:[1600-01-01 TO 1979-12-31]'), 'by name too, only old ones');
  const mixed = await readShelf({ ...ASK, of: 'papers', words: 'number' }, { fetch: answering({ response: { numFound: 2, docs: [{ ...paper, identifier: 'new', date: '2022-01-01T00:00:00Z' }, paper] } }), now: NOW });
  same(mixed.items.map((item) => item.externalId), [paper.identifier], 'and a new one that is sent all the same is left out');

  /* ---------------------------------------------------------------- what one hears */
  for (const of of Object.keys(SOUND_SORTS)) for (const { id } of SOUND_SORTS[of]) ok(isSoundSort(of, id) && q(soundShelfUrl({ of, sort: id, words: '', page: 1 })).endsWith('NOT access-restricted-item:true'), `${of}, ${id}: locked items are not asked for`);
  ok(!isSoundSort('radio', 'jazz'), 'a shelf knows only its own sorts');
  ok(q(soundShelfUrl({ of: 'aloud', sort: '', words: 'sherlock holmes', page: 1 })).includes('(title:(sherlock AND holmes) OR creator:(sherlock AND holmes))'), 'by words: its name, or who made it');
  const side = { identifier: '78_night-train', title: 'Night Train', creator: ['Jimmy Forest'], mediatype: 'audio', publicdate: '2018-01-01T00:00:00Z', date: '1952-01-01T00:00:00Z', runtime: '00:03:07' };
  const songs = await readShelf({ ...ASK, of: 'songs', sort: 'jazz' }, { fetch: answering({ response: { numFound: 99, docs: [side, { ...side, identifier: 'b', date: undefined, runtime: '7:29 min.' }, { ...side, identifier: 'c', mediatype: 'texts' }] } }), now: NOW });
  same(songs.items.map((item) => [item.id, item.publishedAt.slice(0, 4), item.durationSeconds ?? null]), [['internet_archive:78_night-train', '1952', 187], ['internet_archive:b', '1000', null]], 'a song with its year and its length; neither is guessed; nothing but sound');
  const show = await readShelf({ ...ASK, of: 'radio' }, { fetch: answering({ response: { numFound: 1, docs: [side] } }), now: NOW });
  same([show.items[0].publishedAt.slice(0, 4), show.next], ['1000', null], 'a radio show does not wear the day it was put up');

  /* ---------------------------------------------------------------- what fails */
  same(await readShelf(ASK, { fetch: async () => { throw new Error('secret address'); }, now: NOW }), { items: [], next: null, problem: 'NO ANSWER' }, 'no answer is one line');
  same((await readShelf({ ...ASK, of: 'day' }, { fetch: answering({ odd: 1 }), now: NOW })).problem, 'COULD NOT READ', 'a wrong shape is one line');
  asserts.done();
})().catch((error) => asserts.fail(error.stack));
