/*
 * ANIMATE's Supabase door, push 5 (SPEC-pixel-mode.md "The server plan"): the real supabase-js client against a stand-in database that
 * answers on the wire as the migration 20261206185736_animate_server.sql's tables, rules and folder would (owner only, guests out, one link
 * on per drawing, 300 files a minute, 1000 rows a read). Nothing leaves this machine: the stand-in is the client's own `fetch`.
 * It proves what the door asks for and what it does with each answer; that the real rules say the same is Temp/live-animate-upload.cjs.
 *   npx tsc app/lib/animate/server-sync.ts app/lib/animate/project.ts app/lib/animate/share-link.ts app/lib/animate/share-player.ts app/lib/animate/animate-source.ts --rootDir app/lib --outDir Temp/animate-door-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const OUT = './animate-door-out/animate';
// The switch as each part needs it, whatever this machine sets.
delete process.env.NEXT_PUBLIC_ANIMATE_DATA_SOURCE;
const C = require(`${OUT}/server-copy.js`);
const S = require(`${OUT}/server-sync.js`);
const P = require(`${OUT}/project.js`);
const SL = require(`${OUT}/share-link.js`);
const R = require(`${OUT}/server-repository.js`);
const D = require(`${OUT}/supabase-server-repository.js`);
const V = require(`${OUT}/supabase-share-visitor.js`);

const URL_ = 'https://stand-in.test';
const KEY = 'public-key';
const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';

/* --- the stand-in database --------------------------------------------------------------------------------------------------------- */
function standIn() {
  const t = { animate_projects: [], animate_versions: [], animate_palettes: [], animate_shares: [], animate_share_files: [] };
  const files = new Map();
  const db = {
    t,
    files,
    calls: [],
    now: Date.parse('2026-12-11T00:00:00Z'),
    uploadsAllowed: true,
    /** Return a Response (or throw) to answer a call itself; undefined to let the database answer. */
    intercept: null,
  };
  const json = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const rls = () => json(403, { code: '42501', message: 'new row violates row-level security policy' });
  const stamp = () => new Date((db.now += 1)).toISOString().replace('Z', '+00:00');
  const unique = () => json(409, { code: '23505', message: 'duplicate key value violates unique constraint' });
  const uidOf = (headers) => {
    const token = (headers.get('authorization') ?? '').replace('Bearer ', '');
    return token.startsWith('token:') ? token.slice(6) : null;
  };
  const FILE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/(files\/[0-9a-f]{64}|versions\/[0-9a-f-]{36}\.json)$/;

  const defaults = {
    animate_projects: () => ({ id: crypto.randomUUID(), frames: 0, fps: 12, pixel: false, created_at: stamp(), updated_at: stamp(), head_version: null, total_bytes: 0, thumb_path: null, binned_at: null }),
    animate_versions: () => ({ id: crypto.randomUUID(), created_at: stamp(), kept: false, bytes: 0, files: 0 }),
    animate_palettes: () => ({ id: crypto.randomUUID(), source: null, position: 0, starred: false, created_at: stamp(), updated_at: stamp() }),
    animate_shares: () => ({ id: crypto.randomUUID(), version: null, is_on: true, allow_download: false, created_at: stamp(), updated_at: stamp(), opens: 0 }),
    animate_share_files: () => ({}),
  };
  const ownProject = (uid, id) => t.animate_projects.some((p) => p.id === id && p.owner === uid);
  const ownVersion = (uid, id, project) => t.animate_versions.some((v) => v.id === id && v.project === project && v.owner === uid);
  /** The table's rules on a row as it would stand: a Response to refuse it, or null. */
  function refuse(table, row, uid) {
    if (row.owner !== uid) return rls();
    if (table === 'animate_projects' && row.head_version !== null && !ownVersion(uid, row.head_version, row.id)) return rls();
    if (table === 'animate_versions') {
      if (!ownProject(uid, row.project)) return rls();
      if (row.manifest_path !== `${row.owner}/${row.project}/versions/${row.id}.json`) return json(400, { code: '23514', message: 'check' });
    }
    if (table === 'animate_palettes' && (row.name.length < 1 || row.colours.length < 1)) return json(400, { code: '23514', message: 'check' });
    if (table === 'animate_shares') {
      if (!ownProject(uid, row.project) || (row.version !== null && !ownVersion(uid, row.version, row.project))) return rls();
      if (!/^\\x[0-9a-f]{64}$/.test(row.token_hash)) return json(400, { code: '22P02', message: 'bytea' });
      if (t.animate_shares.some((s) => s.id !== row.id && (s.token_hash === row.token_hash || (s.is_on && row.is_on && s.project === row.project)))) return unique();
    }
    if (table === 'animate_share_files') {
      const share = t.animate_shares.find((s) => s.id === row.share && s.owner === uid);
      if (!share || !FILE.test(row.path) || !row.path.startsWith(`${uid}/${share.project}/`)) return rls();
    }
    return null;
  }

  function rest(table, url, method, headers, body, uid) {
    if (uid === null || !t[table]) return json(401, { code: '42501', message: 'permission denied' });
    const matches = (row) => {
      for (const [key, value] of url.searchParams) {
        if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(key)) continue;
        if (value.startsWith('eq.')) {
          if (String(row[key]) !== value.slice(3)) return false;
        } else if (value.startsWith('in.(')) {
          const list = value.slice(4, -1).split(',').map((v) => v.replace(/^"|"$/g, ''));
          if (!list.includes(String(row[key]))) return false;
        } else throw new Error(`the stand-in does not know ${key}=${value}`);
      }
      return true;
    };
    const seen = t[table].filter((row) => row.owner === uid && matches(row));
    const answer = (rows) => {
      const columns = (url.searchParams.get('select') ?? '*').split(',');
      const shown = rows.map((row) => (columns[0] === '*' ? row : Object.fromEntries(columns.map((c) => [c, row[c]]))));
      if ((headers.get('accept') ?? '').includes('vnd.pgrst.object')) {
        return shown.length === 1 ? json(200, shown[0]) : json(406, { code: 'PGRST116', details: `The result contains ${shown.length} rows`, message: 'JSON object requested, multiple (or no) rows returned' });
      }
      return json(200, shown);
    };
    if (method === 'GET') {
      const order = (url.searchParams.get('order') ?? '').split(',').filter(Boolean).map((o) => o.split('.'));
      const rows = [...seen].sort((x, y) => {
        for (const [key, way] of order) {
          const a = x[key];
          const b = y[key];
          if (a === b) continue;
          return (a < b ? -1 : 1) * (way === 'desc' ? -1 : 1);
        }
        return 0;
      });
      const offset = Number(url.searchParams.get('offset') ?? 0);
      // Never more than 1000 rows, whatever is asked: as the live database.
      return answer(rows.slice(offset, offset + Math.min(1000, Number(url.searchParams.get('limit') ?? 1000))));
    }
    if (method === 'POST') {
      const conflict = url.searchParams.get('on_conflict')?.split(',') ?? null;
      const prefer = headers.get('prefer') ?? '';
      const done = [];
      for (const given of Array.isArray(body) ? body : [body]) {
        const row = { ...defaults[table](), owner: uid, ...given };
        const twin = conflict === null ? undefined : t[table].find((have) => conflict.every((key) => have[key] === row[key]));
        if (twin !== undefined && prefer.includes('ignore-duplicates')) continue;
        const next = twin === undefined ? row : { ...twin, ...given };
        const no = refuse(table, next, uid);
        if (no !== null) return no;
        if (twin === undefined) t[table].push(next);
        else Object.assign(twin, next);
        done.push(twin ?? next);
      }
      return answer(done);
    }
    if (method === 'PATCH') {
      for (const row of seen) {
        const next = { ...row, ...body };
        const no = refuse(table, next, uid);
        if (no !== null) return no;
        Object.assign(row, body);
      }
      return answer(seen);
    }
    if (method === 'DELETE') {
      t[table] = t[table].filter((row) => !seen.includes(row));
      for (const row of seen) {
        if (table === 'animate_versions') {
          for (const p of t.animate_projects) if (p.head_version === row.id) p.head_version = null;
          for (const s of t.animate_shares) if (s.version === row.id) s.version = null;
        }
        if (table === 'animate_shares') t.animate_share_files = t.animate_share_files.filter((f) => f.share !== row.id);
        if (table === 'animate_projects') {
          t.animate_versions = t.animate_versions.filter((v) => v.project !== row.id);
          t.animate_shares = t.animate_shares.filter((s) => s.project !== row.id);
        }
      }
      return answer(seen);
    }
    throw new Error(`the stand-in does not know ${method}`);
  }

  const shared = (path) => t.animate_share_files.some((f) => f.path === path && t.animate_shares.some((s) => s.id === f.share && s.is_on && s.version !== null));

  async function storage(path, method, headers, body, uid) {
    const wrong = (status, error, message) => json(400, { statusCode: String(status), error, message });
    if (method === 'POST' && path === 'object/list/animate') {
      const prefix = `${body.prefix}/`;
      const names = uid !== null && body.prefix.split('/')[0] === uid ? [...files.keys()].filter((f) => f.startsWith(prefix)).map((f) => f.slice(prefix.length)).sort() : [];
      return json(200, names.slice(body.offset, body.offset + body.limit).map((name) => ({ name, id: name })));
    }
    if (method === 'DELETE' && path === 'object/animate') {
      const took = body.prefixes.filter((f) => f.split('/')[0] === uid && files.delete(f));
      return json(200, took.map((name) => ({ name })));
    }
    const name = decodeURIComponent(path.replace(/^object\/animate\//, ''));
    if (method === 'POST') {
      const blob = body.get('');
      const ok = uid !== null && name.split('/')[0] === uid && FILE.test(name) && ownProject(uid, name.split('/')[1]);
      const lately = [...files.values()].filter((f) => f.at > db.now - 60_000);
      if (!C.SERVER_TYPES.includes(blob.type)) return wrong(415, 'invalid_mime_type', `mime type ${blob.type} is not supported`);
      if (!ok || !db.uploadsAllowed || lately.length >= 300) return wrong(403, 'Unauthorized', 'new row violates row-level security policy');
      if (files.has(name)) return wrong(409, 'Duplicate', 'The resource already exists');
      files.set(name, { bytes: new Uint8Array(await blob.arrayBuffer()), type: blob.type, at: db.now });
      return json(200, { Id: name, Key: `animate/${name}` });
    }
    if (method === 'GET') {
      const file = files.get(name);
      if (file === undefined || !(name.split('/')[0] === uid || shared(name))) return wrong(404, 'not_found', 'Object not found');
      return new Response(file.bytes, { status: 200, headers: { 'content-type': file.type } });
    }
    throw new Error(`the stand-in does not know storage ${method} ${path}`);
  }

  function rpc(name, args, uid) {
    if (name === 'animate_upload_allowed') return uid === null ? json(401, { code: '42501', message: 'permission denied' }) : json(200, db.uploadsAllowed);
    if (name === 'animate_share_open') {
      const hash = `\\x${crypto.createHash('sha256').update(args.token).digest('hex')}`;
      const share = t.animate_shares.find((s) => s.token_hash === hash && s.is_on && s.version !== null);
      if (share === undefined) return json(200, null);
      if (db.busy) return json(200, { busy: true });
      const p = t.animate_projects.find((one) => one.id === share.project);
      const v = t.animate_versions.find((one) => one.id === share.version);
      share.opens += 1;
      return json(200, { name: p.name, width: p.width, height: p.height, fps: p.fps, frames: p.frames, pixel: p.pixel, manifest: v.manifest_path, allow_download: share.allow_download });
    }
    throw new Error(`the stand-in does not know ${name}`);
  }

  db.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    const headers = new Headers(init.headers);
    const method = init.method ?? 'GET';
    const uid = uidOf(headers);
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    const call = { method, path: url.pathname, query: decodeURIComponent(url.search), uid, auth: headers.get('authorization'), body, cache: init.cache };
    db.calls.push(call);
    const own = db.intercept === null ? undefined : await db.intercept(call, json);
    if (own !== undefined) return own;
    if (url.pathname.startsWith('/rest/v1/rpc/')) return rpc(url.pathname.slice(13), body, uid);
    if (url.pathname.startsWith('/rest/v1/')) return rest(url.pathname.slice(9), url, method, headers, body, uid);
    if (url.pathname.startsWith('/storage/v1/')) return storage(url.pathname.slice(12), method, headers, body, uid);
    throw new Error(`the stand-in does not know ${url.pathname}`);
  };
  return db;
}

