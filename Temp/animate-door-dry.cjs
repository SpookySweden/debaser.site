/*
 * The dry run of Temp/live-animate-door.cjs: the very same script on the stand-in database (Temp/animate-stand-in.cjs). Talks to nothing.
 * 1. A whole run: it passes, its exact counts, and the database ends exactly as it began (everyone's rows and files, not only A's and B's).
 * 2. Cut off at every single call, two ways (the call never arrives; it arrives but the answer is lost), then `--remove` from the list alone:
 *    exactly as it began. And one call failing with the run going on: it clears up after itself, or the list does.
 * 3. The guard refuses everything this run has no business sending. 4. A broken rule on the database is noticed, and still cleared up.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const L = require('./live-animate-door.cjs');
const { C, S, P, D, V } = L.parts;
const URL_ = 'https://stand-in.test';
const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';
const X = 'cccccccc-0000-4000-8000-000000000003';

function account(id, fetch_) {
  const client = V.signedOutClient(URL_, 'public-key', fetch_);
  client.auth.getSession = async () => ({ data: { session: { user: { id }, access_token: `token:${id}` } }, error: null });
  return { client, id };
}
const clockOf = (db) => ({ now: () => db.now, rest: async (ms) => void (db.now += ms) });
/** Everything the database holds, whoever's it is. */
const dump = (db) => JSON.stringify([Object.entries(db.t).map(([table, rows]) => [table, rows.map((row) => JSON.stringify(row)).sort()]), [...db.files.keys()].sort()]);

async function seeded() {
  const db = require('./animate-stand-in.cjs')(C.SERVER_TYPES);
  // Drawings that were there before, account A's and B's own and somebody else's: none of them may change.
  for (const id of [A, B, X]) {
    const me = account(id, db.fetch);
    const repo = D.createSupabaseServerRepository(id, me.client, clockOf(db));
    let project = P.createProject(`before-${id}`, 'SOMEBODY ELSE', 8, 8, 12);
    const drawn = P.addDrawing(project, project.nodes.find((n) => n.kind === 'layer').id, 0, 1);
    project = P.addOp(drawn.project, drawn.cel.drawingId, 'line', L.strokeOp('s'));
    const saved = await S.saveToServer(repo, project, { plane: async () => L.png(id.charCodeAt(0)), asset: async () => null });
    assert.ok(saved.ok);
    assert.ok((await repo.addPalette({ name: 'OLD', colours: ['#123456'], source: null, position: 0, starred: true })).ok);
    const manifest = await S.readServerManifest((p) => repo.readFile(p), saved.value.version.manifestPath);
    assert.ok((await repo.makeShare(saved.value.project.id, saved.value.version.id, crypto.randomBytes(32).toString('hex'), S.versionPaths(saved.value.version.manifestPath, manifest))).ok);
  }
  db.calls.length = 0;
  return db;
}

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'animate-dry-'));
let files = 0;
const newFile = () => {
  const file = path.join(folder, `list-${(files += 1)}.jsonl`);
  fs.writeFileSync(file, '');
  return file;
};
const connecting = (db, under = db.fetch) => async (run) => {
  const fetch_ = L.guarded(under, URL_, run);
  const client = V.signedOutClient(URL_, 'public-key', fetch_);
  return { accounts: { A: account(A, fetch_), B: account(B, fetch_) }, visitor: { client, door: V.createSupabaseShareVisitor(client) } };
};
const quiet = () => undefined;

/** One run with its nth call spoilt: 'unsent' and 'unheard' cut the script off there for good, 'once' spoils only that call. */
async function spoilt(nth, how) {
  const db = await seeded();
  const before = dump(db);
  const file = newFile();
  let count = 0;
  const under = async (input, init) => {
    count += 1;
    const cut = how === 'once' ? count === nth : count >= nth;
    if (!cut) return db.fetch(input, init);
    // The answer lost: this one call still lands.
    if (how === 'unheard' && count === nth) await db.fetch(input, init);
    throw new Error('the connection is gone');
  };
  let result = null;
  try {
    result = await L.whole(file, 'dry', connecting(db, under), clockOf(db), quiet);
  } catch {
    // Cut off before anything was written.
  }
  const alone = how === 'once' && result !== null && result.left !== null && result.left.length === 0;
  if (!alone) assert.deepEqual(await L.removeFrom(file, connecting(db)), [], `${how} at call ${nth}: what is left behind`);
  assert.equal(dump(db), before, `${how} at call ${nth}: exactly as it was before`);
  return { alone, cut: count >= nth, failed: result === null || result.failure !== null };
}

