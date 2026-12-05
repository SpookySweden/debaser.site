/*
 * The phone pings route's work (app/lib/push/send.ts, R1130-71 pings), run with stand-ins for the database and the push
 * services, and the ping each made-up phone receives unlocked with that phone's own key (RFC 8291), so what is checked is
 * what a phone would read. Compiled as CommonJS that may require the ESM-only ping package (node20):
 *   npx tsc app/lib/push/send.ts app/lib/push/message.ts app/lib/push/endpoint.ts app/api/push/key/route.ts --rootDir app --outDir Temp/pings-route --module node20 --moduleResolution node16 --target es2022 --jsx react-jsx --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');

const OUT = './pings-route';
const { handlePush, PUSH_LOCK_HEADER } = require(`${OUT}/lib/push/send.js`);
const { pingFrom, PING_WORDS_MAX } = require(`${OUT}/lib/push/message.js`);
const { isPushEndpoint } = require(`${OUT}/lib/push/endpoint.js`);

let failures = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const subtle = crypto.subtle;
const b64u = (bytes) => Buffer.from(bytes).toString('base64url');
const LOCK = 'a'.repeat(64);
const ID = '0b0c0d0e-0000-4000-8000-000000000001';

async function vapidPair() {
  const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const jwk = await subtle.exportKey('jwk', pair.privateKey);
  const raw = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]);
  return { publicKey: b64u(raw), privateKey: jwk.d };
}

/** A made-up phone: what its browser would hand the site, and the private key only it holds. */
async function phone(endpoint) {
  const pair = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const raw = new Uint8Array(await subtle.exportKey('raw', pair.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return { endpoint, p256dh: b64u(raw), auth: b64u(auth), privateKey: pair.privateKey, raw, authBytes: auth };
}

async function hkdf(salt, ikm, info, bytes) {
  const key = await subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

/** RFC 8291 / RFC 8188 aes128gcm, read as the phone reads it. */
async function unlock(body, who) {
  const buf = Buffer.from(body);
  const salt = buf.subarray(0, 16);
  const idlen = buf[20];
  const serverRaw = buf.subarray(21, 21 + idlen);
  const sealed = buf.subarray(21 + idlen);
  const serverKey = await subtle.importKey('raw', serverRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: serverKey }, who.privateKey, 256));
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), who.raw, serverRaw]);
  const ikm = await hkdf(who.authBytes, shared, keyInfo, 32);
  const cek = await hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);
  const aes = await subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, sealed));
  let end = plain.length - 1;
  while (end >= 0 && plain[end] === 0) end -= 1;
  assert.equal(plain[end], 2, 'the last record ends with its delimiter');
  return JSON.parse(Buffer.from(plain.subarray(0, end)).toString('utf8'));
}

