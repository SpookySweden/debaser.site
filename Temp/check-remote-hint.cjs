/*
 * REMOTE's "here I am" is asked only by the owner's tabs (coordinator 2026-12-02: a console 403 from POST
 * /api/screens/devices on every member's visit, the share gate being on every page). Run from the root:
 *   npx tsc app/lib/screens/devices.ts app/lib/screens/host-server.ts node_modules/next/types/global.d.ts --outDir Temp/out-remote-hint --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --jsx react-jsx
 *   node Temp/check-remote-hint.cjs
 *
 * - THE SERVER'S HINT (host-server.ts remoteHint): the SHA-256 of SCREENS_OWNER_ID, never the id; "open" only for the
 *   local proof (mock accounts, SCREENS_DEV_OPEN=1, never production); nothing when no owner is set.
 * - THE BROWSER (devices.ts, driven for real with a pretend session and a pretend network): with no hint, a non-owner's
 *   session, or a mock session under a hash, nothing is sent; the owner's session under the owner's hash sends, and so
 *   does "open". The route's own owner check is untouched (check-screens.cjs asks it).
 * - THE PAGE (app/layout.tsx) carries the hint from the server, and devices.ts never names the setting.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'out-remote-hint');
let passed = 0;
const ok = (value, label) => { assert.ok(value, label); passed += 1; };
const same = (a, b, label) => { assert.deepEqual(a, b, label); passed += 1; };

const OWNER = '11111111-2222-3333-4444-555555555555';
const OTHER = '99999999-8888-7777-6666-555555555555';
const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');
const tokenFor = (sub) => `x.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.y`;
const SUPA = { NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_SUPABASE_URL: 'https://api.example.test', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon' };

/* --- the server's hint ------------------------------------------------------------------------------------------- */
const server = require(path.join(OUT, 'lib', 'screens', 'host-server.js'));
ok(typeof server.remoteHint === 'function', 'host-server.ts has remoteHint');
const hint = server.remoteHint({ ...SUPA, NODE_ENV: 'production', SCREENS_OWNER_ID: OWNER });
same(hint, hash(OWNER), "the hint is the SHA-256 of the owner's account");
ok(!String(hint).includes(OWNER), 'and never the account itself');
same(server.remoteHint({ ...SUPA, NODE_ENV: 'production' }), null, 'no owner set: no hint (the feature is off)');
same(server.remoteHint({ ...SUPA, NODE_ENV: 'production', SCREENS_OWNER_ID: 'short' }), null, 'an owner id that is not one: no hint');
same(server.remoteHint({ NEXT_PUBLIC_AUTH_BACKEND: 'mock', NODE_ENV: 'development', SCREENS_DEV_OPEN: '1' }), process.env.NODE_ENV === 'production' ? null : 'open', 'the local proof (mock accounts, SCREENS_DEV_OPEN=1): "open"');
same(server.remoteHint({ NEXT_PUBLIC_AUTH_BACKEND: 'mock', NODE_ENV: 'production', SCREENS_DEV_OPEN: '1' }), null, 'never in production');
same(server.remoteHint({ NEXT_PUBLIC_AUTH_BACKEND: 'mock', NODE_ENV: 'development' }), null, 'mock accounts without the local proof: no hint');

/* --- the browser, for real ---------------------------------------------------------------------------------------- */
let headers = null;
const sent = [];
const realLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (/[\\/]screens[\\/]devices\.js$/.test(parent?.filename ?? '')) {
    if (request === './host-client') return { sessionHeaders: async () => headers };
    if (request === './relay-client') return { STUN_ONLY: [], iceServersKept: () => [], iceServersNow: async () => [] };
  }
  return realLoad.call(this, request, parent, isMain);
};
const store = new Map();
globalThis.window = {
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
  setTimeout: () => 0, // the next "here I am" is never run here: each case is one page's first ask
  clearTimeout: () => {},
  devicePixelRatio: 1,
};
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/150' }, configurable: true });
Object.defineProperty(globalThis, 'screen', { value: { width: 1920, height: 1080 }, configurable: true });
let meta = null;
globalThis.document = { querySelector: (sel) => (sel === 'meta[name="debaser-remote"]' && meta !== null ? { getAttribute: (n) => (n === 'content' ? meta : null) } : null) };
globalThis.fetch = async (url, init) => { sent.push({ url, init }); return { status: 200, ok: true, json: async () => ({ devices: [], mail: [] }) }; };
const DEVICES = path.join(OUT, 'lib', 'screens', 'devices.js');
async function page(hintOnPage, sessionHeaders) {
  delete require.cache[DEVICES];
  store.clear();
  sent.length = 0;
  meta = hintOnPage;
  headers = sessionHeaders;
  require(DEVICES).startDeviceBeacon();
  await new Promise((r) => setTimeout(r, 150));
  return sent.filter((s) => s.url === '/api/screens/devices').length;
}

(async () => {
  const owners = { Authorization: `Bearer ${tokenFor(OWNER)}` };
  const others = { Authorization: `Bearer ${tokenFor(OTHER)}` };
  same(await page(null, others), 0, 'no hint on the page (no owner set): a signed-in tab sends nothing');
  same(await page(null, owners), 0, "no hint: not even the owner's (the feature is off)");
  same(await page(hash(OWNER), others), 0, "another member's session under the owner's hash: nothing is sent (no 403 in their console)");
  same(await page(hash(OWNER), {}), 0, 'a mock session (no token) under a hash: nothing is sent');
  same(await page(hash(OWNER), null), 0, 'signed out: nothing is sent');
  same(await page(hash(OWNER), owners), 1, "the owner's session under the owner's hash: \"here I am\" is sent");
  same(await page('open', {}), 1, 'the local proof ("open"), mock session: sent, as before');
  same(await page(hash(OTHER).toUpperCase(), owners), 0, 'a hint that is not the owner\'s hash: nothing');

  /* --- the page and the wall ---------------------------------------------------------------------------------------- */
  const strip = (t) => t.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  const layout = fs.readFileSync(path.join(ROOT, 'app', 'layout.tsx'), 'utf8');
  ok(/<meta\s+name="debaser-remote"\s+content=\{/.test(strip(layout)) && /remoteHintOnce\(\)/.test(strip(layout)), 'app/layout.tsx carries the server\'s hint in <meta name="debaser-remote">');
  const devicesTs = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'screens', 'devices.ts'), 'utf8');
  ok(!/SCREENS_OWNER_ID|host-server/.test(strip(devicesTs)), 'devices.ts (a browser file) never names the setting or imports the server file');
  console.log(`check-remote-hint: ${passed} passed`);
})().catch((error) => { console.error(`FAILED: ${error.message}`); process.exit(1); });
