/*
 * SPEC-search-everything.md, push 3: sites' own logos, fetched by SERVER (app/lib/web/icons/). Offline: a made-up internet.
 *   npx tsc app/api/web/icon/route.ts app/lib/web/icons/helper.ts app/lib/web/icons/judge.ts app/lib/web/icons/page-links.ts app/lib/web/icons/hosts.ts --rootDir app --outDir Temp/out-search-icons --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-search-icons.cjs
 *   node Temp/check-search-icons.cjs --prove   breaks the code one way at a time: each must go red
 *
 * Holds: a house address (the first hop or a redirect), SVG (packed or not), a page, a huge file, an .ico that lies or lays
 * its pictures over one another, and a host this server never sent (no pass) are all refused; every reader gets logos; a
 * site is visited at most once, whatever it answers, and after months or a restart; icons come from the site itself over
 * https; a PNG is preferred; the day's cap (every hop counted), one visitor's share and a refusing site hold.
 */
const assert = require('node:assert/strict');
const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const path = require('node:path');

const at = process.argv.indexOf('--out');
const OUT = at === -1 ? path.join(__dirname, 'out-search-icons') : process.argv[at + 1];
const JUDGE = 'lib/web/icons/judge.js';
const HELPER = 'lib/web/icons/helper.js';
const LINKS = 'lib/web/icons/page-links.js';

