/*
 * WEB: the last good shelf and its covers, kept on the server, offline (run by `npm run checks:web`):
 *   npx tsc app/lib/web/shelf-keep.ts --outDir Temp/out-web-shelf-keep --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - what is kept is given at once, however slow or dead the library is; an old one is renewed behind it, and only by a good one
 * - one question however many wait; after a restart nothing is asked again
 * - covers only of books on a kept shelf, small, one at a time; a cover there is a copy of wears our address
 * - a search and a day's newspapers are not kept
 */
const { mkdtempSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sharp = require('sharp');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const { createShelfKeep } = require(join(__dirname, '..', 'Temp', 'out-web-shelf-keep', 'lib', 'web', 'shelf-keep.js'));
const { BOOK_SORTS } = require(join(__dirname, '..', 'Temp', 'out-web-shelf-keep', 'lib', 'web', 'shelf.js'));
const asserts = makeAsserts('MEDIA shelves kept');
const { ok, same } = asserts;
const ASK = { of: 'books', sort: 'loved', day: '', decade: 1930, words: '', page: 1 };
const HOUR = 3_600_000;

(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'shelf-keep-'));
  const jpeg = await sharp({ create: { width: 400, height: 600, channels: 3, background: { r: 200, g: 40, b: 40 } } }).jpeg().toBuffer();
  const dot = await sharp({ create: { width: 1, height: 1, channels: 3, background: { r: 0, g: 0, b: 0 } } }).png().toBuffer();
  let time = Date.parse('2027-01-02T12:00:00Z');
  let title = 'The first';
  let library = 'good';
  let hold = null;
  const asked = { shelves: 0, covers: [], cached: 0, most: 0, open: 0 };
  const fetchLike = async (address) => {
    const url = new URL(address);
    if (url.hostname === 'openlibrary.org') {
      asked.shelves += 1;
      if (hold !== null) await hold;
      if (library === 'dead') throw new Error('no answer');
      const docs = library === 'empty' ? [] : [1, 2].map((n) => ({ key: `/works/OL${n}W`, title: `${title} ${n}`, author_name: ['A. Writer'], first_publish_year: 1900, cover_i: n === 1 ? 77 : 88 }));
      return Response.json({ numFound: docs.length, docs });
    }
    if (url.hostname === 'covers.openlibrary.org') {
      asked.covers.push(url.pathname);
      asked.open += 1;
      asked.most = Math.max(asked.most, asked.open);
      await new Promise((done) => setTimeout(done, 5));
      asked.open -= 1;
      return new Response(url.pathname.includes('/77-') ? jpeg : dot, { headers: { 'content-type': 'image/jpeg' } });
    }
    throw new Error(`asked of ${url.hostname}`);
  };
  const deps = { dir, fetch: fetchLike, cached: async () => ((asked.cached += 1), Response.json({ response: { numFound: 0, docs: [] } })), now: () => time, sleep: async () => undefined };

  /* ---------------------------------------------------------------- the first of all */
  let keep = createShelfKeep(deps);
  const [one, two] = await Promise.all([keep.answer(ASK), keep.answer(ASK)]);
  same([one.items.map((item) => item.title), two.items.length, one.items[0].thumbnailUrl], [['The first 1', 'The first 2'], 2, 'https://covers.openlibrary.org/b/id/77-M.jpg'], 'the very first waits for the library, and gets its covers from there');
  await keep.idle();
  same(asked.shelves, BOOK_SORTS.length, 'two who wait ask once; the other sorts are made ready behind them, each once');
  same([asked.covers.sort(), asked.most], [['/b/id/77-L.jpg', '/b/id/88-L.jpg'], 1], 'each cover once, one at a time');

  /* ---------------------------------------------------------------- everybody after */
  const next = await keep.answer(ASK);
  same(next.items.map((item) => item.thumbnailUrl), ['/api/web/shelf/cover/77', 'https://covers.openlibrary.org/b/id/88-M.jpg'], 'our copy where there is one; a dot is no cover');
  const copy = await sharp(await keep.cover(77)).metadata();
  same([copy.format, copy.width, copy.height, await keep.cover(88), await keep.cover(99)], ['webp', 300, 450, null, null], 'small, and none of a number nobody has');
  await keep.idle();
  same([asked.shelves, asked.covers.length], [BOOK_SORTS.length, 2], 'nothing asked again');

  /* ---------------------------------------------------------------- after a restart, and a day later */
  keep = createShelfKeep(deps);
  const again = await keep.answer(ASK);
  await keep.idle();
  same([again.items[0].title, again.items[0].thumbnailUrl, asked.shelves], ['The first 1', '/api/web/shelf/cover/77', BOOK_SORTS.length], 'a restart forgets nothing');
  time += 21 * HOUR;
  title = 'The second';
  let free;
  hold = new Promise((done) => (free = done));
  const old = await keep.answer(ASK);
  ok(old.items[0].title === 'The first 1', 'a day later: the kept one at once, while the library still thinks');
  free();
  hold = null;
  await keep.idle();
  ok((await keep.answer(ASK)).items[0].title === 'The second 1', 'and the fresh one after it');
  await keep.idle();

  /* ---------------------------------------------------------------- a library that is down */
  for (const way of ['dead', 'empty']) {
    library = way;
    time += 21 * HOUR;
    keep = createShelfKeep(deps);
    const before = asked.shelves;
    same([(await keep.answer(ASK)).items[0].title, await keep.idle(), (await keep.answer(ASK)).items[0].title], ['The second 1', undefined, 'The second 1'], `${way}: the last good shelf stands`);
    await keep.idle();
    ok(asked.shelves - before === BOOK_SORTS.length, `${way}: each asked once, then left alone for a while`);
  }
  const none = createShelfKeep({ ...deps, dir: join(dir, 'none') });
  same(await none.answer(ASK), { items: [], next: null, problem: null }, 'nothing kept and nothing there: an empty shelf');
  await none.idle();

  /* ---------------------------------------------------------------- what is not kept, and no folder */
  const names = readdirSync(dir).length;
  await keep.answer({ ...ASK, of: 'papers', words: 'weird tales' });
  await keep.answer({ ...ASK, of: 'day', day: '1927-01-02' });
  await keep.answer({ ...ASK, of: 'aloud', words: 'dracula' });
  same([asked.cached, readdirSync(dir).length], [3, names], 'a search and a day are asked as before, and not written down');
  library = 'good';
  const nowhere = createShelfKeep({ ...deps, dir: join(dir, 'books-loved-1.json', 'x') });
  const covers = asked.covers.length;
  await nowhere.answer(ASK);
  await nowhere.idle();
  const shelves = asked.shelves;
  same([(await nowhere.answer(ASK)).items.length, asked.shelves - shelves, asked.covers.slice(covers)], [2, 0, []], 'with no folder: kept in memory, and no cover fetched for nothing');
  await nowhere.idle();

  rmSync(dir, { recursive: true, force: true });
  asserts.done();
})().catch((error) => asserts.fail(error.stack));
