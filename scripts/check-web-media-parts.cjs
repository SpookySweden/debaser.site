/*
 * WEB: MEDIA's parts and MOVIES/SHOWS by source, offline (Luke, 2026-12-24; run by `npm run checks:web`):
 *   npx tsc app/lib/web/films-read.ts app/lib/web/media-parts.ts app/lib/web/web-filters.ts --outDir Temp/out-media-parts --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - each of YOUTUBE, NEWS, PAPERS, BOOKS asks only its own sources and keeps only its own rows; ALL asks what it always did
 * - a part has its own address, and the address says the part again
 * - a whole film or show: no trailer, clip or review, long enough, holding the words typed
 * - each source is read on its own: the Archive's own collections, YouTube checked before it is offered, friends'
 *   servers asked per title; one that fails says so and takes nothing else with it
 * - YOUTUBE with nothing typed is a shelf of Wikidata's best-known films, not a search; each film once, under its own name
 * - an Archive or YouTube title Wikidata knows wears its TMDB poster
 * The page itself (the keys, the headings, Back, the keyboard) is scripts/drive-media-parts.cjs.
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-media-parts', 'lib', 'web');
const parts = require(join(OUT, 'media-parts.js'));
const films = require(join(OUT, 'films.js'));
const tmdb = require(join(OUT, 'tmdb.js'));
const { readFilms, archiveFilmsUrl, wikidataShelfQuery, wikidataNumbersQuery } = require(join(OUT, 'films-read.js'));
const filters = require(join(OUT, 'web-filters.js'));
const asserts = makeAsserts('MEDIA parts, MOVIES and SHOWS');
const { ok, same } = asserts;

const NOW = () => new Date('2026-12-24T12:00:00.000Z');

/* ---------------------------------------------------------------- the parts are MEDIA's own filter */
same(parts.PARTS.map((part) => part.label), ['ALL', 'MOVIES', 'SHOWS', 'YOUTUBE', 'NEWS', 'PAPERS', 'BOOKS'], 'the seven keys, ALL first');
same(parts.partBox('youtube', 'trains'), 'trains in:youtube', 'YOUTUBE writes in:youtube, the words kept');
same(parts.partBox('papers', 'trains in:youtube'), 'trains in:paper', 'one part takes over from another');
same(parts.partBox('all', 'trains in:news'), 'trains', 'ALL takes the in: off');
same(parts.partBox('movies', 'trains in:news lang:fr'), 'trains', 'MOVIES takes the words alone');

const item = (platform, kind = 'video') => ({ platform, kind, title: 'a thing', creator: undefined, media: undefined });
const kept = (part, rows) => rows.filter((row) => filters.matchesFilters(row, filters.parseWebSearch(parts.partBox(part, '')), false)).map((row) => row.platform);
const MIXED = ['youtube', 'internet_archive', 'news', 'paper', 'books', 'peertube', 'kino'].map((platform) => item(platform));
same(kept('youtube', MIXED), ['youtube'], 'YOUTUBE keeps only YouTube');
same(kept('news', MIXED), ['news'], 'NEWS keeps only the news');
same(kept('papers', MIXED), ['paper'], 'PAPERS keeps only papers');
same(kept('books', MIXED), ['books'], 'BOOKS keeps only books');
same(kept('all', MIXED), MIXED.map((row) => row.platform), 'ALL keeps everything');
same(filters.sourcesToAsk(filters.parseWebSearch(parts.partBox('youtube', ''))), { stream: true, live: ['youtube'] }, 'YOUTUBE asks the saved stream and YouTube alone');
same(filters.sourcesToAsk(filters.parseWebSearch(parts.partBox('books', ''))), { stream: false, live: ['books'] }, 'BOOKS asks books alone');
for (const part of ['youtube', 'news', 'papers', 'books']) same(parts.partOfSource(filters.parseWebSearch(parts.partBox(part, '')).source), part, `${part}: the box says which key is in use`);
same(parts.partOfSource('kino'), null, 'a source with no key up here lights none');

/* ---------------------------------------------------------------- addresses */
same(parts.partAddress('movies', ''), '/media?part=movies', 'MOVIES has its own address');
same(parts.partAddress('shows', 'twilight zone'), '/media?part=shows&q=twilight+zone', 'with the words in it');
same(parts.partAddress('news', 'rail'), '/media?q=rail&in=news', 'NEWS keeps the address it always had');
same(parts.partAddress('all', 'in:news'), '/media', 'ALL is plain /media');
same(filters.boxFromAddress(new URLSearchParams('q=rail&in=news')), 'rail in:news', 'and the address says the part again');
same([parts.filmPartFrom('movies'), parts.filmPartFrom('news'), parts.filmPartFrom(null)], ['movies', null, null], 'only MOVIES and SHOWS are read from part=');

