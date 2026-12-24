/*
 * ANIMATE's Supabase door on the LIVE database (push 5): the plan is I:\DEBASER\sessions\handovers\pixel-live-test-plan.md. Test account A
 * saves one tiny made-up drawing and a palette and shares it; test account B and a visitor with no sign-in try what they must not be able to
 * do; then exactly what was made is removed. LIVE ONLY WITH LUKE'S OWN YES, QUOTED BY THE COORDINATOR, and `npm run db:backup` first.
 *   node Temp/live-animate-door.cjs                 the dry run: the same script on a stand-in database, then stopped at every single call
 *                                                   to prove the clean-up. Touches nothing (compile first: the tsc line in check-animate-door.cjs).
 *   cd G:\debaser.site ; node <worktree>\Temp\live-animate-door.cjs --live --luke "<his words>"
 *   cd G:\debaser.site ; node <worktree>\Temp\live-animate-door.cjs --remove <list file>      after a crash: removes what that list names
 *
 * Every call goes through `guarded()`, which refuses, before it is sent: any address but the live database's, any table, folder or function
 * but ANIMATE's, any change or removal of something this run did not make, and more writes than LIMITS. What is about to be written goes
 * into the list first, and removal goes by that list.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const OUT = './animate-door-out/animate';
const C = require(`${OUT}/server-copy.js`);
const S = require(`${OUT}/server-sync.js`);
const P = require(`${OUT}/project.js`);
const SL = require(`${OUT}/share-link.js`);
const R = require(`${OUT}/server-repository.js`);
const D = require(`${OUT}/supabase-server-repository.js`);
const V = require(`${OUT}/supabase-share-visitor.js`);

const LIVE = 'https://api.debaser.site';
const TABLES = ['animate_projects', 'animate_versions', 'animate_palettes', 'animate_shares', 'animate_share_files'];
/** The most this run may send, from the dry run's own count. `refused`: B's two tries at rows, which must not land. */
const LIMITS = { animate_projects: 1, animate_versions: 3, animate_palettes: 1, animate_shares: 3, animate_share_files: 20, files: 12, bytes: 20_000, opens: 10 };

/* --- the list: one JSON line a thing, written before that thing is sent ------------------------------------------------------------------ */
const readList = (file) => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));

/** What one run has made, and may therefore change and remove. Read back from the list after a crash. */
function newRun(file, lines = []) {
  const run = { file, ids: new Set(), paths: new Set(), localId: null, palette: null, wrong: [], sent: {}, bytes: 0, opens: 0, calls: 0, note: null };
  run.learn = (line) => {
    if (line.t === 'start') Object.assign(run, { localId: line.localId, palette: line.palette });
    if (line.t === 'row') run.ids.add(line.id);
    if (line.t === 'file') run.paths.add(line.path);
  };
  run.note = (line) => {
    fs.appendFileSync(file, `${JSON.stringify(line)}\n`);
    run.learn(line);
  };
  lines.forEach(run.learn);
  return run;
}

