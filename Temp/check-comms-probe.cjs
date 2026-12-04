/*
 * R1130-53 point 2: a page load reads the conversations once, with no "can this database hold groups" probe beside it
 * (run from the root):
 *   npx tsc app/lib/comms/supabase-comms-repository.ts --outDir Temp/comms-probe-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-comms-probe.cjs
 *
 * The cold live board, signed in, asked comms_threads three times and comms_members twice: the conversations, plus a
 * two-read probe (comms_threads?select=kind&limit=1, comms_members?select=thread_id&limit=1) that the realtime channel
 * made to decide whether to listen to the membership table. The real Supabase comms store on a fake client:
 *   1. the group schema there: subscribe + listThreads (what CommsProvider does on load) is ONE comms_threads read, no
 *      probe read and no comms_members read; the channel still listens to comms_members; a group made afterwards asks
 *      no probe either (the read already answered);
 *   2. the group schema MISSING: the threads are still listed (readThreads' own fallback to the pair-only read), the
 *      channel does not listen to comms_members, no probe read; making a group says GROUPS_NEED_MIGRATION, writing nothing;
 *   3. a channel with no thread read to wait for probes after GROUPS_PROBE_AFTER_MS (the old behaviour, late);
 *   4. a store closed within that wait asks no late probe and opens no channel.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const OUT = path.join(__dirname, 'comms-probe-out');
const find = (tail) => {
  for (const base of [OUT, path.join(OUT, 'lib'), path.join(OUT, 'app', 'lib')]) {
    const file = path.join(base, tail);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`not compiled: ${tail} (run the header's npx tsc line)`);
};

let missing = false;
let reads = [];
let writes = [];
let listened = [];
const THREAD = { id: 'dm:a:b', participant_a: 'me', participant_b: 'you', kind: 'dm', name: '', created_by: null, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z', comms_messages: [], comms_reads: [] };
function query(table) {
  let select = '';
  let limit = null;
  const answer = () => {
    reads.push({ table, select, limit });
    if (missing && (select === 'kind' || select.includes('comms_members') || table === 'comms_members')) {
      return { data: null, error: { code: table === 'comms_members' ? '42P01' : 'PGRST200', message: 'Could not find a relationship in the schema cache' } };
    }
    if (table === 'comms_threads') return { data: limit === 1 ? [{ kind: 'dm' }] : [{ ...THREAD, ...(missing ? {} : { comms_members: [] }) }], error: null };
    return { data: [], error: null };
  };
  const builder = {
    select(columns) { select = columns; return builder; },
    order() { return builder; },
    eq() { return builder; },
    limit(n) { limit = n; return builder; },
    maybeSingle: async () => { const a = answer(); return { data: Array.isArray(a.data) ? a.data[0] ?? null : a.data, error: a.error }; },
    insert(row) { writes.push({ table, row }); return builder; },
    upsert(row) { writes.push({ table, row }); return builder; },
    then(ok, no) { return Promise.resolve(answer()).then(ok, no); },
  };
  return builder;
}
const fakeClient = {
  auth: { getSession: async () => ({ data: { session: { access_token: 't', user: { id: 'me' } } } }) },
  from: (table) => query(table),
  rpc: async () => ({ data: null, error: null }),
  channel() {
    const tables = [];
    const ch = {
      on(_kind, filter) { tables.push(filter.table); return ch; },
      subscribe(cb) { listened = tables; setTimeout(() => cb('SUBSCRIBED'), 0); return ch; },
    };
    return ch;
  },
  removeChannel: async () => undefined,
};
const realLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (/supabase\/client(\.js)?$/.test(request)) return { getSupabaseBrowserClient: () => fakeClient };
  return realLoad.call(this, request, parent, isMain);
};

/** A fresh copy of the store module: its channel and listeners are module-wide. */
function freshStore() {
  const file = find('comms/supabase-comms-repository.js');
  delete require.cache[require.resolve(file)];
  const mod = require(file);
  return { mod, store: mod.getSupabaseCommsRepository() };
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const probes = () => reads.filter((r) => r.limit === 1).length;
let passed = 0;
const ok = (what) => { passed += 1; console.log(`  ok  ${what}`); };

(async () => {
  // 1. Schema there.
  {
    missing = false; reads = []; writes = []; listened = [];
    const { store } = freshStore();
    const stop = store.subscribe(() => undefined);
    const threads = await store.listThreads('me');
    await sleep(50);
    assert.equal(threads.length, 1);
    assert.equal(probes(), 0, `no probe read at load (reads: ${JSON.stringify(reads)})`);
    assert.equal(reads.filter((r) => r.table === 'comms_threads').length, 1, 'one comms_threads read');
    assert.equal(reads.filter((r) => r.table === 'comms_members').length, 0, 'no comms_members read');
    assert.ok(listened.includes('comms_members'), 'the channel still listens to the membership table');
    reads = [];
    await store.createGroup({ name: 'G', creatorId: 'me', memberIds: ['you'] }).catch(() => undefined);
    assert.equal(probes(), 0, 'making a group afterwards asks no probe: the read answered it');
    stop();
    ok('schema there: load is one comms_threads read, no probe, the channel listens to comms_members, a group needs no probe');
  }

  // 2. Schema missing.
  {
    missing = true; reads = []; writes = []; listened = [];
    const { mod, store } = freshStore();
    const stop = store.subscribe(() => undefined);
    const threads = await store.listThreads('me');
    await sleep(50);
    assert.equal(threads.length, 1, 'the threads still list (the pair-only read)');
    assert.equal(probes(), 0, 'no probe read');
    assert.ok(!listened.includes('comms_members'), 'the channel leaves the missing table alone');
    assert.ok(listened.includes('comms_threads'), 'and listens to the rest');
    reads = []; writes = [];
    await assert.rejects(store.createGroup({ name: 'G', creatorId: 'me', memberIds: ['you'] }), (e) => e.message === mod.GROUPS_NEED_MIGRATION);
    assert.equal(writes.length, 0, 'nothing written');
    assert.equal(probes(), 0, 'and no probe: the read already knew');
    stop();
    ok('schema missing: threads listed through the fallback, channel without comms_members, a group refused with nothing written');
  }

  // 3. No read to wait for.
  {
    missing = false; reads = []; listened = [];
    const { mod, store } = freshStore();
    const stop = store.subscribe(() => undefined);
    await sleep(200);
    assert.equal(probes(), 0, 'not at once');
    await sleep(mod.GROUPS_PROBE_AFTER_MS);
    assert.equal(probes(), 2, 'the probe (its two one-row reads) runs once no read has answered');
    await sleep(50);
    assert.ok(listened.includes('comms_members'));
    stop();
    ok(`no thread read: the channel probes after ${mod.GROUPS_PROBE_AFTER_MS} ms`);
  }

  // 4. Closed before the late probe: nothing is asked for a channel that will not open (free-model review, 2026-12-04).
  {
    missing = false; reads = []; listened = [];
    const { mod, store } = freshStore();
    const stop = store.subscribe(() => undefined);
    await sleep(100);
    stop();
    await sleep(mod.GROUPS_PROBE_AFTER_MS + 200);
    assert.equal(probes(), 0, `no probe once nothing listens (reads: ${JSON.stringify(reads)})`);
    assert.equal(listened.length, 0, 'and no channel opened');
    ok('closed within the wait: no late probe and no channel');
  }

  console.log(`comms probe checks passed (${passed})`);
})().catch((failure) => {
  console.error(`FAIL ${failure.message}`);
  process.exitCode = 1;
});
