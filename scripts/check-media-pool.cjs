/*
 * MEDIA's feed pool in one read (R1130-64 A, 2026-12-05; app/lib/web/pool-read.ts): the whole saved stream at once instead
 * of page after page, the same rows, with the old pages kept as the fallback.
 *   npx tsc app/lib/web/use-feed-signals.ts app/lib/web/pool-read.ts app/lib/web/mock-web-repository.ts app/lib/web/supabase-web-repository.ts app/lib/web/rows.ts --outDir Temp/out-media-pool --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule --jsx react-jsx
 *
 * - the mock: listPool gives exactly the rows walking listItems gives (pages of 1, 3 and 7), copies folded and the media
 *   titles in their places; more rows than asked for is refused with POOL_TOO_BIG
 * - Supabase (a stand-in client): the same rows as walking the pages, with a pair split across pages, a copy whose stored
 *   fingerprint is empty and a crowded fingerprint; two reads in all (the stream with its stored dedupe_key, the media
 *   titles), each ordered, limited to max + 1 and counted exactly, no sibling read; more than max, fewer rows than the count (a server row cap) or no count refused; media refused (a visitor) is none
 * - readStreamPool: one listPool and no pages; words asked 100 ids at a time, side by side, and put on the rows; a refused
 *   listPool reads the pages as before; one past its time limit is missed and reads no pages; words past their limit are
 *   missed (not kept); a failed words read leaves the rows without words and is still whole
 */
const { join } = require('node:path');

globalThis.window = globalThis;
const OUT = join(__dirname, '..', 'Temp', 'out-media-pool', 'lib', 'web');
const { getMockWebRepository } = require(join(OUT, 'mock-web-repository.js'));
const { createSupabaseWebRepository } = require(join(OUT, 'supabase-web-repository.js'));
const { POOL_TOO_BIG } = require(join(OUT, 'pool-read.js'));
const { readStreamPool, POOL_MAX } = require(join(OUT, 'use-feed-signals.js'));
const { itemToRow, rowToItem } = require(join(OUT, 'rows.js'));
const { compareItems } = require(join(OUT, 'paging.js'));

process.exitCode = 1;
let passed = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  passed += 1;
};
const same = (a, b, message) => ok(JSON.stringify(a) === JSON.stringify(b), `${message}\n  got  ${JSON.stringify(a)}\n  want ${JSON.stringify(b)}`);
const shape = (rows) => rows.map((row) => `${row.id}<${row.alsoOn.map((copy) => copy.id).join('+')}>${row.title ?? ''}`);
const refused = async (promise) => {
  try {
    await promise;
    return null;
  } catch (error) {
    return error.message;
  }
};