function request(headers, body) {
  return new Request('https://debaser.site/api/notify/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
}

function stand(rows, statuses, vapid) {
  const calls = { rpc: [], sent: [] };
  return {
    calls,
    deps: {
      rpc: async (name, args) => {
        calls.rpc.push([name, args]);
        if (name === 'notify_push_payload') return args.p_secret === LOCK ? { data: rows, error: null } : { data: null, error: { code: '42501' } };
        return { data: null, error: null };
      },
      send: async (endpoint, init) => {
        calls.sent.push([endpoint, init]);
        return statuses[endpoint] ?? 201;
      },
      vapid,
    },
  };
}

const bellRow = (who, extra = {}) => ({
  endpoint: who.endpoint, p256dh: who.p256dh, auth: who.auth, kind: 'reply', actor_name: 'Drive C', words: 'hi there  this is\nthe reply',
  place: 'LORE NIGHT', thread_id: '11111111-2222-4333-8444-555555555555', invite_id: null, recommendation_id: null, room_id: null, href: null, ...extra,
});

test('refused without the lock, with a wrong lock, with a body that is not a ping, or with no key on the server', async () => {
  const vapid = await vapidPair();
  const a = stand([], {}, vapid);
  assert.equal((await handlePush(request({}, { source: 'bell', id: ID }), a.deps)).status, 401);
  assert.equal((await handlePush(request({ [PUSH_LOCK_HEADER]: 'b'.repeat(64) }, { source: 'bell', id: ID }), a.deps)).status, 401, 'the database refuses a wrong lock');
  assert.equal((await handlePush(request({ [PUSH_LOCK_HEADER]: LOCK }, { source: 'bell', id: 'not-an-id' }), a.deps)).status, 400);
  assert.equal((await handlePush(request({ [PUSH_LOCK_HEADER]: LOCK }, { source: 'email', id: ID }), a.deps)).status, 400);
  const none = stand([], {}, null);
  assert.equal((await handlePush(request({ [PUSH_LOCK_HEADER]: LOCK }, { source: 'bell', id: ID }), none.deps)).status, 503);
  assert.equal(none.calls.rpc.length, 0, 'nothing asked of the database without a key');
  assert.equal(a.calls.sent.length, 0, 'nothing sent');
});

test('a reply: the phone unlocks REPLY · DRIVE C, the words, and its post on the phone; a gone phone is removed; another address is never sent to', async () => {
  const vapid = await vapidPair();
  const good = await phone('https://fcm.googleapis.com/fcm/send/abc');
  const gone = await phone('https://web.push.apple.com/QGone');
  const evil = await phone('https://evil.example/collect');
  const s = stand([bellRow(good), bellRow(gone), bellRow(evil)], { [gone.endpoint]: 410 }, vapid);
  const res = await handlePush(request({ [PUSH_LOCK_HEADER]: LOCK }, { source: 'bell', id: ID }), s.deps);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { phones: 3, sent: 1, gone: 1, failed: 1 });
  assert.deepEqual(s.calls.sent.map(([e]) => e).sort(), [good.endpoint, gone.endpoint].sort(), 'the evil address is never sent to');
  const [, init] = s.calls.sent.find(([e]) => e === good.endpoint);
  assert.equal(init.method.toUpperCase(), 'POST');
  assert.equal(init.headers['content-encoding'], 'aes128gcm');
  assert.match(init.headers.authorization, new RegExp(`^vapid t=[^,]+, k=${vapid.publicKey}$`));
  const ping = await unlock(init.body, good);
  assert.deepEqual(ping, { title: 'REPLY · DRIVE C', body: 'hi there this is the reply', url: '/m/thread/11111111-2222-4333-8444-555555555555', tag: `bell:${ID}` });
  await assert.rejects(unlock(init.body, gone), 'another phone cannot read it');
  const done = s.calls.rpc.find(([name]) => name === 'notify_push_done');
  assert.deepEqual(done[1], { p_secret: LOCK, p_ok: [good.endpoint], p_gone: [gone.endpoint] });
});

test('a message in a group: MESSAGE · WHO IN THE GROUP, opening COMMS; nothing reported back when nothing got through', async () => {
  const vapid = await vapidPair();
  const p = await phone('https://updates.push.services.mozilla.com/wpush/v2/xyz');
  const row = { ...bellRow(p), kind: 'message', actor_name: 'Drive B', words: 'see you at nine', place: 'Night crew', thread_id: null };
  const s = stand([row], { [p.endpoint]: 500 }, vapid);
  const res = await handlePush(request({ [PUSH_LOCK_HEADER]: LOCK }, { source: 'message', id: ID }), s.deps);
  assert.deepEqual(await res.json(), { phones: 1, sent: 0, gone: 0, failed: 1 });
  assert.equal(s.calls.rpc.some(([name]) => name === 'notify_push_done'), false);
  const ping = await unlock(s.calls.sent[0][1].body, p);
  assert.deepEqual(ping, { title: 'MESSAGE · DRIVE B IN NIGHT CREW', body: 'see you at nine', url: '/m/comms', tag: `message:${ID}` });
});

