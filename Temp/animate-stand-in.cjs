/*
 * A stand-in for ANIMATE's live tables, folder and functions (supabase/migrations/20261206185736_animate_server.sql): a `fetch` that answers
 * the real supabase-js client on the wire. Used by Temp/check-animate-door.cjs and by Temp/live-animate-door.cjs's dry run. Holds no data of
 * anyone's and talks to nothing. `types`: the kinds of file the folder takes (server-copy.ts SERVER_TYPES).
 */
const crypto = require('node:crypto');

module.exports = function standIn(types) {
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
        } else if (value === 'is.null') {
          if (row[key] !== null) return false;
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
          const links = t.animate_shares.filter((s) => s.project === row.id).map((s) => s.id);
          t.animate_share_files = t.animate_share_files.filter((f) => !links.includes(f.share));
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
      // One level at a time, as the real folder: a name with more under it is a folder (no id).
      const level = [...new Set(names.map((name) => name.split('/')[0] + (name.includes('/') ? '/' : '')))];
      return json(200, level.slice(body.offset, body.offset + body.limit).map((name) => (name.endsWith('/') ? { name: name.slice(0, -1), id: null } : { name, id: name })));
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
      if (!types.includes(blob.type)) return wrong(415, 'invalid_mime_type', `mime type ${blob.type} is not supported`);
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
};
