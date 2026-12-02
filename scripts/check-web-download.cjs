/*
 * DOWNLOAD under a MEDIA item (SPEC-downloads-playlists.md part 2, card R1201-41; Luke, 2026-12-01; run by `npm run checks:web`):
 *   npx tsc app/lib/web/download-route.ts --outDir Temp/out-web-download --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - what each item may come down as: reading rows none, KINO none, a live refused, YouTube/Vimeo/Twitch refused until
 *   the tools are on SERVER, a media server refused until its owner switches it on, the platforms' own files offered
 * - the route: no session, a guest's (anonymous) session and a mock-header-only press on the Supabase sign-in all 401
 *   before anything is fetched; a member's press answers a ticket
 * - the ticket: once, a minute, the file as an attachment, never kept; a second fetch or an expired one says EXPIRED
 * - three at a time per account, counted until the transfer ends
 * - the file only from the platform's own hosts: a picture on another host, or a redirect off the Archive's servers, refused
 * - Archive files: the right format per choice, never a private file or a lending copy, an access-restricted item said so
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
  same(plan.downloadPlan({ platform, kind: 'video' }), { kind: 'refused', why: plan.toolsRefusal(name) }, `plan: ${platform} waits on the tools`);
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

/* --- a stand-in web -------------------------------------------------------------------------------- */

const FILE = new TextEncoder().encode('THE WHOLE FILM');
const asked = [];
let downloadRedirect = null; // where archive.org/download/... sends the file
let pictureUrl = 'https://upload.wikimedia.org/x/y/picture.jpg';
const web = async (url) => {
  asked.push(url);
  const { hostname, pathname } = new URL(url);
  if (hostname === 'archive.org' && pathname.startsWith('/metadata/')) return Response.json(item);
  if (hostname === 'archive.org' && pathname.startsWith('/download/')) {
    if (downloadRedirect) return new Response(null, { status: 302, headers: { location: downloadRedirect } });
    return new Response(FILE, { headers: { 'content-type': 'video/mp4', 'content-length': String(FILE.byteLength) } });
  }
  if (/^ia\d+\.us\.archive\.org$/.test(hostname)) return new Response(FILE, { headers: { 'content-length': String(FILE.byteLength) } });
  if (hostname === 'api.openverse.org') return Response.json({ url: pictureUrl, filetype: 'jpg' });
  if (hostname === 'upload.wikimedia.org') return new Response(FILE);
  return new Response('not here', { status: 404 });
};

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
  return route.pressDownload(request, { verifier, fetch: web, env: SUPABASE_ENV, ...deps });
}
const fetchTicket = (ticket) => route.fetchTicket(new Request(`http://localhost/api/web/download?ticket=${encodeURIComponent(ticket)}`));

