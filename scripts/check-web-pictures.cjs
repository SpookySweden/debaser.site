/*
 * The picture helper (app/lib/web/pictures/; THUMBNAILS plan part 2), offline: a pretend web on this machine answers for every site,
 * and the clock is the check's own:
 *   npx tsc app/lib/web/pictures/helper.ts app/lib/web/pictures/address.ts app/lib/web/brief/addresses.ts app/lib/web/pictures/guard.ts --outDir Temp/out-web-pictures --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node --strictNullChecks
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
 * - the review's four: a card that asks again while its batch runs is not fetched twice (nor given up on), a site that says 429 is left
 *   alone for the day, a slow batch hands the rest back and tries two pictures a video, the day's cap counts every ask
 * - the second review's four: a site resting or not answering is no verdict on the item (no look spent), an API host that says 429
 *   rests for the day, the day's caps hold through a rebuild, and the PeerTube cap holds inside a batch
 * - the third review's five: an error that never changes spends a look, a picture host's 503 and a host that did not answer are no
 *   verdict however long the outage, a day's rest and the day's asks are kept through a rebuild and pruned by writing anew
 * - the final review's three: a story's picture, a YouTube still and a sound's wave on a site that is down, says 503 or TIMES OUT is no
 *   verdict on the story, however many hours it lasts
 * - Luke's guard, "only ids we sent" and "also trust the catalogue": an id nobody here handed out (made up) asks nobody and spends nothing;
 *   an id a search sent, one in the pool's files (read in the background, new files picked up later) or a saved row's is looked for; a
 *   pool that cannot be read closes only its own ids, once, in the log; what was read is kept on disk, so a start (the site is rebuilt
 *   about every half hour) allows the catalogue at once and reads only the files it has not seen
 * - the guard's coverage (review of piece 3): the saved stream is read whole, page by page; TAG STATION's never-saved results are read; a
 *   pooled sound (Openverse audio) is kept; one bad pool file costs only itself; what was read is written as it goes, ids first; the
 *   reader's own queries are held against a pretend Supabase; both of the search route's sent() calls are there
 * - the ring is kept on disk too (the site restarts about every half hour): a start allows the ids a search sent before it, five thousand at
 *   most, and a forged or half-written file lets in nothing that is not an id the helper looks for
 * - part 3, by an item's own id and nothing else: a PeerTube catalogue video (Sepia in batches of 20, its own copy first, then the
 *   video's own server's, one instance paced), a TVmaze show, a Wikidata film (TMDB poster, the site's own token, never echoed), a book
 *   (a cover any edition holds, its ISBN's, an archive scan, Gutenberg's); a hostile or missing answer leaves the symbol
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
  batch: ['web/pictures/helper.js', 'group.length < peertube_1.PT_SEARCH_COUNT', 'group.length < 1'],
  unlisted: ['web/search/providers/peertube.js', '!allowed.has(host) || str(record(video.channel)?.host) !== host', 'false || str(record(video.channel)?.host) !== host'],
  looseid: ['web/pictures/sources.js', 'Q[1-9][0-9]{0,11})$/', 'Q[1-9][0-9]{0,11})/'],
  order: ['web/pictures/helper.js', 'for (const address of addresses) {', 'for (const address of [...addresses].reverse()) {'],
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
const { createGuard, supabaseReader } = require(join(OUT, 'web', 'pictures', 'guard.js'));
const { encodePoolFile } = require(join(OUT, 'web', 'pool-files.js'));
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
  const POSTER = await noise(500, 750, 13);
  const FILLERS = await Promise.all(Array.from({ length: 20 }, (_, i) => noise(320, 180, 40 + i)));
  const BLACK = await sharp({ create: { width: 800, height: 450, channels: 3, background: '#020202' } }).png().toBuffer();
  const WAVE = await sharp({ create: { width: 900, height: 201, channels: 3, background: '#000' } }).composite([{ input: Buffer.from('<svg width="900" height="201"><rect x="0" y="99" width="900" height="2" fill="#3f6"/></svg>') }]).png().toBuffer();

  const uu = (n) => `${n.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`;
  let pt14Down = true;
  let hangOn = true;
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
    'out503.example.com/story': html(head('https://out503-img.example.com/a.jpg')),
    'out503-img.example.com/a.jpg': { status: 503, type: 'text/html', body: 'back soon' },
    'outhang.example.com/story': html(head('https://outhang-img.example.com/a.jpg')),
    'outhang-img.example.com/a.jpg': { status: 200, type: 'image/jpeg', body: OTHER },
    'i.ytimg.com/vi/zzzzzzzzzzz/hqdefault.jpg': { status: 503, type: 'text/html', body: 'back soon' },
    'cdn.freesound.org/displays/402/402999_1_wave_L.png': { status: 503, type: 'text/html', body: 'back soon' },
    'cdn.freesound.org/displays/401/401275_5121236_wave_L.png': { status: 200, type: 'image/png', body: WAVE },
    'sepiasearch.org/images-proxy/AAAAAAAAAAAAAAAA/BBBBBBBB/oneCCCCCCCC': jpeg,
    'sepiasearch.org/images-proxy/AAAAAAAAAAAAAAAA/BBBBBBBB/darkCCCCCCCC': { status: 200, type: 'image/png', body: BLACK },
    'pt2.example.net/lazy-static/thumbnails/00000002-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/jpeg', body: OTHER },
    'pt3.example.net/lazy-static/thumbnails/00000003-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/jpeg', body: STILL },
    'pt4.example.net/lazy-static/thumbnails/00000004-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/png', body: BLACK },
    'pt5.example.net/lazy-static/thumbnails/00000005-0000-4000-8000-000000000000.jpg': { status: 302, type: 'text/html', body: '', location: 'https://house.example.com/inside.jpg' },
    'evil.example.org/lazy-static/thumbnails/00000006-0000-4000-8000-000000000000.jpg': jpeg,
    'pt8.example.net/lazy-static/thumbnails/00000008-0000-4000-8000-000000000000.jpg': jpeg,
    'pt9.example.net/lazy-static/thumbnails/00000009-0000-4000-8000-000000000000.jpg': jpeg,
    'pt10.example.net/lazy-static/previews/0000000a-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/jpeg', body: LOGO },
    'static.tvmaze.com/uploads/images/original_untouched/1/1.jpg': { status: 200, type: 'image/jpeg', body: POSTER },
    'image.tmdb.org/t/p/w500/abcdefgh1234.jpg': { status: 200, type: 'image/jpeg', body: POSTER },
    'covers.openlibrary.org/b/id/12345-L.jpg': { status: 200, type: 'image/jpeg', body: POSTER },
    'pt14.example.net/lazy-static/thumbnails/00000258-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/jpeg', body: FILLERS[0] },
    'pt14.example.net/lazy-static/thumbnails/00000259-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/jpeg', body: FILLERS[1] },
    'pt15.example.net/lazy-static/thumbnails/000002bc-0000-4000-8000-000000000000.jpg': { status: 503, type: 'text/html', body: 'back soon' },
    'pt15.example.net/lazy-static/thumbnails/000002bd-0000-4000-8000-000000000000.jpg': { status: 503, type: 'text/html', body: 'back soon' },
    'covers.openlibrary.org/b/id/1010-L.jpg': { status: 200, type: 'image/jpeg', body: POSTER },
    'pt1.example.net/lazy-static/thumbnails/00000384-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/jpeg', body: FILLERS[4] },
    'pt1.example.net/lazy-static/thumbnails/00000386-0000-4000-8000-000000000000.jpg': { status: 200, type: 'image/jpeg', body: FILLERS[5] },
    'covers.openlibrary.org/b/id/777-L.jpg': { status: 429, type: 'text/html', body: 'slow down' },
    'covers.openlibrary.org/b/id/888-L.jpg': { status: 429, type: 'text/html', body: 'slow down' },
    'covers.openlibrary.org/b/id/99-L.jpg': { status: 200, type: 'image/gif', body: ICON },
    'covers.openlibrary.org/b/isbn/9780000000002-L.jpg?default=false': { status: 200, type: 'image/jpeg', body: OTHER },
    'covers.openlibrary.org/b/isbn/0123456789-L.jpg?default=false': { status: 200, type: 'image/jpeg', body: STILL },
    'www.gutenberg.org/cache/epub/77/pg77.cover.medium.jpg': { status: 200, type: 'image/jpeg', body: OTHER },
    ...Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`pt1.example.net/lazy-static/thumbnails/${uu(100 + i)}.jpg`, { status: 200, type: 'image/jpeg', body: FILLERS[i] }])),
    ...Object.fromEntries(Array.from({ length: 19 }, (_, i) => [`pt11.example.net/lazy-static/thumbnails/${uu(300 + i)}.jpg`, { status: 200, type: 'image/jpeg', body: FILLERS[i] }])),
    ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`pt12.example.net/lazy-static/thumbnails/${uu(400 + i)}.jpg`, { status: 429, type: 'text/html', body: 'slow down' }])),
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
        if (url.hostname === 'pt14.example.net' && pt14Down) throw new Error('nobody home');
        // A site that takes the call and never answers: the helper's own ten seconds end it.
        if (url.hostname === 'outhang-img.example.com' && hangOn) return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('stopped'))));
        visits.push({ at: clock, host: url.hostname, what: `${url.hostname}${url.pathname}`, address });
        if (url.hostname === 'pt13.example.net') clock += 15_000;
        return fetch(`http://127.0.0.1:${port}${url.pathname}${url.search}`, { redirect: 'manual', headers: { ...init.headers, 'X-Host': url.hostname }, signal: init.signal });
      },
    };
    const sounds = [];
    const openverse = async (address) => {
      sounds.push(address);
      const id = address.split('/').at(-2);
      const file = id.startsWith('0') ? 'https://cdn.freesound.org/previews/401/401275_5121236-hq.mp3' : id.startsWith('b') ? 'https://cdn.freesound.org/previews/402/402999_1-hq.mp3' : 'https://example.com/song.mp3';
      return new Response(JSON.stringify({ id, mature: false, thumbnail: null, url: file }), { headers: { 'Content-Type': 'application/json' } });
    };
    // Part 3's pretend sources: Sepia and the instances index, TVmaze, TMDB, Open Library.
    const INSTANCES = Array.from({ length: 60 }, (_, n) => `pt${n + 1}.example.net`);
    const proxy = (name) => `https://sepiasearch.org/images-proxy/AAAAAAAAAAAAAAAA/BBBBBBBB/${name}CCCCCCCC`;
    const doc = (n, host, more = {}) => ({ uuid: uu(n), privacy: { id: 1 }, nsfw: false, isLive: false, account: { host }, channel: { host }, url: `https://${host}/videos/watch/${uu(n)}`, ...more });
    const thumbAt = (n) => `/lazy-static/thumbnails/${uu(n)}.jpg`;
    const SEPIA = new Map([
      [1, doc(1, 'pt1.example.net', { thumbnailUrl: proxy('one') })],
      [2, doc(2, 'pt2.example.net', { thumbnailPath: thumbAt(2) })],
      [3, doc(3, 'pt3.example.net', { thumbnailUrl: proxy('gone'), thumbnailPath: thumbAt(3) })],
      [4, doc(4, 'pt4.example.net', { thumbnailUrl: proxy('dark'), thumbnailPath: thumbAt(4) })],
      [5, doc(5, 'pt5.example.net', { thumbnailPath: thumbAt(5) })],
      [6, doc(6, 'evil.example.org', { thumbnailPath: thumbAt(6) })],
      [8, doc(8, 'pt8.example.net', { channel: { host: 'pt9.example.net' }, thumbnailPath: thumbAt(8) })],
      [9, doc(9, 'pt9.example.net', { nsfw: true, thumbnailPath: thumbAt(9) })],
      [10, doc(10, 'pt10.example.net', { previewPath: `/lazy-static/previews/${uu(10)}.jpg` })],
      ...Array.from({ length: 20 }, (_, i) => [100 + i, doc(100 + i, 'pt1.example.net', { thumbnailPath: thumbAt(100 + i) })]),
      ...Array.from({ length: 19 }, (_, i) => [300 + i, doc(300 + i, 'pt11.example.net', { thumbnailPath: thumbAt(300 + i) })]),
      ...Array.from({ length: 5 }, (_, i) => [400 + i, doc(400 + i, 'pt12.example.net', { thumbnailPath: thumbAt(400 + i) })]),
      ...[900, 902].map((n) => [n, doc(n, 'pt1.example.net', { thumbnailPath: thumbAt(n) })]),
      ...[600, 601].map((n) => [n, doc(n, 'pt14.example.net', { thumbnailPath: thumbAt(n) })]),
      ...[700, 701].map((n) => [n, doc(n, 'pt15.example.net', { thumbnailPath: thumbAt(n) })]),
      ...Array.from({ length: 20 }, (_, i) => [500 + i, doc(500 + i, 'pt13.example.net', { thumbnailUrl: proxy('slow'), thumbnailPath: thumbAt(500 + i), previewPath: `/lazy-static/previews/${uu(500 + i)}.jpg` })]),
    ]);
    const calls = [];
    let gate = null;
    let held = 0;
    let tvmazeDown = true;
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    const sources = async (address, init) => {
      const url = new URL(address);
      calls.push({ address, headers: init?.headers ?? {} });
      if (url.hostname === 'api.openverse.org') return openverse(address);
      if (url.hostname === 'instances.joinpeertube.org') return json({ total: INSTANCES.length, data: INSTANCES.map((host) => ({ host })) });
      if (url.hostname === 'sepiasearch.org' && gate !== null) {
        held += 1;
        await gate;
      }
      if (url.hostname === 'sepiasearch.org') return json({ total: 0, data: url.searchParams.getAll('uuids').flatMap((uuid) => SEPIA.get(parseInt(uuid, 16)) ?? []) });
      if (url.hostname === 'api.tvmaze.com') {
        const id = Number(url.pathname.split('/').at(-1));
        if (id === 1) return json({ id, name: 'A', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/1/1.jpg', original: 'https://static.tvmaze.com/uploads/images/original_untouched/1/1.jpg' } });
        if (id === 2) return json({ id, name: 'B', image: null });
        if (id >= 20 && id < 30 && tvmazeDown) return json({ status: 429 }, 429);
        if ((id >= 10 && id < 30) || id === 900) return json({ id, name: 'N', image: { original: 'https://static.tvmaze.com/uploads/images/original_untouched/1/1.jpg' } });
        if (id === 3) return json({ id, name: 'C', image: { original: 'https://evil.example.org/uploads/images/original_untouched/3/3.jpg' } });
        return json({ status: 404 }, 404);
      }
      if (url.hostname === 'api.themoviedb.org') return url.pathname === '/3/find/Q1' ? json({ movie_results: [{ id: 5, poster_path: '/abcdefgh1234.jpg', vote_average: 8.1, popularity: 99 }], tv_results: [] }) : json({ movie_results: [], tv_results: [] });
      if (url.hostname === 'openlibrary.org') {
        const work = url.pathname.split('/')[2];
        const edition = { OL1W: { covers: [-1, 12345], ocaid: 'a-scan' }, OL2W: { isbn_13: ['9780000000002'] }, OL3W: { title: 'only gutenberg' }, OL4W: { title: 'nothing' }, OL5W: { covers: [99], isbn_10: ['0123456789'] }, OL10W: { covers: [1010] }, OL7W: { covers: [777] }, OL8W: { covers: [888] } }[work];
        if (work === 'OL9W') return json({}, 410);
        return edition ? json({ entries: [edition] }) : json({}, 404);
      }
      return new Response('none', { status: 404 });
    };
    const make = (more = {}) => createHelper({ way, dir, now: () => clock, sleep: async (ms) => void (clock += ms), fetch: sources, tmdbToken: 'secret-token-123', ...more });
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

    // Part 3: things named by an id their own source knows.
    const uuidOf = (n) => `peertube:${uu(n)}`;
    const tubes = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(uuidOf), ...Array.from({ length: 20 }, (_, i) => uuidOf(100 + i))];
    const callsBefore = calls.length;
    const visitsBefore = visits.length;
    await helper.asked(tubes);
    await helper.idle();
    const tubePictures = await helper.asked(tubes);
    const sepiaAsks = calls.slice(callsBefore).filter((call) => call.address.startsWith('https://sepiasearch.org/api/'));
    ok(sepiaAsks.length === 2 && sepiaAsks.every((call) => new URL(call.address).searchParams.getAll('uuids').length <= 20), `thirty catalogue videos go to Sepia in two asks of twenty at most (${sepiaAsks.length})`);
    const own = /^\/api\/web\/picture\/(?:site-)?[0-9a-f]{32}$/;
    for (const [n, what] of [[1, "Sepia's own copy"], [2, "the video's own server's thumbnail"], [3, "the video's own server's thumbnail when Sepia's copy is gone"], [10, "the video's own server's preview"]]) ok(own.test(tubePictures[uuidOf(n)] ?? ''), `a catalogue video shows ${what}`);
    ok(own.test(tubePictures[uuidOf(100)] ?? '') && own.test(tubePictures[uuidOf(119)] ?? ''), 'every video of a long list is found');
    for (const [n, what] of [[4, 'a black picture'], [5, 'a thumbnail that redirects inside the house'], [6, 'a video on an instance the index does not list'], [7, 'a video Sepia does not hold'], [8, 'a video whose channel names another instance'], [9, 'an adult video']]) ok(tubePictures[uuidOf(n)] === undefined, `${what} leaves the symbol`);
    ok(!visits.slice(visitsBefore).some((visit) => visit.host === 'evil.example.org' || visit.address === '192.168.1.10'), 'no unlisted instance and nothing inside the house is gone to');
    const atOne = visits.slice(visitsBefore).filter((visit) => visit.host === 'pt1.example.net');
    ok(atOne.length === 20 && atOne.slice(1).every((visit, i) => visit.at - atOne[i].at >= 2000), `one instance's twenty pictures come two seconds apart (${atOne.length})`);
    const order = visits.slice(visitsBefore).map((visit) => visit.what).filter((what) => /goneCCCCCCCC$|pt3.*thumbnails/.test(what));
    ok(order.length === 2 && /goneCC/.test(order[0]), "Sepia's copy is tried before the video's own server");
    const tubeCalls = calls.length;
    await helper.asked(tubes);
    await helper.idle();
    ok(calls.length === tubeCalls, 'what was found, and what had no picture, is not asked again at once');

    // The review's four, each asked while the line is busy or the site is not well.
    const apiAsks = (from) => calls.slice(from).filter((call) => call.address.startsWith('https://sepiasearch.org/api/')).length;
    const together = [...Array.from({ length: 19 }, (_, i) => uuidOf(300 + i)), uuidOf(350)];
    let release;
    gate = new Promise((done) => (release = done));
    const c1 = calls.length;
    const v1 = visits.length;
    await helper.asked(together);
    // The batch is now with Sepia, and the page asks again, as it does at 6 and 31 seconds.
    while (held === 0) await new Promise((done) => setTimeout(done, 10));
    for (let again = 0; again < 3; again += 1) await helper.asked(together);
    release();
    gate = null;
    await helper.idle();
    const at11 = visits.slice(v1).filter((visit) => visit.host === 'pt11.example.net').map((visit) => visit.what);
    ok(apiAsks(c1) === 1 && at11.length === 19 && new Set(at11).size === 19, `a card that asks again while its batch runs is not fetched twice (${apiAsks(c1)} asks of Sepia, ${at11.length} pictures)`);
    clock += 25 * 3_600_000;
    const c2 = calls.length;
    await helper.asked([uuidOf(350)]);
    await helper.idle();
    ok(apiAsks(c2) === 1, 'a video Sepia does not hold is asked once more a day later, not given up on because the card asked twice');

    const v2 = visits.length;
    await helper.asked(Array.from({ length: 5 }, (_, i) => uuidOf(400 + i)));
    await helper.idle();
    ok(visits.slice(v2).filter((visit) => visit.host === 'pt12.example.net').length === 1, 'a site that says 429 is asked once and left alone for the day');
    clock += 25 * 3_600_000;
    const v3 = visits.length;
    await helper.asked([uuidOf(400)]);
    await helper.idle();
    ok(visits.slice(v3).filter((visit) => visit.host === 'pt12.example.net').length === 1, 'and is asked again the day after');

    const c3 = calls.length;
    const v4 = visits.length;
    await helper.asked(Array.from({ length: 20 }, (_, i) => uuidOf(500 + i)));
    await helper.idle();
    const slow = visits.slice(v4);
    ok(apiAsks(c3) >= 2, `a batch on a slow instance runs out of time and puts the rest back (${apiAsks(c3)} asks of Sepia)`);
    ok(!slow.some((visit) => /pt13\.example\.net\/lazy-static\/previews/.test(visit.what)) && slow.some((visit) => /pt13\.example\.net\/lazy-static\/thumbnails/.test(visit.what)), "only a video's first two pictures are tried in a batch");

    const capped = make({ dir: join(dir, 'capped'), caps: { tvmaze: 4 } });
    const c4 = calls.length;
    await capped.asked([10, 11, 12, 13, 14].map((n) => `tvmaze:${n}`));
    await capped.idle();
    ok(calls.slice(c4).filter((call) => call.address.startsWith('https://api.tvmaze.com/')).length === 2, "the day's cap counts the ask and the picture of each: four asks allow two shows");

    // The second review's four.
    const restarted2 = make({ dir: join(dir, 'capped'), caps: { tvmaze: 4 } });
    const c5 = calls.length;
    await restarted2.asked([12, 13, 14].map((n) => `tvmaze:${n}`));
    await restarted2.idle();
    ok(calls.slice(c5).filter((call) => call.address.startsWith('https://api.tvmaze.com/')).length === 0, "the day's cap holds through a rebuild: what was asked before it is still counted");

    const tubeCapped = make({ dir: join(dir, 'tubecap'), caps: { peertube: 3 } });
    const v6 = visits.length;
    await tubeCapped.asked(Array.from({ length: 6 }, (_, i) => uuidOf(100 + i)));
    await tubeCapped.idle();
    ok(visits.slice(v6).filter((visit) => visit.host === 'pt1.example.net').length === 2, 'the PeerTube cap holds inside a batch: one ask of Sepia and two pictures make three');

    const c6 = calls.length;
    const lineOf = (from) => calls.slice(from).filter((call) => call.address.startsWith('https://api.tvmaze.com/')).length;
    await helper.asked([20, 21, 22, 23, 24].map((n) => `tvmaze:${n}`));
    await helper.idle();
    ok(lineOf(c6) === 1, `an API host that says 429 is asked once and left alone for the day (${lineOf(c6)} asks)`);
    tvmazeDown = false;
    clock += 25 * 3_600_000;
    await helper.asked([20, 21, 22, 23, 24].map((n) => `tvmaze:${n}`));
    await helper.idle();
    const fiveShows = await helper.asked([20, 21, 22, 23, 24].map((n) => `tvmaze:${n}`));
    ok(Object.keys(fiveShows).length === 5, 'and the shows it held back are found the day after, none given up on');

    const v7 = visits.length;
    await helper.asked(['books:OL7W', 'books:OL8W']);
    await helper.idle();
    ok(visits.slice(v7).filter((visit) => visit.host === 'covers.openlibrary.org').length === 1, 'a cover site that says 429 is asked once and left alone for the day');
    WEB['covers.openlibrary.org/b/id/777-L.jpg'] = { status: 200, type: 'image/jpeg', body: POSTER };
    WEB['covers.openlibrary.org/b/id/888-L.jpg'] = { status: 200, type: 'image/jpeg', body: OTHER };
    clock += 25 * 3_600_000;
    await helper.asked(['books:OL7W', 'books:OL8W']);
    await helper.idle();
    const twoBooks = await helper.asked(['books:OL7W', 'books:OL8W']);
    ok(Object.keys(twoBooks).length === 2, "a site that was resting is no verdict on the book: both covers are found the day after, no look was spent");

    // The third review's five.
    const outage = [600, 601, 700, 701].map(uuidOf);
    for (let round = 0; round < 5; round += 1) {
      clock += 61 * 60_000;
      await helper.asked(outage);
      await helper.idle();
    }
    ok(Object.keys(await helper.asked(outage)).length === 0, 'while a host does not answer, or says 503, nothing is found');
    pt14Down = false;
    for (const n of [0x2bc, 0x2bd]) WEB[`pt15.example.net/lazy-static/thumbnails/${uu(n)}.jpg`] = { status: 200, type: 'image/jpeg', body: FILLERS[n - 0x2bc + 2] };
    clock += 61 * 60_000;
    await helper.asked(outage);
    await helper.idle();
    ok(Object.keys(await helper.asked(outage)).length === 4, 'a host that did not answer, or answered 503, is no verdict on the video: after five hours of it all four are found');

    const c7 = calls.length;
    for (let day = 0; day < 3; day += 1) {
      clock += 25 * 3_600_000;
      await helper.asked(['books:OL9W']);
      await helper.idle();
    }
    ok(calls.slice(c7).filter((call) => call.address.includes('OL9W')).length === 1, 'an error that will never change (410) spends a look: the editions are asked once, not every hour for ever');

    tvmazeDown = true;
    const restA = make({ dir: join(dir, 'rests') });
    await restA.asked(['tvmaze:25']);
    await restA.idle();
    const restB = make({ dir: join(dir, 'rests') });
    const c8 = calls.length;
    await restB.asked(['tvmaze:26']);
    await restB.idle();
    ok(calls.slice(c8).filter((call) => call.address.startsWith('https://api.tvmaze.com/')).length === 0, "a host that said 429 is still resting after a rebuild");
    tvmazeDown = false;

    const { mkdirSync, existsSync } = require('node:fs');
    const pruneDir = join(dir, 'prune');
    mkdirSync(pruneDir, { recursive: true });
    writeFileSync(join(pruneDir, 'asks.ndjson'), `tvmaze ${clock - 3 * 86_400_000}\ntvmaze ${clock - 1000}\n`);
    await make({ dir: pruneDir }).open();
    ok(readFileSync(join(pruneDir, 'asks.ndjson'), 'utf8') === `tvmaze ${clock - 1000}\n` && !existsSync(join(pruneDir, 'asks.ndjson.new')), "the day's asks are pruned by writing a new file and putting it in place");

    // The final review's three: a picture that cannot be fetched because its site is down says nothing about the story.
    const out = make({ dir: join(dir, 'outage') });
    const outRows = [story('out503', 'out503.example.com'), story('outhang', 'outhang.example.com'), story('tube2', 'www.youtube.com', '/watch?v=zzzzzzzzzzz')];
    const outIds = [...outRows.map((row) => row.item.id), 'openverse:b0000000-0000-4000-8000-000000000000'];
    out.feed(outRows);
    await out.idle();
    await out.asked(outIds);
    await out.idle();
    for (let round = 0; round < 3; round += 1) {
      clock += 61 * 60_000;
      await out.asked(outIds);
      await out.idle();
    }
    ok(Object.keys(await out.asked(outIds)).length === 0, 'while their pictures cannot be fetched (a 503, a site that never answers) nothing is found');
    hangOn = false;
    WEB['out503-img.example.com/a.jpg'] = { status: 200, type: 'image/jpeg', body: PHOTO };
    WEB['i.ytimg.com/vi/zzzzzzzzzzz/hqdefault.jpg'] = { status: 200, type: 'image/jpeg', body: STILL };
    WEB['cdn.freesound.org/displays/402/402999_1_wave_L.png'] = { status: 200, type: 'image/png', body: WAVE };
    clock += 61 * 60_000;
    await out.asked(outIds);
    await out.idle();
    const outFound = await out.asked(outIds);
    ok(outIds.every((id) => outFound[id] !== undefined), `a story's picture, a YouTube still and a sound's wave on a site that was down, said 503 or timed out are no verdict: found when it is back (${Object.keys(outFound).length} of 4)`);

    // Luke's guard: only ids we sent, and the catalogue's.
    const pool = (rows) => encodePoolFile(rows.map(([platform, externalId, kind = 'video']) => ({ platform, externalId, host: null, kind, title: 't', creator: null, publishedAt: null, tmdbRef: null, words: [] })));
    const shards = new Map([['a.bin', pool([['peertube', uu(900)], ['tvmaze', '900'], ['internet_archive', 'some-item'], ['openverse', 'b1000000-0000-4000-8000-000000000000', 'audio'], ['openverse', 'b2000000-0000-4000-8000-000000000000', 'image']])]]);
    let saved = [`peertube:${uu(903)}`];
    let down = false;
    const warnings = [];
    const fileReads = [];
    const reader = {
      shards: async () => {
        if (down) throw new Error('POOL_FILES');
        return [...shards.keys()];
      },
      file: async (path) => {
        fileReads.push(path);
        return shards.get(path) ?? null;
      },
      saved: async () => saved,
    };
    const guardDir = join(dir, 'guarddir');
    const guard = createGuard({ reader, dir: guardDir, now: () => clock, warn: (message) => warnings.push(message) });
    const guarded = make({ dir: join(dir, 'guarded'), guard });
    const madeUp = [uuidOf(901), 'tvmaze:901', 'wikidata:Q901', 'books:OL901W', 'openverse:c0000000-0000-4000-8000-000000000000'];
    const c9 = calls.length;
    const v9 = visits.length;
    await guarded.asked(madeUp);
    await guard.idle();
    await guarded.asked(madeUp);
    await guarded.idle();
    ok(calls.length === c9 && visits.length === v9, 'an id nobody here handed out asks nobody, however often it is asked');

    const early = await guarded.asked([uuidOf(900), 'tvmaze:900']);
    ok(Object.keys(early).length === 0, 'while the catalogue is still being read its ids get nothing');
    await guard.idle();
    await guarded.asked([uuidOf(900), 'tvmaze:900']);
    await guarded.idle();
    const inPool = await guarded.asked([uuidOf(900), 'tvmaze:900']);
    ok(Object.keys(inPool).length === 2, "an id in the pool's own files is looked for once it has been read");

    guard.sent(['books:OL10W', 'youtube:abcdefghijk', 'books:../x']);
    ok(guard.allows('books:OL10W') && !guard.allows('youtube:abcdefghijk') && !guard.allows('books:../x'), "an id a search sent is allowed; ones the helper never looks for, or that are not ids, are not kept");
    await guarded.asked(['books:OL10W']);
    await guarded.idle();
    ok(Object.keys(await guarded.asked(['books:OL10W'])).length === 1, 'and its picture is found');

    guard.sent(Array.from({ length: 5001 }, (_, i) => `tvmaze:${70000 + i}`));
    ok(!guard.allows('tvmaze:70000') && guard.allows('tvmaze:75000') && guard.allows('tvmaze:70001'), 'the ring holds the last five thousand');

    ok(guard.allows(`peertube:${uu(903)}`), "a saved row's id is allowed");
    shards.set('b.bin', pool([['peertube', uu(902)]]));
    ok(!guard.allows(uuidOf(902)), 'a new file is not seen before the next refresh');
    clock += 31 * 60_000;
    guard.allows(uuidOf(902));
    await guard.idle();
    ok(guard.allows(uuidOf(902)), 'a half hour on, the new file is read');

    down = true;
    clock += 31 * 60_000;
    guard.allows(uuidOf(902));
    await guard.idle();
    clock += 6 * 60_000;
    guard.allows(uuidOf(902));
    await guard.idle();
    ok(warnings.length === 1 && guard.allows(uuidOf(902)) && guard.allows('tvmaze:75000'), 'a pool that cannot be read is said once in the log, and what was read before, and the ring, still stand');
    const deadGuard = createGuard({ reader: { ...reader, shards: async () => Promise.reject(new Error('POOL_FILES')) }, now: () => clock, warn: (message) => warnings.push(message) });
    deadGuard.sent(['books:OL10W']);
    await deadGuard.idle();
    ok(!deadGuard.allows(uuidOf(900)) && deadGuard.allows('books:OL10W') && createGuard({ reader: null }).allows('tvmaze:1') === false, 'with no catalogue to read, its ids get nothing and the ring still works');

    ok(guard.allows('openverse:b1000000-0000-4000-8000-000000000000') && !guard.allows('openverse:b2000000-0000-4000-8000-000000000000'), "a pooled sound (Openverse audio) is allowed, so a DISCOVER sound keeps its wave; a pooled image is not looked for");

    // One bad file costs only itself; saved and never-saved ids come first; what was read is written as it goes, ids before files.
    const bad = new Map([['good.bin', pool([['peertube', uu(910)]])], ['late.bin', pool([['tvmaze', '910']])]]);
    const gate2 = { open: null };
    const hold = new Promise((done) => (gate2.open = done));
    const many = Array.from({ length: 60 }, (_, i) => `p${String(i).padStart(2, '0')}.bin`);
    const manyDir = join(dir, 'manyfiles');
    const manyReader = {
      shards: async () => many,
      file: async (path) => {
        if (path === 'p45.bin') await hold;
        return pool([['peertube', uu(2000 + many.indexOf(path))]]);
      },
      saved: async () => [],
    };
    const manyGuard = createGuard({ reader: manyReader, dir: manyDir, now: () => clock, warn: () => undefined });
    manyGuard.allows('tvmaze:1');
    for (let waited = 0; !existsSync(join(manyDir, 'catalogue.ndjson')) && waited < 150; waited += 1) await new Promise((done) => setTimeout(done, 20));
    const midway = existsSync(join(manyDir, 'catalogue.ndjson')) ? readFileSync(join(manyDir, 'catalogue.ndjson'), 'utf8').split('\n').filter(Boolean) : ['(nothing written yet)'];
    ok(midway.some((line) => line === `s p00.bin`) && !midway.some((line) => line === 's p45.bin'), `what has been read is written as it goes, not only when everything is (${midway.filter((line) => line.startsWith('s ')).length} files so far)`);
    ok(midway[0].startsWith('i ') && midway.findIndex((line) => line.startsWith('s ')) > midway.findLastIndex((line) => line.startsWith('i ')), 'the ids are written before the files they came from, so a cut file can only make a file be read again');
    gate2.open();
    await manyGuard.idle();

    const flaky = {
      shards: async () => ['good.bin', 'bad.bin', 'late.bin'],
      file: async (path) => {
        if (path === 'bad.bin') throw new Error('POOL_FILE');
        return bad.get(path) ?? null;
      },
      saved: async () => ['peertube:' + uu(911)],
    };
    const flakyWarnings = [];
    const flakyDir = join(dir, 'flaky');
    const flakyGuard = createGuard({ reader: flaky, dir: flakyDir, now: () => clock, warn: (message) => flakyWarnings.push(message) });
    await flakyGuard.idle();
    ok(flakyGuard.allows(uuidOf(910)) && flakyGuard.allows('tvmaze:910') && flakyGuard.allows(uuidOf(911)) && flakyWarnings.length === 1, 'one bad file costs only itself: the files after it, and the saved ids, are read, and it is said once');
    ok(!readFileSync(join(flakyDir, 'catalogue.ndjson'), 'utf8').includes('s bad.bin') && readFileSync(join(flakyDir, 'catalogue.ndjson'), 'utf8').includes('s late.bin'), 'and the file that failed is not marked read, so it is tried again');

    // The reader's own queries, held against a pretend Supabase: the saved stream whole, in pages, and the never-saved results.
    const savedIds = Array.from({ length: 1005 }, (_, i) => `peertube:${uu(5000 + i)}`);
    // TAG STATION's never-saved results: the live host answers at most a thousand rows, and the station asks only for rows with words in them.
    const seenRows = [
      ...Array.from({ length: 1100 }, (_, i) => ({ id: `peertube:${uu(8000 + i)}`, words: [] })),
      ...Array.from({ length: 1400 }, (_, i) => ({ id: `peertube:${uu(9500 + i)}`, words: ['x'] })),
      { id: `peertube:${uu(6000)}`, words: ['x'] },
      { id: 'tvmaze:6000', words: ['x'] },
    ];
    const seenIds = seenRows.filter((row) => row.words.length > 0).map((row) => row.id);
    const asked = [];
    const keys = new Set();
    const fakeSupabase = async (input, init) => {
      keys.add(new Headers(init?.headers).get('apikey'));
      const url = new URL(typeof input === 'string' ? input : input.url);
      asked.push(url.pathname + url.search);
      const rows = (list, field) => {
        const offset = Number(url.searchParams.get('offset') ?? 0);
        const limit = Math.min(1000, Number(url.searchParams.get('limit') ?? 1000));
        return Response.json(list.slice(offset, offset + limit).map((value) => ({ [field]: value })));
      };
      if (url.pathname.endsWith('/web_items')) return rows(savedIds, 'id');
      if (url.pathname.endsWith('/web_seen_items')) return rows(seenRows.filter((row) => url.searchParams.get('words') !== 'neq.{}' || row.words.length > 0).map((row) => row.id), 'id');
      if (url.pathname.endsWith('/web_pool_shards')) return rows(['a.bin', 'b.bin'], 'path');
      if (url.pathname.includes('/storage/v1/object/web-pool/a.bin')) return new Response(pool([['peertube', uu(7000)]]), { headers: { 'Content-Type': 'application/octet-stream' } });
      return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } });
    };
    const live = supabaseReader({ NEXT_PUBLIC_SUPABASE_URL: 'http://supabase.test', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-test' }, fakeSupabase);
    const everySaved = await live.saved();
    ok(savedIds.every((id) => everySaved.includes(id)) && seenIds.every((id) => everySaved.includes(id)), `every saved row is read, not the first thousand, and so are TAG STATION's never-saved results (${everySaved.length} ids)`);
    ok((await live.shards()).join() === 'a.bin,b.bin' && (await live.file('a.bin')) !== null && (await live.file('gone.bin').catch(() => 'threw')) !== undefined, "the pool's file names and files are read through the pool's own store, with the anon key only");
    ok([...keys].join() === 'anon-key-test', 'and only the public key goes with it');

    // Both of the search route's answers tell the guard what they sent.
    const routeText = readFileSync(join(__dirname, '..', 'app', 'api', 'web', 'search', 'route.ts'), 'utf8');
    ok((routeText.match(/pictureGuard\(\)\.sent\(/g) ?? []).length === 2 && /pictureGuard\(\)\.sent\(\[item\.id\]\)/.test(routeText) && /pictureGuard\(\)\.sent\(items\.map/.test(routeText), "a search's answer, and a pasted link's, both tell the guard which ids they sent (a repeat search the browser keeps for five minutes sends nothing, so it is the ring on disk that holds those ids over a restart)");

    // A start of the site: what the last one read is there at once, and only new files are read.
    down = false;
    shards.set('c.bin', pool([['tvmaze', '902']]));
    fileReads.length = 0;
    const afterStart = createGuard({ reader, dir: guardDir, now: () => clock, warn: (message) => warnings.push(message) });
    await new Promise((done) => setTimeout(done, 100));
    ok(afterStart.allows(uuidOf(900)) && afterStart.allows(uuidOf(902)) && afterStart.allows('tvmaze:900'), 'after a start the catalogue read before is allowed at once, from the disk');
    await afterStart.idle();
    ok(fileReads.length === 1 && fileReads[0] === 'c.bin' && afterStart.allows('tvmaze:902'), `and only the file it had not seen is read (${fileReads.join(', ')})`);
    ok(!existsSync(join(guardDir, 'catalogue.ndjson.new')) && readFileSync(join(guardDir, 'catalogue.ndjson'), 'utf8').includes('tvmaze:902'), 'and the set kept on disk is written anew and put in place');
    down = true;
    const brokenStart = createGuard({ reader, dir: guardDir, now: () => clock, warn: (message) => warnings.push(message) });
    await brokenStart.idle();
    ok(brokenStart.allows(uuidOf(900)) && !brokenStart.allows(uuidOf(950)), 'a start that cannot reach the pool still allows what was kept, and nothing else of the catalogue');
    down = false;

    // The ring survives a start.
    const ringDir = join(dir, 'ring');
    const ringed = createGuard({ reader: null, dir: ringDir, now: () => clock });
    ringed.sent(['books:OL42W', 'tvmaze:42', 'youtube:abcdefghijk']);
    await ringed.flush();
    ok(!existsSync(join(ringDir, 'ring.ndjson.new')) && readFileSync(join(ringDir, 'ring.ndjson'), 'utf8') === 'r books:OL42W\nr tvmaze:42\n', 'the ids a search sent are written beside the pictures (only ones the helper looks for), anew and put in place');
    const restartedRing = createGuard({ reader: null, dir: ringDir, now: () => clock });
    await new Promise((done) => setTimeout(done, 100));
    ok(restartedRing.allows('books:OL42W') && restartedRing.allows('tvmaze:42') && !restartedRing.allows('books:OL43W'), 'after a start the ids a search sent before it are allowed at once');
    writeFileSync(join(ringDir, 'ring.ndjson'), Array.from({ length: 6000 }, (_, i) => `r tvmaze:${80000 + i}\n`).join('') + 'r https://evil.example/a.jpg\nr ../x\ngarbage\nr tvmaze:9' );
    const longRing = createGuard({ reader: null, dir: ringDir, now: () => clock });
    await new Promise((done) => setTimeout(done, 100));
    ok(!longRing.allows('tvmaze:80000') && longRing.allows('tvmaze:85999') && longRing.allows('tvmaze:80999') === false && !longRing.allows('https://evil.example/a.jpg') && !longRing.allows('../x'), 'the file is bounded to the last five thousand, and what is not an id the helper looks for is let in by nothing');
    longRing.sent(['books:OL44W']);
    await longRing.flush();
    ok(readFileSync(join(ringDir, 'ring.ndjson'), 'utf8').split('\n').filter(Boolean).length === 5000 && readFileSync(join(ringDir, 'ring.ndjson'), 'utf8').endsWith('r books:OL44W\n'), 'and what is written is bounded too, the newest last');

    const shows = ['tvmaze:1', 'tvmaze:2', 'tvmaze:3', 'tvmaze:4'];
    const showsBefore = visits.length;
    await helper.asked(shows);
    await helper.idle();
    const showPictures = await helper.asked(shows);
    ok(own.test(showPictures['tvmaze:1'] ?? '') && showPictures['tvmaze:2'] === undefined && showPictures['tvmaze:3'] === undefined && showPictures['tvmaze:4'] === undefined, "a show shows TVmaze's picture; one with none, one on another host, and one TVmaze does not know keep the symbol");
    ok(!visits.slice(showsBefore).some((visit) => visit.host === 'evil.example.org'), 'a picture address on another host than TVmaze\'s is never gone to');
    const posterAbout = await sharp(await helper.copy(showPictures['tvmaze:1'].split('/').at(-1).replace(/^site-/, ''))).metadata();
    ok(posterAbout.width === 480 && posterAbout.height === 720, "a show's tall poster is kept whole, not cut to the card's shape");
    const tvmazeCalls = calls.filter((call) => call.address.startsWith('https://api.tvmaze.com/')).length;
    await helper.asked(shows);
    await helper.idle();
    ok(calls.filter((call) => call.address.startsWith('https://api.tvmaze.com/')).length === tvmazeCalls, 'a show TVmaze does not know, or that has no picture, is not asked again at once');

    const filmCalls = calls.length;
    const films = await helper.asked(['wikidata:Q1', 'wikidata:Q2', 'wikidata:q3', 'wikidata:Q1/../Q2']);
    await helper.idle();
    const filmPictures = await helper.asked(['wikidata:Q1', 'wikidata:Q2']);
    const tmdb = calls.slice(filmCalls).filter((call) => call.address.startsWith('https://api.themoviedb.org/'));
    ok(own.test(filmPictures['wikidata:Q1'] ?? '') && filmPictures['wikidata:Q2'] === undefined && Object.keys(films).length === 0, "a film shows its TMDB poster by its Wikidata number; one TMDB lacks, and a badly formed id, keep the symbol");
    ok(tmdb.length === 2 && tmdb.every((call) => call.headers.Authorization === 'Bearer secret-token-123') && !calls.some((call) => !call.address.startsWith('https://api.themoviedb.org/') && JSON.stringify(call.headers).includes('secret-token')), "the site's TMDB token goes to TMDB alone, as a header");
    ok(!JSON.stringify(filmPictures).includes('8.1') && !JSON.stringify(filmPictures).includes('99'), 'no rating or count of the film is ever in the answer');
    const noToken = make({ tmdbToken: null });
    const tokenCalls = calls.length;
    await noToken.asked(['wikidata:Q1']);
    await noToken.idle();
    ok(calls.length === tokenCalls, 'with no TMDB token no film is asked about');

    const books = ['books:OL1W', 'books:OL2W', 'books:OL3W-pg77', 'books:OL4W', 'books:OL5W', 'books:OL6W'];
    await helper.asked(books);
    await helper.idle();
    const bookPictures = await helper.asked(books);
    for (const [id, what] of [['books:OL1W', 'a cover another edition holds'], ['books:OL2W', "an edition's ISBN's cover"], ['books:OL3W-pg77', "Project Gutenberg's cover"], ['books:OL5W', "an ISBN's cover when the cover number's picture is an icon"]]) ok(own.test(bookPictures[id] ?? ''), `a book shows ${what}`);
    ok(bookPictures['books:OL4W'] === undefined && bookPictures['books:OL6W'] === undefined, 'a book with no cover anywhere, and one Open Library does not know, keep the symbol');
    ok(!visits.some((visit) => visit.host === 'archive.org'), 'a cover that is found first stops the search');

    const stray = calls.length;
    const forged = await helper.asked(['peertube:../../etc', 'peertube:' + uu(1) + '/x', 'tvmaze:1/../2', 'tvmaze:01', 'books:OL1W/..', 'books:https://evil.example.org/a.jpg', 'https://sepiasearch.org/images-proxy/AAAAAAAAAAAAAAAA/BBBBBBBB/oneCCCCCCCC', 'wikidata:Q1;drop']);
    await helper.idle();
    ok(Object.keys(forged).length === 0 && calls.length === stray, 'an id that is not exactly an id, or is an address, asks nothing of anyone');

    writeFileSync(join(dir, 'off.txt'), 'peertube\ntvmaze\ntmdb\nbook\n');
    const offCalls = calls.length;
    await helper.asked([uuidOf(100 + 50), 'tvmaze:9', 'wikidata:Q9', 'books:OL9W']);
    await helper.idle();
    rmSync(join(dir, 'off.txt'));
    ok(calls.length === offCalls, 'off.txt switches each new method off by name');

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
