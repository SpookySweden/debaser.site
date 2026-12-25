/*
 * SPEC-search-everything.md, push 4: views, watching, downloads, size, quality and channel pictures, in SEARCH only.
 *   npx tsc app/api/web/search/route.ts app/lib/search/row-details.ts app/lib/web/icons/helper.ts app/lib/web/search/providers/facts.ts node_modules/next/types/global.d.ts --rootDir app --outDir Temp/out-search-facts --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-search-facts.cjs
 *   node Temp/check-search-facts.cjs --prove   breaks the code one way at a time: each must go red
 *
 * Holds: facts come from answers already asked for; no item carries a count; without details=1 the search route answers as
 * before; odd values are dropped; a channel's picture only from a platform's picture host or the video's own server, and the
 * browser gets a code, never the address; words still being typed (`typing=1`) spend nobody's daily allowance. Offline: a
 * made-up outside.
 */
const assert = require('node:assert/strict');
const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const path = require('node:path');

const at = process.argv.indexOf('--out');
const OUT = at === -1 ? path.join(__dirname, 'out-search-facts') : process.argv[at + 1];
const ROUTE = 'api/web/search/route.js';

const MUTANTS = {
  always: [ROUTE, 'if (!details)', 'if (false)'],
  noicons: ['lib/web/icons/helper.js', 'CHANNEL_HOSTS.has(url.hostname) ||', 'true ||'],
  again: ['lib/web/icons/helper.js', '!held || (!held.key', 'true || (!held.key'],
  retry: ['lib/web/icons/helper.js', "typeof held.next === 'number'", 'false'],
  odd: ['lib/web/source-facts.js', "facts.badge === '4K' ||", 'true ||'],
  thousands: ['lib/search/row-details.js', '[1e3, \'K\']', "[1e3, 'k']"],
  typedkey: [ROUTE, 'typing ? undefined : process.env.YOUTUBE_API_KEY', 'process.env.YOUTUBE_API_KEY'],
  typedbudget: [ROUTE, 'typing ? named.filter', 'false ? named.filter'],
};

if (process.argv.includes('--prove')) {
  let bad = 0;
  for (const [name, [file, from, to]] of Object.entries(MUTANTS)) {
    const out = `${OUT}-${name}`;
    rmSync(out, { recursive: true, force: true });
    cpSync(OUT, out, { recursive: true });
    const text = readFileSync(path.join(out, file), 'utf8');
    if (text.split(from).length !== 2) {
      bad += 1;
      console.log(`FAIL ${name}: "${from}" stands ${text.split(from).length - 1} times`);
    } else {
      writeFileSync(path.join(out, file), text.replace(from, () => to));
      const run = spawnSync(process.execPath, [__filename, '--out', out], { encoding: 'utf8', timeout: 120_000 });
      if (run.status !== 0 && /AssertionError/.test(run.stderr)) console.log(`red  ${name}`);
      else {
        bad += 1;
        console.log(`FAIL ${name}: ${run.status === 0 ? 'stayed green' : `crashed: ${run.stderr.slice(0, 300)}`}`);
      }
    }
    rmSync(out, { recursive: true, force: true });
  }
  console.log(bad === 0 ? `ok: all ${Object.keys(MUTANTS).length} breakages go red` : `${bad} NOT PROVED`);
  process.exit(bad === 0 ? 0 : 1);
}

