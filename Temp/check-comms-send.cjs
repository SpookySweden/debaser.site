/*
 * COMMS SEND (R1130-52, 2026-12-01): a message to a conversation that exists is two requests side by side.
 * VISITOR TEST item 17: a line sat on "SENDING..." about 3.5 s, the store making six requests one after
 * another (read the thread, insert, bump, read the thread, ask the server who is signed in, read the inbox).
 *   - Supabase store, on a fake client where every request takes 100 ms: the send resolves after the
 *     insert and the bump, made side by side (2 requests, ~100 ms), the row carries the id the browser
 *     made and the author given; the fresh list still reaches the listeners, after the send;
 *   - a refused insert (a duplicate id, a policy) rejects the send, so the line becomes NOT SENT;
 *   - mock store: the id given is the id stored; the same id again is refused like a primary key; no id,
 *     the store makes one;
 *   - newMessageId is a uuid (the column's type).
 * Red first: `node Temp/check-comms-send.cjs --red` compiles origin/main's Supabase store into
 * Temp/comms-send-red and must FAIL on it (6 requests in a row) - exit 0 means it failed as it should.
 *   npx tsc app/lib/comms/threads.ts app/lib/comms/supabase-comms-repository.ts app/lib/comms/mock-comms-repository.ts app/lib/supabase/client.ts --outDir Temp/comms-send-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-comms-send.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const red = process.argv.includes('--red');
const OUT = path.join(__dirname, red ? 'comms-send-red/out' : 'comms-send-out');
const DELAY = 100;
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const THREAD = `dm:${A}|${B}`;

let passed = 0;
const ok = (label) => {
  passed += 1;
  console.log(`  ok  ${label}`);
};

if (red) {
  // Today's store, compiled the same way, beside this work's.
  const src = path.join(__dirname, 'comms-send-red/src');
  fs.rmSync(path.join(__dirname, 'comms-send-red'), { recursive: true, force: true });
  // The stores and every file they import (relative imports, followed), as main has them: main gains imports over time.
  const fromMain = (file) => {
    try {
      return execSync(`git show origin/main:${file}`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 24, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return null;
    }
  };
  const todo = ['app/lib/comms/threads.ts', 'app/lib/comms/supabase-comms-repository.ts', 'app/lib/comms/mock-comms-repository.ts', 'app/lib/supabase/client.ts'];
  const done = new Set();
  while (todo.length > 0) {
    const file = todo.pop();
    if (done.has(file)) continue;
    done.add(file);
    const text = fromMain(file);
    if (text === null) throw new Error(`origin/main has no ${file}`);
    const target = path.join(src, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
    for (const [, spec] of text.matchAll(/from\s+'(\.{1,2}\/[^']+)'/g)) {
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
      const found = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((candidate) => done.has(candidate) || fromMain(candidate) !== null);
      if (found !== undefined) todo.push(found);
    }
  }
  execSync(
    `npx tsc ${['threads', 'supabase-comms-repository', 'mock-comms-repository'].map((name) => `"${path.join(src, 'app/lib/comms', `${name}.ts`)}"`).join(' ')} "${path.join(src, 'app/lib/supabase/client.ts')}" --outDir "${OUT}" --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop`,
    { cwd: ROOT, stdio: 'inherit' },
  );
}

/** A Supabase client where every request takes DELAY ms and is written down when it starts. */
function fakeClient() {
  const now = Date.now();
  const requests = [];
  const rows = {
    comms_threads: [{ id: THREAD, participant_a: A, participant_b: B, kind: 'dm', name: '', created_by: null, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' }],
    comms_messages: [],
    comms_members: [],
  };
  let refuseInsert = null;

  function chain(table, op, payload) {
    const query = { table, op, payload, filters: [], single: false };
    const settle = () => {
      requests.push({ table, op, at: Date.now() - now });
      return new Promise((resolve) => setTimeout(() => resolve(answer(query)), DELAY));
    };
    const self = {
      select: () => self,
      order: () => self,
      limit: () => self,
      eq: (column, value) => {
        query.filters.push([column, value]);
        return self;
      },
      maybeSingle: () => {
        query.single = true;
        return self;
      },
      then: (resolve, reject) => settle().then(resolve, reject),
    };
    return self;
  }

  function answer(query) {
    if (query.op === 'insert' && query.table === 'comms_messages') {
      if (refuseInsert !== null) return { data: null, error: { message: refuseInsert } };
      if (rows.comms_messages.some((row) => row.id === query.payload.id)) {
        return { data: null, error: { message: 'duplicate key value violates unique constraint "comms_messages_pkey"' } };
      }
      rows.comms_messages.push({ id: `server-${rows.comms_messages.length + 1}`, created_at: new Date().toISOString(), ...query.payload });
      return { data: null, error: null };
    }
    if (query.op !== 'select') return { data: null, error: null };
    const matched = (rows[query.table] ?? []).filter((row) => query.filters.every(([column, value]) => row[column] === value));
    const shaped = matched.map((row) => ({
      ...row,
      comms_messages: rows.comms_messages.filter((message) => message.thread_id === row.id),
      comms_reads: [],
      comms_members: [],
    }));
    return query.single ? { data: shaped[0] ?? null, error: null } : { data: shaped, error: null };
  }

  const client = {
    from: (table) => ({
      select: () => chain(table, 'select'),
      insert: (payload) => chain(table, 'insert', payload),
      upsert: (payload) => chain(table, 'upsert', payload),
      update: (payload) => chain(table, 'update', payload),
    }),
    auth: {
      getUser: () => {
        requests.push({ table: 'auth', op: 'getUser', at: Date.now() - now });
        return new Promise((resolve) => setTimeout(() => resolve({ data: { user: { id: A } } }), DELAY));
      },
      // Read from where the browser keeps it: no request.
      getSession: async () => ({ data: { session: { user: { id: A } } } }),
    },
    channel: () => {
      const opened = { on: () => opened, subscribe: () => ({ state: 'joined' }) };
      return opened;
    },
    removeChannel: async () => 'ok',
  };
  return { client, requests, rows, startedAt: now, refuse: (message) => (refuseInsert = message) };
}

function supabaseStore(db) {
  const clientPath = require.resolve(path.join(OUT, 'supabase/client.js'));
  require.cache[clientPath] = { id: clientPath, filename: clientPath, loaded: true, exports: { getSupabaseBrowserClient: () => db.client, isSupabaseConfigured: true } };
  const file = require.resolve(path.join(OUT, 'comms/supabase-comms-repository.js'));
  delete require.cache[file];
  return require(file).getSupabaseCommsRepository();
}

(async () => {
  // 1. Supabase: two requests side by side, the browser's id on the row.
  {
    const db = fakeClient();
    const store = supabaseStore(db);
    const published = [];
    const unsubscribe = store.subscribe((threads) => published.push(threads));
    // The channel's one-time probe of the tables runs first, apart from the send.
    await new Promise((resolve) => setTimeout(resolve, DELAY * 4));
    const id = '33333333-3333-4333-8333-333333333333';
    const from = db.requests.length;
    const started = Date.now() - db.startedAt;
    await store.sendMessage({ id, authorId: A, threadId: THREAD, authorName: 'A', body: 'hello' });
    const took = Date.now() - db.startedAt - started;
    // The requests the send waited for: those started at least a round trip before it resolved (the
    // list it publishes afterwards starts as it resolves, and is not one of them).
    const before = db.requests.slice(from).filter((request) => request.at - started <= took - DELAY + 15);
    console.log(`  sent in ${took} ms, waiting on ${before.length} request(s): ${before.map((request) => `${request.op} ${request.table} @${request.at - started}`).join(', ')}`);
    assert.equal(before.length, 2, `a send to an open conversation is two requests (was ${before.length})`);
    assert.ok(took < DELAY * 1.8, `made side by side: one round trip, not ${Math.round(took / DELAY)}`);
    ok('a send to an open conversation: the insert and the bump, side by side, one round trip');
    const row = db.rows.comms_messages.find((message) => message.body === 'hello');
    assert.equal(row?.id, id, 'the row carries the id the browser made');
    assert.equal(row?.author_id, A, 'and the author given (the policy checks it is the session)');
    ok("the row is stored under the browser's id, signed by the sender");
    await new Promise((resolve) => setTimeout(resolve, DELAY * 3));
    assert.ok(published.some((threads) => threads.some((thread) => thread.messages.some((message) => message.id === id))), 'the fresh list still reaches the listeners');
    ok('the fresh list reaches the listeners after the send, without the send waiting for it');

    // 2. Refused: a duplicate id, or anything else the database says no to.
    await assert.rejects(() => store.sendMessage({ id, authorId: A, threadId: THREAD, authorName: 'A', body: 'again' }), /DUPLICATE KEY/);
    ok('the same id again is refused, and the send rejects (NOT SENT)');
    db.refuse('new row violates row-level security policy for table "comms_messages"');
    await assert.rejects(() => store.sendMessage({ id: '44444444-4444-4444-8444-444444444444', authorId: B, threadId: THREAD, authorName: 'B', body: 'as B' }), /ROW-LEVEL SECURITY/);
    ok("a refused insert (writing as somebody else) rejects the send too");
    unsubscribe();
  }

  if (red) {
    console.log(`\ncheck-comms-send --red: ${passed} passed on origin/main's store (it should have failed)`);
    process.exit(3);
  }

  // 3. Mock: the id given is kept; the same id twice is refused; none given, one is made.
  {
    const mock = require(path.join(OUT, 'comms/mock-comms-repository.js')).getMockCommsRepository();
    await mock.openThread(A, B);
    const id = '55555555-5555-4555-8555-555555555555';
    await mock.sendMessage({ id, authorId: A, threadId: THREAD, authorName: 'A', body: 'one' });
    const thread = (await mock.listThreads(A)).find((item) => item.id === THREAD);
    assert.equal(thread.messages.at(-1).id, id);
    ok('mock: the id given is the id stored');
    await assert.rejects(() => mock.sendMessage({ id, authorId: A, threadId: THREAD, authorName: 'A', body: 'two' }), /DUPLICATE KEY/);
    assert.equal((await mock.listThreads(A)).find((item) => item.id === THREAD).messages.length, 1);
    ok('mock: the same id again is refused like a primary key, and nothing is added');
    await mock.sendMessage({ authorId: A, threadId: THREAD, authorName: 'A', body: 'three' });
    const last = (await mock.listThreads(A)).find((item) => item.id === THREAD).messages.at(-1);
    assert.ok(last.id.length > 0 && last.id !== id);
    ok('mock: no id given, the store makes one');
  }

  // 4. The id is a uuid, as the column is.
  {
    const { newMessageId } = require(path.join(OUT, 'comms/threads.js'));
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    assert.match(newMessageId(), uuid);
    const saved = globalThis.crypto.randomUUID;
    globalThis.crypto.randomUUID = undefined;
    try {
      assert.match(newMessageId(), uuid);
    } finally {
      globalThis.crypto.randomUUID = saved;
    }
    ok('newMessageId is a v4 uuid, with or without randomUUID');
  }

  console.log(`\ncheck-comms-send: ${passed} passed`);
})().catch((error) => {
  console.error(error);
  // --red: failing on the request count is the proof; failing on anything else is not.
  const why = String(error?.message ?? error);
  if (red && /two requests \(was [3-9]\)/.test(why)) {
    console.log('\ncheck-comms-send --red: FAILED on the request count, as it should on origin/main');
    process.exit(0);
  }
  process.exit(1);
});
