/*
 * R1130-53 step 1 (VISITOR 16: the forum opens slowly for a signed-in member): the board's three reads (who is banned, the
 * threads with their replies, the private streams' records) go out together instead of one after another, and the thread read
 * names its columns instead of `select *`. Compiled fresh on every run:
 *   npx tsc app/lib/forum/supabase-repository.ts app/lib/supabase/client.ts --outDir Temp/forum-board-reads-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-forum-board-reads.cjs
 *
 * The Supabase client is faked at the module boundary (as check-perf-quiet does), so the real store code runs. Every read waits
 * a fixed time, the way a round trip does, and answers only the columns it was asked for, so a column the board needs but the
 * list leaves out shows as a missing piece of the thread. Held here:
 *   1. the board waits for one read, not three (and the three overlap);
 *   2. what it shows is the same: the banned mark, the private record, the order, and every piece of a post and its reply;
 *   3. each read keeps its own failure rule: no banned list or no private records leave the board standing, no threads fail it;
 *   4. the thread read names its columns (no `select *`);
 *   5. a database without one of those columns (Postgres 42703) is asked once more with `*` and the board still comes back; any
 *      other failure is not asked again and still stops the board.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'forum-board-reads-out');
const DELAY = 120;

/** Splits "a,b, forum_comments(c,d)" into its top-level pieces. */
function pieces(list) {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let at = 0; at < list.length; at += 1) {
    if (list[at] === '(') depth += 1;
    if (list[at] === ')') depth -= 1;
    if (list[at] === ',' && depth === 0) {
      out.push(list.slice(from, at).trim());
      from = at + 1;
    }
  }
  out.push(list.slice(from).trim());
  return out.filter(Boolean);
}

const commentRow = {
  id: 'c1',
  thread_id: 't1',
  body: 'a reply',
  author_id: 'u-banned',
  author_label: 'RAVEN',
  tags: ['reply'],
  parent_id: 'c0',
  media_src: '/m/r.png',
  media_alt: 'reply picture',
  media_width: 30,
  media_height: 40,
  track: { src: '/a/r.mp3', title: 'REPLY SONG', credit: 'X', tags: [], length: '1:00' },
  created_at: '2026-11-02T10:00:00Z',
  hidden_at: '2026-11-03T10:00:00Z',
  hidden_reason: 'spam',
  hidden_by: 'u-admin',
  privacy_at_write: 'open',
};
const threadRow = {
  id: 't1',
  title: 'A POST',
  body: 'its words',
  author_id: 'u-ok',
  author_label: 'WREN',
  anchor_kind: 'board',
  anchor_id: 'board',
  anchor_label: 'BOARD',
  tags: ['post'],
  media_src: '/m/p.png',
  media_alt: 'post picture',
  media_width: 10,
  media_height: 20,
  track: { src: '/a/p.mp3', title: 'POST SONG', credit: 'Y', tags: [], length: '2:00' },
  created_at: '2026-11-01T10:00:00Z',
  hidden_at: '2026-11-03T11:00:00Z',
  hidden_reason: 'off topic',
  hidden_by: 'u-admin',
  watch_room_id: null,
  privacy_at_write: 'open',
};

/** Only the columns a select string names (`*` is all), recursing into `forum_comments(...)`. */
function shape(list, rows) {
  const asked = pieces(list);
  return rows.map((row) => {
    const out = {};
    for (const piece of asked) {
      if (piece === '*') Object.assign(out, row);
      else if (piece.startsWith('forum_comments(')) out.forum_comments = shape(piece.slice('forum_comments('.length, -1), [commentRow]);
      else if (piece in row) out[piece] = row[piece];
    }
    return out;
  });
}

/** A fake of supabase-js: every read waits DELAY, answers what it was asked for, and is counted. */
function makeClient(fail = {}) {
  const seen = { selects: [], open: 0, most: 0 };
  const reads = (answer) => {
    seen.open += 1;
    seen.most = Math.max(seen.most, seen.open);
    return new Promise((resolve) =>
      setTimeout(() => {
        seen.open -= 1;
        resolve(answer());
      }, DELAY),
    );
  };
  const chain = (table, kind) => {
    let selected = '*';
    const proxy = new Proxy(function () {}, {
      get(_target, key) {
        if (key === 'then') {
          return (resolve, reject) =>
            reads(() => {
              if (kind === 'rpc') return fail.private ? { data: null, error: { message: 'no' } } : { data: [{ thread_id: 'p1', on_day: '2026-10-30', messages: 4 }], error: null };
              if (table === 'profiles') return fail.banned ? { data: null, error: { message: 'no' } } : { data: [{ id: 'u-banned' }], error: null };
              if (table === 'forum_threads') {
                if (fail.threads) return { data: null, error: { message: 'no' } };
                if (selected !== '*, forum_comments(*)' && fail.column) return { data: null, error: { code: '42703', message: 'column forum_threads.hidden_reason does not exist' } };
                if (selected !== '*, forum_comments(*)' && fail.other) return { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } };
                return { data: shape(selected, [threadRow]), error: null };
              }
              return { data: [], error: null };
            }).then(resolve, reject);
        }
        if (key === 'select') {
          return (list) => {
            seen.selects.push({ table, list: String(list) });
            selected = String(list);
            return proxy;
          };
        }
        if (key === 'single' || key === 'maybeSingle') {
          return () => reads(() => ({ data: shape(selected, table === 'forum_threads' ? [threadRow] : [commentRow])[0], error: null }));
        }
        return () => proxy;
      },
    });
    return proxy;
  };
  const client = {
    from: (table) => chain(table, 'from'),
    rpc: (name) => chain(name, 'rpc'),
    auth: { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: null } }) },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel: async () => undefined,
  };
  return { client, seen };
}