async function dry() {
  /* 1. whole */
  const db = await seeded();
  const before = dump(db);
  let most = 0;
  const watch = async (input, init) => {
    const answer = await db.fetch(input, init);
    most = Math.max(most, [...db.files.keys()].length);
    return answer;
  };
  const file = newFile();
  const had = db.files.size;
  const result = await L.whole(file, 'dry', connecting(db, watch), clockOf(db), console.log);
  if (result.failure !== null) throw result.failure;
  assert.deepEqual(result.left, []);
  assert.equal(dump(db), before, 'the database ends exactly as it began');
  const listed = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  console.log(`  ok    and it ends exactly as it began: ${result.run.calls} calls; sent, B's two refused tries included: ${JSON.stringify(result.made)}`);
  console.log(`        rows that landed: ${JSON.stringify(rowsLanded(db))}; files that landed: ${most - had}; on the list: ${listed.filter((l) => l.t === 'row').length} ids, ${listed.filter((l) => l.t === 'file').length} paths`);
  const calls = result.run.calls;

  /* 2. cut off everywhere */
  for (const how of ['unsent', 'unheard', 'once']) {
    const all = Array.from({ length: calls }, (_, i) => i + 1);
    let alone = 0;
    let passed = 0;
    for (let i = 0; i < all.length; i += 8) {
      for (const one of await Promise.all(all.slice(i, i + 8).map((nth) => spoilt(nth, how)))) {
        assert.ok(one.cut, 'every call was reached');
        alone += one.alone ? 1 : 0;
        passed += one.failed ? 0 : 1;
      }
    }
    if (how !== 'once') assert.equal(passed, 0, 'a run cut off never says it passed');
    const words = { unsent: 'cut off before call', unheard: 'cut off after call', once: 'one call lost, call' }[how];
    console.log(`  ok    ${words} 1 to ${calls}, each in turn: cleared up every time${how === 'once' ? ` (${alone} by itself, the rest from the list)` : ', from the list alone'}`);
  }

  await guardRefuses();
  await noticed();
  fs.rmSync(folder, { recursive: true, force: true });
  console.log('THE DRY RUN PASSED. Nothing was sent anywhere.');
  return 0;
}

/** What the stand-in really took in from the run: the calls it answered, less what it refused. */
function rowsLanded(db) {
  const tally = {};
  for (const call of db.calls) {
    if (call.method !== 'POST' || !call.path.startsWith('/rest/v1/animate_')) continue;
    const table = call.path.slice('/rest/v1/'.length);
    for (const row of [call.body].flat()) {
      if (call.uid !== A) continue;
      (tally[table] ??= new Set()).add(table === 'animate_projects' ? row.local_id : table === 'animate_share_files' ? `${row.share} ${row.path}` : crypto.randomUUID());
    }
  }
  return Object.fromEntries(Object.entries(tally).map(([table, set]) => [table, set.size]));
}