const walk = async (repo, size) => {
  const all = [];
  let cursor = null;
  for (let guard = 0; guard < 500; guard += 1) {
    const page = await repo.listItems({ cursor, limit: size });
    all.push(...page.items);
    if (!page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return all;
};

(async () => {
  /* ---------------------------------------------------------------- the mock */
  const mock = getMockWebRepository();
  const mockPool = await mock.listPool(POOL_MAX);
  ok(mockPool.some((row) => row.alsoOn.length > 0), 'the mock pool has a folded pair');
  ok(mockPool.some((row) => row.id.startsWith('media:')), 'the mock pool has media titles');
  for (const size of [1, 3, 7]) same(shape(mockPool), shape(await walk(mock, size)), `the mock: one read = the pages of ${size}`);
  ok((await refused(mock.listPool(5))) === POOL_TOO_BIG, 'the mock: more rows than asked for is POOL_TOO_BIG');

  /* ---------------------------------------------------------------- Supabase */
  const platforms = ['youtube', 'internet_archive', 'podcast', 'peertube', 'vimeo'];
  const item = (platform, externalId, publishedAt, extra = {}) => ({
    id: `${platform}:${externalId}`,
    platform,
    externalId,
    kind: 'video',
    url: `https://example.org/${platform}/${externalId}`,
    canonicalUrl: `https://example.org/${platform}/${externalId}`,
    title: `Title of ${externalId} long enough`,
    creator: 'Some Creator',
    publishedAt,
    fetchedAt: '2026-11-01T00:00:00.000Z',
    durationSeconds: 600,
    ...extra,
  });
  const items = [];
  for (let i = 0; i < 60; i += 1) items.push(item(platforms[i % 5], `solo${i}`, `2026-10-${String(1 + (i % 28)).padStart(2, '0')}T${String(i % 24).padStart(2, '0')}:00:00.000Z`));
  // A pair split far apart (it folds onto the newer copy), a copy with no stored fingerprint, a crowd of one fingerprint.
  items.push(item('youtube', 'pairNew', '2026-10-30T12:00:00.000Z', { title: 'The Same Work', creator: 'Pair Maker' }));
  items.push(item('internet_archive', 'pairOld', '2026-10-02T12:00:00.000Z', { title: 'The Same Work', creator: 'Pair Maker' }));
  items.push(item('vimeo', 'triNew', '2026-10-29T12:00:00.000Z', { title: 'Third Work Here', creator: 'Tri Maker' }));
  items.push(item('podcast', 'triOld', '2026-10-03T12:00:00.000Z', { title: 'Third Work Here', creator: 'Tri Maker' }));
  for (let i = 0; i < 14; i += 1) items.push(item(platforms[i % 5], `crowd${i}`, `2026-10-2${i % 9}T0${i % 9}:3${i % 6}:00.000Z`, { title: 'A Crowded Title', creator: 'Crowd' }));
  const stored = items.map(itemToRow).map((row) => (row.id === 'podcast:triOld' ? { ...row, dedupe_key: null } : row));
  ok(stored.find((row) => row.id === 'youtube:pairNew').dedupe_key !== null, 'the stand-in rows carry stored fingerprints');

  const queries = [];
  const fakeClient = (rowsIn, { mediaError = true, serverCap = Infinity, noCount = false } = {}) => ({
    from(table) {
      const q = { table, columns: null, filters: [], orders: [], limit: null, inKeys: null, count: null };
      queries.push(q);
      const b = {
        select(columns, options) {
          q.columns = columns;
          q.count = options?.count ?? null;
          return b;
        },
        eq(column, value) {
          q.filters.push((row) => (column === 'published_at' ? Date.parse(row[column]) === Date.parse(value) : row[column] === value));
          return b;
        },
        lt(column, value) {
          q.filters.push((row) => (column === 'published_at' ? Date.parse(row[column]) < Date.parse(value) : row[column] < value));
          return b;
        },
        gt(column, value) {
          q.filters.push((row) => (column === 'published_at' ? Date.parse(row[column]) > Date.parse(value) : row[column] > value));
          return b;
        },
        in(column, values) {
          q.inKeys = { column, values };
          q.filters.push((row) => values.includes(row[column]));
          return b;
        },
        order(column, { ascending }) {
          q.orders.push([column, ascending]);
          return b;
        },
        limit(n) {
          q.limit = n;
          return b;
        },
        then(resolve) {
          if (table !== 'web_items') return resolve(mediaError ? { data: null, error: { message: 'permission denied' } } : { data: [], error: null, count: q.count && !noCount ? 0 : null });
          if (q.limit == null) return resolve({ data: null, error: { message: 'no limit' } });
          const withKey = String(q.columns).includes('dedupe_key');
          const found = rowsIn.filter((row) => q.filters.every((f) => f(row))).sort((a, b) => compareItems(rowToItem(a), rowToItem(b)));
          resolve({ count: q.count && !noCount ? found.length : null, data: found.slice(0, Math.min(q.limit, serverCap)).map((row) => (withKey ? row : (({ dedupe_key, ...rest }) => rest)(row))), error: null });
        },
      };
      return b;
    },
  });

  const repo = createSupabaseWebRepository(() => fakeClient(stored));
  queries.length = 0;
  const pool = await repo.listPool(POOL_MAX);
  const reads = [...queries];
  same(reads.map((q) => q.table).sort(), ['web_items', 'web_media_titles'], 'Supabase: two reads in all (the stream, the media titles)');
  const streamRead = reads.find((q) => q.table === 'web_items');
  ok(String(streamRead.columns).endsWith(', dedupe_key'), 'the stream read takes the stored fingerprint');
  ok(streamRead.limit === POOL_MAX + 1 && reads.every((q) => q.limit === POOL_MAX + 1), 'each read is limited to max + 1');
  same(streamRead.orders, [['published_at', false], ['id', false]], 'newest first, by id within a moment');
  ok(reads.every((q) => q.inKeys === null), 'no sibling read');
  ok(reads.every((q) => q.count === 'exact'), 'each read asks for the exact count');
  ok(pool.find((row) => row.id === 'youtube:pairNew')?.alsoOn.map((copy) => copy.id).join() === 'internet_archive:pairOld', 'the split pair is one row');
  ok(pool.some((row) => row.id === 'podcast:triOld') && pool.some((row) => row.id === 'vimeo:triNew'), 'the unkeyed copy keeps its own row');
  ok(pool.every((row) => row.dedupe_key === undefined && row.alsoOn.every((copy) => copy.dedupe_key === undefined)), 'no stored fingerprint reaches a row');
  for (const size of [1, 2, 5, 33, 50]) same(shape(pool), shape(await walk(repo, size)), `Supabase: one read = the pages of ${size}`);
  ok((await refused(repo.listPool(20))) === POOL_TOO_BIG, 'Supabase: more than max is POOL_TOO_BIG');
  const signedIn = createSupabaseWebRepository(() => fakeClient(stored, { mediaError: false }));
  same(shape(await signedIn.listPool(POOL_MAX)), shape(pool), 'media titles readable and none: the same stream');
  // The server answering fewer rows than asked (its own row cap) must not pass for the whole stream.
  const capped = createSupabaseWebRepository(() => fakeClient(stored, { serverCap: 10 }));
  ok((await refused(capped.listPool(POOL_MAX))) === POOL_TOO_BIG, 'a server that answers fewer rows than exist: POOL_TOO_BIG');
  const uncounted = createSupabaseWebRepository(() => fakeClient(stored, { noCount: true }));
  ok((await refused(uncounted.listPool(POOL_MAX))) === POOL_TOO_BIG, 'no count in the answer: POOL_TOO_BIG');
  const failing = createSupabaseWebRepository(() => ({ from: () => ({ select: () => ({ order: () => ({ order: () => ({ limit: () => Promise.resolve({ data: null, error: { message: 'x' } }) }) }) }) }) }));
  ok((await refused(failing.listPool(POOL_MAX))) !== null, 'a failed stream read refuses (the feed falls back to pages)');

  /* ---------------------------------------------------------------- readStreamPool */
  const rows = Array.from({ length: 250 }, (_, i) => ({ id: `youtube:r${i}`, title: `r${i}`, alsoOn: [] }));
  const fake = ({ pool: poolRead, words, pages } = {}) => {
    const seen = { listPool: 0, listItems: 0, words: [] };
    return {
      seen,
      repository: {
        listPool: async (max) => {
          seen.listPool += 1;
          return poolRead ? poolRead(max) : rows;
        },
        listItems: async ({ cursor }) => {
          seen.listItems += 1;
          return pages ? pages(cursor) : { items: [], nextCursor: null };
        },
        itemWords: async (ids) => {
          seen.words.push(ids.length);
          return words ? words(ids) : new Map(ids.map((id) => [id, [`w-${id}`]]));
        },
      },
    };
  };
  const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

  let f = fake();
  let read = await readStreamPool(() => true, 2000, 500, f.repository);
  ok(read.whole && !read.missed && !read.failed && read.rows.length === 250, 'one read: whole, 250 rows');
  ok(f.seen.listPool === 1 && f.seen.listItems === 0, 'one listPool, no pages');
  same(f.seen.words, [100, 100, 50], 'words asked 100 ids at a time');
  ok(read.rows[0].pickWords?.[0] === 'w-youtube:r0' && read.rows[249].pickWords?.[0] === 'w-youtube:r249', 'the words are on their rows');

  const paged = [{ id: 'youtube:p1', alsoOn: [] }, { id: 'youtube:p2', alsoOn: [] }];
  f = fake({ pool: async () => { throw new Error(POOL_TOO_BIG); }, pages: (cursor) => (cursor === null ? { items: [paged[0]], nextCursor: 'c1' } : { items: [paged[1]], nextCursor: null }) });
  read = await readStreamPool(() => true, 2000, 500, f.repository);
  ok(f.seen.listItems === 2 && read.rows.map((row) => row.id).join() === 'youtube:p1,youtube:p2' && read.whole, 'a refused listPool reads the pages as before');
  // A repository with no listPool at all (an older stand-in) reads the pages too, rather than failing the whole read.
  f = fake({ pages: (cursor) => (cursor === null ? { items: [paged[0]], nextCursor: 'c1' } : { items: [paged[1]], nextCursor: null }) });
  delete f.repository.listPool;
  read = await readStreamPool(() => true, 2000, 500, f.repository);
  ok(f.seen.listItems === 2 && read.rows.length === 2 && read.whole, 'a repository without listPool reads the pages as before');

  f = fake({ pool: () => wait(400, rows) });
  read = await readStreamPool(() => true, 150, 500, f.repository);
  ok(read.missed && read.failed && read.rows.length === 0 && f.seen.listItems === 0, 'a listPool past its limit is missed and reads no pages');

  f = fake({ words: () => wait(400, new Map()) });
  read = await readStreamPool(() => true, 2000, 100, f.repository);
  ok(read.missed && !read.whole && read.rows.length === 250, 'words past their limit: missed, not kept');

  f = fake({ words: async () => { throw new Error('words down'); } });
  read = await readStreamPool(() => true, 2000, 500, f.repository);
  ok(!read.missed && read.whole && read.rows.every((row) => row.pickWords === undefined), 'a failed words read: rows without words, still whole');

  console.log(`ok: ${passed} assertions (MEDIA pool in one read: mock and Supabase match the pages; the fallback and the limits)`);
  process.exitCode = 0;
})().catch((error) => fail(error.stack));
