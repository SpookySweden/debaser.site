/**
 * DOWNLOAD MY THINGS push 4, the browser's side (app/lib/export/export-press.ts, download-log.ts, download-press.ts), no
 * browser and no server: a fake window, a fake storage and a fake fetch stand in. Held:
 *   1. what the browser sends is BROWSER_ONLY's two keys and nothing else (no other storage key, no `again`, no song list);
 *   2. the body stays under the route's 200,000 bytes: the oldest DOWNLOADS lines are left out, never the press refused;
 *   3. a refusal (once a day, short of room) is the line's words, and the line is kept as refused;
 *   4. one press: POST /api/account/export, the job followed at /api/account/export?job=<id> (the mark off), never at
 *      /api/web/download*, the zip handed over at /api/account/export?ticket=, the line settled as an export line (not MEDIA);
 *   5. the export line survives the log store's save and read (cleanList), and settleLine, and opens /account;
 *   6. closing the page stops an export job at /api/account/export?job= (DELETE);
 *   7. FETCH AGAIN on an export line presses DOWNLOAD MY THINGS, never a MEDIA download; the guest rule.
 * EXPORTPRESS_SRC, DOWNLOADLOG_SRC, DOWNLOADPRESS_SRC name planted copies (Temp/export/mutate-export-press.cjs).
 * Run: node Temp/check-export-press.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const LIB = path.join(ROOT, 'app', 'lib');
const real = (rel) => path.join(LIB, rel);
const OVERRIDES = new Map();
const { env: planted } = process;
const { EXPORTPRESS_SRC, DOWNLOADLOG_SRC, DOWNLOADPRESS_SRC } = planted;
if (EXPORTPRESS_SRC) OVERRIDES.set(real('export/export-press.ts'), path.resolve(EXPORTPRESS_SRC));
if (DOWNLOADLOG_SRC) OVERRIDES.set(real('downloads/download-log.ts'), path.resolve(DOWNLOADLOG_SRC));
if (DOWNLOADPRESS_SRC) OVERRIDES.set(real('downloads/download-press.ts'), path.resolve(DOWNLOADPRESS_SRC));

// ---- the fake browser ----
const kept = new Map();
const storage = new Map();
const fakeStorage = {
  get length() { return storage.size; },
  key: (i) => [...storage.keys()][i] ?? null,
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
};
const handlers = [];
const clicks = [];
globalThis.window = {
  localStorage: fakeStorage,
  location: { origin: 'http://localhost' },
  addEventListener: (name, fn) => handlers.push([name, fn]),
  removeEventListener: (name, fn) => { const i = handlers.findIndex((h) => h[0] === name && h[1] === fn); if (i >= 0) handlers.splice(i, 1); },
};
globalThis.document = {
  createElement: () => ({ style: {}, click() { clicks.push({ href: this.href, name: this.download }); }, remove() {} }),
  body: { appendChild() {} },
};
const calls = [];
let server = () => ({ status: 404, body: {} });
globalThis.fetch = async (url, init = {}) => {
  calls.push({ url: String(url), method: init.method ?? 'GET', headers: init.headers ?? {}, body: init.body });
  const answer = server(String(url), init);
  return { ok: answer.status >= 200 && answer.status < 300, status: answer.status, json: async () => answer.body };
};

const STUBS = [
  [/kept\/kept$/, () => ({ keptSessionAccount: () => 'u1', keptAccountOf: (id) => id, readKept: async (a, n) => kept.get(`${a}:${n}`) ?? null, writeKept: async (a, n, v, data) => { kept.set(`${a}:${n}`, { data: JSON.parse(JSON.stringify(data)) }); } })],
  [/auth\/auth-repository$/, () => ({ AUTH_BACKEND: 'mock' })],
  [/supabase\/client$/, () => ({ getSupabaseBrowserClient: () => null })],
  [/playlists\/export$/, () => ({ playlistFile: () => '', plainList: () => '', zipAsk: () => ({ songs: [], missing: 0 }) })],
];
const cache = new Map();
function load(file, dir) {
  const key = OVERRIDES.get(file) ?? file;
  if (cache.has(key)) return cache.get(key).exports;
  const js = ts.transpileModule(fs.readFileSync(key, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(key, mod);
  const req = (id) => {
    if (!id.startsWith('.')) return require(id);
    const stub = STUBS.find(([re]) => re.test(id));
    if (stub) return stub[1]();
    const target = path.resolve(dir, id) + '.ts';
    return load(target, path.dirname(target));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const P = load(real('export/export-press.ts'), path.dirname(real('export/export-press.ts')));
const LOG = load(real('downloads/download-log.ts'), real('downloads'));
const STORE = load(real('downloads/download-log-store.ts'), real('downloads'));
const { BROWSER_ONLY } = load(real('export/contents.ts'), real('export'));

const bytes = (v) => new TextEncoder().encode(JSON.stringify(v)).length;
const songs = Array.from({ length: 200 }, (_, i) => ({ title: `SONG ${i}`, src: `/x/${i}.mp3` }));
const lineOf = (i, extra = {}) => ({ id: `l${i}`, title: `T${i}`, from: 'YOUTUBE', as: 'VIDEO', at: new Date(2026, 0, 1, 0, 0, 0, 0).toISOString().replace(/\d\d:\d\d:\d\d/, `00:${String(i % 60).padStart(2, '0')}:00`), state: 'sent', again: { platform: 'youtube', externalId: `e${i}`, kind: 'video', title: `T${i}`, choice: 'video', playlist: { name: 'P', form: 'zip', songs } }, ...extra });

(async () => {
  // 1. what is sent.
  storage.set('debaser-reader-pace:books:OL1W', JSON.stringify({ units: 40, minutes: 12.34 }));
  storage.set('debaser-reader-pace:books:OL2W', JSON.stringify({ units: 3, minutes: 2 }));
  storage.set('debaser-reader-place:books:OL1W', JSON.stringify({ cfi: 'epubcfi(/6/2)' }));
  storage.set('debaser.auth.mock.v1', 'SECRET-LOGIN');
  const copy = P.browserCopy(fakeStorage, [lineOf(1), lineOf(2)]);
  assert.deepEqual(Object.keys(copy), ['browser'], 'only the browser part');
  assert.deepEqual(Object.keys(copy.browser).sort(), BROWSER_ONLY.map((e) => e.key).sort(), "only BROWSER_ONLY's two things");
  const text = JSON.stringify(copy);
  for (const bad of ['debaser-reader-place', 'epubcfi', 'SECRET-LOGIN', 'songs', 'externalId', 'SONG 1']) assert.ok(!text.includes(bad), `not sent: ${bad}`);
  assert.deepEqual(copy.browser['reading-pace'].map((r) => r.book).sort(), ['books:OL1W', 'books:OL2W']);
  assert.equal(copy.browser.downloads.length, 2);
  assert.ok(copy.browser.downloads.every((r) => r.again === undefined && typeof r.title === 'string' && typeof r.at === 'string'));

  // 2. over the limit: the oldest go.
  const many = Array.from({ length: 3000 }, (_, i) => lineOf(i, { words: 'W'.repeat(200), at: new Date(2026, 5, 1, 0, 0, 0).toISOString().replace('T00:00:00', `T00:00:00`).replace(/\.\d+Z$/, '.000Z'), title: `T${String(i).padStart(4, '0')}` }));
  const big = P.browserCopy(fakeStorage, many);
  assert.ok(bytes(big) <= 200_000, `the body is under 200,000 bytes (${bytes(big)})`);
  assert.ok(big.browser.downloads.length > 100 && big.browser.downloads.length < 3000, 'some lines kept, the oldest left out');
  assert.equal(big.browser.downloads[0].title, 'T0000', 'the newest (first) line is kept');
  assert.equal(big.browser['reading-pace'].length, 2, 'the pace is kept whole');

  // 3. a refusal is the line's words.
  const ONCE = 'ONCE A DAY: YOU CAN MAKE YOUR FILE AGAIN IN ABOUT 5 HOURS.';
  server = () => ({ status: 429, body: { error: ONCE } });
  await loadStore();
  let out = await P.pressMyThings('u1');
  assert.deepEqual(out, { state: 'refused', words: ONCE }, 'the refusal words come back');
  let top = STORE.downloadLogState().lines[0];
  assert.equal(top.state, 'refused');
  assert.equal(top.words, ONCE, "the refusal is the line's words");
  assert.equal(top.again.thing, 'export');
  assert.equal(calls.filter((c) => c.url.startsWith('/api/web/download')).length, 0, 'never a MEDIA download');
  assert.equal(calls[0].url, '/api/account/export');
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].headers['x-debaser-mock-user'], 'u1', "the member's headers go with it");
  const sentBody = JSON.parse(calls[0].body);
  assert.deepEqual(Object.keys(sentBody), ['browser']);
  server = () => { throw new Error('offline'); };
  out = await P.startAsk('u1', '{}');
  assert.equal(out.state, 'refused', 'a dropped connection is a refusal in words');

  // 4. one whole press.
  calls.length = 0;
  clicks.length = 0;
  let polls = 0;
  server = (url, init) => {
    if ((init.method ?? 'GET') === 'POST') return { status: 202, body: { job: 'abc123' } };
    if (url === '/api/account/export?job=abc123') {
      polls += 1;
      return polls === 1 ? { status: 200, body: { state: 'working', words: 'ZIPPING 3 OF 40 UPLOADS', percent: 12 } } : { status: 200, body: { state: 'ready', ticket: 'tick1', name: 'debaser-export-2026-12-18.zip' } };
    }
    return { status: 404, body: { error: 'LOST' } };
  };
  const heard = [];
  out = await P.pressMyThings('u1', undefined, (w, p) => heard.push([w, p]));
  assert.deepEqual(out, { state: 'sent', name: 'debaser-export-2026-12-18.zip' }, 'the zip is handed over');
  assert.deepEqual(heard[0], ['STARTING', null]);
  assert.ok(heard.some(([w, p]) => w === 'ZIPPING 3 OF 40 UPLOADS' && p === 12), `the job's own words are heard: ${JSON.stringify(heard)}`);
  assert.ok(calls.some((c) => c.url === '/api/account/export?job=abc123'), 'the job is asked at the export desk, the mark off');
  assert.ok(calls.every((c) => c.url.startsWith('/api/account/export')), `nothing asked at another route: ${calls.map((c) => c.url)}`);
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0].href, '/api/account/export?ticket=tick1', 'the file comes from the export route');
  assert.equal(clicks[0].name, 'debaser-export-2026-12-18.zip');
  top = STORE.downloadLogState().lines[0];
  assert.equal(top.state, 'sent');
  assert.equal(top.from, 'YOUR THINGS', 'settled, still an export line (not MEDIA)');
  assert.equal(top.as, 'ZIP');
  assert.equal(top.again.thing, 'export');
  assert.equal(LOG.openHref(top), '/account');
  const kept1 = kept.get('u1:downloads').data;
  assert.ok(LOG.cleanList(kept1).some((l) => l.id === top.id && l.again.thing === 'export'), 'saved and read back');

  // 5. the line kind itself.
  const working = LOG.lineFor(LOG.EXPORT_AGAIN, { state: 'working', job: 'export:zz', words: 'STARTING', percent: null }, new Date('2026-12-18T10:00:00Z'), 'x1');
  assert.equal(working.job, 'export:zz');
  assert.ok(LOG.cleanList([working]).length === 1, 'a working export line is read back');
  assert.equal(LOG.isExportJob('export:zz'), true);
  assert.equal(LOG.isExportJob('zz'), false);
  assert.equal(LOG.exportJobId('export:zz'), 'zz');
  const settled = LOG.settleLine(working, { state: 'sent', name: 'debaser-export-2026-12-18.zip' });
  assert.equal(settled.from, 'YOUR THINGS', 'settleLine keeps an export line an export line');
  assert.equal(settled.again.thing, 'export');
  assert.equal(LOG.openHref(settled), '/account');
  assert.equal(LOG.openHref({ title: 'A B' }), '/media?q=A%20B');
  assert.equal(LOG.openHref({ title: 'P', again: { playlist: {} } }), null);

  // 6. closing the page stops the export job at the export desk.
  calls.length = 0;
  let live = true;
  server = (url, init) => ((init.method ?? 'GET') === 'DELETE' ? { status: 200, body: { stopped: true } } : live ? { status: 200, body: { state: 'working', words: 'GATHERING YOUR THINGS...', percent: 1 } } : { status: 200, body: { state: 'failed', words: 'STOPPED' } });
  await STORE.logDownload(working);
  const watch = require_watch().watchJob({ id: 'x1', job: 'export:zz', stopOnLeave: true }, 'u1');
  await new Promise((r) => setTimeout(r, 50));
  const leave = handlers.find((h) => h[0] === 'pagehide');
  assert.ok(leave, 'a pagehide hook is set for the export job');
  leave[1]({ persisted: false });
  const del = calls.find((c) => c.method === 'DELETE');
  assert.ok(del, 'closing sends a DELETE');
  assert.equal(del.url, '/api/account/export?job=zz', 'stopped at the export desk, the mark off');
  assert.ok(calls.filter((c) => c.method !== 'DELETE').every((c) => c.url === '/api/account/export?job=zz'), 'asked at the export desk only');
  live = false;
  await watch;

  // 7. FETCH AGAIN and the guest rule.
  const log = [];
  const presses = { pressDownload: async (...a) => log.push(['download', a[2]]), pressMyThings: async (...a) => log.push(['mine', a[1]]) };
  await LOG.fetchAgain({ id: 'e1', again: LOG.EXPORT_AGAIN }, 'u1', presses);
  await LOG.fetchAgain({ id: 'm1', again: lineOf(1).again }, 'u1', presses);
  assert.deepEqual(log, [['mine', 'e1'], ['download', 'm1']], 'an export line fetches DOWNLOAD MY THINGS again; a MEDIA line its download');
  assert.equal(P.canKeepMyThings(null), false);
  assert.equal(P.canKeepMyThings({ email: '' }), false, 'a guest (no email) has no key');
  assert.equal(P.canKeepMyThings({ email: 'a@b.c' }), true);

  // wiring: the two components call the functions this check holds.
  const acct = fs.readFileSync(path.join(ROOT, 'app', 'components', 'AccountDetails.tsx'), 'utf8');
  assert.ok(/canKeepMyThings\(user\)/.test(acct) && /\[ KEEP MY ACCOUNT \]/.test(acct) && /DOWNLOAD YOUR THINGS FIRST\?/.test(acct), 'AccountDetails: guest rule, keep key, the offer');
  const win = fs.readFileSync(path.join(ROOT, 'app', 'components', 'DownloadsWindow.tsx'), 'utf8');
  assert.ok(/fetchAgain\(line, userId, \{ pressDownload, pressMyThings \}\)/.test(win), 'the DOWNLOADS row asks fetchAgain');
  const srv = fs.readFileSync(real('export/export-press.ts'), 'utf8');
  assert.ok(!/from '\.\/(export-job|export-route|export-boot|zip-stream|repository)'/.test(srv), 'export-press imports nothing server-only');
  console.log('check-export-press: ok');
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

function require_watch() {
  return load(real('downloads/download-press.ts'), real('downloads'));
}
async function loadStore() {
  await STORE.loadDownloadLog('u1');
}