async function main() {
  const dir = mkdtempSync(path.join(tmpdir(), 'debaser-facts-'));
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
  process.env.MEDIA_ICONS_DIR = path.join(dir, 'icons');
  process.env.MEDIA_PICTURES_DIR = path.join(dir, 'pictures');
  const facts = require(path.join(OUT, 'lib/web/search/providers/facts.js'));
  const { readFacts } = require(path.join(OUT, 'lib/web/source-facts.js'));
  const { detailsLine, withFacts } = require(path.join(OUT, 'lib/search/row-details.js'));
  const { createIconHelper } = require(path.join(OUT, 'lib/web/icons/helper.js'));

  /* What each source says ------------------------------------------------------------------------------- */
  const renderer = { viewCountText: { simpleText: '1,234,567 views' }, badges: [{ metadataBadgeRenderer: { label: '4K' } }], channelThumbnailSupportedRenderers: { channelThumbnailWithLinkRenderer: { thumbnail: { thumbnails: [{ url: 'https://yt3.ggpht.com/a=s68' }] } } } };
  assert.deepEqual(facts.youtubeFacts(renderer), { facts: { count: { n: 1234567, of: 'views' }, badge: '4K' }, icon: 'https://yt3.ggpht.com/a=s68' });
  assert.deepEqual(facts.youtubeFacts({ shortViewCountText: { runs: [{ text: '1.2M' }, { text: ' views' }] } }).facts.count, { n: 1200000, of: 'views' });
  assert.deepEqual(facts.youtubeFacts({ viewCountText: { simpleText: '56 watching' } }).facts.count, { n: 56, of: 'watching' });
  assert.deepEqual(facts.youtubeFacts({ viewCountText: { simpleText: 'No views' } }).facts, {});
  assert.deepEqual(facts.peertubeFacts({ views: 9, channel: { avatars: [{ width: 64, fileUrl: 'https://tube.org/a.png' }] } }), { facts: { count: { n: 9, of: 'views' } }, icon: 'https://tube.org/a.png' });
  assert.deepEqual(facts.archiveFacts({ downloads: 135610, item_size: '1500000000' }).facts, { count: { n: 135610, of: 'downloads' }, bytes: 1500000000 });
  assert.deepEqual(facts.fileFacts(4000, 3000, 2048).facts, { width: 4000, height: 3000, bytes: 2048 });
  assert.deepEqual(facts.twitchFacts(340, 'https://static-cdn.jtvnw.net/x.png'), { facts: { count: { n: 340, of: 'watching' } }, icon: 'https://static-cdn.jtvnw.net/x.png' });

  /* Read back and said ----------------------------------------------------------------------------------- */
  assert.deepEqual(readFacts({ count: { n: 3, of: 'likes' }, bytes: -1, width: 4, badge: '<b>', makerIcon: 'https://x', seeders: 4 }), {}, 'anything odd is dropped');
  const video = { kind: 'video', platform: 'youtube' };
  assert.equal(detailsLine(withFacts({ age: '3 yr', length: '10:02' }, video, { count: { n: 1234567, of: 'views' }, badge: '4K' })), '3 yr ago · 10:02 · 1.2M VIEWS · 4K');
  assert.equal(detailsLine(withFacts({}, video, { count: { n: 12400, of: 'downloads' }, width: 1920, height: 1080, bytes: 1_500_000_000 })), '12K DOWNLOADS · 1080p · 1.4 GB');
  assert.equal(detailsLine(withFacts({}, { kind: 'image' }, { width: 4000, height: 3000 })), '4000×3000', 'a picture says its dots');
  assert.equal(detailsLine(withFacts({ year: 1965 }, { kind: 'text', book: { editions: 12 } }, {})), '1965 · 12 EDITIONS');

  /* Channel pictures -------------------------------------------------------------------------------------- */
  const helper = createIconHelper({ way: null, dir: path.join(dir, 'channel'), sleep: async () => undefined });
  const refs = await helper.channelRefs([
    { id: 'a', address: 'https://yt3.ggpht.com/a', itemHost: 'youtu.be' },
    { id: 'b', address: 'https://tube.org/avatar.png', itemHost: 'tube.org' },
    { id: 'c', address: 'https://evil.org/x.png', itemHost: 'youtu.be' },
    { id: 'd', address: 'http://yt3.ggpht.com/a', itemHost: 'youtu.be' },
  ]);
  assert.deepEqual(Object.keys(refs).sort(), ['a', 'b'], "only a platform's picture host or the video's own server, over https");
  assert.ok(Object.values(refs).every((ref) => /^[0-9a-f]{32}$/.test(ref)), 'a code, never the address');

  // Fetched once and kept, its redirects held to its own host, never into the house.
  const calls = [];
  const sharp = require('sharp');
  const dot = await sharp({ create: { width: 48, height: 48, channels: 3, background: { r: 200, g: 0, b: 0 } } }).png().toBuffer();
  const way = {
    resolve: async () => ['93.184.216.34'],
    homeAddress: async () => '81.2.3.4',
    connect: async (url) => {
      calls.push(url.href);
      if (url.pathname === '/asleep' && clock < Date.parse('2026-12-25T00:00:00Z')) throw new Error('no route');
      if (url.pathname === '/away') return new Response(null, { status: 302, headers: { location: 'https://evil.org/x.png' } });
      if (url.pathname === '/house') return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/x.png' } });
      return new Response(new Uint8Array(dot), { headers: { 'content-type': 'image/png' } });
    },
  };
  let clock = Date.parse('2026-12-24T00:00:00Z');
  const fetcher = createIconHelper({ way, dir: path.join(dir, 'fetch'), now: () => clock, sleep: async () => undefined });
  const codes = await fetcher.channelRefs(['one', 'away', 'house'].map((name) => ({ id: name, address: `https://yt3.ggpht.com/${name}`, itemHost: 'youtu.be' })));
  const all = Object.values(codes);
  await fetcher.asked([], {}, () => true, all);
  await fetcher.idle();
  const held = await fetcher.asked([], {}, () => true, all);
  assert.deepEqual(Object.keys(held), [codes.one], 'the good one is kept');
  assert.ok(!calls.some((url) => /evil\.org|127\.0\.0\.1/.test(url)), 'no redirect leaves the host or reaches the house');
  calls.length = 0;
  await fetcher.asked([], {}, () => true, all);
  await fetcher.idle();
  assert.equal(calls.length, 0, 'each was fetched once');

  // Never reached: tried again a day later, not blanked for good.
  const { asleep } = await fetcher.channelRefs([{ id: 'asleep', address: 'https://yt3.ggpht.com/asleep', itemHost: 'youtu.be' }]);
  await fetcher.asked([], {}, () => true, [asleep]);
  await fetcher.idle();
  clock += 2 * 86_400_000;
  await fetcher.asked([], {}, () => true, [asleep]);
  await fetcher.idle();
  assert.deepEqual(Object.keys(await fetcher.asked([], {}, () => true, [asleep])), [asleep], 'the next day it is fetched and kept');

  /* The route ---------------------------------------------------------------------------------------------- */
  const docs = [{ identifier: 'night-film', title: 'Night film', mediatype: 'movies', publicdate: '2010-05-04T00:00:00Z', downloads: 135610, item_size: 1500000000 }];
  globalThis.fetch = async () => new Response(JSON.stringify({ response: { numFound: 1, docs } }), { headers: { 'content-type': 'application/json' } });
  const route = require(path.join(OUT, ROUTE));
  const ask = async (more) => (await route.GET(new Request(`https://debaser.site/api/web/search?q=night${more}&provider=internet_archive`, { headers: { 'cf-connecting-ip': '81.2.69.9' } }))).json();
  const plain = await ask('');
  assert.deepEqual(Object.keys(plain).sort(), ['items', 'nextCursor', 'statuses'], 'MEDIA asks, and gets what it always got');
  assert.ok(!/135610|1500000000/.test(JSON.stringify(plain)), 'no count and no size on any item');
  const detailed = await ask('&details=1');
  // (`fetchedAt` is the moment each ask read the answer.)
  const still = (items) => items.map(({ fetchedAt: _, ...item }) => item);
  assert.deepEqual(still(detailed.items), still(plain.items), 'the items are the same');
  assert.deepEqual(detailed.facts['internet_archive:night-film'], { count: { n: 135610, of: 'downloads' }, bytes: 1500000000 });

  /* As you type ---------------------------------------------------------------------------------------------- */
  // A made-up key, shaped like one; YouTube's keyless search is down, so the keyed one is what a full search falls to.
  process.env.YOUTUBE_API_KEY = 'k'.repeat(39);
  const went = [];
  globalThis.fetch = async (url) => {
    const to = new URL(url instanceof Request ? url.url : url);
    went.push(`${to.hostname}${to.pathname}`);
    throw new TypeError('down');
  };
  const words = async (more) => {
    went.length = 0;
    await route.GET(new Request(`https://debaser.site/api/web/search?q=daylight${more}`, { headers: { 'cf-connecting-ip': '81.2.69.10' } }));
    return { keyless: went.some((at) => at.startsWith('www.youtube.com/youtubei/')), keyed: went.some((at) => at.includes('/youtube/v3/')), openverse: went.some((at) => at.startsWith('api.openverse.org/')) };
  };
  assert.deepEqual(await words('&typing=1'), { keyless: true, keyed: false, openverse: false }, 'while typing: YouTube without its key, and no source with a daily allowance');
  assert.deepEqual(await words(''), { keyless: true, keyed: true, openverse: true }, 'searched with Enter: everything is asked');

  console.log('search facts: read from answers already sent, never on items, only with details=1, channel pictures by code, typing spends nothing - all pass');
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