/** This browser, signed in as `user` (change `.user` to switch accounts in another tab). */
function browser(db, id, extra = {}) {
  const client = V.signedOutClient(URL_, KEY, db.fetch);
  const me = { client, user: { id, ...extra } };
  client.auth.getSession = async () => ({ data: { session: me.user === null ? null : { user: me.user, access_token: `token:${me.user.id}` } }, error: null });
  return me;
}
const door = (db, me, owner = me.user.id) =>
  D.createSupabaseServerRepository(owner, me.client, {
    now: () => db.now,
    rest: async (ms) => {
      db.rested = (db.rested ?? 0) + ms;
      db.now += ms;
    },
  });

/* --- a project to keep --------------------------------------------------------------------------------------------------------------- */
const png = (seed, size = 64) => {
  const bytes = new Uint8Array(size);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < size; i += 1) bytes[i] = (seed * 31 + i * 7) & 0xff;
  return new Blob([bytes]);
};
const strokeOp = (id) => ({ kind: 'pixel', id, plane: 'line', colour: '#28c745', runs: [[0, 0, 4]] });
function makeProject(localId = 'local-1') {
  let p = P.createProject(localId, 'WALK CYCLE', 64, 64, 12);
  const layer = p.nodes.find((n) => n.kind === 'layer').id;
  const a = P.addDrawing(p, layer, 0, 1);
  p = P.addOp(a.project, a.cel.drawingId, 'line', strokeOp('s1'));
  const b = P.addDrawing(p, layer, 1, 1);
  p = P.addOp(b.project, b.cel.drawingId, 'line', strokeOp('s2'));
  return { project: p, a: a.cel.drawingId, b: b.cel.drawingId };
}
const readersFor = (planes) => ({ plane: async (key) => planes.get(key) ?? null, asset: async () => null });

