/*
 * The picture helper (app/lib/web/pictures/; THUMBNAILS plan part 2), offline: a pretend web on this machine answers for every site,
 * and the clock is the check's own:
 *   npx tsc app/lib/web/pictures/helper.ts app/lib/web/pictures/address.ts app/lib/web/brief/addresses.ts --outDir Temp/out-web-pictures --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node --strictNullChecks
 *
 * - a story's page is opened once, for its share picture; a small WebP copy is kept and the feed's answer carries it
 * - the feed never waits: its answer is made before any story is opened
 * - refused, and the symbol stays: a private address, a redirect to one, an SVG, a web page named .jpg, an endless file, a black
 *   picture, an icon, an adult page, GitHub's drawn card (it carries star counts)
 * - the same picture on three stories is called the site's; a podcast's own logo the show's
 * - a sound with no cover shows Freesound's drawing of its wave; at most 40 asks a day
 * - only a story the feed just named is ever opened; a paper, an unknown id or an address sent as an id never is
 * - two visits to one site are two seconds apart; a refusal rests the story a day; a page with none is looked at once more, 6 hours on
 * - what was found is still there after a restart; a missing drive or `off.txt` leaves MEDIA as it was
 * `--plant <name>` breaks one rule on purpose, and the check must fail (see PLANTS).
 */
const { createServer } = require('node:http');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const OUT = join(__dirname, '..', 'Temp', 'out-web-pictures', 'lib');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;