/* --- the guard ----------------------------------------------------------------------------------------------------------------------------- */
/** `real`: the fetch underneath. A refused call throws and is remembered in `run.wrong`, since the door turns a throw into a plain no. */
function guarded(real, base, run) {
  const no = (why) => {
    run.wrong.push(why);
    throw new Error(`the guard refused: ${why}`);
  };
  const count = (what, by = 1) => {
    run.sent[what] = (run.sent[what] ?? 0) + by;
    if (run.sent[what] > LIMITS[what]) no(`more ${what} than the ${LIMITS[what]} planned`);
  };
  return async (input, init = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url);
    const method = (init.method ?? 'GET').toUpperCase();
    if (url.origin !== new URL(base).origin) no(`an address that is not the database's: ${url.origin}`);
    run.calls += 1;
    const at = url.pathname;
    let table = null;
    if (at.startsWith('/auth/v1/')) {
      const ok = (at === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') || (at === '/auth/v1/logout' && url.searchParams.get('scope') === 'local') || (at === '/auth/v1/user' && method === 'GET');
      if (!ok) no(`an account call: ${method} ${at}${url.search}`);
    } else if (at === '/rest/v1/rpc/animate_upload_allowed' || (at === '/storage/v1/object/list/animate' && method === 'POST')) {
      // Reads.
    } else if (at === '/rest/v1/rpc/animate_share_open') {
      run.opens += 1;
      if (run.opens > LIMITS.opens) no(`more link opens than the ${LIMITS.opens} planned`);
    } else if (at.startsWith('/rest/v1/')) {
      table = at.slice('/rest/v1/'.length);
      if (!TABLES.includes(table)) no(`a table that is not ANIMATE's: ${table}`);
      if (method === 'POST') {
        for (const row of [JSON.parse(init.body)].flat()) {
          if (table === 'animate_projects' && row.local_id !== run.localId) no('a project that is not this run\'s');
          if (table === 'animate_palettes' && row.name !== run.palette) no('a palette that is not this run\'s');
          if ((table === 'animate_versions' || table === 'animate_shares') && !run.ids.has(row.project)) no(`a row in ${table} for a project that is not this run's`);
          if (table === 'animate_share_files' && !run.ids.has(row.share)) no('a link file for a link that is not this run\'s');
          if (table === 'animate_versions') run.note({ t: 'row', table, id: row.id });
          // The project is sent again at each save, as the same row.
          if (table !== 'animate_projects' || run.sent.animate_projects === undefined) count(table);
        }
      } else if (method === 'PATCH' || method === 'DELETE') {
        const named = ['id', 'project', 'share'].map((key) => url.searchParams.get(key)).filter((value) => value !== null);
        if (named.length === 0 || !named.every((value) => value.startsWith('eq.') && run.ids.has(value.slice(3)))) no(`a ${method} in ${table} of something this run did not make: ${decodeURIComponent(url.search)}`);
      } else if (method !== 'GET') no(`${method} ${at}`);
    } else if (at === '/storage/v1/object/animate' && method === 'DELETE') {
      for (const name of JSON.parse(init.body).prefixes) if (!run.paths.has(name)) no(`removing a file this run did not make: ${name}`);
    } else if (at.startsWith('/storage/v1/object/animate/') && method === 'POST') {
      const name = decodeURIComponent(at.slice('/storage/v1/object/animate/'.length));
      if (!run.ids.has(name.split('/')[1])) no('a file for a project that is not this run\'s');
      if (!run.paths.has(name)) {
        count('files');
        run.bytes += init.body?.get?.('')?.size ?? 0;
        if (run.bytes > LIMITS.bytes) no(`more than the ${LIMITS.bytes} bytes planned`);
        run.note({ t: 'file', path: name });
      }
    } else if (!(at.startsWith('/storage/v1/object/animate/') && method === 'GET')) no(`${method} ${at}`);

    const response = await real(input, init);
    // The database picks these ids: kept the moment they are known (before that, the project's and palette's own names find them).
    if (table !== null && method === 'POST' && response.ok && ['animate_projects', 'animate_palettes', 'animate_shares'].includes(table)) {
      const made = await response.clone().json().catch(() => null);
      for (const row of [made].flat()) if (row?.id && !run.ids.has(row.id)) run.note({ t: 'row', table, id: row.id });
    }
    return response;
  };
}

/* --- what an account has ---------------------------------------------------------------------------------------------------------------------- */
async function filesUnder(client, folder) {
  const found = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.storage.from('animate').list(folder, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error !== null) throw new Error(`could not list a folder: ${error.message}`);
    for (const one of data) found.push(...(one.id === null ? await filesUnder(client, `${folder}/${one.name}`) : [`${folder}/${one.name}`]));
    if (data.length < 1000) return found;
  }
}

/** Every row (with a fingerprint of all it says) and file each account has in ANIMATE's tables and folder, as lines to compare. */
async function have(accounts) {
  const lines = [];
  for (const [who, account] of Object.entries(accounts)) {
    for (const table of TABLES) {
      const key = table === 'animate_share_files' ? 'path' : 'id';
      for (let from = 0; ; from += 1000) {
        const { data, error } = await account.client.from(table).select('*').order(key).range(from, from + 999);
        if (error !== null) throw new Error(`could not read ${table}: ${error.message}`);
        for (const row of data) lines.push(`${who} ${table} ${row.id ?? `${row.share} ${row.path}`} ${crypto.createHash('sha256').update(JSON.stringify(Object.entries(row).sort())).digest('hex').slice(0, 16)}`);
        if (data.length < 1000) break;
      }
    }
    for (const file of await filesUnder(account.client, account.id)) lines.push(`${who} file ${file}`);
  }
  return lines.sort();
}

/* --- the proof --------------------------------------------------------------------------------------------------------------------------------- */
const strokeOp = (id) => ({ kind: 'pixel', id, plane: 'line', colour: '#28c745', runs: [[0, 0, 4]] });
const png = (seed) => {
  const bytes = new Uint8Array(64);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < 64; i += 1) bytes[i] = (seed * 31 + i * 7) & 0xff;
  return new Blob([bytes]);
};