(async () => {
  const db = standIn();
  const me = browser(db, A);
  const repo = door(db, me);
  const { project, a, b } = makeProject();
  const planes = new Map([[`${a}.line`, png(1)], [`${b}.line`, png(2)]]);
  const readers = readersFor(planes);

  /* --- saving and opening -------------------------------------------------------------------------------------------------------- */
  const first = await S.saveToServer(repo, project, readers, { now: 1000 });
  assert.ok(first.ok, first.why);
  assert.equal(db.t.animate_projects.length, 1);
  assert.equal(db.t.animate_projects[0].owner, A);
  assert.equal(db.t.animate_projects[0].head_version, first.value.version.id, 'the project points at its newest version');
  assert.ok(db.files.has(`${A}/${first.value.project.id}/versions/${first.value.version.id}.json`), 'its manifest is in the folder');
  assert.deepEqual([...new Set([...db.files.values()].map((f) => f.type))].sort(), ['application/gzip', 'application/json', 'image/png'], "every file goes up as the kind the folder takes (a blob's own type)");
  const again = await S.saveToServer(repo, project, readers, { now: 2000 });
  assert.equal(again.value.sent, 0, 'nothing changed: nothing sent');
  planes.set(`${a}.line`, png(9));
  const third = await S.saveToServer(repo, P.addOp(project, a, 'line', strokeOp('s3')), readers, { now: 3000 });
  assert.ok(third.value.sent >= 1 && third.value.sent <= 3, 'one drawing changed: only its parts go');
  assert.equal(db.t.animate_projects.length, 1, 'still one project: saved by its browser id');
  const opened = await S.readVersionParts((path) => repo.readFile(path), third.value.version.manifestPath);
  assert.ok(opened.ok, opened.why);
  assert.deepEqual([...opened.value.planes.get(`${a}.line`)], [...new Uint8Array(await png(9).arrayBuffer())], 'a plane comes back byte for byte');
  assert.match(third.value.version.createdAt, /Z$/, "a moment is spelt one way, so versions sort as text");
  console.log('  ok    a project is kept and opened back through the real client: own rows, own folder, only what changed sent');

  const fs_ = (await repo.listFiles(first.value.project.id)).value;
  assert.ok([...fs_].every(C.isFingerprint) && fs_.size > 0, 'the folder lists its fingerprints');
  const sha = [...fs_][0];
  assert.ok((await repo.putFile(first.value.project.id, sha, png(1), 'image/png')).ok, 'a file that is already there is fine');
  assert.equal((await repo.putFile(first.value.project.id, 'f'.repeat(64), png(1), 'application/x-msdownload')).ok, false, "a kind the folder doesn't take is refused");
  assert.equal((await repo.putFile('00000000-0000-4000-8000-000000000000', 'f'.repeat(64), png(1), 'image/png')).why, 'THE SERVER REFUSED THAT FILE', "a project that isn't yours takes nothing");
  const put = db.calls.filter((c) => c.path.includes('/object/')).length;
  assert.equal((await repo.putFile(first.value.project.id, 'f'.repeat(64), new Blob([new Uint8Array(C.SERVER_FILE_MAX + 1)]), 'image/png')).why, R.SERVER_WORDS.tooBig);
  assert.equal(db.calls.filter((c) => c.path.includes('/object/')).length, put, 'over 64 MB never leaves the browser');
  db.uploadsAllowed = false;
  assert.equal((await repo.putFile(first.value.project.id, 'e'.repeat(64), png(5), 'image/png')).why, R.SERVER_WORDS.full, 'the drive nearly full: the words the SPEC gives');
  db.uploadsAllowed = true;
  assert.equal((await repo.changeProject(first.value.project.id, { headVersion: crypto.randomUUID() })).why, 'THE SERVER REFUSED THAT VERSION');
  assert.equal((await repo.changeProject(crypto.randomUUID(), { name: 'X' })).why, R.SERVER_WORDS.gone);
  assert.equal((await repo.readFile(`${B}/${first.value.project.id}/files/${sha}`)).why, R.SERVER_WORDS.gone, "another's folder is never asked for");
  console.log('  ok    refusals in plain words: kind, 64 MB, not yours, nearly full, gone');

  /* --- whose it is ----------------------------------------------------------------------------------------------------------------- */
  const asked = db.calls.length;
  me.user = { id: B };
  for (const [name, call] of [
    ['list', () => repo.listProjects()],
    ['palettes', () => repo.listPalettes()],
    ['a palette', () => repo.addPalette({ name: 'X', colours: ['#000000'], source: null, position: 0, starred: false })],
    ['a save', () => S.saveToServer(repo, project, readers)],
  ]) {
    assert.equal((await call()).why, R.SERVER_WORDS.signedOut, `${name}: another account signed in, in another tab`);
  }
  me.user = { id: A, is_anonymous: true };
  assert.equal((await repo.listProjects()).why, R.SERVER_WORDS.signedOut, 'a guest keeps nothing');
  me.user = null;
  assert.equal((await repo.listProjects()).why, R.SERVER_WORDS.signedOut, 'signed out');
  assert.equal(db.calls.length, asked, 'and not one call was made');
  me.user = { id: A };
  const reads = db.calls.filter((c) => c.method === 'GET' && c.path.startsWith('/rest/v1/animate_') && !c.path.endsWith('share_files'));
  assert.ok(reads.length > 0 && reads.every((c) => c.query.includes(`owner=eq.${A}`)), 'every list names its owner');
  assert.ok(db.calls.filter((c) => c.method === 'POST' && c.path.startsWith('/rest/v1/animate_')).every((c) => [c.body].flat().every((row) => row.owner === A)), 'every row says whose it is');
  console.log('  ok    switched accounts, signed out or a guest: the door says SIGN IN and asks the database nothing');

  /* --- a long history, read to the end ----------------------------------------------------------------------------------------------- */
  {
    const long = standIn();
    const longDoor = door(long, browser(long, A));
    const row = (await longDoor.upsertProject({ localId: 'long', name: 'LONG', width: 8, height: 8, frames: 1, fps: 12, pixel: true })).value;
    for (let i = 0; i < 2300; i += 1) {
      const id = crypto.randomUUID();
      long.t.animate_versions.push({ id, project: row.id, owner: A, created_at: new Date(1_700_000_000_000 + i * 1000).toISOString(), kept: true, bytes: 1, files: 1, manifest_path: `${A}/${row.id}/versions/${id}.json` });
    }
    const versions = (await longDoor.listVersions(row.id)).value;
    assert.equal(new Set(versions.map((v) => v.id)).size, 2300, 'every version is listed, past the 1000 a read gives');
    for (let i = 0; i < 1700; i += 1) long.files.set(`${A}/${row.id}/files/${i.toString(16).padStart(64, '0')}`, { bytes: new Uint8Array(1), type: 'image/png', at: 0 });
    assert.equal((await longDoor.listFiles(row.id)).value.size, 1700, 'and every file');
    console.log('  ok    2300 versions and 1700 files are all listed, not the first 1000');
  }

  /* --- versions falling out ------------------------------------------------------------------------------------------------------------ */
  {
    const v = standIn();
    const vdoor = door(v, browser(v, A));
    let p = project;
    const save = (i, kept = false) => {
      p = P.addOp(p, b, 'line', strokeOp(`v${i}`));
      return S.saveToServer(vdoor, p, readersFor(new Map([[`${a}.line`, png(1)], [`${b}.line`, png(100 + i)]])), { now: 10_000 + i, kept });
    };
    for (let i = 0; i < 14; i += 1) assert.ok((await save(i, i === 1)).ok);
    assert.equal(v.t.animate_versions.filter((x) => !x.kept).length, 10, '10 unkept versions stay');
    assert.equal(v.t.animate_versions.filter((x) => x.kept).length, 1, 'and the KEPT one');
    const whole = async () => {
      for (const version of v.t.animate_versions) {
        const manifest = C.readManifest(JSON.parse(Buffer.from(v.files.get(version.manifest_path).bytes).toString()));
        for (const one of C.manifestFingerprints(manifest)) assert.ok(v.files.has(`${A}/${version.project}/files/${one}`), 'every staying version has all its files');
      }
    };
    await whole();
    assert.equal([...v.files.keys()].filter((f) => f.includes('/versions/')).length, 11, 'a fallen version takes its manifest with it');
    // A version the server would not let go keeps its files.
    v.intercept = (call, json) => (call.method === 'DELETE' && call.path === '/rest/v1/animate_versions' ? json(500, { message: 'down' }) : undefined);
    const stuck = await save(50);
    assert.ok(stuck.ok && stuck.value.dropped === 0, 'nothing is said to have gone');
    v.intercept = null;
    await whole();
    console.log('  ok    past 10 unkept the oldest fall out with their own files; one the server would not let go keeps every file it needs');

    // A read that falls over is not "gone": tried again, then said, never opened with a piece missing.
    const path = v.t.animate_versions[v.t.animate_versions.length - 1].manifest_path;
    let downs = 0;
    v.intercept = (call, json) => (call.method === 'GET' && call.path.includes('/files/') && (downs += 1) === 1 ? json(503, { message: 'busy' }) : undefined);
    assert.ok((await S.readVersionParts((x) => vdoor.readFile(x), path)).ok, 'one hiccup is tried again');
    v.intercept = (call, json) => (call.method === 'GET' && call.path.includes('/files/') ? json(503, { message: 'busy' }) : undefined);
    const down = await S.readVersionParts((x) => vdoor.readFile(x), path);
    assert.equal(down.why, 'COULD NOT FETCH THAT FROM THE SERVER: TRY AGAIN', 'a drawing is never opened with pieces it could not fetch left out');
    v.intercept = null;
    console.log('  ok    a hiccup while opening is tried again; a server that is down says so and opens nothing half-read');

    // addVersion: refused outright takes its manifest away; one that may have landed leaves it.
    const pid = v.t.animate_projects[0].id;
    const manifest = new Blob(['{}'], { type: 'application/json' });
    const facts = { kept: false, bytes: 1, files: 1 };
    const id1 = crypto.randomUUID();
    v.intercept = (call, json) => (call.method === 'POST' && call.path === '/rest/v1/animate_versions' ? json(403, { code: '42501', message: 'no' }) : undefined);
    assert.equal((await vdoor.addVersion(pid, id1, manifest, facts)).why, 'THE SERVER REFUSED THAT VERSION');
    assert.equal(v.files.has(`${A}/${pid}/versions/${id1}.json`), false, 'a refused version leaves no manifest');
    const id2 = crypto.randomUUID();
    v.intercept = (call) => {
      if (call.method === 'POST' && call.path === '/rest/v1/animate_versions') throw new TypeError('fetch failed');
    };
    assert.equal((await vdoor.addVersion(pid, id2, manifest, facts)).why, R.SERVER_WORDS.failed);
    assert.equal(v.files.has(`${A}/${pid}/versions/${id2}.json`), true, 'a call that may have landed leaves the manifest');
    v.intercept = () => {
      throw new TypeError('fetch failed');
    };
    assert.equal((await vdoor.listProjects()).ok, false, 'no connection: a plain no, nothing thrown');
    assert.equal((await vdoor.upsertProject({ localId: 'x', name: 'X', width: 8, height: 8, frames: 1, fps: 12, pixel: true })).why, R.SERVER_WORDS.failed);
    assert.equal((await vdoor.putFile(pid, 'a'.repeat(64), png(1), 'image/png')).why, R.SERVER_WORDS.failed);
    console.log('  ok    no row ever points at a missing manifest; with no connection every call is a plain no');
  }

  /* --- a big first save waits its turn --------------------------------------------------------------------------------------------------- */
  {
    const big = standIn();
    const bigDoor = door(big, browser(big, A));
    const row = (await bigDoor.upsertProject({ localId: 'big', name: 'BIG', width: 8, height: 8, frames: 1, fps: 12, pixel: true })).value;
    for (let i = 0; i < 700; i += 4) {
      const puts = await Promise.all([0, 1, 2, 3].map((k) => bigDoor.putFile(row.id, (i + k).toString(16).padStart(64, '0'), png(i + k), 'image/png')));
      for (const one of puts) assert.ok(one.ok, `file ${i} of 700: ${one.why}`);
    }
    assert.ok(big.rested >= 2 * 60_000, `it waited out the folder's 300 a minute (${Math.round(big.rested / 1000)} s)`);
    console.log(`  ok    700 files in one save all land: the door keeps under the folder's 300 a minute (it waits ${Math.round(big.rested / 1000)} s)`);
  }

  /* --- palettes --------------------------------------------------------------------------------------------------------------------------- */
  const facts = (name, colours, position) => ({ name, colours, source: null, position, starred: false });
  const p1 = await repo.addPalette(facts('SUNSET', ['#ff0000', '#00ff00'], 1));
  const p0 = await repo.addPalette(facts('SEA', ['#0000ff'], 0));
  assert.deepEqual((await repo.listPalettes()).value.map((x) => x.name), ['SEA', 'SUNSET'], 'palettes come back in their order');
  assert.equal((await repo.addPalette(facts('LOUD', ['#FF0000'], 0))).ok, false, 'colours the table would refuse are never sent');
  assert.equal((await repo.changePalette(p1.value.id, { name: 'DUSK', starred: true })).value.name, 'DUSK');
  assert.equal((await repo.deletePalette(p0.value.id)).ok, true);
  assert.deepEqual((await repo.listPalettes()).value.map((x) => `${x.name} ${x.starred}`), ['DUSK true']);
  assert.equal((await repo.changePalette(p0.value.id, { name: 'X' })).why, R.SERVER_WORDS.gone);
  console.log('  ok    palettes are kept, renamed, starred, deleted, in their order');

  /* --- SHARE LINK ------------------------------------------------------------------------------------------------------------------------- */
  const visitorClient = V.signedOutClient(URL_, KEY, db.fetch);
  const visitor = V.createSupabaseShareVisitor(visitorClient);
  const head = third.value;
  const link = await SL.makeShareLink(repo, head.project, head.version);
  assert.ok(link.ok, link.why);
  assert.equal(link.value.share.isOn, true, 'SHARE LINK: on');
  assert.equal(db.t.animate_versions.find((x) => x.id === head.version.id).kept, true, 'the shared version is KEPT');
  assert.ok(!JSON.stringify(db.calls.map((c) => [c.path, c.query, c.body instanceof FormData ? '' : c.body])).includes(link.value.token), "the link's secret is never sent by its owner");
  assert.equal(db.t.animate_shares[0].token_hash, `\\x${crypto.createHash('sha256').update(link.value.token).digest('hex')}`, 'only its fingerprint is kept');
  const before = db.calls.length;
  const shown = await visitor.open(link.value.token);
  assert.equal(shown.name, 'WALK CYCLE');
  const back = await S.readVersionParts((path) => visitor.readFile(path), shown.manifest);
  assert.ok(back.ok && back.value.planes.size === 2, 'a visitor reads the shared drawing');
  const visits = db.calls.slice(before);
  assert.ok(visits.length >= 3 && visits.every((c) => c.uid === null && c.auth === `Bearer ${KEY}`), 'with no account at all, only the public key');
  assert.ok(visits.filter((c) => c.path.startsWith('/storage/')).every((c) => c.cache === 'no-store'), "and nothing kept in the browser's cache");
  assert.equal(visits.filter((c) => c.path.startsWith('/rest/v1/') && c.path !== '/rest/v1/rpc/animate_share_open').length, 0, 'it reads no table');
  const calls = db.calls.length;
  assert.equal(await visitor.open('short'), null);
  assert.equal(db.calls.length, calls, "a link that can't be one asks nothing");
  assert.equal(await visitor.open('x'.repeat(43)), null, 'a made-up link opens nothing');
  db.busy = true;
  assert.equal(await visitor.open(link.value.token), 'busy');
  db.busy = false;
  db.intercept = (call, json) => (call.path.endsWith('animate_share_open') ? json(500, { message: 'down' }) : undefined);
  await assert.rejects(visitor.open(link.value.token), 'the server down is not a link that is off');
  db.intercept = null;
  console.log('  ok    SHARE LINK: the secret stays with its maker; a visitor opens it with the public key alone, reads no table, caches nothing');

  planes.set(`${b}.line`, png(77));
  const newer = await S.saveToServer(repo, project, readers, { now: 9000 });
  const share = (await repo.getShare(head.project.id)).value;
  const oldManifest = head.version.manifestPath;
  const updated = await SL.updateShareLink(repo, share, newer.value.version);
  assert.ok(updated.ok, updated.why);
  assert.equal((await visitor.open(link.value.token)).manifest, newer.value.version.manifestPath, 'UPDATE LINK: the same link, the newer drawing');
  assert.equal((await visitor.readFile(oldManifest)).ok, false, 'and what only the older one showed is closed');
  assert.ok((await S.readVersionParts((path) => visitor.readFile(path), newer.value.version.manifestPath)).ok);

  // NEW LINK falls over half way: the old link still works.
  db.intercept = (call, json) => (call.method === 'POST' && call.path === '/rest/v1/animate_share_files' ? json(500, { message: 'down' }) : undefined);
  assert.equal((await SL.makeShareLink(repo, newer.value.project, newer.value.version)).ok, false);
  db.intercept = null;
  assert.notEqual(await visitor.open(link.value.token), null, 'a NEW LINK that failed leaves the old one working');
  assert.equal(db.t.animate_shares.length, 1, 'and no half-made link behind');
  const fresh = await SL.makeShareLink(repo, newer.value.project, newer.value.version);
  assert.ok(fresh.ok, fresh.why);
  assert.equal(await visitor.open(link.value.token), null, 'NEW LINK: the old one is off');
  assert.notEqual(await visitor.open(fresh.value.token), null);
  assert.equal(db.t.animate_shares.filter((x) => x.is_on).length, 1, 'one link on per drawing');
  assert.equal((await repo.getShare(head.project.id)).value.id, fresh.value.share.id, 'the panel shows the one that is on');
  assert.equal((await repo.changeShare(share.id, { isOn: true })).why, 'THE SERVER REFUSED THAT LINK', 'an old one cannot be turned on beside it');
  assert.equal((await repo.changeShare(fresh.value.share.id, { allowDownload: true })).value.allowDownload, true);
  await repo.changeShare(fresh.value.share.id, { isOn: false });
  assert.equal(await visitor.open(fresh.value.token), null, 'TURN OFF LINK');
  assert.equal((await visitor.readFile(newer.value.version.manifestPath)).ok, false, 'and its files close at once');
  assert.equal((await repo.makeShare(head.project.id, head.version.id, 'a'.repeat(64), [`${B}/${head.project.id}/versions/${head.version.id}.json`])).why, 'THE SERVER REFUSED THAT LINK', "a link can't list a file outside its drawing");
  const theirs = door(db, browser(db, B));
  assert.equal((await theirs.makeShare(head.project.id, head.version.id, 'b'.repeat(64), [])).ok, false, "another account can't share your drawing");
  assert.deepEqual((await theirs.listProjects()).value, [], 'or see it');
  console.log('  ok    UPDATE LINK, NEW LINK (the old one works until the new one is whole), TURN OFF, one on per drawing, only your own');

  /* --- the share page's size --------------------------------------------------------------------------------------------------------------- */
  const { sharedFit } = require(`${OUT}/share-player.js`);
  const drawing = (width, height, pixel) => ({ project: { width, height, ...(pixel ? { pixel: {} } : {}) } });
  assert.equal(sharedFit(drawing(320, 240), 1300, 500), 2, 'enlarged by whole times: the height is what stops it');
  assert.equal(sharedFit(drawing(32, 32, true), 1300, 500), 15);
  assert.equal(sharedFit(drawing(320, 240), 359, 900), 1, 'never a part of a time');
  assert.equal(sharedFit(drawing(1920, 1080), 960, 900), 0.5, 'too big: shrunk to fit');
  assert.equal(sharedFit(drawing(512, 512, true), 300, 300), 1, 'a pixel drawing is never shrunk');
  console.log('  ok    a shared drawing is enlarged by whole times to fit; one too big shrinks; a pixel drawing never does');

  /* --- the switch ---------------------------------------------------------------------------------------------------------------------------- */
  const { execFileSync } = require('node:child_process');
  const ask = (value) => {
    const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: KEY };
    delete env.NEXT_PUBLIC_ANIMATE_DATA_SOURCE;
    if (value !== null) env.NEXT_PUBLIC_ANIMATE_DATA_SOURCE = value;
    const script = `const s = require(${JSON.stringify(require.resolve(`${OUT}/animate-source.js`))});
      const kind = (m) => s.animateServerFor('u', m)?.kind ?? 'none';
      console.log([kind(false), kind(true), s.shareVisitorFor(false) === null ? 'none' : 'some'].join(' '));`;
    return execFileSync(process.execPath, ['-e', script], { env, encoding: 'utf8' }).trim();
  };
  assert.equal(ask(null), 'none mock none', 'unset: nothing for a real account');
  assert.equal(ask(''), 'none mock none', 'empty: the same');
  assert.equal(ask('yes'), 'none mock none', 'any other word: the same');
  assert.equal(ask('supabase'), 'supabase mock some', '`supabase`: the real door for a real account, the mock one for a mock account');
  console.log('  ok    the switch: only the word supabase gives a real account the real door; unset stays off');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