/* ---------------------------------------------------------------- whole films and shows */
const video = (title, minutes) => ({ title, durationSeconds: minutes === undefined ? undefined : minutes * 60 });
ok(films.wholeOnYouTube('movies', video('Nosferatu (1922) full movie', 88), 'nosferatu'), 'an 88 minute film is a film');
ok(!films.wholeOnYouTube('movies', video('Nosferatu official trailer', 88), 'nosferatu'), 'a trailer is not, however long');
ok(!films.wholeOnYouTube('movies', video('Nosferatu', 12), 'nosferatu'), 'a clip’s length is not');
ok(!films.wholeOnYouTube('movies', video('Nosferatu', undefined), 'nosferatu'), 'no length, not offered');
ok(!films.wholeOnYouTube('movies', video('Vampire films: a review', 60), ''), 'a review is not');
ok(!films.wholeOnYouTube('movies', video('Horror triple feature', 200), ''), 'three films in one video are not one film');
ok(!films.wholeOnYouTube('movies', video('Dracula full movie', 90), 'nosferatu'), 'another film is not the one asked for');
ok(films.wholeOnYouTube('shows', video('Benson | FULL EPISODE | S4E10', 24), 'benson'), 'a half-hour episode is a show');
ok(!films.wholeOnYouTube('shows', video('Benson funniest moments', 30), 'benson'), 'its best bits are not');
ok(films.wholeOnYouTube('shows', video('Rising Damp - Entire Season 2', 175), ''), 'a whole season in one is');
same(['1:23:45', '20:33', '108 min', '01:14:43.12', ['1:00:00'], 'n/a', undefined].map((value) => films.archiveSeconds(value)), [5025, 1233, 6480, 4483, 3600, null, null], 'the Archive’s lengths');
ok(films.titleHolds('Amélie (2001)', 'amelie'), 'accents do not hide a word');
ok(!films.titleHolds('Scarface', 'car'), 'a whole word, not a piece of one');

/* ---------------------------------------------------------------- the Archive's own collections */
const query = (part, words) => new URL(archiveFilmsUrl(part, words, 1)).searchParams;
ok(query('movies', '').get('q').includes('collection:(feature_films)') && query('movies', '').get('sort[]') === 'num_favorites desc', 'MOVIES: feature films, the Archive’s popular first');
ok(query('shows', 'twilight zone').get('q').startsWith('title:(twilight AND zone) AND collection:(classic_tv)') && query('shows', 'twilight zone').get('sort[]') === null, 'SHOWS with words: classic television, every word in the title, best match');

/* ---------------------------------------------------------------- films of ten years */
const forties = new URL(tmdb.popularUrl('movie', 2, 1940)).searchParams;
same([forties.get('primary_release_date.gte'), forties.get('primary_release_date.lte'), forties.get('page')], ['1940-01-01', '1949-12-31', '2'], 'a decade is asked for by its years');
ok(new URL(tmdb.popularUrl('tv', 1, 1980)).searchParams.get('first_air_date.gte') === '1980-01-01' && new URL(tmdb.popularUrl('movie')).searchParams.get('primary_release_date.gte') === null, 'series by when they began; without a decade, what is popular now');
ok(films.FILM_DECADES.includes(1940) && !films.FILM_DECADES.includes(1945), 'whole decades only');

/* ---------------------------------------------------------------- each source on its own, with a fake internet */
const reply = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': typeof body === 'string' ? 'text/html' : 'application/json' } });
const doc = (id, title, runtime) => ({ identifier: id, title, mediatype: 'movies', publicdate: '2020-01-01T00:00:00Z', ...(runtime ? { runtime } : {}) });
const renderer = (id, title, length) => ({ videoRenderer: { videoId: id, title: { runs: [{ text: title }] }, ownerText: { runs: [{ text: 'A channel' }] }, lengthText: { simpleText: length }, publishedTimeText: { simpleText: '2 years ago' } } });
const innertube = { contents: { twoColumnSearchResultsRenderer: { primaryContents: { sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: [
  renderer('AAAAAAAAAAA', 'Nosferatu full movie', '1:28:00'),
  renderer('BBBBBBBBBBB', 'Nosferatu full movie not embeddable', '1:28:00'),
  renderer('CCCCCCCCCCC', 'Nosferatu full movie blocked here', '1:28:00'),
  renderer('DDDDDDDDDDD', 'Nosferatu trailer', '2:00'),
] } }] } } } } };
const videos = { items: [
  { id: 'AAAAAAAAAAA', status: { privacyStatus: 'public', embeddable: true }, contentDetails: { duration: 'PT1H28M' }, snippet: { channelTitle: 'Old Films' } },
  { id: 'EEEEEEEEEEE', status: { privacyStatus: 'public', embeddable: true }, contentDetails: { duration: 'PT1H40M' }, snippet: { channelTitle: 'YouTube Movies & TV' } },
  { id: 'FFFFFFFFFFF', status: { privacyStatus: 'public', embeddable: true }, contentDetails: { duration: 'PT3M' }, snippet: { channelTitle: 'Trailers' } },
  { id: 'BBBBBBBBBBB', status: { privacyStatus: 'public', embeddable: false }, contentDetails: { duration: 'PT1H28M' }, snippet: {} },
  { id: 'CCCCCCCCCCC', status: { privacyStatus: 'public', embeddable: true }, contentDetails: { duration: 'PT1H28M', regionRestriction: { blocked: ['GB'] } }, snippet: {} },
] };
const HITS = { total_pages: 1, results: [{ id: 653, title: 'Nosferatu', release_date: '1922-03-04' }, { id: 6404, title: 'Nosferatu the Vampyre', release_date: '1979-01-17' }] };

