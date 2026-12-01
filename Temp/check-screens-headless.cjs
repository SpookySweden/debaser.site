/*
 * REMOTE with no browser window (R1201-16 part B; Luke, 2026-12-01 ~17:36Z, "Look and control at once"): the key gate
 * in app/lib/screens/host-server.ts (`headlessIsAsking`), which lets scripts/remote-eye.cjs on SERVER have the list,
 * the hello and the settings, and nothing else, and only from SERVER itself.
 *   npx tsc app/lib/screens/host-server.ts app/lib/screens/device-mail.ts --rootDir app --outDir Temp/screens-headless-out --module commonjs --target es2022 --lib es2022,dom --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-screens-headless.cjs
 *
 * A throwaway key made here, its hash handed in as the settings; a pretend engine (fetch stubbed); mock accounts, so
 * the owner path says no to everyone and only the key can open the three answers. The coordinator's cases
 * (2026-12-01 18:29Z): the right key with a Cloudflare header refused; with Host debaser.site refused; a key of the
 * wrong length refused without throwing; the hash unset means the header is never even read; the key never appears in
 * a log line, an error or an answer. Plus: the right key at the owner-only answers (admin/ops's ownerIsAsking, device
 * mail) still refused.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');

const OUT = path.join(__dirname, 'screens-headless-out');
let passed = 0;
const same = (actual, expected, what) => {
  assert.deepEqual(actual, expected, what);
  passed += 1;
};
const ok = (value, what) => same(Boolean(value), true, what);

const KEY = crypto.randomBytes(32).toString('base64url');
const HASH = crypto.createHash('sha256').update(KEY).digest('hex');

// Everything said anywhere while the gate works is kept here, to look for the key in afterwards.
const said = [];
for (const name of ['log', 'info', 'warn', 'error', 'debug']) {
  const before = console[name];
  console[name] = (...parts) => {
    said.push(parts.map(String).join(' '));
    if (name === 'log') before(...parts);
  };
}

(async () => {
  const server = require(path.join(OUT, 'lib/screens/host-server.js'));
  const mail = require(path.join(OUT, 'lib/screens/device-mail.js'));

  const engineAsks = [];
  const deps = (env = {}) => ({
    env: { NODE_ENV: 'production', NEXT_PUBLIC_AUTH_BACKEND: 'mock', SCREENS_ENGINE_URL: 'http://127.0.0.1:8491', SCREENS_HEADLESS_KEY_SHA256: HASH, ...env },
    accountOf: async () => null,
    fetch: async (address, init) => {
      engineAsks.push(String(address));
      if (String(address).includes('/offer')) return new Response('v=0 answer', { status: 201, headers: { 'Debaser-Viewer': '7' } });
      return new Response(JSON.stringify({ shape: '16:9', lines: 720, asked: init?.method ?? 'GET' }), { status: 200 });
    },
    now: () => Date.now(),
  });
  const LOCAL = { host: 'localhost:3000', 'x-forwarded-for': '127.0.0.1' };
  const ask = (route, headers, init = {}) => new Request(`http://localhost:3000/api/screens/${route}`, { ...init, headers: { ...LOCAL, ...headers } });
  const hello = (headers) => ask('offer', { 'content-type': 'application/sdp', ...headers }, { method: 'POST', body: 'v=0 offer' });
  const allThree = async (headers, env) => {
    server.forgetOffers();
    const host = await (await server.hostAnswer(ask('host', headers), deps(env))).json();
    const offer = await server.offerAnswer(hello(headers), deps(env));
    const settings = await server.settingsAnswer(ask('settings', headers), deps(env));
    return { host: host.available === true, offer: offer.status, settings: settings.status };
  };
  const OPEN = { host: true, offer: 201, settings: 200 };
  const SHUT = { host: false, offer: 403, settings: 403 };
  const withKey = (more = {}) => ({ 'x-debaser-remote-key': KEY, ...more });
  const flat = { host: JSON.stringify({ available: false }), refused: JSON.stringify({ error: 'Not available.' }) };

  /* ------------------------------------------------------------------ the right key, from SERVER itself */
  same(await allThree(withKey()), OPEN, 'the right key, Host localhost, from 127.0.0.1: the list, the hello and the settings all open');
  same(await allThree(withKey({ host: '127.0.0.1:3000' })), OPEN, 'Host 127.0.0.1 too');
  same(await allThree(withKey({ host: '[::1]:3000', 'x-forwarded-for': '::1' })), OPEN, 'and [::1], from ::1');
  same(await allThree(withKey({ 'x-forwarded-for': '::ffff:127.0.0.1' })), OPEN, 'the IPv4 loopback written the IPv6 way');
  server.forgetOffers();
  const answer = await server.offerAnswer(hello(withKey()), deps());
  same([answer.status, answer.headers.get('debaser-viewer'), await answer.text()], [201, '7', 'v=0 answer'], "the hello passes the engine's answer and viewer number back, as for the owner");
  const change = await server.settingsAnswer(ask('settings?viewer=7', withKey({ 'content-type': 'application/json' }), { method: 'POST', body: '{"lines":720}' }), deps());
  same([change.status, (await change.json()).asked], [200, 'POST'], 'a settings change goes through');

  /* ------------------------------------------------------------------ refused, word for word as for any visitor */
  same(await allThree({}), SHUT, 'no key at all: shut (mock accounts, no owner)');
  for (const name of server.CLOUDFLARE_HEADERS) {
    same(await allThree(withKey({ [name]: name === 'cdn-loop' ? 'cloudflare' : '203.0.113.9' })), SHUT, `the right key with the Cloudflare header ${name}: shut`);
  }
  same(await allThree(withKey({ host: 'debaser.site' })), SHUT, 'the right key with Host debaser.site: shut');
  same(await allThree(withKey({ host: 'api.debaser.site:443' })), SHUT, 'or any other name');
  for (const host of ['localhost.debaser.site', '127.0.0.1.nip.io', 'localhostx:3000', '192.168.0.154:3000', '100.109.173.13:3000', '']) {
    same(await allThree(withKey({ host })), SHUT, `Host "${host}": shut`);
  }
  for (const from of ['192.168.0.20', '100.101.102.103', '127.0.0.1, 203.0.113.9', '203.0.113.9, 127.0.0.1', '', 'localhost']) {
    same(await allThree(withKey({ 'x-forwarded-for': from })), SHUT, `asked from "${from}": shut`);
  }
  same(await allThree(withKey({ 'sec-fetch-site': 'same-origin' })), SHUT, 'from a browser page (sec-fetch-site): shut');
  const wrongSameLength = KEY.slice(0, -1) + (KEY.endsWith('A') ? 'B' : 'A');
  same(await allThree(withKey({ 'x-debaser-remote-key': wrongSameLength })), SHUT, 'a wrong key of the right length: shut');
  same(await allThree(withKey({ 'x-debaser-remote-key': HASH })), SHUT, 'the hash itself sent as the key: shut');
  for (const length of [1, 42, 44, 63, 64, 65, 255, 256, 257, 5000]) {
    const odd = 'k'.repeat(length);
    let threw = null;
    let seen = null;
    try {
      seen = await allThree(withKey({ 'x-debaser-remote-key': odd }));
    } catch (error) {
      threw = error;
    }
    same([threw, seen], [null, SHUT], `a key of ${length} letters: shut, nothing thrown`);
  }
  for (const bad of ['', HASH.slice(1), `${HASH}0`, 'z'.repeat(64), ` ${HASH.slice(0, 32)} `]) {
    same(await allThree(withKey(), { SCREENS_HEADLESS_KEY_SHA256: bad }), SHUT, `the hash set to "${bad.slice(0, 12)}...": as if unset, shut`);
  }
  same(await allThree(withKey(), { SCREENS_HEADLESS_KEY_SHA256: HASH.toUpperCase() }), OPEN, 'the hash in capitals still counts');

  /* ------------------------------------------------------------------ the hash unset: the header is never read */
  const read = [];
  const spy = { headers: { has: (name) => { read.push(name); return false; }, get: (name) => { read.push(name); return name === 'x-debaser-remote-key' ? KEY : null; } } };
  same(server.headlessIsAsking(spy, { SCREENS_HEADLESS_KEY_SHA256: '' }), false, 'hash unset: no');
  same(read, [], 'hash unset: not one header was even looked at (so the key is never compared)');
  same(server.headlessIsAsking(spy, { SCREENS_HEADLESS_KEY_SHA256: 'not a hash' }), false, 'hash malformed: no');
  same(read, [], 'hash malformed: not one header looked at either');
  read.length = 0;
  const local = { headers: { has: (name) => { read.push(name); return false; }, get: (name) => { read.push(name); return { host: 'localhost:3000', 'x-forwarded-for': '127.0.0.1', 'x-debaser-remote-key': KEY }[name] ?? null; } } };
  same(server.headlessIsAsking(local, { SCREENS_HEADLESS_KEY_SHA256: HASH }), true, 'hash set: yes for the right key');
  ok(read.indexOf('x-debaser-remote-key') === read.length - 1, 'and the key is the LAST thing read, after every other condition held');

  /* ------------------------------------------------------------------ the right key opens nothing else */
  same(await server.ownerIsAsking(ask('x', withKey()), deps()), false, "the right key is not the owner (admin/ops, rdp, relay and site-way ask ownerIsAsking)");
  const mailbox = await mail.devicesAnswer(new Request('http://localhost:3000/api/screens/devices', { method: 'POST', headers: { ...LOCAL, ...withKey(), 'content-type': 'application/json' }, body: '{"id":"abcdefgh12345678","name":"x"}' }), deps());
  same(mailbox.status, 403, 'the right key at device mail: refused');

  /* ------------------------------------------------------------------ the answers to everyone else are the flat ones */
  const refusedHost = await (await server.hostAnswer(ask('host', withKey({ host: 'debaser.site' })), deps())).text();
  server.forgetOffers();
  const refusedOffer = await (await server.offerAnswer(hello(withKey({ 'cf-ray': 'x' })), deps())).text();
  same([refusedHost, refusedOffer], [flat.host, flat.refused], 'a refused key gets the same words as any visitor');

  /* ------------------------------------------------------------------ the key is never said */
  const bodies = [];
  server.forgetOffers();
  for (const response of [await server.hostAnswer(ask('host', withKey()), deps()), await server.offerAnswer(hello(withKey()), deps()), await server.settingsAnswer(ask('settings', withKey()), deps())]) {
    bodies.push(await response.text(), JSON.stringify([...response.headers]));
  }
  ok(!said.some((line) => line.includes(KEY)) && !bodies.some((text) => text.includes(KEY)), 'the key is in no log line, error or answer');
  ok(!engineAsks.some((address) => address.includes(KEY)), 'nor in anything sent to the engine');

  console.log(`check-screens-headless: ${passed} passed`);
})().catch((error) => {
  // The message only: an assertion's own text never holds the key (it compares statuses and words).
  console.log(`check-screens-headless: FAILED after ${passed}: ${String(error && error.message).replaceAll(KEY, '<key>')}`);
  process.exit(1);
});