async function prove({ accounts: { A, B }, visitor, run, clock, say }) {
  const ok = (words) => {
    assert.deepEqual(run.wrong, [], 'the guard refused something');
    say(`  ok    ${words}`);
  };
  const well = (saved, what) => {
    assert.deepEqual(run.wrong, [], 'the guard refused something');
    assert.ok(saved.ok, `${what}: ${saved.why}`);
    return saved.value;
  };
  const allowed = await A.client.rpc('animate_upload_allowed');
  assert.equal(allowed.error, null, `animate_upload_allowed() answers: ${allowed.error?.message}`);
  assert.equal(allowed.data, true, 'uploads are allowed (the disk reading is fresh, the drive has room)');

  const repo = D.createSupabaseServerRepository(A.id, A.client, clock);
  let project = P.createProject(run.localId, 'CHECK ANIMATE DOOR', 8, 8, 12);
  const layer = project.nodes.find((n) => n.kind === 'layer').id;
  const one = P.addDrawing(project, layer, 0, 1);
  project = P.addOp(one.project, one.cel.drawingId, 'line', strokeOp('s1'));
  const two = P.addDrawing(project, layer, 1, 1);
  project = P.addOp(two.project, two.cel.drawingId, 'line', strokeOp('s2'));
  const planes = new Map([[`${one.cel.drawingId}.line`, png(1)], [`${two.cel.drawingId}.line`, png(2)]]);
  const readers = { plane: async (key) => planes.get(key) ?? null, asset: async () => null };
  const bytesOf = async (blob) => [...new Uint8Array(await blob.arrayBuffer())];

  const first = well(await S.saveToServer(repo, project, readers), 'the first save');
  const same = async (version) => {
    const back = well(await S.readVersionParts((p) => repo.readFile(p), version.manifestPath), 'opening it back');
    for (const [key, plane] of planes) assert.deepEqual([...back.planes.get(key)], await bytesOf(plane), 'a plane comes back byte for byte');
  };
  await same(first.version);
  ok(`saved: ${first.sent} parts, and read back byte for byte`);

  // Before anything is shared: B and a visitor.
  const part = [...run.paths].find((p) => p.includes('/files/'));
  const raw = (client) => client.storage.from('animate').download(part);
  for (const [who, client] of [['B', B.client], ['the visitor', visitor.client]]) {
    const got = await raw(client);
    assert.ok(got.error !== null && got.data === null, `${who} can't read a file that is not shared`);
  }
  const theirs = D.createSupabaseServerRepository(B.id, B.client, clock);
  assert.ok(!well(await theirs.listProjects(), "B's own list").some((p) => p.id === first.project.id), "B's list does not show it");
  for (const table of ['animate_projects', 'animate_versions']) {
    const seen = await B.client.from(table).select('id').eq(table === 'animate_projects' ? 'id' : 'project', first.project.id);
    assert.deepEqual([seen.error, seen.data], [null, []], `B sees nothing of it in ${table}`);
  }
  const id = crypto.randomUUID();
  const addTo = await B.client.from('animate_versions').insert({ id, project: first.project.id, owner: B.id, manifest_path: `${B.id}/${first.project.id}/versions/${id}.json` });
  assert.equal(addTo.error?.code, '42501', "B can't add a version to it");
  const share = await B.client.from('animate_shares').insert({ project: first.project.id, owner: B.id, version: null, token_hash: `\\x${crypto.randomBytes(32).toString('hex')}`, is_on: false });
  assert.equal(share.error?.code, '42501', "B can't make a link to it");
  const put = await B.client.storage.from('animate').upload(`${A.id}/${first.project.id}/files/${'0'.repeat(64)}`, png(5).slice(0, 64, 'image/png'));
  assert.notEqual(put.error, null, "B can't put a file in it");
  ok("account B can't see it, read it, add to it or share it; a visitor can't read it");

  planes.set(`${one.cel.drawingId}.line`, png(9));
  project = P.addOp(project, one.cel.drawingId, 'line', strokeOp('s3'));
  const second = well(await S.saveToServer(repo, project, readers), 'the second save');
  assert.equal(second.project.id, first.project.id, 'the same project');
  assert.ok(second.sent > 0 && second.skipped > 0, 'only what changed is sent');
  await same(second.version);
  assert.equal(well(await repo.listVersions(first.project.id), 'the versions').length, 2);
  ok(`changed and saved again: ${second.sent} parts sent, ${second.skipped} already there`);

  const colours = ['#ff0000', '#00ff00', '#0000ff'];
  const palette = well(await repo.addPalette({ name: run.palette, colours, source: null, position: 0, starred: false }), 'a palette');
  assert.equal(well(await repo.changePalette(palette.id, { starred: true }), 'starring it').starred, true);
  assert.deepEqual(well(await repo.listPalettes(), 'the palettes').find((p) => p.id === palette.id)?.colours, colours);
  well(await repo.deletePalette(palette.id), 'deleting it');
  assert.ok(!well(await repo.listPalettes(), 'the palettes').some((p) => p.id === palette.id));
  ok('a palette kept, starred, listed and deleted');

  const look = async (token) => {
    const open = await visitor.door.open(token);
    if (open === null || open === 'busy') return open;
    well(await S.readVersionParts((p) => visitor.door.readFile(p), open.manifest), 'the visitor reading the drawing');
    return open;
  };
  const link = well(await SL.makeShareLink(repo, first.project, first.version), 'SHARE LINK');
  assert.equal((await look(link.token))?.manifest, first.version.manifestPath, 'the visitor sees what was shared');
  assert.equal(await visitor.door.open(SL.newShareToken()), null, 'a made-up link opens nothing');
  assert.equal((await visitor.door.readFile(second.version.manifestPath)).ok, false, 'nor a version the link does not show');
  ok('SHARE LINK: the visitor opens it and reads the drawing, and nothing else');

  well(await SL.updateShareLink(repo, link.share, second.version), 'UPDATE LINK');
  assert.equal((await look(link.token))?.manifest, second.version.manifestPath);
  assert.equal((await visitor.door.readFile(first.version.manifestPath)).ok, false, 'what only the older one showed is closed');
  const next = well(await SL.makeShareLink(repo, second.project, second.version), 'NEW LINK');
  assert.equal(await visitor.door.open(link.token), null, 'the old link is off');
  assert.notEqual(await look(next.token), null, 'the new one is on');
  assert.equal(well(await repo.changeShare(next.share.id, { allowDownload: true }), 'ALLOW DOWNLOAD').allowDownload, true);
  well(await repo.changeShare(next.share.id, { isOn: false }), 'TURN OFF LINK');
  assert.equal(await visitor.door.open(next.token), null, 'a link turned off opens nothing');
  assert.equal((await visitor.door.readFile(second.version.manifestPath)).ok, false, 'and its files are closed');
  ok('UPDATE LINK, NEW LINK, ALLOW DOWNLOAD and TURN OFF LINK each do what they say');
}

