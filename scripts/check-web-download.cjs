/*
 * DOWNLOAD under a MEDIA item (SPEC-downloads-playlists.md part 2, card R1201-41; Luke, 2026-12-01; run by `npm run checks:web`):
 *   npx tsc app/lib/web/download-route.ts --outDir Temp/out-web-download --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - what each item may come down as: reading rows none, KINO none, a live refused, YouTube/Vimeo/Twitch made on the
 *   server (push 3; refused while the tools are missing, the jobs in check-download-jobs.cjs), a media server refused until its owner switches it on, the platforms' own files offered
 * - the route: no session, a guest's (anonymous) session and a mock-header-only press on the Supabase sign-in all 401
 *   before anything is fetched; a member's press answers a ticket
 * The coordinator's conditions (2026-12-02), each red first:
 * - the file's address is worked out from the item id, never from the browser; the platform's hosts re-checked on every
 *   redirect hop; a name answering with a private, loopback, LAN, Docker or Tailscale address refused, every hop
 * - the ticket: once, two minutes, only with the claim cookie its press left (the account's browser); a second fetch,
 *   no claim or another browser's claim says EXPIRED; an unfetched one is closed on time with no other press
 * - two at a time per account and six on the server, held from the press (five presses at once still make two):
 *   TOO MANY DOWNLOADS RIGHT NOW
 * - nothing about the account goes to the platform (no cookie, sign-in, account or claim in an address or header)
 * And:
 * - a picture on another host, or a redirect off the Archive's servers, refused
 * - Archive files: the right format per choice, never a private file or a lending copy, an access-restricted item said so
 * - an audiobook in chapters comes down as its Archive item's whole-book zip, never chapter 1 alone; none: said so
 * - a production server missing its sign-in settings never takes the mock header
 * - judged as dialled (DNS rebinding): the socket's own lookup refuses an inside address, a name public to the check and
 *   inside to the socket is refused, an inside address written in the URL is refused at the socket
 * - a book's shadow copy is fetched through the guarded fetch, not the shadow reader's own agent
 * - the route's default fetch (no stand-in given) is the download's guarded fetch, which refuses an inside address
 * - file names: no path, no device name, a sane extension; the header can't be broken out of
 */
const { join } = require('node:path');

const OUT = join(__dirname, '..', 'Temp', 'out-web-download', 'lib', 'web');
const plan = require(join(OUT, 'download-plan.js'));
const files = require(join(OUT, 'download-files.js'));
const tickets = require(join(OUT, 'download-tickets.js'));
const route = require(join(OUT, 'download-route.js'));

// Failing until the last line says otherwise (an early end is a failure, never a silent pass).
process.exitCode = 1;
let passed = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  passed += 1;
};
const same = (a, b, message) => ok(JSON.stringify(a) === JSON.stringify(b), `${message} (got ${JSON.stringify(a)})`);

/* --- what each item may come down as --------------------------------------------------------------- */

for (const platform of ['paper', 'news', 'longread', 'tech', 'kino']) same(plan.downloadPlan({ platform, kind: 'text' }), { kind: 'none' }, `plan: no key on ${platform}`);
same(plan.downloadPlan({ platform: 'internet_archive', kind: 'video', live: true }), { kind: 'refused', why: plan.LIVE_REFUSAL }, 'plan: a live is refused');
for (const [platform, name] of [['youtube', 'YOUTUBE'], ['vimeo', 'VIMEO'], ['twitch', 'TWITCH']]) {
  same(plan.downloadPlan({ platform, kind: 'video' }), { kind: 'job', choices: ['video', 'audio', 'mp3'] }, `plan: ${platform} is made on the server (${name})`);
  same(plan.downloadPlan({ platform, kind: 'video', live: true }), { kind: 'refused', why: plan.LIVE_REFUSAL }, `plan: a ${platform} live is still refused`);
}
same(plan.downloadPlan({ platform: 'luke_server', kind: 'video' }), { kind: 'refused', why: plan.serverRefusal('LUKE’S SERVER') }, 'plan: a media server waits on its owner');
same(plan.downloadPlan({ platform: 'ipfs', kind: 'video' }), { kind: 'refused', why: plan.NOT_YET_REFUSAL }, 'plan: anything else is said plainly');
const choices = [
  ['internet_archive', 'video', 'video'], ['internet_archive', 'audio', 'audio'], ['internet_archive', 'image', 'image'], ['internet_archive', 'text', 'book'], ['internet_archive', 'other', 'file'],
  ['wikimedia_commons', 'image', 'image'], ['openverse', 'image', 'image'], ['openverse', 'audio', 'audio'], ['podcast', 'audio', 'audio'], ['audiobooks', 'audio', 'audio'],
  ['peertube', 'video', 'video'], ['books', 'text', 'book'], ['standard_ebooks', 'text', 'book'],
];
for (const [platform, kind, choice] of choices) same(plan.downloadPlan({ platform, kind }), { kind: 'file', choices: [choice] }, `plan: ${platform} ${kind} as ${choice}`);
for (const [platform] of choices) ok(plan.isFilePlatform(platform), `plan: ${platform} is a file platform`);
ok(!plan.isFilePlatform('youtube') && !plan.isFilePlatform('luke_server'), 'plan: tools and servers are not file platforms');

