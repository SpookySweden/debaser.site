/*
 * Who a per-visitor limit counts (2026-11-29). The site is reached through Cloudflare's tunnel, so the only address
 * header a visitor can't write is `cf-connecting-ip`; `x-forwarded-for` and `x-real-ip` are the caller's own words there,
 * and a limit that read them was dodged by making one up each time. Every limit reads one helper
 * (app/lib/net/visitor-address.ts). Offline; the two upload routes are asked with no file, so nothing is written.
 *   npx tsc app/lib/web/search/rate-limit.ts app/lib/leaguebot/route-helpers.ts app/api/media/upload/route.ts app/api/profile/avatar/route.ts app/api/web/youtube/about/route.ts --outDir Temp/out-visitor-address --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// The mock accounts and no key: no session to check, and nothing is asked of anybody outside.
delete process.env.NEXT_PUBLIC_AUTH_BACKEND;
delete process.env.YOUTUBE_API_KEY;
delete process.env.VERCEL;

const OUT = path.join(__dirname, 'out-visitor-address');
const { clientAddress } = require(path.join(OUT, 'lib/web/search/rate-limit.js'));
const { visitorOf } = require(path.join(OUT, 'lib/leaguebot/route-helpers.js'));
const mediaUpload = require(path.join(OUT, 'api/media/upload/route.js'));
const avatar = require(path.join(OUT, 'api/profile/avatar/route.js'));
const about = require(path.join(OUT, 'api/web/youtube/about/route.js'));

let passed = 0;
let failed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
}

const readers = {
  clientAddress: (headers) => clientAddress(new Headers(headers)),
  visitorOf: (headers) => visitorOf(new Request('https://debaser.site/x', { headers })),
};
/** Made up each time, as somebody dodging a limit would. */
const forged = (n) => ({ 'x-forwarded-for': `10.8.8.${n}`, 'x-real-ip': `10.9.9.${n}` });
const cloudflare = { 'cf-connecting-ip': '203.0.113.7' };

/** The statuses of `times` asks from one real visitor who makes up a new address each time. */
async function asks(times, ask) {
  const seen = [];
  for (let n = 0; n < times; n += 1) seen.push((await ask({ ...cloudflare, ...forged(n) })).status);
  return seen;
}

const upload = (route, path_) => (headers) => route.POST(new Request(`https://debaser.site${path_}`, { method: 'POST', headers, body: new FormData() }));

async function main() {
  for (const [name, read] of Object.entries(readers)) {
    await check(`${name}: Cloudflare's address wins over every made-up one`, () => {
      assert.equal(read({ ...cloudflare, ...forged(1) }), '203.0.113.7');
      assert.equal(read({ ...cloudflare, ...forged(2) }), '203.0.113.7');
    });
    await check(`${name}: without Cloudflare (a local server) the others still tell visitors apart`, () => {
      assert.equal(read({ 'x-real-ip': '198.51.100.4' }), '198.51.100.4');
      assert.equal(read({ 'x-forwarded-for': '198.51.100.5' }), '198.51.100.5');
      assert.equal(read({}), 'unknown');
    });
    await check(`${name}: an IPv6 household counts as one, by its /64`, () => {
      assert.equal(read({ 'cf-connecting-ip': '2001:db8:1:2:aaaa::1' }), read({ 'cf-connecting-ip': '2001:DB8:1:2:bbbb::9' }));
      assert.notEqual(read({ 'cf-connecting-ip': '2001:db8:1:2::1' }), read({ 'cf-connecting-ip': '2001:db8:1:3::1' }));
    });
  }

  await check('on Vercel (the kept way back, no Cloudflare in front) its header is the caller’s own and is not read', () => {
    process.env.VERCEL = '1';
    try {
      for (const read of Object.values(readers)) assert.equal(read({ ...cloudflare, 'x-real-ip': '198.51.100.4' }), '198.51.100.4');
    } finally {
      delete process.env.VERCEL;
    }
  });

  await check('the catalogue upload: 10 files, then refused, however many addresses are made up', async () => {
    const seen = await asks(12, upload(mediaUpload, '/api/media/upload'));
    assert.deepEqual(seen, [...Array(10).fill(400), 429, 429]);
  });

  await check('the avatar upload: 5 drawings, then refused, the same way', async () => {
    const seen = await asks(7, upload(avatar, '/api/profile/avatar'));
    assert.deepEqual(seen, [...Array(5).fill(400), 429, 429]);
  });

  await check('YouTube’s "what is this video": 30 a minute, then refused, the same way', async () => {
    const seen = await asks(32, (headers) => about.GET(new Request('https://debaser.site/api/web/youtube/about', { headers })));
    assert.deepEqual(seen, [...Array(30).fill(400), 429, 429]);
  });

  await check('no other file reads a visitor’s address for itself', () => {
    const root = path.join(__dirname, '..');
    const readsIt = /['"`](x-forwarded-for|x-real-ip|cf-connecting-ip|x-vercel-forwarded-for|true-client-ip)['"`]/i;
    const found = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.tsx?$/.test(entry.name) && readsIt.test(fs.readFileSync(full, 'utf8'))) found.push(path.relative(root, full).replaceAll('\\', '/'));
      }
    };
    walk(path.join(root, 'app'));
    assert.deepEqual(found, ['app/lib/net/visitor-address.ts']);
  });

  console.log(`${passed} visitor-address checks passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
