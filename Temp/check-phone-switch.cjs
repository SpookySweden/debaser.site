/*
 * The LAYOUT switch's forward address (SPEC-android-app.md, R1201-18), run from the root:
 *   npx tsc app/m/switch/route.ts --rootDir app --outDir Temp/phone-switch --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-phone-switch.cjs
 *
 * Seen live on 2026-12-01: behind the Cloudflare tunnel the server is asked at `localhost:3000`, so a forward built from
 * the request's own address sent every PHONE VIEW, DESKTOP and LAYOUT press to https://localhost:3000/m, a dead address
 * on the reader's phone. The local drives never saw it: there the server's own address is the right one. This calls
 * the real route as the tunnel asks it (a localhost address, the site's name only in the headers) and holds that the
 * forward is a path on this site, never a host, and that the cookie is still written.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { NextRequest } = require('next/server');

const { GET } = require(path.join(__dirname, 'phone-switch', 'm', 'switch', 'route.js'));

let failures = 0;
function check(name, fn) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${String(error.message).split('\n')[0]}`);
  }
}

const PHONE = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', 'sec-ch-ua-mobile': '?1' };
const SITE = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'sec-ch-ua-mobile': '?0' };
/** As the tunnel asks: the server's own address, the site's name in the forwarded headers. */
const ask = (search, headers) => GET(new NextRequest(`http://localhost:3000/m/switch${search}`, { headers: { ...headers, host: 'localhost:3000', 'x-forwarded-host': 'debaser.site', 'x-forwarded-proto': 'https' } }));

for (const [search, headers, where] of [
  ['?to=phone-view&next=%2Fm', PHONE, '/m/disc'],
  ['?to=phone-view&next=%2Fm', SITE, '/m'],
  ['?to=auto&next=%2Fm%2Fsettings', PHONE, '/m/disc/settings'],
  ['?to=desktop&next=%2Fforum', PHONE, '/forum'],
  ['?to=desktop&next=%2Fmedia%3Fq%3Dmoon', PHONE, '/media?q=moon'],
  ['?to=phone&next=%2Fm%2Fmedia', SITE, '/m/media'],
]) {
  check(`${search} (${headers === PHONE ? 'phone' : 'Desktop site'}) forwards to ${where} on this site, never to a host`, () => {
    const response = ask(search, headers);
    assert.equal(response.status, 307);
    const location = response.headers.get('location');
    assert.equal(location, where, `Location was ${location}`);
  });
}

check('an address that names another site goes to the phone or desktop home on this site, never away', () => {
  for (const next of ['https%3A%2F%2Fevil.example%2F', '%2F%2Fevil.example%2Fx', '%2F%5Cevil.example']) {
    const location = ask(`?to=desktop&next=${next}`, PHONE).headers.get('location') ?? '';
    assert.ok(location.startsWith('/') && !location.startsWith('//') && !location.includes('evil'), `${next} -> ${location}`);
  }
});

check('no `to` at all goes to /m on this site', () => {
  assert.equal(ask('', PHONE).headers.get('location'), '/m');
});

check('the choice is still written: DESKTOP VIEW saves the cookie, AUTOMATIC takes it away, and nothing is cached', () => {
  const desktop = ask('?to=desktop&next=%2Fforum', PHONE);
  assert.match(desktop.headers.get('set-cookie') ?? '', /debaser-layout=desktop;/);
  assert.equal(desktop.headers.get('cache-control'), 'private, no-store');
  assert.match(ask('?to=auto&next=%2Fm', PHONE).headers.get('set-cookie') ?? '', /debaser-layout=;.*Max-Age=0/i);
});

console.log(failures === 0 ? 'check-phone-switch: all passed' : `check-phone-switch: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