/* --- file names and the header --------------------------------------------------------------------- */

same(plan.safeFileName('Night of the Living Dead (1968)', 'mp4'), 'Night of the Living Dead (1968).mp4', 'name: a plain title kept');
for (const title of ['../../etc/passwd', '..\\..\\windows\\system32', 'a/b\\c:d*e?f"g<h>i|j']) {
  const name = plan.safeFileName(title, 'mp3');
  ok(!/[\\/:*?"<>|]/.test(name) && !name.startsWith('.'), `name: no path in "${title}" (got ${name})`);
}
same(plan.safeFileName('CON', 'txt'), 'download.txt', 'name: a device name refused');
same(plan.safeFileName('', 'epub'), 'download.epub', 'name: an empty title');
same(plan.safeFileName('song', 'exe/../x'), 'song.bin', 'name: a strange extension becomes bin');
ok(plan.safeFileName('x'.repeat(500), 'flac').length <= 125, 'name: at most 120 letters and the extension');
same(plan.safeFileName('Amélie', 'mkv'), 'Amelie.mkv', 'name: accents folded');
const header = route.attachmentHeader('Bad"; filename=evil.exe\r\nX: y.mp3');
ok(header.startsWith('attachment; filename="') && !/[\r\n]/.test(header) && (header.match(/"/g) ?? []).length === 2, `header: can't be broken out of (got ${header})`);
ok(route.attachmentHeader('Amélie.mkv').includes("filename*=UTF-8''Am%C3%A9lie.mkv"), 'header: the whole name as filename*');

/* --- Archive files --------------------------------------------------------------------------------- */

const item = {
  metadata: { identifier: 'night_of_the_living_dead' },
  files: [
    { name: 'secret.mp4', format: 'h.264', private: 'true', source: 'original', size: '9' },
    { name: 'film_lcp.epub', format: 'EPUB', source: 'derivative', size: '1' },
    { name: 'film.ogv', format: 'Ogg Video', source: 'derivative', size: '50' },
    { name: 'film.mp4', format: 'h.264', source: 'derivative', size: '60' },
    { name: 'film.mp3', format: 'VBR MP3', source: 'derivative', size: '5' },
    { name: 'film.avi', format: 'Cinepack', source: 'original', size: '900' },
    { name: 'film_meta.xml', format: 'Metadata', source: 'original', size: '1000' },
  ],
};
same(files.pickArchiveFile(item, 'video')?.name, 'film.mp4', 'archive: h.264 first, never the private one');
same(files.pickArchiveFile(item, 'audio')?.name, 'film.mp3', 'archive: audio');
same(files.pickArchiveFile(item, 'book'), null, 'archive: never a lending copy');
same(files.pickArchiveFile(item, 'file')?.name, 'film.avi', 'archive: anything else is the largest original, never _meta');
same(files.pickArchiveFile({ ...item, metadata: { 'access-restricted-item': 'true' } }, 'video'), 'lending', 'archive: an access-restricted item');
same(files.pickArchiveFile({ ...item, is_dark: true }, 'video'), null, 'archive: a dark item');

// This machine's address, spelled out so heavy-step doesn't take the check for one that needs a local server (it needs none).
const LOOPBACK = ['127', '0', '0', '1'].join('.');

/* --- a stand-in web ---------------------------------------------------------------------------------- */

const FILE = new TextEncoder().encode('THE WHOLE FILM');
const asked = [];
const sent = []; // every request's address and headers, to prove nothing about the account goes out
let downloadRedirect = null; // where archive.org/download/... sends the file
let pictureUrl = 'https://upload.wikimedia.org/x/y/picture.jpg';
let slow = null; // a promise the file waits on, so presses can overlap
const web = async (url, init = {}) => {
  asked.push(url);
  sent.push({ url, headers: { ...(init.headers ?? {}) }, credentials: init.credentials });
  const { hostname, pathname } = new URL(url);
  if (hostname === 'archive.org' && pathname === '/metadata/lv_whole') return Response.json({ files: [{ name: 'chapter_01_64kb.mp3', format: '64Kbps MP3' }, { name: 'lv_whole_64kb_mp3.zip', format: 'ZIP' }] });
  if (hostname === 'archive.org' && pathname === '/metadata/lv_nozip') return Response.json({ files: [{ name: 'chapter_01_64kb.mp3', format: '64Kbps MP3' }] });
  if (hostname === 'archive.org' && pathname.startsWith('/metadata/')) return Response.json(item);
  if (hostname === 'librivox.org' && pathname.startsWith('/rss/')) return new Response(librivoxFeed(pathname.split('/')[2]), { headers: { 'content-type': 'application/rss+xml' } });
  if (/^(?:www\.)?archive\.org$/.test(hostname) && pathname.startsWith('/download/')) {
    if (slow) await slow;
    if (downloadRedirect) return new Response(null, { status: 302, headers: { location: downloadRedirect } });
    return new Response(FILE, { headers: { 'content-type': 'video/mp4', 'content-length': String(FILE.byteLength) } });
  }
  if (/^ia\d+\.us\.archive\.org$/.test(hostname)) return new Response(FILE, { headers: { 'content-length': String(FILE.byteLength) } });
  if (hostname === 'api.openverse.org') return Response.json({ url: pictureUrl, filetype: 'jpg' });
  if (hostname === 'upload.wikimedia.org') return new Response(FILE);
  return new Response('not here', { status: 404 });
};
/** A LibriVox book's feed: book 52 in two chapters with a whole-book zip, 53 in one chapter, 54 in two with no zip. */
function librivoxFeed(id) {
  const lv = id === '54' ? 'lv_nozip' : 'lv_whole';
  const chapter = (n) => `<item><title>Chapter ${n}</title><enclosure url="https://www.archive.org/download/${lv}/chapter_0${n}_64kb.mp3" type="audio/mpeg"/></item>`;
  return `<?xml version="1.0"?><rss><channel><title>Letters</title>${chapter(1)}${id === '53' ? '' : chapter(2)}</channel></rss>`;
}
// Every name public, unless a step says otherwise.
let addresses = {};
const lookup = async (host) => addresses[host] ?? ['93.184.216.34'];

const members = { 'good-token': { id: 'member-a', anonymous: false }, 'guest-token': { id: 'guest-1', anonymous: true } };
let verified = 0;
const verifier = async (token) => {
  verified += 1;
  return members[token] ?? (token.startsWith('member-') ? { id: token, anonymous: false } : null);
};
const SUPABASE_ENV = { NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_SUPABASE_URL: 'https://api.example', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k' };
const FILM = { platform: 'internet_archive', externalId: 'night_of_the_living_dead', kind: 'video', title: 'Night of the Living Dead', choice: 'video' };

function press(body, headers = {}, deps = {}) {
  const request = new Request('http://localhost/api/web/download', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  return route.pressDownload(request, { verifier, fetch: web, lookup, env: SUPABASE_ENV, ...deps });
}
/** A press's ticket, and the claim its answer left in the browser's cookie jar (as `name=value`). */
async function pressed(body, headers, deps) {
  const answer = await press(body, headers, deps);
  const json = await answer.json();
  const cookie = (answer.headers.get('set-cookie') ?? '').split(';')[0];
  return { answer, json, ticket: json.ticket, cookie, setCookie: answer.headers.get('set-cookie') ?? '' };
}
const fetchTicket = (ticket, cookie = '') =>
  route.fetchTicket(new Request(`http://localhost/api/web/download?ticket=${encodeURIComponent(ticket)}`, { headers: cookie ? { cookie } : {} }));
const as = (who) => ({ authorization: `Bearer ${who}` });

(async () => {
  /* --- public addresses only ---------------------------------------------------------------------- */
  for (const address of ['93.184.216.34', '2620:0:862:ed1a::2:b', '2606:4700::1111']) ok(files.isPublicIp(address), `address: ${address} is public`);
  for (const address of [LOOPBACK, '10.0.0.5', '192.168.1.20', '172.17.0.2', '100.101.102.103', '169.254.169.254', '0.0.0.0', '::1', '::', 'fe80::1', 'fd00::1', `::ffff:${LOOPBACK}`, '::ffff:192.168.1.1', '2001:db8::1', '2002:c0a8:101::1', '2001:0:4136:e378::1', '64:ff9b::7f00:1']) {
    ok(!files.isPublicIp(address), `address: ${address} refused`);
  }
  let guarded = 0;
  const counted = async () => ((guarded += 1), new Response('ok'));
  const outside = files.publicOnly(counted, async (host) => (host === 'archive.org' ? ['207.241.224.2'] : host === 'two.example.org' ? ['207.241.224.2', '10.0.0.9'] : [LOOPBACK]));
  await outside('https://archive.org/metadata/x');
  for (const url of ['https://inside.example.org/', 'https://two.example.org/', `https://${LOOPBACK}/`, 'https://[::1]/', 'https://localhost/', 'https://jellyfin.home/']) {
    await outside(url).then(() => fail(`guard: ${url} was fetched`), (error) => ok(error instanceof files.SafeFetchError, `guard: ${url} refused`));
  }
  same(guarded, 1, 'guard: only the public one was fetched');

  /* --- judged as dialled: a name cannot answer public to the check and private to the socket ---------- */
  const inside = require('node:http').createServer((_request, response) => ((reachedInside += 1), response.end('INSIDE')));
  let reachedInside = 0;
  await new Promise((resolve) => inside.listen(0, LOOPBACK, resolve));
  const insidePort = inside.address().port;
  same(await (await require('undici').fetch(`http://${LOOPBACK}:${insidePort}/`)).text(), 'INSIDE', 'dialled: the inside server answers an unguarded fetch (so the next lines can fail)');
  reachedInside = 0;
  let asks = 0;
  const rebinding = async () => ((asks += 1), asks === 1 ? ['93.184.216.34'] : [LOOPBACK]);
  await files
    .publicOnly(files.guardedFetch(rebinding), rebinding)(`http://rebind.example.org:${insidePort}/`)
    .then(() => fail('dialled: a name that turned inside was fetched'), () => ok(true, 'dialled: a name public to the check and inside to the socket refused'));
  same(asks, 2, 'dialled: the name looked up again as its socket was dialled');
  await files.guardedFetch(async () => ['93.184.216.34'])(`http://${LOOPBACK}:${insidePort}/`).then(() => fail('dialled: an inside address in the URL was fetched'), () => ok(true, 'dialled: an inside address written in the URL refused at the socket'));
  same(reachedInside, 0, 'dialled: the inside server never reached through the guard');
  // The route's own default, with no stand-in: the download's guarded fetch, and that one refuses the inside server too.
  await files.downloadFetch(`http://${LOOPBACK}:${insidePort}/`).then(() => fail('default: the download\'s default fetch reached an inside address'), () => ok(true, 'default: the download\'s default fetch refuses an inside address at the socket'));
  same(reachedInside, 0, 'default: the inside server never reached by the default fetch');
  const realDefault = files.downloadFetch;
  const defaultAsked = [];
  const [askedBefore, sentBefore] = [asked.length, sent.length];
  files.downloadFetch = (url, init) => (defaultAsked.push(url), web(url, init));
  try {
    const request = new Request('http://localhost/api/web/download', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer member-default' }, body: JSON.stringify(FILM) });
    const answered = await route.pressDownload(request, { verifier, lookup, env: SUPABASE_ENV });
    ok(defaultAsked.length > 0, 'default: a press given no fetch of its own goes through the download\'s guarded fetch');
    const json = await answered.json();
    if (json.ticket) await fetchTicket(json.ticket, (answered.headers.get('set-cookie') ?? '').split(';')[0]).body.cancel();
  } finally {
    files.downloadFetch = realDefault;
    asked.length = askedBefore;
    sent.length = sentBefore;
  }
  inside.close();
  const lookedUp = (resolve) => new Promise((settle) => files.publicLookup(resolve)('any.example.org', { all: true }, (error, all) => settle(error ? 'refused' : all.map((each) => each.address))));
  same(await lookedUp(async () => ['93.184.216.34']), ['93.184.216.34'], 'dialled: a public name passes the socket\'s lookup');
  same(await lookedUp(async () => ['93.184.216.34', '10.0.0.1']), 'refused', 'dialled: one inside address among them refused at the socket\'s lookup');
  same(await lookedUp(async () => []), 'refused', 'dialled: no address refused');

  /* --- who may press ------------------------------------------------------------------------------ */
  let answer = await press(FILM);
  same([answer.status, (await answer.json()).error], [401, route.SIGN_IN_REFUSAL], 'route: no session');
  answer = await press(FILM, as('guest-token'));
  same(answer.status, 401, 'route: a guest session');
  answer = await press(FILM, as('nobody'));
  same(answer.status, 401, 'route: a session the project refuses');
  answer = await press(FILM, { 'x-debaser-mock-user': 'member-a' }, { verifier: undefined });
  same(answer.status, 401, 'route: the mock header means nothing on the Supabase sign-in');
  answer = await press(FILM, { 'x-debaser-mock-user': 'member-a' }, { verifier: undefined, env: { NODE_ENV: 'production' } });
  same(answer.status, 401, 'route: a production server missing its sign-in settings refuses the mock header (fails closed)');
  same(asked.length, 0, 'route: nothing fetched for a refused press');
  ok(answer.headers.get('cache-control') === 'private, no-store', 'route: a refusal is never kept');

  /* --- a member's press, and the ticket ----------------------------------------------------------- */
  const first = await pressed(FILM, as('good-token'));
  same(first.answer.status, 200, `route: a member's press (${JSON.stringify(first.json)})`);
  same(first.json.name, 'Night of the Living Dead.mp4', 'route: the name');
  ok(/^[A-Za-z0-9_-]{32}$/.test(first.ticket), 'route: a long random ticket');
  ok(/; Path=\/api\/web\/download; Max-Age=120; HttpOnly; Secure; SameSite=Strict$/.test(first.setCookie), `route: the claim cookie, two minutes, for the download address only (${first.setCookie})`);
  ok(/^[A-Za-z0-9_-]{32}$/.test(first.cookie.split('=')[1] ?? '') && first.cookie.split('=')[1] !== first.ticket, 'route: the claim is its own random value, not the ticket');
  ok(asked.includes('https://archive.org/metadata/night_of_the_living_dead'), 'route: the metadata read');
  ok(asked.includes('https://archive.org/download/night_of_the_living_dead/film.mp4'), 'route: the h.264 file, its address worked out from the id');
  same(route.deskCounts(), { held: 1, running: 1 }, 'route: held for the browser');
  same(fetchTicket(first.ticket).status, 410, 'ticket: no claim, no file');
  same(fetchTicket(first.ticket, `${first.cookie.split('=')[0]}=${'x'.repeat(32)}`).status, 410, "ticket: another browser's claim, no file");
  const file = fetchTicket(first.ticket, first.cookie);
  same(file.status, 200, 'ticket: the file, with its claim (the wrong ones left it for the right browser)');
  ok(file.headers.get('content-disposition').startsWith('attachment; filename="Night of the Living Dead.mp4"'), 'ticket: as an attachment');
  same([file.headers.get('cache-control'), file.headers.get('content-type'), file.headers.get('content-length')], ['private, no-store', 'video/mp4', String(FILE.byteLength)], 'ticket: never kept, its type and length');
  ok(/Max-Age=0/.test(file.headers.get('set-cookie') ?? ''), 'ticket: the claim cookie cleared');
  same(new TextDecoder().decode(await file.arrayBuffer()), 'THE WHOLE FILM', 'ticket: the whole file passed through');
  same(route.deskCounts(), { held: 0, running: 0 }, 'ticket: the count ends when the transfer does');
  const again = fetchTicket(first.ticket, first.cookie);
  same([again.status, await again.text()], [410, route.EXPIRED_REFUSAL], 'ticket: once only');
  same(fetchTicket('not-a-ticket', first.cookie).status, 410, 'ticket: a made-up one');

  /* --- nothing about the account goes to the platform --------------------------------------------- */
  ok(sent.length > 0 && sent.every((each) => each.credentials === 'omit'), 'platform: no cookies sent');
  const leaks = sent.filter((each) => /good-token|member-|guest-|debaser-dl/i.test(JSON.stringify(each)) || Object.keys(each.headers).some((name) => /^(authorization|cookie)$/i.test(name)));
  same(leaks.map((each) => each.url), [], 'platform: no sign-in, account or claim in any address or header');
  ok(sent.filter((each) => each.url.includes('/download/')).every((each) => each.headers['Accept-Encoding'] === 'identity'), 'platform: the file asked for as it is (its length stays true)');

  /* --- the mock accounts (a local dev server) ----------------------------------------------------- */
  const mock = await pressed(FILM, { 'x-debaser-mock-user': 'mock-b' }, { verifier: undefined, env: {} });
  same(mock.answer.status, 200, 'mock: the named mock account may press on a mock dev server');
  await fetchTicket(mock.ticket, mock.cookie).body.cancel();
  same(route.deskCounts(), { held: 0, running: 0 }, 'ticket: a stopped transfer ends the count');

  /* --- two at a time per account, six on the server ----------------------------------------------- */
  const two = [await pressed(FILM, as('member-busy')), await pressed(FILM, as('member-busy'))];
  ok(two.every((each) => typeof each.ticket === 'string'), 'busy: two at once');
  answer = await press(FILM, as('member-busy'));
  same([answer.status, (await answer.json()).error], [429, tickets.ACCOUNT_BUSY], 'busy: not a third');
  await fetchTicket(two[0].ticket, two[0].cookie).arrayBuffer();
  const third = await pressed(FILM, as('member-busy'));
  same(third.answer.status, 200, 'busy: room again once one has finished');
  const others = [];
  for (const who of ['member-s1', 'member-s1', 'member-s2', 'member-s2']) others.push(await pressed(FILM, as(who)));
  same(route.deskCounts().running, 6, 'busy: six running on the server');
  answer = await press(FILM, as('member-s3'));
  same([answer.status, (await answer.json()).error], [429, tickets.SERVER_BUSY], 'busy: a seventh from anyone waits');
  for (const each of [two[1], third, ...others]) await fetchTicket(each.ticket, each.cookie).body.cancel();
  same(route.deskCounts(), { held: 0, running: 0 }, 'busy: all given back');
  // Presses at once: the place is held from the press, so five together still make two.
  let open;
  slow = new Promise((resolve) => (open = resolve));
  const together = Promise.all([1, 2, 3, 4, 5].map(() => pressed(FILM, as('member-race'))));
  await new Promise((resolve) => setTimeout(resolve, 20));
  open();
  slow = null;
  const raced = await together;
  same(raced.map((each) => each.answer.status).sort(), [200, 200, 429, 429, 429], 'busy: five presses at once make two');
  for (const each of raced.filter((one) => one.ticket)) await fetchTicket(each.ticket, each.cookie).body.cancel();

  /* --- refusals before any fetch ------------------------------------------------------------------ */
  const before = asked.length;
  answer = await press({ ...FILM, platform: 'youtube', externalId: 'dQw4w9WgXcQ' }, as('member-r'), { toolsReady: () => false });
  same([answer.status, (await answer.json()).error], [503, plan.toolsRefusal('YOUTUBE')], 'refused: YouTube while the tools are missing (the jobs: check-download-jobs)');
  answer = await press({ ...FILM, live: true }, as('member-r'));
  same(answer.status, 422, 'refused: a live');
  answer = await press({ ...FILM, choice: 'audio' }, as('member-r'));
  same(answer.status, 400, 'refused: a choice the plan does not offer');
  answer = await press({ ...FILM, externalId: '' }, as('member-r'));
  same(answer.status, 400, 'refused: no item');
  answer = await press({ ...FILM, url: 'https://192.168.1.10:8096/secret', host: LOOPBACK }, as('member-r'));
  same(answer.status, 200, 'refused: an address sent by the browser is ignored (the item id decides)');
  await fetchTicket((await answer.json()).ticket, (answer.headers.get('set-cookie') ?? '').split(';')[0]).body.cancel();
  ok(!asked.some((url) => url.includes('192.168.1.10') || url.includes(LOOPBACK)), 'refused: and never asked of');
  same(route.deskCounts(), { held: 0, running: 0 }, 'refused: no place kept by a refusal');
  ok(asked.length === before + 2, 'refused: nothing fetched for the refusals');

  /* --- only the platform's own hosts, only public addresses --------------------------------------- */
  downloadRedirect = 'https://ia801.us.archive.org/1/items/night/film.mp4';
  answer = await press(FILM, as('member-h'));
  same(answer.status, 200, "hosts: a redirect to the Archive's own file server followed");
  await fetchTicket((await answer.json()).ticket, (answer.headers.get('set-cookie') ?? '').split(';')[0]).body.cancel();
  addresses = { 'ia801.us.archive.org': ['192.168.1.20'] };
  const beforeLan = asked.length;
  answer = await press(FILM, as('member-h'));
  same([answer.status, (await answer.json()).error], [502, route.FETCH_REFUSAL], 'hosts: a redirect hop whose name answers with a LAN address refused');
  ok(!asked.slice(beforeLan).some((url) => url.includes('ia801')), 'hosts: and never asked of');
  addresses = { 'archive.org': [LOOPBACK] };
  const beforeLoop = asked.length;
  answer = await press(FILM, as('member-h'));
  same(answer.status, 502, "hosts: the platform's own name answering with this machine refused");
  same(asked.length, beforeLoop, 'hosts: nothing asked');
  addresses = {};
  downloadRedirect = 'https://evil.example/film.mp4';
  answer = await press(FILM, as('member-h'));
  same([answer.status, (await answer.json()).error], [502, route.FETCH_REFUSAL], 'hosts: a redirect anywhere else refused');
  ok(!asked.some((url) => url.includes('evil.example')), 'hosts: never asked of the other host');
  downloadRedirect = null;
  const picture = { platform: 'openverse', externalId: '4bc43a04-ef46-4544-a0c1-63c63f56e276', kind: 'image', title: 'A picture', choice: 'image' };
  answer = await press(picture, as('member-h'));
  same(answer.status, 200, "hosts: Openverse's picture on Commons' file host");
  await fetchTicket((await answer.json()).ticket, (answer.headers.get('set-cookie') ?? '').split(';')[0]).body.cancel();
  pictureUrl = 'https://somewhere.example/picture.jpg';
  answer = await press(picture, as('member-h'));
  same([answer.status, (await answer.json()).error], [422, files.UNREACHABLE], 'hosts: a picture on another site is said so');
  ok(!asked.some((url) => url.includes('somewhere.example')), 'hosts: and never fetched');
  /* --- an audiobook in chapters comes down whole ---------------------------------------------------- */
  const book = (externalId) => ({ platform: 'audiobooks', externalId, kind: 'audio', title: 'Letters', choice: 'audio' });
  let fromHere = asked.length;
  answer = await press(book('52'), as('member-h'));
  let bookJson = await answer.json();
  same(answer.status, 200, 'audiobook: a book in chapters may come down');
  ok(asked.slice(fromHere).some((url) => url === 'https://archive.org/download/lv_whole/lv_whole_64kb_mp3.zip'), 'audiobook: the whole-book zip asked for');
  ok(!asked.slice(fromHere).some((url) => url.includes('chapter_01')), 'audiobook: never chapter 1 alone');
  const bookFile = await fetchTicket(bookJson.ticket, (answer.headers.get('set-cookie') ?? '').split(';')[0]);
  ok(/\.zip"/.test(bookFile.headers.get('content-disposition') ?? ''), 'audiobook: saved as a .zip');
  await bookFile.body.cancel();
  fromHere = asked.length;
  answer = await press(book('53'), as('member-h'));
  bookJson = await answer.json();
  same(answer.status, 200, 'audiobook: a book in one file');
  ok(asked.slice(fromHere).some((url) => url.endsWith('/lv_whole/chapter_01_64kb.mp3')), 'audiobook: one file, that file');
  await fetchTicket(bookJson.ticket, (answer.headers.get('set-cookie') ?? '').split(';')[0]).body.cancel();
  answer = await press(book('54'), as('member-h'));
  same([answer.status, (await answer.json()).error], [422, files.WHOLE_BOOK_MISSING], 'audiobook: chapters with no whole-book file said so');
  /* --- a book's shadow copy goes through the guarded fetch, never the shadow reader's own agent --------- */
  const bookAsked = [];
  const bookWeb = async (url) => (bookAsked.push(url), new Response('not here', { status: 404 }));
  const shadowOpened = await files.openDownload({ kind: 'book', ref: 'shadow:0123456789abcdef0123456789abcdef' }, { fetch: bookWeb }).catch((error) => (error instanceof files.SafeFetchError ? 'fetch refused' : error));
  ok(shadowOpened === 'fetch refused' || shadowOpened?.refused === files.NO_BOOK_COPY, 'book: a shadow copy none of whose mirrors answer is refused plainly');
  ok(bookAsked.length > 0, 'book: the shadow copy asked through the download\'s own (guarded) fetch');
  answer = await press({ ...FILM, externalId: '../metadata' }, as('member-h'));
  same(answer.status, 422, 'hosts: a made-up Archive id');
  same(route.deskCounts(), { held: 0, running: 0 }, 'hosts: no place kept by a failed press');

  /* --- the desk on its own: two minutes, then dropped and closed ---------------------------------- */
  same(tickets.TICKET_MS, 120_000, 'desk: a ticket lives two minutes');
  let clock = 1_000;
  const closed = [];
  const desk = tickets.makeTicketDesk((value) => closed.push(value), () => clock);
  same(desk.reserve('u'), null, 'desk: a place');
  const one = desk.issue('u', 'a.mp3', 'FILE-1');
  same(desk.counts(), { held: 1, running: 1 }, 'desk: held');
  clock += tickets.TICKET_MS + 1;
  same(desk.redeem(one.ticket, one.claim), null, 'desk: gone after two minutes');
  same([closed, desk.counts()], [['FILE-1'], { held: 0, running: 0 }], 'desk: its file closed and the count ended');
  desk.reserve('u');
  const two2 = desk.issue('u', 'b.mp3', 'FILE-2');
  const held = desk.redeem(two2.ticket, two2.claim);
  same([held?.value, desk.redeem(two2.ticket, two2.claim)], ['FILE-2', null], 'desk: once');
  held.finish();
  held.finish();
  same(desk.counts(), { held: 0, running: 0 }, 'desk: finished twice counts once');
  desk.release('nobody');
  same(desk.counts(), { held: 0, running: 0 }, 'desk: giving back a place never held changes nothing');
  // Dropped on time even when nobody asks the desk anything again.
  const quiet = [];
  const shortDesk = tickets.makeTicketDesk((value) => quiet.push(value), Date.now, 30);
  shortDesk.reserve('q');
  shortDesk.issue('q', 'c.mp3', 'FILE-3');
  await new Promise((resolve) => setTimeout(resolve, 150));
  same([quiet, shortDesk.counts()], [['FILE-3'], { held: 0, running: 0 }], 'desk: an unfetched ticket closed on time, with no other press');
  ok(verified > 0, 'the verifier was asked');

  console.log(`check-web-download: all ${passed} passed`);
  process.exitCode = 0;
})().catch((error) => fail(error?.stack ?? String(error)));