/** One rule broken in the compiled copy, in this run's memory only. */
const PLANTS = {
  blank: ['web/pictures/judge.js', 'stdev < BLANK_UNDER', 'stdev < -1'],
  counts: ['web/pictures/share.js', "NEVER.has(url.hostname)", 'false'],
  stranger: ['web/pictures/helper.js', 'const story = stories.get(id);', 'const story = stories.get(id) ?? (/^https:/.test(id) ? id : undefined);'],
  pause: ['web/pictures/helper.js', 'const BETWEEN_VISITS_MS = 2_000', 'const BETWEEN_VISITS_MS = 0'],
  label: ['web/pictures/helper.js', 'store.uses(key) >= 3', 'false'],
  private: ['web/safe-fetch.js', /if \(!addresses\.every\(/, 'if (false && !addresses.every('],
};
if (plant !== null) {
  const [file, from, to] = PLANTS[plant];
  const path = join(OUT, file);
  const Module = require('node:module');
  const plain = Module._extensions['.js'];
  Module._extensions['.js'] = (module, name) => {
    if (name !== path) return plain(module, name);
    const text = readFileSync(name, 'utf8');
    const broken = text.replace(from, to);
    if (broken === text) throw new Error(`the planted fault "${plant}" found nothing to break`);
    return module._compile(broken, name);
  };
}

const sharp = require('sharp');
const { createHelper } = require(join(OUT, 'web', 'pictures', 'helper.js'));
const { pictureLabel } = require(join(OUT, 'web', 'pictures', 'address.js'));
const { readingRowAddresses } = require(join(OUT, 'web', 'brief', 'addresses.js'));

let passed = 0;
const ok = (condition, message) => {
  if (!condition) throw new Error(message);
  passed += 1;
};

const story = (name, host, path = '/story') => ({
  kind: 'tech',
  item: { id: `tech:hn-${name}`, platform: 'tech', externalId: `hn-${name}`, kind: 'text', url: `https://${host}${path}`, canonicalUrl: `https://${host}${path}`, title: name, outlet: 'HACKER NEWS', publishedAt: '2026-12-19T00:00:00.000Z', fetchedAt: '2026-12-19T00:00:00.000Z' },
});
const head = (picture, more = '') => `<!doctype html><html><head><title>x</title>${more}<meta property="og:image" content="${picture}"></head><body>words</body></html>`;

async function main() {
  const noise = (width, height, seed) => {
    const dots = Buffer.alloc(width * height * 3);
    for (let i = 0; i < dots.length; i += 1) dots[i] = (i * seed + ((i / 7) | 0) * 31) % 256;
    return sharp(dots, { raw: { width, height, channels: 3 } }).jpeg().toBuffer();
  };
  const PHOTO = await noise(1200, 630, 17);
  // Each story its own photo: three with one would rightly be called the site's.
  const OTHER = await noise(900, 500, 29);
  const STILL = await noise(480, 360, 11);
  const LOGO = await noise(400, 400, 5);
  const ICON = await noise(64, 64, 3);
  const BLACK = await sharp({ create: { width: 800, height: 450, channels: 3, background: '#020202' } }).png().toBuffer();
  const WAVE = await sharp({ create: { width: 900, height: 201, channels: 3, background: '#000' } }).composite([{ input: Buffer.from('<svg width="900" height="201"><rect x="0" y="99" width="900" height="2" fill="#3f6"/></svg>') }]).png().toBuffer();

  const visits = [];
  const html = (text, status = 200) => ({ status, type: 'text/html; charset=utf-8', body: text });
  const jpeg = { status: 200, type: 'image/jpeg', body: PHOTO };
  const WEB = {
    'good.example.com/story': html(head('/share.jpg?w=1&amp;h=2')),
    'good.example.com/share.jpg?w=1&h=2': jpeg,
    'long.example.com/story': html(head('/a.jpg') + 'x'.repeat(3_000_000)),
    'long.example.com/a.jpg': { status: 200, type: 'image/jpeg', body: OTHER },
    'late.example.com/story': html(`<!doctype html><head><!--${'x'.repeat(300_000)}--><meta property="og:image" content="https://good.example.com/share.jpg?w=1&h=2">`),
    'moved.example.com/story': { status: 302, type: 'text/html', body: '', location: 'https://house.example.com/story' },
    'vector.example.com/story': html(head('/a.svg')),
    'vector.example.com/a.svg': { status: 200, type: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="500"/>' },
    'page.example.com/story': html(head('/a.jpg')),
    'page.example.com/a.jpg': { status: 200, type: 'image/jpeg', body: '<!doctype html><script>alert(1)</script>' },
    'endless.example.com/story': html(head('/a.jpg')),
    'endless.example.com/a.jpg': { status: 200, type: 'image/jpeg', endless: true },
    'black.example.com/story': html(head('/a.png')),
    'black.example.com/a.png': { status: 200, type: 'image/png', body: BLACK },
    'icon.example.com/story': html(head('/a.jpg')),
    'icon.example.com/a.jpg': { status: 200, type: 'image/jpeg', body: ICON },
    'adult.example.com/story': html(head('https://good.example.com/share.jpg?w=1&h=2', '<meta name="rating" content="adult">')),
    'github.com/me/thing': html(head('https://opengraph.githubassets.com/abc/me/thing')),
    'opengraph.githubassets.com/abc/me/thing': jpeg,
    'i.ytimg.com/vi/abcdefghijk/hqdefault.jpg': { status: 200, type: 'image/jpeg', body: STILL },
    'refused.example.com/story': html('no', 403),
    'down.example.com/story': html('broken', 500),
    'plain.example.com/story': html('<!doctype html><title>only words</title>'),
    'logo.example.com/1': html(head('/logo.jpg')),
    'logo.example.com/2': html(head('/logo.jpg')),
    'logo.example.com/3': html(head('/logo.jpg')),
    'logo.example.com/logo.jpg': { status: 200, type: 'image/jpeg', body: LOGO },
    'cdn.freesound.org/displays/401/401275_5121236_wave_L.png': { status: 200, type: 'image/png', body: WAVE },
  };
  const server = createServer((request, response) => {
    const answer = WEB[`${request.headers['x-host']}${request.url}`];
    if (!answer) return response.writeHead(404, { 'Content-Type': 'text/html' }).end('none');
    response.writeHead(answer.status, { 'Content-Type': answer.type, ...(answer.location ? { Location: answer.location } : {}) });
    if (!answer.endless) return response.end(answer.body);
    const pour = () => {
      while (response.write(Buffer.alloc(256 * 1024, 7)));
      response.once('drain', pour);
    };
    response.on('error', () => undefined);
    pour();
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();

  const dir = mkdtempSync(join(tmpdir(), 'pictures-check-'));
  try {
    let clock = Date.parse('2026-12-19T12:00:00Z');
    const way = {
      homeAddress: async () => '81.2.69.142',
      // Two names that lead inside the house, as a hostile story's would.
      resolve: async (name) => (name === 'house.example.com' ? ['192.168.1.10'] : ['93.184.216.34']),
      connect: async (url, address, init) => {
        visits.push({ at: clock, host: url.hostname, what: `${url.hostname}${url.pathname}`, address });
        return fetch(`http://127.0.0.1:${port}${url.pathname}${url.search}`, { redirect: 'manual', headers: { ...init.headers, 'X-Host': url.hostname }, signal: init.signal });
      },
    };
    const sounds = [];
    const openverse = async (address) => {
      sounds.push(address);
      const id = address.split('/').at(-2);
      const file = id.startsWith('0') ? 'https://cdn.freesound.org/previews/401/401275_5121236-hq.mp3' : 'https://example.com/song.mp3';
      return new Response(JSON.stringify({ id, mature: false, thumbnail: null, url: file }), { headers: { 'Content-Type': 'application/json' } });
    };
    const make = (more = {}) => createHelper({ way, dir, now: () => clock, sleep: async (ms) => void (clock += ms), fetch: openverse, ...more });
    const count = (what) => visits.filter((visit) => visit.what === what).length;

    const ROWS = [
      ...['good', 'long', 'late', 'moved', 'vector', 'page', 'endless', 'black', 'icon', 'adult', 'refused', 'down', 'plain'].map((name) => story(name, `${name}.example.com`)),
      story('house', 'house.example.com'),
      story('github', 'github.com', '/me/thing'),
      story('tube', 'www.youtube.com', '/watch?v=abcdefghijk'),
      ...[1, 2, 3].map((n) => story(`logo${n}`, 'logo.example.com', `/${n}`)),
      { kind: 'paper', item: { ...story('paper', 'arxiv.org').item, id: 'paper:arxiv-1', platform: 'paper', url: 'https://arxiv.org/abs/2611.18561v1', outlet: 'ARXIV' } },
    ];
    const helper = make();
    const started = Date.now();
    helper.feed(ROWS);
    const first = helper.filled(ROWS);
    ok(Date.now() - started < 100 && visits.length === 0, 'the feed is answered before any story is opened');
    ok(first.every((row) => row.item.thumbnailUrl === undefined), 'nothing is found yet, so every row is as it came');
    await helper.idle();

    const shown = (name, rows = helper.filled(ROWS)) => readingRowAddresses(rows.find((row) => row.item.externalId === `hn-${name}`).item).thumb;
    ok(/^\/api\/web\/picture\/[0-9a-f]{32}$/.test(shown('good') ?? ''), 'a story shows the picture its page names');
    const copy = await helper.copy(shown('good').split('/').at(-1));
    const about = await sharp(copy).metadata();
    ok(about.format === 'webp' && about.width === 480 && copy.byteLength < 200_000, 'what is kept is a small WebP, drawn again');
    ok(shown('long') !== null, 'a three-megabyte page is read to its head and cut, not refused');
    ok(shown('late') === null, 'nothing past the first quarter of a megabyte is read');
    ok(shown('tube') !== null && count('www.youtube.com/watch') === 0, "a YouTube story shows the video's still and its page is never opened");
    ok(shown('house') === null && shown('moved') === null && !visits.some((visit) => visit.address === '192.168.1.10'), 'a story that leads inside the house, at once or by a redirect, is never gone to');
    for (const [name, what] of [['vector', 'an SVG'], ['page', 'a web page named .jpg'], ['endless', 'an endless file'], ['black', 'a black picture'], ['icon', 'an icon'], ['adult', 'an adult page'], ['plain', 'a page that names none'], ['refused', 'a site that says no']]) ok(shown(name) === null, `${what} leaves the symbol`);
    ok(shown('github') === null && count('opengraph.githubassets.com/abc/me/thing') === 0, "GitHub's drawn card, with its star count, is not used");
    ok([1, 2, 3].every((n) => pictureLabel(shown(`logo${n}`)) === "SITE'S PICTURE") && shown('logo1') === shown('logo3'), "one picture on three stories is kept once and called the site's");
    ok(pictureLabel(shown('good')) === null, "a story's own picture has no label");
    ok(pictureLabel('https://hackerpublicradio.org/images/hpr_feed_small.png') === "SHOW'S PICTURE" && pictureLabel(null) === null, "a podcast's one logo is called the show's");
    ok(!visits.some((visit) => visit.host === 'arxiv.org'), 'a paper is not opened');
    const pages = visits.filter((visit) => /^logo\.example\.com\/\d$/.test(visit.what));
    ok(pages.length === 3 && pages.slice(1).every((visit, i) => visit.at - pages[i].at >= 2000), 'one site is visited once every two seconds at most');
    ok(ROWS.every((row) => count(new URL(row.item.url).hostname + new URL(row.item.url).pathname) <= 1), 'each story is opened once');

    for (const forged of ['https://evil.example/api/web/picture/0123456789abcdef0123456789abcdef', '/api/web/picture/../see', '/api/web/picture/x', '//evil.example/a.jpg', 'javascript:alert(1)']) ok(readingRowAddresses({ ...ROWS[0].item, thumbnailUrl: forged }).thumb === null, `a forged picture address is refused: ${forged}`);

    // Looked at again when due, and no sooner.
    const again = async (ms) => {
      clock += ms;
      helper.feed(ROWS);
      await helper.idle();
    };
    await again(5 * 60_000);
    ok(count('down.example.com/story') === 1 && count('plain.example.com/story') === 1, 'nothing is looked at again within five minutes');
    await again(6 * 60_000);
    ok(count('down.example.com/story') === 2 && count('refused.example.com/story') === 1, 'a broken site is tried again after ten minutes; one that said no is left alone');
    await again(6 * 3_600_000);
    ok(count('plain.example.com/story') === 2, 'a page with no picture is looked at once more after six hours');
    await again(20 * 3_600_000);
    ok(count('refused.example.com/story') === 2 && count('plain.example.com/story') === 2, 'a refusal rests a day, and a page with none twice is left');
    ok(count('good.example.com/story') === 1, 'a story with its picture is never opened again');

    // What a page asks for: ids only.
    const before = visits.length;
    ok(JSON.stringify(await helper.asked(['https://good.example.com/secret', 'tech:hn-unknown', '__proto__', 'paper:arxiv-1'])) === '{}', 'an id the feed never named gives nothing');
    await helper.idle();
    ok(visits.length === before, 'and nothing is opened for an id the feed never named');
    ok((await helper.asked(['tech:hn-good']))['tech:hn-good'] === shown('good'), 'a story asked for by its id gives its picture');

    const sound = (n) => `openverse:${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
    await helper.asked([sound(1), 'openverse:f0000000-0000-4000-8000-000000000000']);
    await helper.idle();
    const heard = (await helper.asked([sound(1)]))[sound(1)];
    const wave = await sharp(await helper.copy((heard ?? '').split('/').at(-1))).metadata().catch(() => ({}));
    ok(wave.width === 480 && wave.height === 270, "a sound with no cover shows Freesound's drawing of its wave, whole, in the card's shape");
    ok(Object.keys(await helper.asked(['openverse:f0000000-0000-4000-8000-000000000000'])).length === 0, 'a sound with neither keeps its symbol');
    await helper.asked(Array.from({ length: 80 }, (_, n) => sound(n + 10)));
    await helper.idle();
    ok(sounds.length === 40, `Openverse is asked at most 40 times a day (${sounds.length})`);

    // A second line, begun the moment the first ends, still keeps the pause.
    helper.feed([story('soon1', 'soon.example.com', '/1')]);
    await helper.idle();
    helper.feed([story('soon2', 'soon.example.com', '/2')]);
    await helper.idle();
    const soon = visits.filter((visit) => visit.host === 'soon.example.com');
    ok(soon.length === 2 && soon[1].at - soon[0].at >= 2000, 'the pause holds between one line and the next');

    // A restart: the same folder, read again.
    const restarted = make();
    await restarted.open();
    ok(shown('good', restarted.filled(ROWS)) === shown('good') && pictureLabel(shown('logo2', restarted.filled(ROWS))) === "SITE'S PICTURE", 'what was found is there after a restart, labels too');
    const then = visits.length;
    restarted.feed([ROWS[0]]);
    await restarted.idle();
    ok(visits.length === then, 'and is not looked for again');

    writeFileSync(join(dir, 'off.txt'), 'share-page\n');
    restarted.feed([story('new', 'good.example.com')]);
    await restarted.idle();
    ok(visits.length === then, 'off.txt switches a method off with no rebuild');

    writeFileSync(join(dir, 'a-file'), '');
    const lost = make({ dir: join(dir, 'a-file', 'gone') });
    lost.feed(ROWS);
    await lost.idle();
    ok(visits.length === then && (await lost.asked(['tech:hn-good']))['tech:hn-good'] === undefined && (await lost.copy('0'.repeat(32))) === null, 'with the drive missing nothing is opened and every card is as it was');
    console.log(`ok: ${passed} assertions (the picture helper)`);
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.log(`FAIL ${error.message}`);
  process.exit(1);
});