function load(fake) {
  const clientPath = require.resolve(path.join(OUT, 'supabase/client.js'));
  require.cache[clientPath] = { id: clientPath, filename: clientPath, loaded: true, exports: { getSupabaseBrowserClient: () => fake.client, isSupabaseConfigured: true, supabaseAuthStorageKey: () => null } };
  for (const key of Object.keys(require.cache)) if (key.startsWith(OUT) && key !== clientPath) delete require.cache[key];
  return require(path.join(OUT, 'forum/supabase-repository.js')).getSupabaseForumRepository();
}

(async () => {
  // 1 and 2. One wait, and the same board.
  {
    const fake = makeClient();
    const board = load(fake);
    const started = performance.now();
    const threads = await board.listThreads();
    const waited = performance.now() - started;
    assert.ok(waited < DELAY * 2.2, `the board waits for one read, not three (waited ${Math.round(waited)} ms for reads of ${DELAY} ms each)`);
    assert.equal(fake.seen.most, 3, `the three reads were open at once (most open at once: ${fake.seen.most})`);
    assert.deepEqual(
      threads.map((thread) => thread.id),
      ['t1', 'p1'].map((id) => threads.find((thread) => thread.id === id)?.id),
    );
    assert.equal(threads.length, 2, 'the post and the private stream record are both on the board');
    assert.equal(Date.parse(threads[0].createdAt) >= Date.parse(threads[1].createdAt), true, 'newest first');
    const post = threads.find((thread) => thread.id === 't1');
    assert.equal(post.title, 'A POST');
    assert.equal(post.author.displayName, 'WREN');
    assert.equal(post.anchor.label, 'BOARD');
    assert.deepEqual(post.tags, ['post']);
    assert.equal(post.hidden.reason, 'off topic', 'the hidden mark and its reason arrive');
    assert.equal(post.media.src, '/m/p.png');
    assert.equal(post.media.alt, 'post picture');
    assert.equal(post.media.width, 10);
    assert.equal(post.track.title, 'POST SONG');
    const reply = post.comments[0];
    assert.equal(reply.body, 'a reply');
    assert.equal(reply.parentId, 'c0');
    assert.equal(reply.author.banned, true, 'the banned mark reaches the reply it belongs to');
    assert.equal(reply.hidden.reason, 'spam');
    assert.equal(reply.media.src, '/m/r.png');
    assert.equal(reply.media.height, 40);
    assert.equal(reply.track.title, 'REPLY SONG');
    assert.equal(post.author.banned, undefined, 'and not to anybody else');
    console.log(`  ok  one wait of ${Math.round(waited)} ms for the three reads (${DELAY} ms each), and the board is the same, piece by piece`);
  }

  // 3. Each read keeps its own failure rule.
  {
    const noBanned = await load(makeClient({ banned: true })).listThreads();
    assert.equal(noBanned.length, 2, 'no banned list: the board is still read');
    assert.equal(noBanned.find((thread) => thread.id === 't1').comments[0].author.banned, undefined, 'and nobody is marked');
    const noPrivate = await load(makeClient({ private: true })).listThreads();
    assert.deepEqual(
      noPrivate.map((thread) => thread.id),
      ['t1'],
      'no private records: the posts are still read',
    );
    await assert.rejects(() => load(makeClient({ threads: true })).listThreads(), /forum thread select failed/, 'no threads: the board fails, as it did');
    console.log('  ok  a missing banned list or private records leaves the board standing; missing threads fail it');
  }

  // 4. The thread read names its columns.
  {
    const fake = makeClient();
    await load(fake).listThreads();
    const reads = fake.seen.selects.filter((one) => one.table === 'forum_threads');
    assert.equal(reads.length, 1, 'one thread read');
    assert.ok(!reads[0].list.includes('*'), `the thread read names its columns, not select * (it asked for: ${reads[0].list})`);
    console.log('  ok  the thread read names its columns');
  }

  // 5. A missing column: once more with *, then on as before. Any other failure is not asked again.
  {
    const fake = makeClient({ column: true });
    const threads = await load(fake).listThreads();
    const reads = fake.seen.selects.filter((one) => one.table === 'forum_threads');
    assert.equal(reads.length, 2, `the thread read was asked twice (asked ${reads.length} times)`);
    assert.ok(!reads[0].list.includes('*') && reads[1].list === '*, forum_comments(*)', 'first by name, then with *');
    assert.equal(threads.find((thread) => thread.id === 't1').hidden.reason, 'off topic', 'and the board is whole');

    const other = makeClient({ other: true });
    await assert.rejects(() => load(other).listThreads(), /forum thread select failed: canceling statement/, 'a different error stops the board');
    assert.equal(other.seen.selects.filter((one) => one.table === 'forum_threads').length, 1, 'and is not asked again');
    console.log('  ok  42703 is asked once more with *; another error is not');
  }

  console.log('check-forum-board-reads: all passed');
})().catch((failure) => {
  console.error(`check-forum-board-reads FAILED: ${failure.message}`);
  process.exitCode = 1;
});