/* 3. the guard */
async function guardRefuses() {
  const run = L.newRun(newFile());
  run.note({ t: 'start', localId: 'mine', palette: 'MINE' });
  run.note({ t: 'row', id: 'p1' });
  run.note({ t: 'file', path: `${A}/p1/files/one` });
  let sent = 0;
  const go = L.guarded(async () => ((sent += 1), new Response('{}', { status: 200 })), URL_, run);
  const form = (size = 10) => {
    const body = new FormData();
    body.append('', new Blob([new Uint8Array(size)]));
    return body;
  };
  const post = (body) => ({ method: 'POST', body: JSON.stringify(body) });
  const bad = [
    ['another address', 'https://elsewhere.test/rest/v1/animate_projects', {}],
    ['another table, even to read', '/rest/v1/profiles?select=*', {}],
    ['another table to change', '/rest/v1/profiles?id=eq.p1', { method: 'PATCH', body: '{}' }],
    ['another function', '/rest/v1/rpc/anything', post({})],
    ['signing up', '/auth/v1/signup', post({})],
    ['changing the account', '/auth/v1/user', { method: 'PUT', body: '{}' }],
    ['signing out everywhere', '/auth/v1/logout?scope=global', { method: 'POST' }],
    ['an old project sent again', '/rest/v1/animate_projects', post({ local_id: 'before' })],
    ['an old palette\'s name', '/rest/v1/animate_palettes', post({ name: 'OLD' })],
    ['a version of an old project', '/rest/v1/animate_versions', post({ id: 'v', project: 'old' })],
    ['a link to an old project', '/rest/v1/animate_shares', post({ project: 'old' })],
    ['a file in an old link', '/rest/v1/animate_share_files', post([{ share: 'p1', path: 'x' }, { share: 'old', path: 'y' }])],
    ['removing an old project', '/rest/v1/animate_projects?id=eq.old', { method: 'DELETE' }],
    ['removing with no name', '/rest/v1/animate_projects', { method: 'DELETE' }],
    ['removing all of an account\'s', `/rest/v1/animate_projects?owner=eq.${A}`, { method: 'DELETE' }],
    ['removing every other one', '/rest/v1/animate_projects?id=neq.p1', { method: 'DELETE' }],
    ['removing one of its own and one that is not', '/rest/v1/animate_versions?id=eq.p1&project=eq.old', { method: 'DELETE' }],
    ['changing an old project', '/rest/v1/animate_projects?id=eq.old', { method: 'PATCH', body: '{}' }],
    ['replacing rows', '/rest/v1/animate_projects?id=eq.p1', { method: 'PUT', body: '{}' }],
    ['removing an old file', '/storage/v1/object/animate', { method: 'DELETE', body: JSON.stringify({ prefixes: [`${A}/p1/files/one`, `${A}/old/files/one`] }) }],
    ['a file in an old project', `/storage/v1/object/animate/${A}/old/files/two`, { method: 'POST', body: form() }],
    ['replacing a file', `/storage/v1/object/animate/${A}/p1/files/one`, { method: 'PUT', body: form() }],
    ['another folder', '/storage/v1/object/avatars/a/b', { method: 'GET' }],
    ['emptying the folder', '/storage/v1/bucket/animate/empty', { method: 'POST' }],
    ['a file too big', `/storage/v1/object/animate/${A}/p1/files/three`, { method: 'POST', body: form(L.LIMITS.bytes + 1) }],
  ];
  for (const [what, where, init] of bad) {
    await assert.rejects(go(where.startsWith('http') ? where : URL_ + where, init), /the guard refused/, what);
  }
  for (let i = 0; i < L.LIMITS.opens; i += 1) await go(`${URL_}/rest/v1/rpc/animate_share_open`, post({}));
  await assert.rejects(go(`${URL_}/rest/v1/rpc/animate_share_open`, post({})), /more link opens/);
  const body = post(Array.from({ length: L.LIMITS.animate_share_files + 1 }, () => ({ share: 'p1', path: 'x' })));
  await assert.rejects(go(`${URL_}/rest/v1/animate_share_files`, body), /more animate_share_files/);
  assert.equal(sent, L.LIMITS.opens, 'nothing refused was sent');
  assert.equal(run.wrong.length, bad.length + 2);
  // And what it does let through.
  for (const [where, init] of [['/rest/v1/animate_projects?id=eq.p1', { method: 'DELETE' }], ['/storage/v1/object/animate', { method: 'DELETE', body: JSON.stringify({ prefixes: [`${A}/p1/files/one`] }) }]]) await go(URL_ + where, init);
  console.log(`  ok    the guard refuses ${bad.length + 2} things this run has no business sending, before they are sent`);
}

