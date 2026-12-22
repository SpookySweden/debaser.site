/*
 * WATCH LATER (SPEC-bring-your-history.md, step 2): the keeping rules, a saved line becoming a MEDIA card again, the mock site's copy
 * and the account's table asked the same way, and the wiring (the key on the cards, the list on MEDIA and in its window, /privacy).
 *   npx tsc app/lib/watch-later/later.ts app/lib/watch-later/repository.ts app/lib/watch-later/store.ts app/lib/watch-later/play-all.ts app/lib/watch-later/finished.ts app/lib/web/row-addresses.ts app/lib/web/bridges.ts --rootDir app/lib --outDir Temp/watch-later-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-watch-later.cjs
 *
 * - a video saved by hand and the same one from YouTube's file are one line; a sign-in, bank or http page is never kept
 * - what is kept fits the table (migration 20261217161318), so a long title is cut and never refused
 * - a saved card comes back as the same card: same id, link, player and picture, and your room can play it; no date is made up
 * - a save by hand: PAUSE is not asked, FORGET THIS SITE refuses it, it brings back a line once taken out (the import never does)
 * - the account's half writes only the person's own line, with the same rules; taking out leaves a marker, never a delete
 * - ERASE YOUTUBE takes YouTube's lines only; ERASE everything takes all
 * - a brought-in video is GONE only when YouTube says there is no such video (404), on the mock and on the account: a 401 (kept off
 *   other sites), a 403 (private), a 5xx, a refusal for a while (429) or no answer mark nothing, and are asked again on a later visit
 *   (added 2026-12-19, after a review found 401 and 403 marked gone for good)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const out = path.join(__dirname, 'watch-later-out');
const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const later = require(path.join(out, 'watch-later/later.js'));
const core = require(path.join(out, 'history/visits/visits-core.js'));
const { rowAddresses } = require(path.join(out, 'web/row-addresses.js'));
const { watchLinkForItem } = require(path.join(out, 'web/bridges.js'));

let steps = 0;
const step = async (name, fn) => {
  await fn();
  steps += 1;
  console.log(`  ok  ${name}`);
};
const NOW = Date.parse('2026-12-19T12:00:00Z');
const YT = (id) => `https://www.youtube.com/watch?v=${id}`;
const video = (over = {}) => ({
  id: 'youtube:dQw4w9WgXcQ', platform: 'youtube', externalId: 'dQw4w9WgXcQ', kind: 'video', url: 'https://youtu.be/dQw4w9WgXcQ', canonicalUrl: 'https://youtu.be/dQw4w9WgXcQ', title: 'A Video', creator: 'A Channel',
  thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', durationSeconds: 212, publishedAt: '2020-01-01T00:00:00Z', fetchedAt: '2026-12-19T00:00:00Z', ...over,
});
const kept = (item) => {
  const a = rowAddresses(item);
  return later.thingOfItem(item, a.link, a.thumb, NOW);
};

(async () => {
  await step('a thing is known by its address: YouTube saved by hand and YouTube from the file are one line', () => {
    for (const form of ['https://youtu.be/dQw4w9WgXcQ', 'https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=30', 'https://music.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/shorts/dQw4w9WgXcQ']) assert.equal(later.laterAddress(form), YT('dQw4w9WgXcQ'), form);
    const { rows } = core.addLater([], [{ address: YT('dQw4w9WgXcQ'), addedAt: 5 }], []);
    const saved = later.savedInto(rows, kept(video()), []);
    assert.equal(saved.rows.length, 1);
    assert.equal(later.thingsOf(saved.rows)[0].title, 'A Video', 'the save gives the nameless line its name');
    assert.equal(core.addLater(saved.rows, [{ address: YT('dQw4w9WgXcQ'), addedAt: 5 }], []).result.had, 1, 'and the file again adds nothing');
    for (const never of [null, undefined, '', 'http://example.com/a', 'https://accounts.google.com/signin', 'https://www.paypal.com/x', 'https://nas.local/film', 'javascript:alert(1)']) assert.equal(later.laterAddress(never), null, String(never));
  });

  await step('what is kept fits the table', () => {
    const migration = read('supabase/migrations/20261217161318_history_import.sql');
    for (const rule of ["kind in ('video', 'music', 'book', 'article', 'podcast', 'other')", 'char_length(title) <= 300', 'char_length(maker) <= 100', 'char_length(source) between 1 and 40', 'char_length(picture) <= 600', 'length_seconds between 1 and 360000', '>= 10000']) assert.ok(migration.includes(rule), rule);
    const thing = kept(video({ title: ` ${'long '.repeat(200)}`, creator: 'c'.repeat(400), durationSeconds: 900_000 }));
    assert.ok(thing.title.length <= 300 && thing.maker.length === 100 && thing.seconds === null);
    assert.equal(later.fit({ ...thing, picture: 'http://x.example/a.jpg' }).picture, null);
    assert.equal(later.fit({ ...thing, picture: `https://x.example/${'a'.repeat(700)}` }).picture, null);
    assert.equal(later.fit({ ...thing, seconds: 72.4 }).seconds, 72);
    assert.equal(later.fit({ ...thing, seconds: 0.2 }).seconds, null);
    assert.equal(later.MOST_LATER, 10_000);
  });

  await step('a saved card comes back as the same card, and your room can play it', () => {
    const uuid = '75458950-1377-42fb-be1c-34a2c5b9f98c';
    const items = [
      video(),
      video({ id: 'vimeo:76979871', platform: 'vimeo', externalId: '76979871', url: 'https://vimeo.com/76979871', embedUrl: 'https://player.vimeo.com/video/76979871', thumbnailUrl: 'https://i.vimeocdn.com/video/452001751-8216e0571c251a09d7a8387550942d89f7f86f6398f8ed886e639b0dd50d3c90-d_295x166' }),
      video({ id: 'internet_archive:night_of', platform: 'internet_archive', externalId: 'night_of', url: 'https://archive.org/details/night_of', embedUrl: 'https://archive.org/embed/night_of', thumbnailUrl: 'https://archive.org/services/img/night_of' }),
      video({ id: 'internet_archive:a.tape-1', platform: 'internet_archive', externalId: 'a.tape-1', kind: 'audio', url: 'https://archive.org/details/a.tape-1', embedUrl: 'https://archive.org/embed/a.tape-1', thumbnailUrl: 'https://archive.org/services/img/a.tape-1' }),
      video({ id: 'internet_archive:a_book', platform: 'internet_archive', externalId: 'a_book', kind: 'text', url: 'https://archive.org/details/a_book', embedUrl: 'https://archive.org/embed/a_book', thumbnailUrl: 'https://archive.org/services/img/a_book' }),
      video({ id: `peertube:${uuid}`, platform: 'peertube', externalId: uuid, url: `https://framatube.org/videos/watch/${uuid}`, embedUrl: `https://framatube.org/videos/embed/${uuid}`, thumbnailUrl: undefined }),
      video({ id: 'openverse:5d08a8ad-73b2-45e8-a26d-e1363add3c85', platform: 'openverse', externalId: '5d08a8ad-73b2-45e8-a26d-e1363add3c85', kind: 'audio', url: 'https://openverse.org/audio/5d08a8ad-73b2-45e8-a26d-e1363add3c85', embedUrl: undefined, thumbnailUrl: 'https://api.openverse.org/v1/audio/5d08a8ad-73b2-45e8-a26d-e1363add3c85/thumb/' }),
      video({ id: 'books:OL85892W', platform: 'books', externalId: 'OL85892W', kind: 'text', url: 'https://openlibrary.org/works/OL85892W', embedUrl: undefined, thumbnailUrl: 'https://covers.openlibrary.org/b/id/12345-M.jpg' }),
      video({ id: 'standard_ebooks:jane-austen_emma', platform: 'standard_ebooks', externalId: 'jane-austen_emma', kind: 'text', url: 'https://standardebooks.org/ebooks/jane-austen/emma', embedUrl: undefined, thumbnailUrl: 'https://standardebooks.org/ebooks/jane-austen/emma/downloads/cover-thumbnail.jpg' }),
    ];
    for (const item of items) {
      const thing = kept(item);
      assert.notEqual(thing, null, item.id);
      const back = later.itemOfThing(thing);
      assert.notEqual(back, null, `${item.id} comes back as a card`);
      for (const field of ['id', 'platform', 'externalId', 'kind', 'url', 'title', 'creator', 'thumbnailUrl', 'embedUrl', 'durationSeconds']) assert.equal(back[field], item[field], `${item.id} ${field}`);
      assert.deepEqual(rowAddresses(back), rowAddresses(item), `${item.id}: every address passes MEDIA's own checks`);
      assert.deepEqual(watchLinkForItem(back), watchLinkForItem(item), `${item.id}: your room plays the same thing`);
      assert.equal(back.publishedAt, '', 'no date is made up');
      assert.equal(back.live, undefined);
      assert.equal(later.laterAddress(back.url), thing.address, `${item.id}: the card's own key knows it is on the list`);
    }
    // No card: these are the list's plain card (PLAY where your room can, else OPEN), never a broken MEDIA card.
    for (const [address, source, kind] of [['https://www.twitch.tv/someone', 'twitch', 'video'], ['https://www.youtube.com/watch?v=-abcdefghij', 'youtube', 'video'], ['https://arxiv.org/abs/2601.00001', 'paper', 'article'], ['https://hackerpublicradio.org/eps/hpr1/index.html', 'podcast', 'podcast'], ['https://archive.org/details/a_thing', 'internet_archive', 'other']])
      assert.equal(later.itemOfThing({ address, source, kind, title: 'T', maker: '', picture: null, seconds: null, addedAt: 1, gone: false }), null, address);
  });

  await step("a line from YouTube's file has no name: it is called by its id until YouTube says, and a gone one says so", () => {
    const { rows } = core.addLater([], [{ address: YT('aaaaaaaaaaa'), addedAt: 1 }, { address: YT('bbbbbbbbbbb'), addedAt: 2 }], []);
    const [b, a] = later.thingsOf(rows);
    assert.equal(b.address, YT('bbbbbbbbbbb'), 'newest saved first');
    assert.equal(later.itemOfThing(a).title, 'YOUTUBE aaaaaaaaaaa');
    assert.equal(later.itemOfThing(a).thumbnailUrl, 'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg', 'its picture is YouTube\'s own for that id');
    const named = later.thingsOf(later.namedIn(rows, a.address, { title: ' Lathe  basics ', maker: 'Bench Notes' }));
    assert.deepEqual([named[1].title, named[1].maker], ['Lathe basics', 'Bench Notes']);
    const gone = later.thingsOf(later.namedIn(rows, a.address, 'gone'))[1];
    assert.equal(gone.gone, true, 'the line stays');
    assert.equal(later.itemOfThing(gone), null);
    assert.equal(later.nameOf(gone), 'A VIDEO YOUTUBE NO LONGER SHOWS');
  });

  await step('a save by hand: FORGET refuses it, a line once taken out comes back, the file never brings it back, 10,000 is the most', () => {
    const thing = kept(video());
    assert.equal(later.savedInto([], thing, [{ site: 'youtube.com', rule: 'forget' }]).as, 'forgotten');
    assert.equal(later.savedInto([], thing, [{ site: 'youtube.com', rule: 'dont-learn' }]).as, 'saved', "DON'T LEARN is about suggestions");
    const { rows } = later.savedInto([], thing, []);
    const out1 = later.takenFrom(rows, thing.address);
    assert.deepEqual(later.thingsOf(out1), []);
    assert.equal(out1.length, 1, 'a marker stays');
    assert.equal(out1[0].title, undefined, 'and holds no words');
    const again = core.addLater(out1, [{ address: thing.address, addedAt: 1 }], []);
    assert.deepEqual([again.result.added, later.thingsOf(again.rows).length], [0, 0], 'the file does not bring it back');
    assert.equal(later.thingsOf(later.savedInto(out1, thing, []).rows).length, 1, 'a press does');
    const full = Array.from({ length: 10_000 }, (_, n) => ({ address: `https://example.com/${n}`, addedAt: n, removed: false }));
    assert.equal(later.savedInto(full, thing, []).as, 'full');
  });

  // Both halves of the repository, behind the same door: the mock in a pretend browser, the account over a pretend client that writes
  // down what it was asked.
  // The site makes each repository once, so PAUSE is asked each time.
  let paused = false;
  const load = (source, client) => {
    for (const key of Object.keys(require.cache)) if (key.startsWith(out)) delete require.cache[key];
    const fake = (file, exports) => {
      const at = require.resolve(path.join(out, file));
      require.cache[at] = { id: at, filename: at, loaded: true, exports };
    };
    fake('supabase/client.js', { getSupabaseBrowserClient: () => client, isSupabaseConfigured: client !== null });
    fake('history/repository.js', { HISTORY_DATA_SOURCE: source });
    // The store follows HISTORY's changes through this; its real half reads who is signed in, which this check does not need.
    fake('history/visits/client.js', { subscribeVisits: () => () => undefined });
    return { later: require(path.join(out, 'watch-later/repository.js')).laterRepository(), visits: (now) => ((paused = now), require(path.join(out, 'history/visits/repository.js')).visitsRepository(true, async () => paused)) };
  };

  await step('the mock: PAUSE stops the import and not a save by hand; ERASE YOUTUBE leaves what came from elsewhere', async () => {
    const box = new Map();
    global.window = { localStorage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, String(v)), removeItem: (k) => void box.delete(k) } };
    const { later: repo, visits } = load('mock', null);
    await assert.rejects(visits(true).addSaved([{ address: YT('aaaaaaaaaaa'), addedAt: 1 }]), 'the import is paused');
    assert.equal(await repo.save('me', kept(video())), 'saved', 'a press is not');
    const vimeo = kept(video({ id: 'vimeo:1', platform: 'vimeo', externalId: '1', url: 'https://vimeo.com/1', embedUrl: 'https://player.vimeo.com/video/1', thumbnailUrl: undefined }));
    await repo.save('me', vimeo);
    await visits(false).addSaved([{ address: YT('aaaaaaaaaaa'), addedAt: 1 }]);
    assert.equal((await repo.list('me')).length, 3);
    await visits(false).erase('youtube');
    assert.deepEqual((await repo.list('me')).map((t) => t.address), ['https://vimeo.com/1'], 'ERASE YOUTUBE takes the brought-in and the saved YouTube lines, and no other');
    await visits(false).setRule('vimeo.com', 'forget');
    assert.deepEqual(await repo.list('me'), [], 'FORGET takes the site\'s lines');
    assert.equal(await repo.save('me', vimeo), 'forgotten');
    await repo.save('me', kept(video()));
    await visits(false).erase(null);
    assert.deepEqual(await repo.list('me'), []);
    delete global.window;
  });

  await step("the account: the person's own line only, FORGET asked first, a marker and never a delete, read past a thousand rows", async () => {
    const asked = [];
    let rules = [];
    let failing = null;
    let table = [];
    const client = {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'me' } } } }) },
      from(name) {
        const ask = { name, filters: [] };
        asked.push(ask);
        const query = {
          select: (columns) => ((ask.verb ??= 'select'), (ask.columns = columns), query),
          upsert: (row, options) => ((ask.verb = 'upsert'), (ask.row = row), (ask.options = options), query),
          update: (row) => ((ask.verb = 'update'), (ask.row = row), query),
          delete: () => ((ask.verb = 'delete'), query),
          eq: (column, value) => (ask.filters.push([column, value]), query),
          is: (column, value) => (ask.filters.push([column, value]), query),
          order: () => query,
          range: (from, to) => ((ask.range = [from, to]), query),
          then: (done, fail) => Promise.resolve({ data: name === 'user_site_rules' ? rules : ask.range ? table.slice(ask.range[0], ask.range[1] + 1) : [], error: ask.verb === 'upsert' ? failing : null }).then(done, fail),
        };
        return query;
      },
    };
    const { later: repo, visits } = load('supabase', client);
    const thing = kept(video());
    assert.equal(await repo.save('me', thing), 'saved');
    const put = asked.find((ask) => ask.verb === 'upsert');
    assert.deepEqual(put.options, { onConflict: 'person,address' });
    assert.equal(put.name, 'watch_later');
    assert.deepEqual([put.row.person, put.row.address, put.row.source, put.row.kind, put.row.length_seconds, put.row.added_at], ['me', YT('dQw4w9WgXcQ'), 'youtube', 'video', 212, new Date(NOW).toISOString()]);
    assert.deepEqual([put.row.removed_at, put.row.done_at, put.row.gone_at], [null, null, null], 'a marker becomes a line again');
    const columns = read('supabase/migrations/20261217161318_history_import.sql').match(/create table if not exists public\.watch_later \(([\s\S]*?)primary key/)[1];
    for (const column of Object.keys(put.row)) assert.match(columns, new RegExp(`^\\s*${column} `, 'm'), `${column} is a column of watch_later`);
    assert.equal(asked.some((ask) => /history_settings/.test(ask.name)), false, 'PAUSE is not asked about for a press');
    asked.length = 0;
    rules = [{ site: 'youtube.com', rule: 'forget' }];
    assert.equal(await repo.save('me', thing), 'forgotten');
    assert.equal(asked.some((ask) => ask.verb === 'upsert'), false, 'nothing is written');
    rules = [];
    failing = { code: '54000', message: 'watch later is full' };
    assert.equal(await repo.save('me', thing), 'full');
    failing = { code: '42501', message: 'no' };
    await assert.rejects(repo.save('me', thing));
    failing = null;
    asked.length = 0;
    await repo.take('me', thing.address);
    await repo.name('me', thing.address, { title: 'N', maker: 'M' });
    await repo.name('me', thing.address, 'gone');
    for (const ask of asked) {
      assert.equal(ask.verb, 'update', 'never a delete');
      assert.deepEqual(ask.filters.slice(0, 2), [['person', 'me'], ['address', thing.address]]);
    }
    assert.deepEqual(Object.keys(asked[0].row), ['removed_at', 'title', 'maker', 'picture'], "the nightly job's own marker");
    assert.deepEqual(Object.keys(asked[2].row), ['gone_at']);
    table = Array.from({ length: 1500 }, (_, n) => ({ address: `https://example.com/${n}`, source: 'youtube', kind: 'video', title: '', maker: '', picture: null, length_seconds: null, added_at: new Date(NOW - n * 1000).toISOString(), gone_at: null }));
    assert.equal((await repo.list('me')).length, 1500);
    asked.length = 0;
    await visits(false).erase('youtube');
    assert.deepEqual(asked.filter((ask) => ask.name === 'watch_later').map((ask) => ask.filters), [[['person', 'me'], ['source', 'youtube']]], "ERASE YOUTUBE: YouTube's lines only");
    asked.length = 0;
    await visits(false).erase(null);
    assert.deepEqual(asked.filter((ask) => ask.name === 'watch_later').map((ask) => ask.filters), [[['person', 'me']]]);
  });

  // The names of what came from YouTube's file, asked by the real store (store.ts) of a pretend YouTube: a gone line is never asked
  // about again, so only YouTube's "no such video" may make one.
  await step('a brought-in video is GONE only on a 404; a 401, 403, 429, 5xx or no answer keeps the line, and it is asked again later', async () => {
    // One id for each answer YouTube's oEmbed may give (eleven letters, as YouTube's ids are).
    const ANSWERS = { aaaaaaaa200: 200, aaaaaaaa401: 401, aaaaaaaa403: 403, aaaaaaaa429: 429, aaaaaaaa500: 500, aaaaaaaa503: 503, aaaaaaathrw: 'no answer', aaaaaaaa404: 404 };
    const KEPT = ['aaaaaaaa401', 'aaaaaaaa403', 'aaaaaaaa429', 'aaaaaaaa500', 'aaaaaaaa503', 'aaaaaaathrw'];
    const said = (id) => String(ANSWERS[id]);
    const idOf = (address) => new URL(address).searchParams.get('v');
    const asked = [];
    const realFetch = global.fetch;
    global.fetch = async (url, init) => {
      const at = new URL(url);
      assert.equal(`${at.origin}${at.pathname}`, 'https://www.youtube.com/oembed', "only YouTube's oEmbed is asked");
      assert.equal(init.credentials, 'omit', 'and nothing of the person asking goes with it');
      const id = idOf(at.searchParams.get('url'));
      asked.push(id);
      if (ANSWERS[id] === 'no answer') throw new TypeError('fetch failed');
      if (ANSWERS[id] === 200) return new Response(JSON.stringify({ title: 'Found It', author_name: 'A Channel' }), { status: 200, headers: { 'content-type': 'application/json' } });
      return new Response('', { status: ANSWERS[id] });
    };
    const nameless = Object.keys(ANSWERS).map((id, n) => ({ address: YT(id), addedAt: n + 1 }));
    try {
      // The mock: what is kept in this browser, and what the list draws.
      const box = new Map();
      global.window = { localStorage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, String(v)), removeItem: (k) => void box.delete(k) } };
      const { later: repo, visits } = load('mock', null);
      const store = require(path.join(out, 'watch-later/store.js'));
      await visits(false).addSaved(nameless);
      store.openLater('me');
      for (let turn = 0; turn < 100 && store.laterState().status === 'reading'; turn += 1) await new Promise((done) => setImmediate(done));
      assert.equal(store.laterState().status, 'ready');
      await store.nameTheNameless('me', store.laterState().things);
      assert.deepEqual([...asked].sort(), Object.keys(ANSWERS).sort(), 'each nameless video is asked about once');
      const keptLines = new Map((await repo.list('me')).map((thing) => [idOf(thing.address), thing]));
      const drawn = new Map(store.laterState().things.map((thing) => [idOf(thing.address), thing]));
      for (const id of KEPT) {
        for (const [where, lines] of [['kept', keptLines], ['drawn', drawn]]) assert.deepEqual([lines.get(id).gone, lines.get(id).title], [false, ''], `${said(id)} (${where}): the line stays as it was, never GONE`);
        assert.equal(later.nameOf(drawn.get(id)), `YOUTUBE ${id}`, `${said(id)}: still called by its id`);
        assert.notEqual(later.itemOfThing(drawn.get(id)), null, `${said(id)}: still the MEDIA card, with YouTube's picture and PLAY`);
      }
      assert.deepEqual([keptLines.get('aaaaaaaa404').gone, drawn.get('aaaaaaaa404').gone], [true, true], '404: kept and drawn as gone');
      assert.equal(later.nameOf(drawn.get('aaaaaaaa404')), 'A VIDEO YOUTUBE NO LONGER SHOWS');
      const found = keptLines.get('aaaaaaaa200');
      assert.deepEqual([found.title, found.maker, found.gone], ['Found It', 'A Channel', false], '200: named');
      // A later visit (the page loaded again) asks again about the lines kept as they were, never about the named or the gone.
      asked.length = 0;
      const again = load('mock', null);
      await require(path.join(out, 'watch-later/store.js')).nameTheNameless('me', await again.later.list('me'));
      assert.deepEqual([...asked].sort(), [...KEPT].sort(), 'asked again on a later visit');
      delete global.window;

      // The account: the same answers write gone_at for the 404 alone.
      const writes = [];
      const client = {
        from(name) {
          const ask = { name, filters: [] };
          const query = {
            update: (row) => ((ask.row = row), writes.push(ask), query),
            eq: (column, value) => (ask.filters.push([column, value]), query),
            is: (column, value) => (ask.filters.push([column, value]), query),
            then: (done, fail) => Promise.resolve({ data: null, error: null }).then(done, fail),
          };
          return query;
        },
      };
      asked.length = 0;
      load('supabase', client);
      const account = require(path.join(out, 'watch-later/store.js'));
      await account.nameTheNameless('me', nameless.map(({ address, addedAt }) => ({ address, source: 'youtube', kind: 'video', title: '', maker: '', picture: null, seconds: null, addedAt, gone: false })));
      assert.equal(asked.length, nameless.length);
      const addressOf = (ask) => ask.filters.find(([column]) => column === 'address')[1];
      assert.ok(writes.every((ask) => ask.name === 'watch_later' && ask.filters[0][0] === 'person' && ask.filters[0][1] === 'me'), "the person's own lines only");
      assert.deepEqual(writes.filter((ask) => 'gone_at' in ask.row).map(addressOf), [YT('aaaaaaaa404')], 'gone_at is written for the 404 alone');
      assert.deepEqual(writes.filter((ask) => !('gone_at' in ask.row)).map((ask) => [addressOf(ask), ask.row.title]), [[YT('aaaaaaaa200'), 'Found It']], 'a name for the 200, and nothing else is written');
    } finally {
      global.fetch = realFetch;
      delete global.window;
    }
  });

  const DAY = 86_400_000;
  await step('DONE (2026-12-22): nine tenths or the end moves a line to DONE, kept 30 days; the first date stays; a save puts it back on the list', () => {
    assert.equal(later.isWatched(89, 100), false);
    assert.equal(later.isWatched(90, 100), true, 'nine tenths');
    assert.equal(later.isWatched(100, 100), true);
    assert.equal(later.isWatched(5, Number.NaN), false, 'a player that never says how long it is cannot say it finished');
    assert.equal(later.isWatched(5, 0), false);
    const address = YT('dQw4w9WgXcQ');
    const rows = later.savedInto([], kept(video()), []).rows;
    assert.equal(later.thingsOf(rows, NOW)[0].doneAt, null, 'a new line is still to watch');
    const done = later.doneIn(rows, address, NOW);
    const things = later.thingsOf(done, NOW);
    assert.deepEqual([later.toWatch(things).length, later.watched(things).length], [0, 1], 'moved to DONE');
    assert.equal(later.thingsOf(later.doneIn(done, address, NOW + 5), NOW)[0].doneAt, NOW, 'the first time it was watched is the date');
    assert.equal(later.thingsOf(later.notDoneIn(done, address), NOW)[0].doneAt, null, 'NOT DONE puts it back');
    assert.equal(later.thingsOf(done, NOW + 29 * DAY).length, 1, 'kept for 30 days');
    assert.equal(later.thingsOf(done, NOW + 30 * DAY + 1000).length, 0, 'and gone after');
    assert.equal(later.DONE_KEPT_DAYS, 30);
    assert.match(read('supabase/migrations/20261217161318_history_import.sql'), /done_at < now\(\) - interval '30 days'/, "the database's nightly job takes a DONE line out after the same 30 days");
    const again = later.savedInto(done, kept(video()), []);
    assert.equal(later.thingsOf(again.rows, NOW)[0].doneAt, null, 'saving it again brings it back to watch');
    assert.deepEqual(later.thingsOf(later.doneIn(later.takenFrom(rows, address), address, NOW), NOW), [], 'a line taken out is never DONE');
    const old = later.watched([{ ...kept(video()), doneAt: 5 }, { ...kept(video({ id: 'youtube:bbbbbbbbbbb', externalId: 'bbbbbbbbbbb', url: 'https://youtu.be/bbbbbbbbbbb' })), doneAt: 9 }]);
    assert.deepEqual(old.map((thing) => thing.doneAt), [9, 5], 'the one finished last is first');
  });

  await step('DONE on the mock and on the account: only the first finish writes, only to the person\'s own line, never a delete; the list reads done_at', async () => {
    const box = new Map();
    global.window = { localStorage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, String(v)), removeItem: (k) => void box.delete(k) } };
    const mock = load('mock', null).later;
    const thing = kept(video());
    await mock.save('me', thing);
    await mock.done('me', thing.address, NOW);
    assert.equal((await mock.list('me'))[0].doneAt, NOW);
    await mock.done('me', thing.address, NOW + 99);
    assert.equal((await mock.list('me'))[0].doneAt, NOW, 'the first date stays');
    await mock.notDone('me', thing.address);
    assert.equal((await mock.list('me'))[0].doneAt, null);
    delete global.window;

    const asked = [];
    let table = [];
    const client = {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'me' } } } }) },
      from(name) {
        const ask = { name, filters: [] };
        asked.push(ask);
        const query = {
          select: (columns) => ((ask.verb ??= 'select'), (ask.columns = columns), query),
          update: (row) => ((ask.verb = 'update'), (ask.row = row), query),
          eq: (column, value) => (ask.filters.push([column, value]), query),
          is: (column, value) => (ask.filters.push([column, value]), query),
          order: () => query,
          range: (from, to) => ((ask.range = [from, to]), query),
          then: (done, fail) => Promise.resolve({ data: ask.range ? table.slice(ask.range[0], ask.range[1] + 1) : [], error: null }).then(done, fail),
        };
        return query;
      },
    };
    const account = load('supabase', client).later;
    await account.done('me', thing.address, NOW);
    await account.notDone('me', thing.address);
    assert.deepEqual(asked.map((ask) => [ask.name, ask.verb, Object.keys(ask.row)]), [['watch_later', 'update', ['done_at']], ['watch_later', 'update', ['done_at']]], 'one update each, and nothing but done_at');
    assert.equal(asked[0].row.done_at, new Date(NOW).toISOString());
    assert.equal(asked[1].row.done_at, null);
    assert.deepEqual(asked[0].filters, [['person', 'me'], ['address', thing.address], ['removed_at', null], ['done_at', null]], 'only the own line, only a line on the list, only the first finish');
    assert.deepEqual(asked[1].filters, [['person', 'me'], ['address', thing.address], ['removed_at', null]]);
    const columns = read('supabase/migrations/20261217161318_history_import.sql').match(/create table if not exists public\.watch_later \(([\s\S]*?)primary key/)[1];
    assert.match(columns, /^\s*done_at timestamptz/m, 'done_at is a column of watch_later');
    assert.match(read('supabase/migrations/20261217161318_history_import.sql'), /create policy "own watch later" on public\.watch_later for all to authenticated\s+using \(person = auth\.uid\(\)\) with check \(person = auth\.uid\(\)\)/, 'the owner may update every column, done_at too: no database change is needed');
    table = [{ address: thing.address, source: 'youtube', kind: 'video', title: 'T', maker: '', picture: null, length_seconds: null, added_at: new Date(NOW).toISOString(), done_at: new Date(NOW + 1000).toISOString(), gone_at: null }];
    asked.length = 0;
    const listed = await account.list('me');
    assert.equal(listed[0].doneAt, NOW + 1000);
    assert.match(asked[0].columns, /done_at/);
  });

  await step('PLAY ALL and QUEUE ALL: the list in its order, the watched left out, what a room cannot play counted', () => {
    const play = require(path.join(out, 'watch-later/play-all.js'));
    const a = kept(video());
    const b = { ...kept(video({ id: 'youtube:bbbbbbbbbbb', externalId: 'bbbbbbbbbbb', url: 'https://youtu.be/bbbbbbbbbbb', title: 'B' })), addedAt: NOW - 10 };
    const c = { ...kept(video({ id: 'youtube:ccccccccccc', externalId: 'ccccccccccc', url: 'https://youtu.be/ccccccccccc', title: 'C' })), addedAt: NOW - 20, doneAt: NOW };
    const page = { ...a, address: 'https://example.com/article', source: 'blog', kind: 'article', addedAt: NOW - 30 };
    const gone = { ...a, address: YT('ggggggggggg'), gone: true, addedAt: NOW - 40 };
    const got = play.playables([a, b, c, page, gone], () => null);
    assert.deepEqual(got.playable.map((one) => one.title), ['A Video', 'B'].map((name) => name), 'newest first; the DONE one is not played again');
    assert.equal(got.left, 2, 'a page and a gone video are counted, not queued');
    assert.equal(play.playables([a, b], () => 'LIVE ROOM ONLY').playable.length, 0, 'a link its own room cannot play is left out');
    assert.match(play.allSaid('queued', 2, 2, null), /^2 VIDEOS ADDED TO YOUR QUEUE · 2 NOT PLAYABLE/);
    assert.equal(play.allSaid('queued', 0, 0, 'YOUR ROOM IS LIVE'), 'YOUR ROOM IS LIVE');
    const actions = read('app/lib/watch-later/play-all-actions.ts');
    assert.match(actions, /await refuseIfOwnRoomIsShared\(\);[\s\S]*addToMyQueue\(\{ title, link \}, userId, \{ ownOnly: true, checked: true \}\)/, 'QUEUE ALL: your own queue only, asked once whether your room is open to others');
    assert.match(actions, /playAll[\s\S]*await refuseIfOwnRoomIsShared\(\);[\s\S]*playInMainRoom/, 'PLAY ALL: refused while your room is open to others');
    assert.doesNotMatch(actions, /addToQueue|readRoom|ownOnly: false/, 'it never adds to a shared room by any other call');
  });

  await step('a video still live is never "nine tenths"; a PLAY ALL that was asked first queues nothing; PUT BACK after × on a DONE line is DONE again (review of 2026-12-22)', () => {
    const { watchTracker } = require(path.join(out, 'watch-later/finished.js'));
    const run = (ticks) => {
      const heard = watchTracker();
      return ticks.map(([seconds, duration]) => heard(seconds, duration)).some(Boolean);
    };
    assert.equal(run([[10, 100], [50, 100], [91, 100]]), true, 'a video watched through: nine tenths counts');
    assert.equal(run([[3000, 3000], [3001, 3001], [3002, 3002]]), false, "a live stream at its edge says its length is its place: never watched");
    assert.equal(run([[2500, 3000], [2600, 3100], [2900, 3400], [3200, 3500]]), false, 'nor does one whose length keeps growing, though it started below nine tenths');
    assert.equal(run([[95, 100], [96, 100], [100, 100]]), false, 'a video started past nine tenths is marked by its end, not at once');
    assert.equal(run([[5, Number.NaN], [90, Number.NaN]]), false, 'a player that never says its length says nothing');
    const keeper = read('app/components/WatchLaterDoneKeeper.tsx');
    assert.match(keeper, /watchTracker\(\)/, 'the keeper reads the clock through the tracker, one per play');
    assert.doesNotMatch(keeper, /isWatched\(clock/, 'and never by the bare nine-tenths rule');
    const actions = read('app/lib/watch-later/play-all-actions.ts');
    assert.match(actions, /const started = playInMainRoom\(\{ link: first\.link \}, first\.title\);\n\s*if \(started === 'none'\) return NO_ROOM_YET;[\s\S]*?if \(started === 'ask'\) return ASKED_FIRST;[\s\S]*?session\.enqueue/, "PLAY ALL stops where playing asked first, before anything is queued");
    assert.match(require(path.join(out, 'watch-later/play-all.js')).ASKED_FIRST, /NOTHING ELSE WAS QUEUED/);
    const shelf = read('app/components/WatchLaterShelf.tsx');
    assert.match(shelf, /if \(taken\.doneAt !== null && !\(await markDone\(me, taken\.address, taken\.doneAt\)\)\)/, 'PUT BACK marks a line that was DONE as DONE again, with its own date');
  });

  await step('the wiring: the key on every MEDIA card, the list on MEDIA and in its window, /privacy says what is true', () => {
    for (const file of ['app/components/media-card/card-sections.tsx', 'app/components/media-card/DenseLine.tsx', 'app/components/MediaGridCard.tsx']) assert.match(read(file), /<WatchLaterKey item=\{item\} link=\{link\} picture=\{/, file);
    const page = read('app/components/WebStream.tsx');
    assert.match(page, /data-watch-later-key/);
    assert.match(page, /home === 'later' \? \(\n\s*<WatchLaterShelf/);
    assert.match(page, /setHome\(false\);\n\s*if \(art \|\| JSON/, 'ALL leaves WATCH LATER');
    assert.match(read('app/components/MediaWindowYours.tsx'), /member && list === 'later' \? \(\n\s*<WatchLaterShelf/);
    assert.match(read('app/components/WatchLaterKey.tsx'), /user\.email !== ''/, "a room's guest has no list");
    const privacy = read('app/privacy/page.tsx');
    assert.match(privacy, /'WATCH LATER: what you save with WATCH LATER on a MEDIA card is kept on your account/);
    assert.match(privacy, /so PAUSE does not stop it; FORGET THIS SITE does/);
    assert.match(privacy, /your browser asks YouTube for its title and channel by its id/);
    assert.match(privacy, /moves to the DONE part of the list with the time it was done, and 30 days later the site takes it out/, '/privacy says the DONE time and the 30 days');
    // DONE (2026-12-22): who says a video was watched, and where the keys are.
    assert.match(read('app/layout.tsx'), /<WatchLaterDoneKeeper \/>/, 'the keeper that hears a finish is mounted for every page');
    const keeper = read('app/components/WatchLaterDoneKeeper.tsx');
    for (const heard of ['subscribeToFloatingClock', 'onFloatingEnded', 'subscribeToFinished', 'isWatched(clock.seconds, clock.duration)']) assert.ok(keeper.includes(heard), `the keeper hears ${heard}`);
    assert.match(read('app/components/WatchRoom.tsx'), /if \(entry\?\.link\) noteLinkFinished\(entry\.link\.url\);\n\s*moveOn\(false\);/, "a room's screen reaching its end says so");
    assert.match(read('app/components/WatchLaterShelf.tsx'), /<DonePart things=\{finished\}/, 'the list draws its DONE part');
    assert.match(read('app/components/WatchLaterKey.tsx'), /data-watch-later-done/, 'and the ✓ key');
    for (const file of ['app/components/media-card/card-sections.tsx', 'app/components/MediaGridCard.tsx']) assert.match(read(file), /<CardTakeOutKey item=\{item\}/, `${file} draws × and ✓ together`);
    const history = read('app/components/HistoryWindow.tsx');
    assert.equal((history.match(/<HistoryLaterKey /g) ?? []).length, 2, "HISTORY's key is on a visit line and on a play line");
    assert.match(history, /<WatchLaterKey item=\{subject\} link=\{address\} picture=\{shown\} \/>/, 'and it is the one WatchLaterKey, not a second key');
    assert.doesNotMatch(history, /saveLater|takeLater/, 'HISTORY asks the list for nothing itself');
  });

  console.log(`${steps} steps, all passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