(async () => {
  /* --- who may press ------------------------------------------------------------------------------ */
  let answer = await press(FILM);
  same([answer.status, (await answer.json()).error], [401, route.SIGN_IN_REFUSAL], 'route: no session');
  answer = await press(FILM, { authorization: 'Bearer guest-token' });
  same(answer.status, 401, 'route: a guest session');
  answer = await press(FILM, { authorization: 'Bearer nobody' });
  same(answer.status, 401, 'route: a session the project refuses');
  answer = await press(FILM, { 'x-debaser-mock-user': 'member-a' }, { verifier: undefined });
  same(answer.status, 401, 'route: the mock header means nothing on the Supabase sign-in');
  same(asked.length, 0, 'route: nothing fetched for a refused press');
  ok(answer.headers.get('cache-control') === 'private, no-store', 'route: a refusal is never kept');

  /* --- a member's press, and the ticket ----------------------------------------------------------- */
  answer = await press(FILM, { authorization: 'Bearer good-token' });
  const pressed = await answer.json();
  same(answer.status, 200, `route: a member's press (${JSON.stringify(pressed)})`);
  same(pressed.name, 'Night of the Living Dead.mp4', 'route: the name');
  ok(/^[A-Za-z0-9_-]{32}$/.test(pressed.ticket), 'route: a long random ticket');
  ok(asked.some((url) => url === 'https://archive.org/metadata/night_of_the_living_dead'), 'route: the metadata read');
  ok(asked.some((url) => url === 'https://archive.org/download/night_of_the_living_dead/film.mp4'), 'route: the h.264 file fetched from the Archive');
  same(route.deskCounts(), { held: 1, running: 1 }, 'route: held for the browser');
  const file = fetchTicket(pressed.ticket);
  same(file.status, 200, 'ticket: the file');
  ok(file.headers.get('content-disposition').startsWith('attachment; filename="Night of the Living Dead.mp4"'), 'ticket: as an attachment');
  same([file.headers.get('cache-control'), file.headers.get('content-type'), file.headers.get('content-length')], ['private, no-store', 'video/mp4', String(FILE.byteLength)], 'ticket: never kept, its type and length');
  same(new TextDecoder().decode(await file.arrayBuffer()), 'THE WHOLE FILM', 'ticket: the whole file passed through');
  same(route.deskCounts(), { held: 0, running: 0 }, 'ticket: the count ends when the transfer does');
  const again = fetchTicket(pressed.ticket);
  same([again.status, await again.text()], [410, route.EXPIRED_REFUSAL], 'ticket: once only');
  same(fetchTicket('not-a-ticket').status, 410, 'ticket: a made-up one');

  /* --- the mock accounts (a local dev server) ----------------------------------------------------- */
  answer = await press(FILM, { 'x-debaser-mock-user': 'mock-b' }, { verifier: undefined, env: {} });
  const mock = await answer.json();
  same(answer.status, 200, 'mock: the named mock account may press on a mock dev server');
  await fetchTicket(mock.ticket).body.cancel();
  same(route.deskCounts(), { held: 0, running: 0 }, 'ticket: a stopped transfer ends the count');

  /* --- three at a time ---------------------------------------------------------------------------- */
  const three = [];
  for (let n = 0; n < 3; n += 1) three.push(await (await press(FILM, { authorization: 'Bearer member-busy' })).json());
  ok(three.every((each) => typeof each.ticket === 'string'), 'busy: three at once');
  answer = await press(FILM, { authorization: 'Bearer member-busy' });
  same([answer.status, (await answer.json()).error], [429, tickets.BUSY_REFUSAL], 'busy: not a fourth');
  same((await press(FILM, { authorization: 'Bearer member-other' })).status, 200, 'busy: per account');
  await fetchTicket(three[0].ticket).arrayBuffer();
  same((await press(FILM, { authorization: 'Bearer member-busy' })).status, 200, 'busy: room again once one has finished');

  /* --- refusals before any fetch ------------------------------------------------------------------ */
  const before = asked.length;
  answer = await press({ ...FILM, platform: 'youtube', externalId: 'dQw4w9WgXcQ' }, { authorization: 'Bearer member-r' });
  same([answer.status, (await answer.json()).error], [422, plan.toolsRefusal('YOUTUBE')], 'refused: YouTube until the tools');
  answer = await press({ ...FILM, live: true }, { authorization: 'Bearer member-r' });
  same(answer.status, 422, 'refused: a live');
  answer = await press({ ...FILM, choice: 'audio' }, { authorization: 'Bearer member-r' });
  same(answer.status, 400, 'refused: a choice the plan does not offer');
  answer = await press({ ...FILM, externalId: '' }, { authorization: 'Bearer member-r' });
  same(answer.status, 400, 'refused: no item');
  same(asked.length, before, 'refused: nothing fetched');

  /* --- only the platform's own hosts -------------------------------------------------------------- */
  downloadRedirect = 'https://ia801.us.archive.org/1/items/night/film.mp4';
  answer = await press(FILM, { authorization: 'Bearer member-h' });
  same(answer.status, 200, "hosts: a redirect to the Archive's own file server followed");
  await fetchTicket((await answer.json()).ticket).body.cancel();
  downloadRedirect = 'https://evil.example/film.mp4';
  answer = await press(FILM, { authorization: 'Bearer member-h' });
  same([answer.status, (await answer.json()).error], [502, route.FETCH_REFUSAL], 'hosts: a redirect anywhere else refused');
  ok(!asked.some((url) => url.includes('evil.example')), 'hosts: never asked of the other host');
  downloadRedirect = null;
  const picture = { platform: 'openverse', externalId: '4bc43a04-ef46-4544-a0c1-63c63f56e276', kind: 'image', title: 'A picture', choice: 'image' };
  answer = await press(picture, { authorization: 'Bearer member-h' });
  same(answer.status, 200, "hosts: Openverse's picture on Commons' file host");
  await fetchTicket((await answer.json()).ticket).body.cancel();
  pictureUrl = 'https://somewhere.example/picture.jpg';
  answer = await press(picture, { authorization: 'Bearer member-h' });
  same([answer.status, (await answer.json()).error], [422, files.UNREACHABLE], 'hosts: a picture on another site is said so');
  ok(!asked.some((url) => url.includes('somewhere.example')), 'hosts: and never fetched');
  answer = await press({ ...FILM, platform: 'internet_archive', externalId: '../metadata' }, { authorization: 'Bearer member-h' });
  same(answer.status, 422, 'hosts: a made-up Archive id');

  /* --- the desk on its own: a minute, then dropped and closed ------------------------------------- */
  let clock = 1_000;
  const closed = [];
  const desk = tickets.makeTicketDesk((value) => closed.push(value), () => clock);
  const token = desk.issue('u', 'a.mp3', 'FILE-1');
  same(desk.counts(), { held: 1, running: 1 }, 'desk: held');
  clock += tickets.TICKET_MS + 1;
  same(desk.redeem(token), null, 'desk: gone after a minute');
  same([closed, desk.counts()], [['FILE-1'], { held: 0, running: 0 }], 'desk: its file closed and the count ended');
  const kept = desk.issue('u', 'b.mp3', 'FILE-2');
  const held = desk.redeem(kept);
  same([held?.value, desk.redeem(kept)], ['FILE-2', null], 'desk: once');
  held.finish();
  held.finish();
  same(desk.counts(), { held: 0, running: 0 }, 'desk: finished twice counts once');
  ok(verified > 0, 'the verifier was asked');

  console.log(`check-web-download: all ${passed} passed`);
  process.exitCode = 0;
})().catch((error) => fail(error?.stack ?? String(error)));