const linked = (value, tmdb) => ({ value: { value }, tmdb: { value: String(tmdb) } });
/** Wikidata, faked: the shelf in its own order, or the numbers of the ids asked about. */
const wikidata = (query) => ({ results: { bindings: query.includes('VALUES')
  ? [linked('AAAAAAAAAAA', 653), linked('nosferatu', 653)].filter((row) => query.includes(`"${row.value.value}"`))
  : [linked('FFFFFFFFFFF', 6404), linked('BBBBBBBBBBB', 653), linked('AAAAAAAAAAA', 653), linked('CCCCCCCCCCC', 6404), linked('EEEEEEEEEEE', 1)] } });
const asked = [];
const fakeFetch = (fail = {}) => async (input) => {
  const url = new URL(String(input));
  asked.push(url);
  if (fail[url.hostname]) return reply({}, fail[url.hostname]);
  if (url.hostname === 'archive.org') return reply({ response: { numFound: 3, docs: [doc('nosferatu', 'Nosferatu', '1:34:00'), doc('nosferatu-clip', 'Nosferatu shadow', '2:10'), doc('nosferatu-trailer', 'Nosferatu trailer', '1:00:00'), doc('nosferatu-untimed', 'Nosferatu 1922')] } });
  if (url.hostname === 'query.wikidata.org') return reply(wikidata(url.searchParams.get('query')));
  if (url.hostname === 'www.youtube.com') return reply(innertube);
  if (url.hostname === 'www.googleapis.com') return reply(videos);
  if (url.hostname === 'api.themoviedb.org') return url.pathname.startsWith('/3/search') || url.pathname.startsWith('/3/discover') ? reply(HITS) : reply({ title: url.pathname.endsWith('/6404') ? 'Nosferatu the Vampyre' : 'Nosferatu', genres: [], runtime: 94, release_date: '1922-03-04', poster_path: '/abcdefgh1234.jpg' });
  return reply('', 404);
};
// A server's rows are built from the configured list, so the fake one borrows a real id (media-servers.ts).
const SERVERS = [{ id: 'luke_server', label: 'TEST SERVER', base: 'https://films.example.test', listPath: '*', play: { movie: '/m/{tmdb}', tv: '/t/{tmdb}/{season}/{episode}' } }];
const deps = (more = {}) => ({ fetch: fakeFetch(more.fail), env: { TMDB_READ_TOKEN: 'test-token', YOUTUBE_API_KEY: 'test-key-0123456789012345' }, country: 'GB', now: NOW, servers: SERVERS, askServer: async (input) => reply('<p>', String(input).endsWith('/m/653') ? 200 : 404), ...more });
const ask = (source, words = 'nosferatu', part = 'movies') => ({ source, part, words, page: null });

