// The phone pings key (scripts/setup/pings-key.ps1, R1130-71 pings): run on synthetic copies in a scratch folder, never the
// real .env.local or site.env, with made-up lines only. Proves: both files get VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY, the
// same pair in each; every other line and the line endings are kept; a copy of each file is made first; the done-file holds
// the time and no key; a second run without -Replace yes changes nothing; and the pair is one the ping package signs and
// locks a ping with (@block65/webcrypto-web-push), checked by verifying its signature with the public half.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const script = path.resolve(__dirname, '..', 'scripts', 'setup', 'pings-key.ps1');
let failures = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pings-key-'));
const envFile = path.join(dir, 'env.local');
const siteEnv = path.join(dir, 'site.env');
const done = path.join(dir, 'done.txt');
const ENV_BEFORE = 'FAKE_ONE=alpha\r\nVAPID_PRIVATE_KEYS_NOT=keep me\r\nFAKE_TWO=beta\r\n';
const SITE_BEFORE = 'HOST_FAKE=1\nOTHER=two\n';
fs.writeFileSync(envFile, ENV_BEFORE);
fs.writeFileSync(siteEnv, SITE_BEFORE);

const run = (replace) =>
  spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-EnvFile', envFile, '-SiteEnv', siteEnv, '-Done', done, '-Replace', replace, '-Rebuild', 'no'], { encoding: 'utf8' });
const linesOf = (text) => Object.fromEntries(text.split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const b64u = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

let first;
test('first run: both files get the same pair, everything else kept as it was, a copy of each first, no key on screen', () => {
  first = run('no');
  assert.equal(first.status, 0, first.stdout + first.stderr);
  const env = fs.readFileSync(envFile, 'utf8');
  const site = fs.readFileSync(siteEnv, 'utf8');
  assert.ok(env.startsWith(ENV_BEFORE), 'the old .env.local lines are untouched, CRLF kept');
  assert.ok(site.startsWith(SITE_BEFORE), 'the old site.env lines are untouched, LF kept');
  assert.match(env, /\r\nVAPID_PUBLIC_KEY=[A-Za-z0-9_-]{87}\r\nVAPID_PRIVATE_KEY=[A-Za-z0-9_-]{43}\r\n$/);
  assert.match(site, /\nVAPID_PUBLIC_KEY=[A-Za-z0-9_-]{87}\nVAPID_PRIVATE_KEY=[A-Za-z0-9_-]{43}\n$/);
  const a = linesOf(env);
  const b = linesOf(site);
  assert.equal(a.VAPID_PUBLIC_KEY, b.VAPID_PUBLIC_KEY);
  assert.equal(a.VAPID_PRIVATE_KEY, b.VAPID_PRIVATE_KEY);
  assert.equal(b64u(a.VAPID_PUBLIC_KEY).length, 65);
  assert.equal(b64u(a.VAPID_PUBLIC_KEY)[0], 4, 'an uncompressed P-256 point');
  assert.equal(b64u(a.VAPID_PRIVATE_KEY).length, 32);
  const copies = fs.readdirSync(dir).filter((f) => f.includes('.before-pings-key-'));
  assert.equal(copies.length, 2);
  for (const c of copies) assert.ok([ENV_BEFORE, SITE_BEFORE].includes(fs.readFileSync(path.join(dir, c), 'utf8')), 'each copy is its file as it was');
  for (const value of [a.VAPID_PUBLIC_KEY, a.VAPID_PRIVATE_KEY]) assert.ok(!first.stdout.includes(value) && !first.stderr.includes(value), 'no key on screen');
  const doneText = fs.readFileSync(done, 'utf8');
  assert.match(doneText, /^Phone pings key made at \d{4}-\d\d-\d\d \d\d:\d\d:\d\dZ/);
  assert.ok(!doneText.includes(a.VAPID_PUBLIC_KEY) && !doneText.includes(a.VAPID_PRIVATE_KEY), 'no key in the done-file');
});

test('a second run, not asked to replace: nothing changes', () => {
  const env = fs.readFileSync(envFile, 'utf8');
  const site = fs.readFileSync(siteEnv, 'utf8');
  const again = run('no');
  assert.equal(again.status, 0);
  assert.match(again.stdout, /Nothing was changed/);
  assert.equal(fs.readFileSync(envFile, 'utf8'), env);
  assert.equal(fs.readFileSync(siteEnv, 'utf8'), site);
});

test('asked to replace: a new pair, each name once, the other lines still kept', () => {
  const before = linesOf(fs.readFileSync(envFile, 'utf8'));
  const again = run('yes');
  assert.equal(again.status, 0, again.stdout + again.stderr);
  const env = fs.readFileSync(envFile, 'utf8');
  const after = linesOf(env);
  assert.notEqual(after.VAPID_PRIVATE_KEY, before.VAPID_PRIVATE_KEY);
  assert.equal(env.match(/^VAPID_PRIVATE_KEY=/gm).length, 1);
  assert.equal(env.match(/^VAPID_PUBLIC_KEY=/gm).length, 1);
  assert.ok(env.startsWith(ENV_BEFORE));
});

test('the pair is one the ping package signs and locks a ping with', async () => {
  const { buildPushPayload } = await import('@block65/webcrypto-web-push');
  const keys = linesOf(fs.readFileSync(siteEnv, 'utf8'));
  // A made-up phone: its own P-256 pair and auth secret, as a browser's PushManager would give.
  const phone = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const phonePub = Buffer.from(await crypto.subtle.exportKey('raw', phone.publicKey)).toString('base64url');
  const subscription = { endpoint: 'https://push.example.test/send/abc', expirationTime: null, keys: { p256dh: phonePub, auth: Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url') } };
  const payload = await buildPushPayload({ data: '{"kind":"REPLY"}', options: { ttl: 60 } }, subscription, { subject: 'https://debaser.site', publicKey: keys.VAPID_PUBLIC_KEY, privateKey: keys.VAPID_PRIVATE_KEY });
  const auth = payload.headers.authorization ?? payload.headers.Authorization;
  const m = /^vapid t=([^,]+), k=(.+)$/.exec(auth);
  assert.ok(m, 'a vapid authorization header');
  assert.equal(m[2], keys.VAPID_PUBLIC_KEY);
  const [h, p, s] = m[1].split('.');
  const pub = b64u(keys.VAPID_PUBLIC_KEY);
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64u(s), Buffer.from(`${h}.${p}`)), 'the signature checks with the public half');
  assert.equal(JSON.parse(b64u(p).toString()).aud, 'https://push.example.test');
  assert.ok(payload.body.byteLength > 0, 'a locked body');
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
  fs.rmSync(dir, { recursive: true, force: true });
  if (failures > 0) {
    console.log(`\n${failures} failed`);
    process.exit(1);
  }
  if (tests.length === 0) process.exit(1);
  console.log(`\ncheck-pings-key: all ${tests.length} passed`);
})();
