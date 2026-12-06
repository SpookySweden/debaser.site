/*
 * Check for the SHOWCASE (SPEC-profile-pages.md, push 5b; R1205-11), run from the root:
 *   npx tsc app/lib/profile/layout.ts app/lib/profile/showcase.ts app/lib/profile/showcase-route.ts app/lib/profile/showcase-guest.ts --outDir Temp/out-profile-showcase --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *   node Temp/check-profile-showcase.cjs
 *
 * What it holds (Luke, 2026-12-06: "Anything public"; "Hidden, owner sees GONE (Recommended)"; coordinator-1206's rules):
 * A. The layout keeps picks as pointers only: at most four, the four kinds, ids of the right shape (a browser-only `own:`
 *    book refused), none twice, and nothing but kind and id (a pick carrying a title or an address is stripped), in a
 *    stored layout and through the editor's own move; the fullest layout the rules allow is under the 12 KB save cap.
 * B. The look-up: a moderator's hidden post, a private-room post, a banned author's post, a deleted file, a hidden
 *    account's song and file all come back GONE; a book shows; a post made private turns GONE and back when public; a
 *    read that fails says GONE. GONE is the same shape, byte for byte, whatever the reason (condition (b)).
 * C. The route: more than four picks, and a bad id, refused (400) before anything is read; the rate limit answers 429
 *    after `LOOKUPS_PER_MINUTE` (condition (a)); every answer `no-store`.
 * D. The guest reader asks with the public key only: the viewer's token sent to the route never reaches the database,
 *    no service key, no session; only the named tables and columns; ids that aren't uuids are never sent.
 * E. No notice: the SHOWCASE's page and editor files write nothing (no notification, letter, message or store write);
 *    the only save is the layout's own.
 * Red proof: node Temp/red-profile-showcase.cjs (after the compile line).
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const OUT = process.env.PROFILE_SHOWCASE_OUT || join(__dirname, 'out-profile-showcase');
const layoutLib = require(join(OUT, 'lib/profile/layout.js'));
const showcase = require(join(OUT, 'lib/profile/showcase.js'));
const { makeShowcaseRoute, LOOKUPS_PER_MINUTE } = require(join(OUT, 'lib/profile/showcase-route.js'));
const { makeGuestReader } = require(join(OUT, 'lib/profile/showcase-guest.js'));
const { checkLayout, DEFAULT_PROFILE_LAYOUT, placeBlock, withShowcasePicks, withBoxWords, sameLayout, layoutSaveProblem, MAX_LAYOUT_BYTES } = layoutLib;
const { lookUpShowcase, readPicks, picksQuery, gone } = showcase;

const U = (n) => `0000000${n}-0000-4000-8000-000000000000`.slice(-36);
const BOOK = 'books:OL45804W';
let steps = 0;
const step = (name) => {
  steps += 1;
  console.log(`ok ${steps} ${name}`);
};

(async () => {
  // A. Pointers only.
  const placed = placeBlock(DEFAULT_PROFILE_LAYOUT, 'showcase');
  assert.ok(placed, 'a SHOWCASE can be placed');
  const block = placed.find((each) => each.kind === 'showcase');
  assert.deepEqual(block.picks, [], 'a new SHOWCASE starts with no picks');
  const withPicks = (picks) => placed.map((each) => (each.kind === 'showcase' ? { ...each, picks } : each));
  const four = [
    { kind: 'post', id: U(1) },
    { kind: 'file', id: U(2) },
    { kind: 'song', id: `${U(3)}/a song.mp3` },
    { kind: 'book', id: BOOK },
  ];
  assert.equal(checkLayout(withPicks(four)).ok, true, 'four picks of the four kinds are kept');
  assert.equal(checkLayout(withPicks([...four, { kind: 'post', id: U(9) }])).ok, false, 'a fifth pick is refused');
  assert.equal(checkLayout(withPicks([{ kind: 'profile', id: U(1) }])).ok, false, 'an unknown kind is refused');
  assert.equal(checkLayout(withPicks([{ kind: 'book', id: 'own:abc123' }])).ok, false, 'a browser-only own: book is refused');
  assert.equal(checkLayout(withPicks([{ kind: 'song', id: '../../etc' }])).ok, false, 'a song id climbing folders is refused');
  assert.equal(checkLayout(withPicks([{ kind: 'post', id: 'a b' }])).ok, false, 'an id that is not one is refused');
  assert.equal(checkLayout(withPicks([four[0], four[0]])).ok, false, 'the same pick twice is refused');
  const stuffed = checkLayout(withPicks([{ kind: 'post', id: U(1), title: 'COPIED TITLE', src: 'https://x.test/p.png' }]));
  assert.equal(stuffed.ok, true, 'a pick carrying more is still a pick');
  assert.deepEqual(stuffed.layout.find((each) => each.kind === 'showcase').picks, [{ kind: 'post', id: U(1) }], 'only kind and id are kept from a stored layout');
  const moved = withShowcasePicks(placed, block.id, [{ kind: 'file', id: U(2), title: 'COPIED', src: 'https://x.test/f.png' }]);
  assert.deepEqual(moved.find((each) => each.kind === 'showcase').picks, [{ kind: 'file', id: U(2) }], 'the editor\'s move keeps only kind and id');
  assert.equal(withShowcasePicks(placed, block.id, [...four, { kind: 'post', id: U(9) }]), placed, 'the editor\'s move refuses a fifth pick');
  assert.equal(sameLayout(placed, moved), false, 'a change of picks is a change to save');
  assert.equal(typeof readPicks('nope'), 'string', 'picks of the wrong shape are refused');
  // The fullest layout: four boxes at their caps and four longest song ids, under the save cap.
  let full = withShowcasePicks(placed, block.id, [1, 2, 3, 4].map((n) => ({ kind: 'song', id: `${U(n)}/${'x'.repeat(262)}` })));
  for (let n = 0; n < 4; n += 1) full = placeBlock(full, 'textbox') ?? full;
  for (const box of full.filter((each) => each.kind === 'textbox')) full = withBoxWords(full, box.id, { title: '\u{1F600}'.repeat(20), words: '\u{1F600}'.repeat(200) });
  assert.equal(checkLayout(full).ok, true, 'the fullest layout is valid');
  assert.ok(new TextEncoder().encode(JSON.stringify(full)).length < MAX_LAYOUT_BYTES, 'and under the 12 KB save cap');
  assert.equal(layoutSaveProblem(full), undefined, 'and may be saved');
  step('A: pointers only, at most four, the four kinds, nothing copied');

  // B. The look-up.
  const world = () => ({
    posts: [
      { id: U(1), title: 'OPEN POST', body: 'words', authorId: U(50), authorLabel: 'ENA', createdAt: '2026-12-06T10:00:00Z', hidden: false, private: false, media: null },
      { id: U(2), title: 'HIDDEN POST', body: '', authorId: U(50), authorLabel: 'ENA', createdAt: '2026-12-06T10:00:00Z', hidden: true, private: false, media: null },
      { id: U(3), title: 'PRIVATE POST', body: '', authorId: U(50), authorLabel: 'ENA', createdAt: '2026-12-06T10:00:00Z', hidden: false, private: true, media: null },
      { id: U(4), title: 'BANNED AUTHOR', body: '', authorId: U(51), authorLabel: 'BAN', createdAt: '2026-12-06T10:00:00Z', hidden: false, private: false, media: null },
    ],
    files: [{ id: U(10), title: 'TEST FILE', credit: '', kind: 'image', src: 'https://x.test/a.png', width: 10, height: 10, uploadedBy: U(52) }],
    songs: [{ id: `${U(52)}/t.mp3`, title: 'TEST SONG', credit: '', src: 'https://x.test/t.mp3', length: '1:00', owner: U(52) }],
    people: [
      { id: U(50), banned: false, hidden: false },
      { id: U(51), banned: true, hidden: false },
      { id: U(52), banned: false, hidden: true },
    ],
  });
  const readerOf = (state, calls = []) => ({
    posts: async (ids) => (calls.push(['posts', ids]), state.posts.filter((row) => ids.includes(row.id))),
    files: async (ids) => (calls.push(['files', ids]), state.files.filter((row) => ids.includes(row.id))),
    songs: async (ids) => (calls.push(['songs', ids]), state.songs.filter((row) => ids.includes(row.id))),
    people: async (ids) => (calls.push(['people', ids]), state.people.filter((row) => ids.includes(row.id))),
  });
  const ask = async (picks, state = world()) => lookUpShowcase(picks, readerOf(state));
  const [open, hidden, priv, banned] = await ask([1, 2, 3, 4].map((n) => ({ kind: 'post', id: U(n) })));
  assert.equal(open.gone, false, 'an open post shows');
  assert.equal(open.title, 'OPEN POST');
  assert.equal(hidden.gone, true, 'a moderator\'s hidden post is GONE');
  assert.equal(priv.gone, true, 'a private-room post is GONE');
  assert.equal(banned.gone, true, 'a banned author\'s post is GONE');
  const [hiddenFile, hiddenSong, deleted, book] = await ask([
    { kind: 'file', id: U(10) },
    { kind: 'song', id: `${U(52)}/t.mp3` },
    { kind: 'file', id: U(11) },
    { kind: 'book', id: BOOK },
  ]);
  assert.equal(hiddenFile.gone, true, 'a hidden account\'s file is GONE');
  assert.equal(hiddenSong.gone, true, 'a hidden account\'s song is GONE');
  assert.equal(deleted.gone, true, 'a deleted file is GONE');
  assert.equal(book.gone, false, 'a book shows');
  const unhidden = world();
  unhidden.people[2].hidden = false;
  const [shownFile] = await ask([{ kind: 'file', id: U(10) }], unhidden);
  assert.equal(shownFile.gone, false, 'the same file shows from an ordinary account');
  assert.equal(shownFile.title, 'TEST FILE');
  // Made private after picking, then public again.
  const later = world();
  later.posts[0].private = true;
  assert.equal((await ask([{ kind: 'post', id: U(1) }], later))[0].gone, true, 'a post made private after picking turns GONE');
  later.posts[0].private = false;
  assert.equal((await ask([{ kind: 'post', id: U(1) }], later))[0].gone, false, 'and shows again once public');
  // A read that fails says GONE, never more.
  const failing = { ...readerOf(world()), posts: async () => Promise.reject(new Error('down')) };
  assert.equal((await lookUpShowcase([{ kind: 'post', id: U(1) }], failing))[0].gone, true, 'a failed read says GONE');
  // Condition (b): one GONE shape whatever the reason, for one and the same pick.
  const pick = { kind: 'post', id: U(1) };
  const reasons = {
    deleted: (s) => (s.posts = s.posts.filter((row) => row.id !== U(1))),
    hidden: (s) => (s.posts[0].hidden = true),
    private: (s) => (s.posts[0].private = true),
    banned: (s) => (s.people[0].banned = true),
    'hidden account': (s) => (s.people[0].hidden = true),
  };
  const shapes = {};
  for (const [reason, change] of Object.entries(reasons)) {
    const state = world();
    change(state);
    shapes[reason] = JSON.stringify(await ask([pick], state));
  }
  const expected = JSON.stringify([gone(pick)]);
  for (const [reason, shape] of Object.entries(shapes)) assert.equal(shape, expected, `GONE for "${reason}" is the one shape`);
  assert.deepEqual(Object.keys(gone(pick)).sort(), ['gone', 'id', 'kind'], 'GONE carries kind, id and gone only');
  step('B: the look-up says GONE for every reason, in one shape');

  // C. The route.
  const spy = () => {
    const calls = [];
    return { calls, reader: readerOf(world(), calls) };
  };
  const call = (route, query, headers = {}) => route(new Request(`https://debaser.test/api/profile/showcase?${query}`, { headers: { 'cf-connecting-ip': '10.0.0.1', ...headers } }));
  {
    const { calls, reader } = spy();
    const route = makeShowcaseRoute({ reader: () => reader });
    const five = picksQuery([1, 2, 3, 4, 5].map((n) => ({ kind: 'post', id: U(n) })));
    const tooMany = await call(route, five);
    assert.equal(tooMany.status, 400, 'five picks are refused');
    assert.equal(calls.length, 0, 'before anything is read');
    const bad = await call(route, 'p=post%3Aa%20b');
    assert.equal(bad.status, 400, 'a bad id is refused');
    const unknown = await call(route, 'p=profile%3Aabc');
    assert.equal(unknown.status, 400, 'an unknown kind is refused');
    assert.equal(calls.length, 0, 'still before anything is read');
    const okay = await call(route, picksQuery([{ kind: 'post', id: U(1) }, { kind: 'post', id: U(2) }]));
    assert.equal(okay.status, 200);
    const body = await okay.json();
    assert.equal(body.answers.length, 2);
    assert.equal(body.answers[1].gone, true, 'the route answers GONE for the hidden post');
    for (const response of [tooMany, bad, okay]) assert.match(response.headers.get('cache-control') ?? '', /no-store/, 'every answer is no-store');
  }
  {
    const { reader } = spy();
    const route = makeShowcaseRoute({ reader: () => reader });
    const query = picksQuery([{ kind: 'book', id: BOOK }]);
    for (let n = 0; n < LOOKUPS_PER_MINUTE; n += 1) assert.equal((await call(route, query)).status, 200, `look-up ${n + 1} is answered`);
    const over = await call(route, query);
    assert.equal(over.status, 429, `look-up ${LOOKUPS_PER_MINUTE + 1} in a minute is refused`);
    assert.match(over.headers.get('cache-control') ?? '', /no-store/);
    assert.equal((await call(route, query, { 'cf-connecting-ip': '10.0.0.2' })).status, 200, 'another visitor is still answered');
    assert.ok(LOOKUPS_PER_MINUTE <= 60, 'the limit is a real one');
  }
  step('C: the route refuses five picks and bad ids before reading, and limits the rate');

  // D. The guest reader asks with the public key only.
  const ANON = 'anon-public-key-for-the-check';
  const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || 'service-role-key-never-sent';
  const VIEWER = 'SENTINEL-VIEWER-TOKEN';
  const asked = [];
  const standIn = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    const headers = new Headers(init.headers ?? {});
    asked.push({ url, headers, body: typeof init.body === 'string' ? init.body : '' });
    if (url.pathname.startsWith('/storage/v1/object/list/')) {
      return new Response(JSON.stringify([{ name: 't.mp3', id: 'obj-1' }]), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const table = url.pathname.split('/').pop();
    const rows = {
      forum_threads: [{ id: U(1), title: 'OPEN POST', body: 'w', author_id: U(50), author_label: 'ENA', created_at: '2026-12-06T10:00:00Z', media_src: null, media_alt: null, media_width: null, media_height: null, hidden_at: null }],
      media_items: [{ id: U(10), kind: 'image', src: 'https://x.test/a.png', title: 'F', credit: '', width: 1, height: 1, uploaded_by: U(50) }],
      music_tracks: [],
      profiles: [{ id: U(50), banned_at: null, is_hidden: false }],
    }[table] ?? [];
    return new Response(JSON.stringify(rows), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const guestRoute = makeShowcaseRoute({ reader: () => makeGuestReader({ url: 'https://db.test', key: ANON, fetch: standIn }) });
  const viaGuest = await call(
    guestRoute,
    picksQuery([{ kind: 'post', id: U(1) }, { kind: 'file', id: U(10) }, { kind: 'song', id: `${U(50)}/t.mp3` }, { kind: 'post', id: 'thread-not-a-uuid' }]),
    { authorization: `Bearer ${VIEWER}`, cookie: `sb-access-token=${VIEWER}` },
  );
  assert.equal(viaGuest.status, 200);
  const guestAnswers = (await viaGuest.json()).answers;
  assert.deepEqual(guestAnswers.map((answer) => answer.gone), [false, false, false, true], 'the guest read shows the open post, file and song; the non-uuid pick is GONE');
  assert.ok(asked.length > 0, 'the database was asked');
  for (const request of asked) {
    const all = [...request.headers.entries()].map(([name, value]) => `${name}: ${value}`).join('\n') + request.url.href + request.body;
    assert.ok(!all.includes(VIEWER), `the viewer's token never reaches the database (${request.url.pathname})`);
    assert.ok(!all.includes(SERVICE), `never the service key (${request.url.pathname})`);
    assert.equal(request.headers.get('apikey'), ANON, 'the public key is the one sent');
    const bearer = request.headers.get('authorization');
    assert.ok(bearer === null || bearer === `Bearer ${ANON}`, `no session: the only bearer is the public key (${bearer})`);
    assert.ok(!request.headers.has('cookie'), 'no cookie');
  }
  const tables = new Set(asked.filter((r) => r.url.pathname.startsWith('/rest/v1/')).map((r) => r.url.pathname.split('/').pop()));
  for (const table of tables) assert.ok(['forum_threads', 'media_items', 'music_tracks', 'profiles'].includes(table), `only the named tables are read (${table})`);
  for (const request of asked.filter((r) => r.url.pathname.startsWith('/rest/v1/'))) {
    assert.ok(request.url.searchParams.get('select'), `named columns only (${request.url.pathname})`);
    assert.notEqual(request.url.searchParams.get('select'), '*', 'never every column');
    assert.ok(!request.url.href.includes('thread-not-a-uuid'), 'an id that isn\'t a uuid is never sent');
  }
  const people = asked.find((r) => r.url.pathname.endsWith('/profiles'));
  assert.equal(people.url.searchParams.get('select'), 'id,banned_at,is_hidden', 'profiles: the ban and hidden marks only');
  step('D: the guest reader asks with the public key only, named columns, no viewer token');

  // E. No notice, no access: the SHOWCASE's files write nothing but the layout (which the existing save stores).
  const root = join(__dirname, '..');
  const files = ['app/lib/profile/showcase.ts', 'app/lib/profile/showcase-route.ts', 'app/lib/profile/showcase-guest.ts', 'app/lib/profile/showcase-mock.ts', 'app/lib/profile/use-showcase.ts', 'app/components/ProfileShowcase.tsx', 'app/components/ShowcasePickerWindow.tsx', 'app/components/ShowcaseEditorPanel.tsx'];
  for (const file of files) {
    const text = readFileSync(join(root, file), 'utf8');
    assert.ok(!/notif|letters\/|comms|\.insert\(|\.update\(|\.upsert\(|\.delete\(|\.upload\(|\.rpc\(|saveProfile|fileReport|addUse|recordItem/.test(text), `${file} writes nothing and sends no notice`);
    assert.ok(!/SERVICE_ROLE|service_role/.test(text), `${file} never names the service key`);
  }
  const route = readFileSync(join(root, 'app/api/profile/showcase/route.ts'), 'utf8');
  assert.ok(route.includes('NEXT_PUBLIC_SUPABASE_ANON_KEY') && !/SERVICE_ROLE/.test(route), 'the route hands the reader the public key only');
  step('E: no notice and no write beyond the layout');

  console.log(`check-profile-showcase: ${steps} steps passed`);
})().catch((failure) => {
  console.error(`FAIL ${failure && failure.message ? failure.message : failure}`);
  process.exit(1);
});