(async () => {
  const archive = await readFilms(ask('archive'), deps());
  same(archive.items.map((row) => row.externalId), ['nosferatu', 'nosferatu-untimed'], 'the Archive: the clip and the trailer are left out');
  same([archive.items[0].durationSeconds, archive.problem], [5640, null], 'its length on the row');
  same(archive.posters, { 'internet_archive:nosferatu': 'https://image.tmdb.org/t/p/w342/abcdefgh1234.jpg' }, 'the Archive title Wikidata knows wears its film’s poster; the other none');

  const youtube = await readFilms(ask('youtube'), deps());
  same(youtube.items.map((row) => row.externalId), ['AAAAAAAAAAA'], 'YouTube: only what plays here, and whole');
  ok(asked.some((url) => url.pathname === '/youtube/v3/videos'), 'checked against YouTube before it is offered');
  same(Object.keys(youtube.posters), ['youtube:AAAAAAAAAAA'], 'and its poster');
  same((await readFilms(ask('youtube'), deps({ env: {} }))).problem, 'NOT SET UP', 'no key: nothing from YouTube is offered');
  asked.length = 0;
  const shelf = await readFilms(ask('youtube', ''), deps());
  same(shelf.items.map((row) => [row.externalId, row.title, row.creator, row.publishedAt.slice(0, 4), row.durationSeconds]), [['AAAAAAAAAAA', 'Nosferatu', 'Old Films', '1922', 5280]], 'nothing typed: the film once, by the video that is whole and plays; no trailer, no blocked or paid copy');
  ok(!asked.some((url) => url.hostname === 'www.youtube.com'), 'a shelf from Wikidata, not a word search');
  ok(shelf.posters['youtube:AAAAAAAAAAA'].startsWith('https://image.tmdb.org/t/p/'), 'with its poster');
  ok(/wikibase:sitelinks/.test(wikidataShelfQuery('movies', 1)) && /P4947/.test(wikidataShelfQuery('movies', 1)) && /P4983/.test(wikidataShelfQuery('shows', 2)) && /OFFSET 200/.test(wikidataShelfQuery('shows', 2)), 'best known first, films by their number and shows by theirs, a page at a time');
  ok(!/"a b"|\\/.test(wikidataNumbersQuery('movies', 'P724', ['ok-id', 'a b', 'x"y'])), 'only what could be an id goes into a query');
  same((await readFilms(ask('youtube', ''), deps({ fail: { 'query.wikidata.org': 500 } }))).problem, 'NO ANSWER', 'Wikidata busy says so');

  const tmdb = await readFilms(ask('tmdb'), deps());
  same([tmdb.items.map((row) => row.platform), tmdb.items.map((row) => row.media.type), tmdb.problem], [['kino', 'kino'], ['movie', 'movie'], null], 'TMDB: its films, as KINO rows');
  ok(asked.some((url) => url.pathname === '/3/search/movie') && !asked.some((url) => String(url).includes('test-token')), 'films alone are searched, the token never in an address');
  asked.length = 0;
  await readFilms(ask('tmdb', '', 'shows'), deps());
  const popular = asked.find((url) => url.pathname === '/3/discover/tv');
  ok(popular && popular.searchParams.get('without_genres').includes('10767'), 'no words: TMDB’s popular shows, without the chat shows');
  same((await readFilms(ask('tmdb'), deps({ env: {} }))).problem, 'NOT SET UP', 'no token: TMDB says so');

  const jellyfin = await readFilms(ask('jellyfin'), deps());
  same(jellyfin.items.map((row) => [row.platform, row.media.tmdbId]), [['luke_server', 653]], 'a friend’s server: the titles it holds');
  same((await readFilms(ask('jellyfin', ''), deps())).searchOnly, ['TEST SERVER'], 'with no words it is named as search-only');
  const down = await readFilms(ask('jellyfin'), deps({ servers: [{ ...SERVERS[0], base: 'https://down.example.test' }], askServer: async () => reply('', 503) }));
  same([down.items.length, down.silent], [0, ['TEST SERVER']], 'a server that does not answer is named, not listed');

  // One source failing leaves the others.
  const broken = { fail: { 'archive.org': 500 } };
  same((await readFilms(ask('archive'), deps(broken))).problem, 'NO ANSWER', 'the Archive failing says so');
  same((await readFilms(ask('tmdb'), deps(broken))).items.length, 2, 'and TMDB still answers');
  same((await readFilms(ask('youtube'), deps({ fail: { 'www.googleapis.com': 403 } }))).problem, 'DAILY LIMIT REACHED', 'YouTube out of quota says so');

  // The shelves as they open: nothing for adults, by the source's marks and a few words; a search still finds it.
  const shelfDoc = (id, title, extra = {}) => ({ ...doc(id, title, '1:30:00'), ...extra });
  const shelfFetch = async () => reply({ response: { numFound: 5, docs: [shelfDoc('a', 'Real Sex'), shelfDoc('b', 'Night Life', { subject: ['erotica', 'city'] }), shelfDoc('c', 'Quiet Film', { collection: ['feature_films', 'no-preview'] }), shelfDoc('d', 'The Birth of a Nation'), shelfDoc('e', 'Essex Boys', { subject: 'crime' })] } });
  same((await readFilms(ask('archive', ''), deps({ fetch: shelfFetch }))).items.map((row) => row.externalId), ['e'], 'the opening shelf: nothing for adults, and not that film');
  same((await readFilms(ask('archive', 'sex'), deps({ fetch: shelfFetch }))).items.length, 5, 'a search still finds everything');
  ok(query('movies', '').get('q').includes('NOT subject:(sex') && !query('movies', 'alien').get('q').includes('NOT subject'), 'the Archive is not asked for them as the shelf opens');
  ok(films.keptOffShelf('The Birth of a Nation') && !films.keptOffShelf('The Birth of the Blues') && !films.keptOffShelf('Middlesex'), 'a word, never a piece of one');

  asserts.done();
})().catch((error) => asserts.fail(error.stack));