test('what a ping says: words cut to 100, every kind opens a phone address, a two-person message names no group', () => {
  const long = 'x'.repeat(300);
  const base = { endpoint: '', p256dh: '', auth: '', actor_name: 'drive a', words: long, place: '', thread_id: null, invite_id: null, recommendation_id: null, room_id: null, href: null };
  assert.equal(pingFrom({ ...base, kind: 'tag', thread_id: '11111111-2222-4333-8444-555555555555' }, 'bell', ID).body.length, PING_WORDS_MAX);
  for (const extra of [
    { kind: 'invite', invite_id: '99999999-2222-4333-8444-555555555555' },
    { kind: 'letter', recommendation_id: '88888888-2222-4333-8444-555555555555' },
    { kind: 'live', room_id: '77777777-2222-4333-8444-555555555555' },
    { kind: 'comic', href: '/comic/1/2' },
    { kind: 'comic', href: 'https://evil.example/' },
    { kind: 'nonsense' },
  ]) {
    const ping = pingFrom({ ...base, ...extra }, 'bell', ID);
    assert.match(ping.url, /^\/m(\/|$)/, `${extra.kind} opens a phone address: ${ping.url}`);
  }
  assert.equal(pingFrom({ ...base, kind: 'live', room_id: '77777777-2222-4333-8444-555555555555' }, 'bell', ID).url, '/m/room/77777777-2222-4333-8444-555555555555');
  assert.equal(pingFrom({ ...base, kind: 'message', place: '' }, 'message', ID).title, 'MESSAGE · DRIVE A');
});

test('all of a member\'s phones are pinged at once: a slow phone does not hold the others up', async () => {
  const vapid = await vapidPair();
  const phones = await Promise.all([1, 2, 3, 4].map((n) => phone(`https://fcm.googleapis.com/fcm/send/p${n}`)));
  const s = stand(phones.map((p) => bellRow(p)), {}, vapid);
  let inFlight = 0;
  let most = 0;
  s.deps.send = async (endpoint) => {
    inFlight += 1;
    most = Math.max(most, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 200));
    inFlight -= 1;
    return 201;
  };
  const started = Date.now();
  const res = await handlePush(request({ [PUSH_LOCK_HEADER]: LOCK }, { source: 'bell', id: ID }), s.deps);
  assert.deepEqual(await res.json(), { phones: 4, sent: 4, gone: 0, failed: 0 });
  assert.equal(most, 4, 'all four sent together');
  assert.ok(Date.now() - started < 700, `took ${Date.now() - started} ms`);
});

test('the key route hands out the public half only: never the private half, never anything that is not a key', async () => {
  const { GET } = require(`${OUT}/api/push/key/route.js`);
  const vapid = await vapidPair();
  const before = { pub: process.env.VAPID_PUBLIC_KEY, priv: process.env.VAPID_PRIVATE_KEY };
  try {
    process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
    process.env.VAPID_PRIVATE_KEY = vapid.privateKey;
    const res = GET();
    const text = await res.text();
    assert.deepEqual(JSON.parse(text), { key: vapid.publicKey });
    assert.equal(text.includes(vapid.privateKey), false, 'the private half never appears in its answer');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    process.env.VAPID_PUBLIC_KEY = vapid.privateKey; // a private half put in the wrong line is too short to pass as a key
    assert.deepEqual(await GET().json(), { key: null });
    delete process.env.VAPID_PUBLIC_KEY;
    assert.deepEqual(await GET().json(), { key: null });
  } finally {
    for (const [name, value] of [['VAPID_PUBLIC_KEY', before.pub], ['VAPID_PRIVATE_KEY', before.priv]]) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('push service addresses: Google, Mozilla, Apple and Microsoft only, https, no port or login', () => {
  for (const ok of ['https://fcm.googleapis.com/fcm/send/a', 'https://android.googleapis.com/gcm/send/a', 'https://updates.push.services.mozilla.com/wpush/v2/a', 'https://web.push.apple.com/a', 'https://wns2-par02p.notify.windows.com/w/?token=a']) assert.equal(isPushEndpoint(ok), true, ok);
  for (const no of ['http://fcm.googleapis.com/a', 'https://evil.example/a', 'https://push.apple.com.evil.example/a', 'https://.push.apple.com/a', 'https://fcm.googleapis.com:8443/a', 'https://u:p@fcm.googleapis.com/a', 'https://notify.windows.com/a', `https://fcm.googleapis.com/${'a'.repeat(1000)}`, 42, null]) assert.equal(isPushEndpoint(no), false, String(no));
});

(async () => {
  for (const [name, fn] of tests) {
    try {
      await fn();
      console.log(`ok   ${name}`);
    } catch (error) {
      failures += 1;
      console.log(`FAIL ${name}\n     ${error.message}`);
    }
  }
  if (failures > 0) {
    console.log(`\n${failures} failed`);
    process.exit(1);
  }
  console.log('\ncheck-pings-route: all passed');
})();