/* 4. broken rules */
async function noticed() {
  const broken = {
    "B can read A's files": (db, call) => {
      if (call.uid === B && call.method === 'GET' && call.path.startsWith(`/storage/v1/object/animate/${A}`)) return new Response('x', { status: 200 });
    },
    'a visitor can read a file nobody shared': (db, call) => {
      const name = decodeURIComponent(call.path.replace('/storage/v1/object/animate/', ''));
      if (call.uid === null && call.method === 'GET' && db.files.has(name)) return new Response(db.files.get(name).bytes, { status: 200 });
    },
    "B sees A's project": (db, call, json) => {
      if (call.uid === B && call.method === 'GET' && call.path === '/rest/v1/animate_projects' && call.query.includes('id=eq.')) return json(200, db.t.animate_projects.filter((p) => p.owner === A));
    },
    "B can add a version to A's project": (db, call, json) => {
      if (call.uid !== B || call.method !== 'POST' || call.path !== '/rest/v1/animate_versions') return undefined;
      db.t.animate_versions.push({ ...call.body, created_at: 'x' });
      return json(201, undefined);
    },
    "B can make a link to A's project": (db, call, json) => {
      if (call.uid !== B || call.method !== 'POST' || call.path !== '/rest/v1/animate_shares') return undefined;
      db.t.animate_shares.push({ ...call.body, id: crypto.randomUUID() });
      return json(201, undefined);
    },
    "B can put a file in A's folder": (db, call, json) => {
      if (call.uid !== B || call.method !== 'POST' || !call.path.startsWith('/storage/v1/object/animate/')) return undefined;
      db.files.set(decodeURIComponent(call.path.replace('/storage/v1/object/animate/', '')), { bytes: new Uint8Array(1), type: 'image/png', at: 0 });
      return json(200, { Key: 'x' });
    },
    'uploads are off': (db, call, json) => (call.path.endsWith('/animate_upload_allowed') ? json(200, false) : undefined),
    'a link turned off still opens': (db, call, json) => {
      if (!call.path.endsWith('/animate_share_open')) return undefined;
      const hash = `\\x${crypto.createHash('sha256').update(call.body.token).digest('hex')}`;
      const share = db.t.animate_shares.find((s) => s.token_hash === hash);
      if (share === undefined || share.is_on) return undefined;
      const version = db.t.animate_versions.find((v) => v.id === share.version);
      return json(200, { name: 'x', width: 8, height: 8, fps: 12, frames: 1, pixel: false, manifest: version.manifest_path, allow_download: false });
    },
    'a file comes back changed': (db, call) => {
      if (call.uid !== A || call.method !== 'GET' || !call.path.includes('/files/')) return undefined;
      const bytes = new Uint8Array(db.files.get(decodeURIComponent(call.path.replace('/storage/v1/object/animate/', ''))).bytes);
      bytes[bytes.length - 1] ^= 1;
      return new Response(bytes, { status: 200 });
    },
  };
  for (const [what, intercept] of Object.entries(broken)) {
    const db = await seeded();
    const before = dump(db);
    db.intercept = (call, json) => intercept(db, call, json);
    const result = await L.whole(newFile(), 'dry', connecting(db), clockOf(db), quiet);
    assert.notEqual(result.failure, null, `noticed: ${what}`);
    assert.deepEqual(result.left, [], `and cleared up: ${what}`);
    assert.equal(dump(db), before, `and as it was: ${what}`);
  }
  // Somebody else using the account meanwhile: said, and left alone.
  const db = await seeded();
  let added = false;
  db.intercept = (call) => {
    if (!added && call.method === 'POST' && call.path === '/rest/v1/animate_palettes') {
      added = true;
      db.t.animate_palettes.push({ ...db.t.animate_palettes.find((p) => p.owner === A), id: crypto.randomUUID(), name: 'MADE MEANWHILE' });
    }
    return undefined;
  };
  const result = await L.whole(newFile(), 'dry', connecting(db), clockOf(db), quiet);
  assert.equal(result.left.length, 1);
  assert.match(result.left[0], /^LEFT {4}A animate_palettes /);
  assert.ok(db.t.animate_palettes.some((p) => p.name === 'MADE MEANWHILE'));
  console.log(`  ok    ${Object.keys(broken).length} broken rules are each noticed and still cleared up; what another session adds meanwhile is named and left alone`);
}

module.exports = { dry };