/* --- the removal, by the list only ---------------------------------------------------------------------------------------------------------------- */
async function remove(accounts, run) {
  const known = async (client, table, column, value) => {
    const { data, error } = await client.from(table).select('id').eq(column, value);
    if (error !== null) throw new Error(`could not look in ${table}: ${error.message}`);
    for (const row of data) if (!run.ids.has(row.id)) run.note({ t: 'row', table, id: row.id });
    return data.map((row) => row.id);
  };
  for (const account of Object.values(accounts)) {
    const mine = [...run.paths].filter((name) => name.startsWith(`${account.id}/`));
    if (mine.length === 0) continue;
    const { error } = await account.client.storage.from('animate').remove(mine);
    if (error !== null) throw new Error(`could not remove the files: ${error.message}`);
  }
  // By this run's own names, in case the database's answer (with the id) never came back.
  const { client } = accounts.A;
  for (const [table, column, value] of [['animate_palettes', 'name', run.palette], ['animate_projects', 'local_id', run.localId]]) {
    for (const id of await known(client, table, column, value)) {
      const { error } = await client.from(table).delete().eq('id', id);
      if (error !== null) throw new Error(`could not remove from ${table}: ${error.message}`);
    }
  }
}

/** Removes what the list names, then compares with what was there before. Returns the differences (none: clean). */
async function tidy(accounts, run, before) {
  await remove(accounts, run);
  const after = await have(accounts);
  return [...before.filter((line) => !after.includes(line)).map((line) => `MISSING ${line}`), ...after.filter((line) => !before.includes(line)).map((line) => `LEFT    ${line}`)];
}