/** Each: the file, what is taken out, what stands there instead. */
const MUTANTS = {
  pass: [HELPER, '!platform && passes[host] !== passOf(host)', 'false'],
  once: [HELPER, 'note === undefined || (note.key', 'true || (note.key'],
  nosecret: [HELPER, '/^[0-9a-f]{64}$/', '/^/'],
  forgets: [HELPER, 'Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY', 'undefined, undefined'],
  share: [HELPER, '(platform || mayVisit())', 'true'],
  secretname: ['lib/web/pictures/store.js', '.update(salt)', ''],
  ending: [HELPER, "rest.includes('.') &&", ''],
  elsewhere: [HELPER, 'to !== own &&', 'false &&'],
  signature: [JUDGE, '!(isIco(body) || isPicture(body))', 'false'],
  overlap: [JUDGE, 'from >= spans[n - 1][1]', 'true'],
  cap: [HELPER, 'used >= cap ||', 'false ||'],
  share: [HELPER, 'channel !== null && used >= Math.floor', 'false && used >= Math.floor'],
  rest: [HELPER, 'REFUSALS.includes(answer.status)', 'false'],
  big: [JUDGE, 'body.length > exports.ICON_BYTES ||', ''],
  bomb: [JUDGE, 'width > ICO_SIDE_MOST ||', ''],
  time: [JUDGE, '{ timeout: ms }', '{}'],
  small: [JUDGE, 'width < LEAST ||', ''],
  png: [LINKS, 'icons.filter((icon) => icon.png)', 'icons.filter(() => false)'],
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

const sharp = require('sharp');
const { keepableIcon, icoBounded, within, ICON_BYTES } = require(path.join(OUT, JUDGE));
const { iconCandidates } = require(path.join(OUT, LINKS));
const { createIconHelper } = require(path.join(OUT, HELPER));
const { siteLogo, ICON_HOST } = require(path.join(OUT, 'lib/web/icons/hosts.js'));

/** A plain square PNG, noisy enough to be a picture. */
const png = (side) => sharp({ create: { width: side, height: side, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();

/** An .ico holding these images, each as its bytes and the side its list says. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ side, data }, n) => {
    head.writeUInt8(side % 256, 6 + n * 16);
    head.writeUInt8(side % 256, 6 + n * 16 + 1);
    head.writeUInt16LE(1, 6 + n * 16 + 4);
    head.writeUInt16LE(32, 6 + n * 16 + 6);
    head.writeUInt32LE(data.length, 6 + n * 16 + 8);
    head.writeUInt32LE(offset, 6 + n * 16 + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((image) => image.data)]);
}

/** A 32-bit bitmap as an .ico holds it: its header, then the pixels (claimed sizes may lie). */
function bmp(side, claimed = side) {
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeUInt32LE(claimed, 4);
  header.writeUInt32LE(side * 2, 8);
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  return Buffer.concat([header, Buffer.alloc(side * side * 4, 180), Buffer.alloc(Math.ceil(side / 32) * 4 * side)]);
}

async function main() {
  /* The judge ------------------------------------------------------------------------------------------------ */
  const good = await png(48);
  const kept = await keepableIcon(good);
  assert.ok(kept !== null && (await sharp(kept).metadata()).format === 'webp', 'a PNG is kept, drawn again as WebP');
  assert.ok((await keepableIcon(ico([{ side: 32, data: await png(32) }]))) !== null, 'an .ico holding a PNG');
  const bitmap = await keepableIcon(ico([{ side: 32, data: bmp(32) }]));
  assert.ok(bitmap !== null && (await sharp(bitmap).metadata()).width === 32, 'an .ico holding a bitmap');
  assert.equal(await keepableIcon(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"></svg>')), null, 'no SVG');
  assert.equal(await keepableIcon(Buffer.from('<?xml version="1.0"?><svg width="64" height="64"></svg>')), null, 'nor SVG with a preamble');
  assert.equal(await keepableIcon(require('node:zlib').gzipSync(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"></svg>'))), null, 'nor SVG packed up');
  assert.equal(await keepableIcon(Buffer.from('<!doctype html><p>no</p>')), null, 'nor a page');
  assert.equal(await keepableIcon(await sharp({ create: { width: 32, height: 32, channels: 3, background: { r: 9, g: 9, b: 9 } } }).tiff().toBuffer()), null, 'nor a kind the decoder could open but is not one of the five');
  assert.equal(await keepableIcon(Buffer.concat([good, Buffer.alloc(ICON_BYTES)])), null, 'nor a huge file');
  assert.equal(await keepableIcon(await sharp({ create: { width: 8, height: 32, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).png().toBuffer()), null, 'nor a sliver');
  assert.equal(icoBounded(ico([{ side: 32, data: bmp(32, 600) }])), false, 'a bitmap claiming 600 across is refused before it is decoded');
  assert.equal(await keepableIcon(ico([{ side: 32, data: bmp(32, 100_000) }])), null);
  const claim = (side) => { const data = bmp(16); data.writeUInt32LE(side, 4); data.writeUInt32LE(side * 2, 8); return data; };
  assert.equal(icoBounded(ico([{ side: 0, data: claim(400) }, { side: 0, data: claim(400) }])), false, 'nor pictures that add up to too much');
  const overlapped = ico([{ side: 16, data: bmp(16) }, { side: 16, data: bmp(16) }]);
  overlapped.writeUInt32LE(overlapped.readUInt32LE(6 + 12), 6 + 16 + 12);
  assert.equal(icoBounded(overlapped), false, 'nor two laid over one another');
  assert.equal(icoBounded(ico(Array.from({ length: 40 }, () => ({ side: 16, data: bmp(16) })))), false, 'nor a list of forty');
  assert.equal(icoBounded(ico([{ side: 32, data: bmp(32) }]).subarray(0, 100)), false, 'nor one cut short');
  assert.equal(icoBounded(ico([{ side: 32, data: bmp(32) }])), true);
  assert.throws(() => within(() => { const end = Date.now() + 3_000; while (Date.now() < end); }, 100), /timed out/i, 'decoding is stopped, not waited for');

  /* The page's icons ------------------------------------------------------------------------------------------ */
  const html = '<head><link rel="shortcut icon" href="/a.ico"><link rel="icon" type="image/svg+xml" href="/s.svg"><link href="img/p32.png" sizes="32x32" rel="icon"><link rel="apple-touch-icon" href="https://cdn.example.org/t.png" sizes="180x180"><link rel="stylesheet" href="/x.css"></head>';
  assert.deepEqual(iconCandidates(html, 'https://synth.museum/'), ['https://cdn.example.org/t.png', 'https://synth.museum/img/p32.png', 'https://synth.museum/favicon.ico'], 'PNGs first, then favicon.ico, never SVG');
  assert.deepEqual(iconCandidates('<head></head>', 'https://synth.museum/x/'), ['https://synth.museum/favicon.ico']);
  assert.ok(ICON_HOST.test('synth.museum') && !ICON_HOST.test('192.168.1.1') && !ICON_HOST.test('a.com/x') && !ICON_HOST.test('localhost'), 'hosts are names');
  assert.deepEqual(siteLogo('https://www.synth.museum/moog'), { host: 'www.synth.museum', letters: 'SY' });

  /* The helper ------------------------------------------------------------------------------------------------ */
  const dir = mkdtempSync(path.join(tmpdir(), 'debaser-icons-'));
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
  const calls = [];
  const image = (body, type = 'image/png') => () => new Response(new Uint8Array(body), { headers: { 'content-type': type } });
  const page = (body) => () => new Response(body, { headers: { 'content-type': 'text/html' } });
  const redirect = (to) => () => new Response(null, { status: 302, headers: { location: to } });
  const huge = await png(64);
  const pages = {
    'https://synth.museum/': page('<link rel="icon" type="image/png" href="/logo.png">'),
    'https://synth.museum/logo.png': image(good),
    'https://house.org/favicon.ico': image(good),
    'https://bounce.org/favicon.ico': redirect('http://127.0.0.1/favicon.ico'),
    'https://bounce2.org/favicon.ico': redirect('http://192.168.1.10/x.png'),
    'https://big.org/favicon.ico': image(Buffer.concat([huge, Buffer.alloc(ICON_BYTES)])),
    'https://vector.org/favicon.ico': image(Buffer.from('<svg width="64" height="64"></svg>'), 'image/svg+xml'),
    'https://unsent.org/favicon.ico': image(good),
    'https://shut.org/': () => new Response('no', { status: 403, headers: { 'content-type': 'text/html' } }),
    'https://shut.org/favicon.ico': image(good),
    'https://points.org/': page('<link rel="icon" type="image/png" href="https://victim.org/x.png?q=1">'),
    'https://points.org/favicon.ico': redirect('https://victim.org/y.png'),
    'https://victim.org/x.png?q=1': image(good),
    'https://victim.org/y.png': image(good),
    'https://plain.org/favicon.ico': redirect('http://plain.org/favicon.png'),
    'https://www.youtube.com/favicon.ico': image(good),
  };
  const way = {
    resolve: async (name) => (name === 'house.org' ? ['192.168.1.20'] : ['93.184.216.34']),
    connect: async (url) => {
      calls.push(url.href);
      const answer = pages[url.href];
      return answer === undefined ? new Response('gone', { status: 404, headers: { 'content-type': 'text/html' } }) : answer();
    },
    homeAddress: async () => '81.2.3.4',
  };
  let clock = Date.parse('2026-12-24T12:00:00Z');
  const make = (cap) => createIconHelper({ way, dir, cap, now: () => clock, sleep: async () => undefined });
  const helper = make();
  const hosts = ['synth.museum', 'house.org', 'bounce.org', 'bounce2.org', 'big.org', 'vector.org', 'shut.org', 'points.org', 'plain.org'];
  const passes = await helper.passes(hosts);
  assert.equal(Object.keys(passes).length, hosts.length, 'a pass for each host a search sends');
  // Without the pass (or with another host's), a web site is neither visited nor answered.
  await helper.asked([...hosts, 'unsent.org']);
  await helper.asked(['unsent.org'], { 'unsent.org': passes['synth.museum'] });
  await helper.idle();
  assert.equal(calls.length, 0, 'no pass, no visit');
  assert.deepEqual(await helper.asked([...hosts, 'unsent.org'], passes), {}, 'nothing held yet, and nobody waits');
  await helper.idle();
  const held = await helper.asked([...hosts, 'unsent.org'], passes);
  assert.deepEqual(Object.keys(held), ['synth.museum'], 'only the good one is held');
  assert.deepEqual(await helper.asked(['synth.museum']), {}, 'and nobody learns it is held without its pass');
  assert.ok(!calls.some((url) => url.includes('unsent.org')), 'a host no search sent is never visited');
  assert.ok(!calls.some((url) => /127\.0\.0\.1|192\.168\./.test(url)), 'no house address is ever asked, by name or by redirect');
  assert.ok(!calls.includes('https://house.org/favicon.ico'), 'a name that resolves into the house is not asked');
  assert.ok((await sharp(await helper.copy(held['synth.museum'])).metadata()).format === 'webp', 'our own copy, as WebP');
  assert.equal(await helper.copy('../../x'), null, 'only names of ours');
  const plain = require('node:crypto').createHash('sha256').update(await keepableIcon(good)).digest('hex').slice(0, 32);
  assert.notEqual(held['synth.museum'], plain, "a copy's name can't be worked out from the icon");
  assert.ok(!calls.includes('https://shut.org/favicon.ico'), 'a site that said go away is asked nothing more');
  assert.ok(!calls.some((url) => url.includes('victim.org')), "a page can't send SERVER to another site, by a link or a redirect");
  assert.ok(!calls.some((url) => url.startsWith('http://')), 'https only, redirects too');
  await helper.asked(['www.youtube.com']);
  await helper.idle();
  assert.deepEqual(Object.keys(await helper.asked(['www.youtube.com'])), ['www.youtube.com'], "a platform's logo needs no pass");

  // Once, for good: asked again months later, by a restarted site, nobody is visited again.
  calls.length = 0;
  clock += 100 * 86_400_000;
  const later = make();
  await later.asked(hosts, passes);
  await later.idle();
  assert.equal(calls.length, 0, 'every site was visited at most once');
  assert.deepEqual(Object.keys(await later.asked(['synth.museum'], passes)), ['synth.museum'], 'and its copy is still here');
  assert.deepEqual(Object.keys(await later.asked(['www.synth.museum'], await later.passes(['www.synth.museum']))), ['www.synth.museum'], 'with www or without, one site');

  // Not reached (nobody answers): tried again a day later, and not before.
  pages['https://asleep.org/'] = () => { throw new Error('no route'); };
  pages['https://asleep.org/favicon.ico'] = () => { throw new Error('no route'); };
  const asleep = await later.passes(['asleep.org']);
  await later.asked(['asleep.org'], asleep);
  await later.idle();
  calls.length = 0;
  clock += 3_600_000;
  await later.asked(['asleep.org'], asleep);
  await later.idle();
  assert.equal(calls.length, 0, 'not again within the day');
  clock += 24 * 3_600_000;
  await later.asked(['asleep.org'], asleep);
  await later.idle();
  assert.ok(calls.length > 0, 'but the next day it is');
  calls.length = 0;

  // A secret file cut short by a power cut is made anew, never an empty one.
  const cut = mkdtempSync(path.join(tmpdir(), 'debaser-icons-cut-'));
  process.on('exit', () => rmSync(cut, { recursive: true, force: true }));
  writeFileSync(path.join(cut, 'names.secret'), '');
  const mended = createIconHelper({ way, dir: cut, now: () => clock, sleep: async () => undefined });
  const forged = require('node:crypto').createHmac('sha256', '').update('pass:forged.org').digest('hex').slice(0, 32);
  assert.notEqual((await mended.passes(['forged.org']))['forged.org'], forged, 'a pass nobody can make without the secret');
  assert.match(readFileSync(path.join(cut, 'names.secret'), 'utf8'), /^[0-9a-f]{64}$/);

  // One visitor's share: the rest of their new sites wait for another day.
  let share = 1;
  const limited = make();
  const two = await limited.passes(['one.org', 'two.org']);
  await limited.asked(['one.org', 'two.org'], two, () => share-- > 0);
  await limited.idle();
  assert.ok(calls.some((url) => url.includes('one.org')) && !calls.some((url) => url.includes('two.org')), "a visitor's share is held");

  // The day's cap holds through a restart.
  calls.length = 0;
  clock += 1000;
  const small = make(1);
  const fresh = await small.passes(['fresh.org', 'fresh2.org']);
  await small.asked(['fresh.org', 'fresh2.org'], fresh);
  await small.idle();
  assert.equal(calls.length, 0, "today's cap is spent: nothing more is fetched");

  // Channel pictures stop at two thirds of the day, so web sites' logos keep their share.
  const own = mkdtempSync(path.join(tmpdir(), 'debaser-icons-share-'));
  process.on('exit', () => rmSync(own, { recursive: true, force: true }));
  const third = createIconHelper({ way, dir: own, cap: 3, now: () => clock, sleep: async () => undefined });
  for (const name of ['a', 'b', 'c']) pages[`https://yt3.ggpht.com/${name}`] = image(good);
  const refs = await third.channelRefs(['a', 'b', 'c'].map((name) => ({ id: name, address: `https://yt3.ggpht.com/${name}`, itemHost: 'youtu.be' })));
  calls.length = 0;
  await third.asked([], {}, () => true, Object.values(refs));
  await third.idle();
  assert.equal(calls.length, 2, 'channels stop at two thirds of the day');
  await third.asked(['synth.museum'], await third.passes(['synth.museum']));
  await third.idle();
  assert.ok(calls.includes('https://synth.museum/'), "and a site's logo is still looked for");

  const { refusesFor } = require(path.join(OUT, HELPER));
  assert.ok(refusesFor('www.com')(new URL('https://other.com/x')) !== null, 'www.com is not every .com');
  assert.ok(refusesFor('www.shop.co.uk')(new URL('https://static.shop.co.uk/x')) === null, "a site's own subdomain");
  assert.ok(refusesFor('www.co.uk')(new URL('https://bank.co.uk/x')) !== null, 'nor every .co.uk');

  console.log('search icons: house addresses, SVG, bombs, huge files and unsent hosts refused; caps and rests hold - all pass');
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