/** One whole run: look, note, prove, remove, look again. `connect(run)` signs the accounts in through this run's guard. */
async function whole(file, stamp, connect, clock, say, start = {}) {
  const run = newRun(file);
  const { accounts, visitor } = await connect(run);
  const before = await have(accounts);
  run.note({ t: 'start', localId: `check-animate-door-${stamp}`, palette: `CHECK ANIMATE DOOR ${stamp}`, before, ...start });
  let failure = null;
  try {
    await prove({ accounts, visitor, run, clock, say });
  } catch (error) {
    failure = error;
  }
  // Counted before the removal.
  const made = { rows: { ...run.sent }, bytes: run.bytes, opens: run.opens };
  let left = null;
  try {
    left = await tidy(accounts, run, before);
  } catch (error) {
    failure ??= error;
  }
  if (left !== null && left.length === 0) run.note({ t: 'clean' });
  return { run, made, left, failure, before, accounts };
}

/** After a crash, from the list alone. */
async function removeFrom(file, connect) {
  const lines = readList(file);
  const start = lines.find((line) => line.t === 'start');
  if (start === undefined) return []; // Stopped before anything was written.
  const run = newRun(file, lines);
  const { accounts } = await connect(run);
  const left = await tidy(accounts, run, start.before);
  if (left.length === 0) run.note({ t: 'clean' });
  return left;
}

module.exports = { guarded, newRun, whole, removeFrom, have, LIVE, LIMITS, parts: { C, S, P, R, D, V }, strokeOp, png };

/* --- live ------------------------------------------------------------------------------------------------------------------------------------------- */
async function liveConnect(run) {
  const { loadEnv, testAccountClient } = require('../scripts/browser.cjs');
  if (!loadEnv()) throw new Error('no .env.local here: run it from the main checkout');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (new URL(url).origin !== LIVE) throw new Error('this folder does not point at the live database');
  const fetch_ = guarded(realFetch, LIVE, run);
  // The test accounts' clients take the fetch there is when they are made.
  globalThis.fetch = fetch_;
  const accounts = { A: await testAccountClient('A'), B: await testAccountClient('B') };
  assert.deepEqual([accounts.A.displayName, accounts.B.displayName], ['TEST ACCOUNT A', 'TEST ACCOUNT B']);
  const client = V.signedOutClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, fetch_);
  return { accounts, visitor: { client, door: V.createSupabaseShareVisitor(client) } };
}
const realFetch = globalThis.fetch;
const signOut = async (accounts) => {
  // This run's own sign-ins only: other sessions' checks use the same test accounts.
  for (const account of Object.values(accounts)) await account.client.auth.signOut({ scope: 'local' }).catch(() => undefined);
};

async function main() {
  const args = process.argv.slice(2);
  const value = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  if (args.includes('--remove')) {
    let accounts = {};
    const left = await removeFrom(value('--remove'), async (run) => {
      const made = await liveConnect(run);
      accounts = made.accounts;
      return made;
    });
    await signOut(accounts);
    left.forEach((line) => console.log(`  ${line}`));
    console.log(left.length === 0 ? 'CLEAN: what that run made is gone, and everything else is as it was.' : 'NOT AS IT WAS: nothing more was removed.');
    return left.length === 0 ? 0 : 1;
  }
  if (!args.includes('--live')) return require('./animate-door-dry.cjs').dry();

  const words = value('--luke');
  if (typeof words !== 'string' || words.startsWith('--') || words.trim().length < 2) throw new Error("--live needs Luke's own yes: --luke \"<his words>\"");
  const stamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
  const file = path.join('I:\\DEBASER\\sessions\\handovers', `pixel-live-list-${stamp}.jsonl`);
  fs.writeFileSync(file, '');
  console.log(`the list: ${file}`);
  const clock = { now: () => Date.now(), rest: (ms) => new Promise((done) => setTimeout(done, ms)) };
  const started = Date.now();
  const result = await whole(file, stamp, liveConnect, clock, console.log, { luke: words });
  await signOut(result.accounts);
  console.log(`  sent: ${JSON.stringify(result.made)}, ${result.run.calls} calls, ${Math.round((Date.now() - started) / 1000)} s`);
  if (result.left === null) console.log(`  NOT REMOVED: run it again with --remove ${file}`);
  else result.left.forEach((line) => console.log(`  ${line}`));
  if (result.left?.length === 0) console.log('  ok    removed: accounts A and B have exactly what they had before');
  if (result.failure !== null) console.log(`FAILED: ${result.failure.message}`);
  const good = result.failure === null && result.left?.length === 0;
  if (good) console.log('THE DOOR WORKS ON THE LIVE DATABASE, and nothing is left behind.');
  return good ? 0 : 1;
}

if (require.main === module) {
  main().then(
    (code) => process.exit(code),
    (error) => {
      console.error(`FAILED: ${error.message}`);
      process.exit(1);
    },
  );
}
