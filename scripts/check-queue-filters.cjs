/*
 * The stream queue search's filters (Luke, 2026-11-04): SOURCE, TYPE, VIBE and SORT, as the archive search has them.
 *   npx tsc app/lib/watch/blank-screen.ts app/lib/watch/songs.ts app/lib/web/live-merge.ts --outDir Temp/out-queue-filters --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop
 *
 * - the SOURCE keys offer only what a room can play; a source it cannot is read as ALL
 * - the TYPE keys are the blank screen's three, and `type:audio` (the archive's word) reads as MUSIC
 * - `in:`, `from:`, `vibe:` and `sort:` read as on the archive page, and one source leaves out the site's own files
 * - a key writes its word into the bar and leaves the words alone, so reading the bar back gives what was pressed
 * - the site's songs: MUSIC with nothing typed lists them, VIBE takes any word, `from:` keeps a credit
 */
const path = require('node:path');

const OUT = path.join(__dirname, '..', 'Temp', 'out-queue-filters');
const blank = require(path.join(OUT, 'lib', 'watch', 'blank-screen.js'));
const songs = require(path.join(OUT, 'lib', 'watch', 'songs.js'));
const web = require(path.join(OUT, 'lib', 'web', 'web-filters.js'));

let failures = 0;
let passes = 0;
function ok(condition, message) {
  if (condition) passes += 1;
  else {
    failures += 1;
    console.log(`FAIL ${message}`);
  }
}
const same = (a, b, message) => ok(JSON.stringify(a) === JSON.stringify(b), `${message}\n     got ${JSON.stringify(a)}\n    want ${JSON.stringify(b)}`);
const plan = blank.queueSearchPlan;
const press = blank.withQueueFilter;

/* ---------------------------------------------------------------- the keys on offer */
// 2026-11-11 (Luke: "audiobooks and other audio" in the queue): PODCAST, from the saved stream, and AUDIOBOOKS.
// TWITCH joined on purpose (SPEC-live-streams.md, 2026-11-17): a room plays a Twitch channel live.
// (2026-11-28) YOUR YOUTUBE joined on purpose (Luke: "add your youtube to queue search"; SPEC-up-next.md step 1): the
// person's own lists, not one of the archive page's sources (Temp/check-up-next-youtube.cjs holds it).
// (2026-12-22) WATCH LATER joined on purpose (SPEC-bring-your-history.md, step 2): the list the person keeps, the same kind of source.
same(blank.QUEUE_SOURCES.map((option) => option.label), ['ALL', 'INTERNET ARCHIVE', 'PEERTUBE', 'PODCAST', 'YOUTUBE', 'YOUR YOUTUBE', 'WATCH LATER', 'AUDIOBOOKS', 'TWITCH'], 'SOURCE: only what a room can play from');
same(blank.QUEUE_TYPES.map((option) => option.label), ['ALL', 'BOOKS', 'VIDEO', 'MUSIC'], "TYPE: the blank screen's keys in Luke's order, behind ALL");
ok(blank.QUEUE_SOURCES.every((option) => option.value === blank.QUEUE_MINE_SOURCE || option.value === blank.QUEUE_LATER_SOURCE || web.SOURCE_OPTIONS.some((known) => known.value === option.value)), 'every other SOURCE key is one the archive page knows');

/* ---------------------------------------------------------------- reading the bar */
same([plan('alien').source, plan('alien').vibe, plan('alien').sort], ['all', false, { sort: 'best', dir: 'desc' }], 'plain words: ALL, VIBE off, BEST MATCH');
const youtube = plan('alien in:youtube');
same([youtube.words, youtube.source, youtube.site], ['alien', 'youtube', { videos: false, songs: false }], 'one source: the words, that source, none of the site\'s files');
same(plan('alien in:archive').source, 'internet_archive', "the archive page's short words work here too");
// (2026-11-05) KINO came off this list on purpose: Luke asked for the IMDB key inside the stream UI, so `in:kino` now
// reads as a lookup, tested under "the IMDB key" below. It still has no SOURCE key, and a room still cannot play it.
// (2026-11-11) PODCAST came off this list on purpose: Luke asked for "audiobooks and other audio" in the queue, so `in:podcast`
// reads the saved stream's podcast episodes, tested just below.
for (const unplayable of ['wikimedia-commons', 'openverse']) {
  const read = plan(`alien in:${unplayable}`);
  same([read.source, read.words, read.site], ['all', 'alien', { videos: true, songs: true }], `in:${unplayable}: a room cannot play from it, so it reads as ALL`);
}
same(plan('alien in:podcast').source, 'podcast', 'in:podcast is a source the queue reads, from the saved stream');
same(plan('alien in:podcast').site, { videos: false, songs: false }, 'one source is about that source, not the site`s own files');
same(plan('in:youtube').ask, null, 'one source with no words: nothing to ask');
same(plan('in:youtube').site, { videos: false, songs: false }, 'one source with no words: nothing of the site\'s either (the bar asks for words)');
same(plan('alien vibe:on').vibe, true, 'vibe:on');
same(plan('alien sort:popular').sort, { sort: 'popular', dir: 'desc' }, 'sort:popular');
same(plan('alien sort:oldest').sort, { sort: 'date', dir: 'asc' }, 'sort:oldest');
same(plan('alien sort:newest').sort, { sort: 'date', dir: 'desc' }, 'sort:newest');
same(plan('alien sort:popular').words, 'alien', 'filter words are not searched for');
same([plan('from:"rick prelinger"').authors, plan('from:"rick prelinger"').ask], [['rick prelinger'], { words: '', type: 'all', keep: 'both' }], 'from: with no words is still something to look for');
same(plan('type:video from:prelinger').ask, { words: '', type: 'video', keep: 'video' }, 'from: under VIDEO keeps the video rule');

same(plan('type:audio alien').preset, 'music', "type:audio, the archive page's word, reads as MUSIC");
same(plan('type:audio alien').words, 'alien', 'type:audio is not searched for');
same([plan('type:image alien').preset, plan('type:image alien').words], [null, 'alien'], 'type:image: a room cannot play one, so it is dropped');
same(plan('type:music in:youtube x').site, { videos: false, songs: false }, 'MUSIC on one source: none of the site\'s songs');
same(plan('type:books dracula in:youtube').ask, { words: 'dracula audiobook', type: 'all', keep: 'both' }, 'BOOKS still adds its word under a source');

/* ---------------------------------------------------------------- pressing a key */
same(press('alien', 'in', 'youtube'), 'alien in:youtube', 'SOURCE writes its word');
same(press('alien in:youtube', 'in', 'all'), 'alien', 'SOURCE ALL takes it out');
same(press('alien in:youtube', 'in', 'peertube'), 'alien in:peertube', 'a second SOURCE replaces the first');
same(press('alien', 'in', 'internet_archive'), 'alien in:internet-archive', 'a source is written the way it is typed');
same(press('alien', 'type', 'video'), 'type:video alien', 'TYPE writes its word first, where a blank screen\'s key puts it');
same(press('type:video alien', 'type', 'music'), 'type:music alien', 'a second TYPE replaces the first');
same(press('type:video alien', 'type', 'all'), 'alien', 'TYPE ALL takes it out');
same(press('type:books ', 'in', 'youtube'), 'type:books in:youtube', "a blank screen's pre-fill survives another key");
same(press('type:audio alien', 'in', 'youtube'), 'type:music alien in:youtube', 'type:audio survives another key, as MUSIC');
same(press('alien', 'vibe', 'on'), 'alien vibe:on', 'VIBE on');
same(press('alien vibe:on', 'vibe', 'off'), 'alien', 'VIBE off takes it out');
same(press('alien', 'sort', 'popular'), 'alien sort:popular', 'POPULAR');
same(press('alien sort:popular', 'sort', 'newest'), 'alien sort:newest', 'DATE replaces POPULAR');
same(press('alien sort:newest', 'sort', 'oldest'), 'alien sort:oldest', 'the flip key');
same(press('alien sort:oldest', 'sort', 'best'), 'alien', 'BEST MATCH takes it out');
same(press('alien type:image in:openverse', 'type', 'video'), 'type:video alien', 'what the queue cannot read is tidied away');
same(press('alien type:image in:openverse', 'vibe', 'on'), 'alien vibe:on', 'and by any key');
same(press('from:"rick prelinger" alien', 'in', 'youtube'), 'alien in:youtube from:"rick prelinger"', 'a creator is kept, quoted');
same(press('', 'in', 'youtube'), 'in:youtube', 'an empty bar');

// Every combination reads back as what was pressed, whatever order the keys came in.
for (const source of blank.QUEUE_SOURCES.map((option) => option.value)) {
  for (const type of blank.QUEUE_TYPES.map((option) => option.value)) {
    for (const sort of ['best', 'popular', 'newest', 'oldest']) {
      for (const vibe of ['on', 'off']) {
        const bar = press(press(press(press('blade runner', 'sort', sort), 'in', source), 'vibe', vibe), 'type', type);
        const read = plan(bar);
        const wantSort = sort === 'best' ? { sort: 'best', dir: 'desc' } : sort === 'popular' ? { sort: 'popular', dir: 'desc' } : { sort: 'date', dir: sort === 'oldest' ? 'asc' : 'desc' };
        same(
          [read.words, read.source, read.preset ?? 'all', read.vibe, read.sort],
          ['blade runner', source, type, vibe === 'on', wantSort],
          `${source} ${type} ${sort} vibe ${vibe}: the bar "${bar}" reads back`,
        );
      }
    }
  }
}

/* ---------------------------------------------------------------- the IMDB key: posters and details, nothing to add */
ok(!blank.QUEUE_SOURCES.some((option) => option.value === blank.QUEUE_LOOKUP_SOURCE), 'KINO has the IMDB key, not a SOURCE key: a room cannot play it');
const lookup = plan('alien in:kino');
same([lookup.source, lookup.words, lookup.preset, lookup.site, lookup.ask], ['kino', 'alien', null, { videos: false, songs: false }, { words: 'alien', type: 'video', keep: 'video' }], "IMDB: TMDB's films and shows for the words, none of the site's files");
same(plan('in:tmdb alien').source, 'kino', "the archive page's other word for it");
same(plan('in:kino').ask, null, 'IMDB with no words: nothing to ask, so the bar asks for words');
same(plan('in:kino from:prelinger').ask, null, 'and a creator is no help: TMDB is asked about words');
same([plan('type:music alien in:kino').preset, plan('type:music alien in:kino').ask.words, plan('type:books alien in:kino').ask.words], [null, 'alien', 'alien'], 'a typed TYPE changes nothing, and BOOKS adds no word');
same(press('alien', 'in', blank.QUEUE_LOOKUP_SOURCE), 'alien in:kino', 'pressing IMDB writes its word, the words untouched');
same(press('alien in:kino', 'in', 'all'), 'alien', 'pressing it again takes it out');
same(press('type:books alien', 'in', blank.QUEUE_LOOKUP_SOURCE), 'alien in:kino', 'it drops the TYPE, which it has no use for');
same(press('alien in:kino', 'in', 'youtube'), 'alien in:youtube', 'a SOURCE key leaves the lookup');
same(press('alien in:kino', 'type', 'video'), 'type:video alien', 'and so does a TYPE key');
same(press('alien in:kino', 'sort', 'popular'), 'alien in:kino sort:popular', 'SORT stays in the lookup');
same(press('alien in:kino', 'vibe', 'on'), 'alien in:kino vibe:on', 'and so does VIBE');
same(plan('alien').source, 'all', 'FIND TO PLAY: a title on its own in the bar is a search of what a room can play');

// The window: the key is drawn over the SOURCE row, and a looked-up title is listed with a way on, never an ADD.
const read = (file) => require('node:fs').readFileSync(path.join(__dirname, '..', 'app', 'components', file), 'utf8');
const filters = read('QueueSearchFilters.tsx');
ok(filters.indexOf('data-imdb-key') !== -1 && filters.indexOf('data-imdb-key') < filters.indexOf('aria-label="Source"'), 'the IMDB key is above the SOURCE row');
ok(/flex justify-center">\s*<button[\s\S]{0,120}pick\('in', lookingUp \? 'all' : QUEUE_LOOKUP_SOURCE\)/.test(filters), 'centred, and it turns the lookup on and off');
const queueWindow = read('StreamQueueWindow.tsx');
ok(/type\(`\$\{next\} `\);\s*searchBar\.current\?\.focus\(\);/.test(queueWindow), 'a key with nothing typed leaves a space before the caret, so the next word is not glued to the filter (in:kinoalien)');
// Updated on purpose 2026-11-08: the test moved into blank-screen.ts `roomListable` (held by Temp/check-stream-room-servers.cjs), which also
// keeps a friend's media-server title in an ordinary search.
ok(/roomListable\(item, ask\.keep, lookingUp\)/.test(queueWindow) && /if \(lookingUp\) return true;\s*if \(playsInBar\(item\)\) return true;/.test(require('node:fs').readFileSync(path.join(__dirname, '..', 'app', 'lib', 'watch', 'blank-screen.ts'), 'utf8')), 'looked-up titles pass the "can a room play this" test, and only those');
// Since 644b121 a TMDB title a media server holds is a KINO row too, with WATCH (the servers) beside FIND TO PLAY.
ok(/media !== undefined \? \(\s*<KinoRow[\s\S]{0,1000}data-imdb-find/.test(queueWindow), 'a title is drawn with its poster and details, with FIND TO PLAY');
// One row per title (2026-11-07): TMDB's row and a server's row share an id; the server's (WATCH) takes its place.
{
  const { oneRowPerTitle } = require(path.join(OUT, 'lib', 'web', 'live-merge.js'));
  const kino = { id: 'media:tmdb-movie-1', platform: 'kino', media: { copies: [] } };
  const held = { id: 'media:tmdb-movie-1', platform: 'friend_1', media: { copies: [{ server: 'friend_1' }] } };
  const other = { id: 'youtube:abc', platform: 'youtube' };
  same(oneRowPerTitle([kino, other, held]), [held, other], "a server's row takes its TMDB row's place, where that row was");
  same(oneRowPerTitle([held, other, kino]), [held, other], 'and a TMDB row after it is dropped');
  same(oneRowPerTitle([other, other]), [other], 'any other repeat shows once');
  ok(/web: oneRowPerTitle\(\[\.\.\.current\.web, \.\.\.web\]\)/.test(queueWindow) && /web: oneRowPerTitle\(web\)/.test(queueWindow), 'the queue cuts every search page, LOAD MORE included, to one row per title');
}
ok(!/<KinoRow[\s\S]{0,500}AddKey/.test(queueWindow), 'and no ADD');

/* ---------------------------------------------------------------- the site's songs */
const track = (title, credit, extra = {}) => ({ src: `/assets/${title}.mp3`, title, credit, shelf: 'bucket', ...extra });
const shelf = [track('Blue Monday', 'New Order'), track('Red Rain', 'Peter Gabriel'), track('Web Song', 'Elsewhere', { shelf: 'web' })];
const titles = (found) => found.map((song) => song.title);
same(titles(songs.songMatches(shelf, '')), [], 'no words and no filter: no songs, as before');
same(titles(songs.songMatches(shelf, '', undefined, { listAll: true })), ['Blue Monday', 'Red Rain'], "MUSIC with nothing typed: the site's songs, never a web track");
same(titles(songs.songMatches(shelf, 'blue rain')), [], 'every word, as before');
same(titles(songs.songMatches(shelf, 'blue rain', undefined, { anyWord: true })), ['Blue Monday', 'Red Rain'], 'VIBE: any word');
same(titles(songs.songMatches(shelf, '', undefined, { authors: [['peter', 'gabriel']] })), ['Red Rain'], 'from: with no words');
same(titles(songs.songMatches(shelf, 'blue', undefined, { authors: [['peter', 'gabriel']] })), [], 'from: and words must both match');

/* ---------------------------------------------------------------- WATCH LATER as a source (2026-12-22) */
{
  const later = require(path.join(OUT, 'lib', 'watch-later', 'later.js'));
  const thing = (id, title, maker, over = {}) => later.fit({ address: `https://www.youtube.com/watch?v=${id}`, source: 'youtube', kind: 'video', title, maker, picture: null, seconds: 100, addedAt: 1000, gone: false, doneAt: null, ...over });
  const things = [thing('aaaaaaaaaaa', 'Rain on a window', 'Calm Co', { addedAt: 3000 }), thing('bbbbbbbbbbb', 'Alien Isolation review', 'Games Co', { addedAt: 2000 }), thing('ccccccccccc', 'Rain again', 'Games Co', { addedAt: 1500, doneAt: 5000 }), { ...thing('ddddddddddd', 'An article', '', { addedAt: 1000 }), address: 'https://example.com/story', source: 'blog', kind: 'article' }];
  const rows = (bar) => blank.laterRows(things, blank.queueSearchPlan(bar)).map((row) => row.title);
  const watchLater = blank.QUEUE_LATER_SOURCE;
  same(blank.QUEUE_SOURCES.find((option) => option.label === 'WATCH LATER').value, watchLater, 'WATCH LATER is a SOURCE key');
  const typed = plan('rain in:watch-later');
  same([typed.source, typed.words, typed.ask, typed.site], [watchLater, 'rain', null, { videos: false, songs: false }], 'in:watch-later: only their own list, nothing searched, none of the site\'s files');
  same(plan('in:watch_later').source, watchLater, 'the underscore is the same word');
  same(plan('in:watch-later in:youtube').source, 'youtube', 'the last in: wins');
  same(plan('in:youtube in:watch-later').source, watchLater, '...either way round');
  same(plan('in:your-youtube in:watch-later').source, watchLater, 'and between the two own lists');
  same(plan(press('rain', 'in', watchLater)).source, watchLater, 'pressing its key reads back as the source');
  same(press('rain', 'in', watchLater), 'rain in:watch-later', 'the key writes its word last, the words untouched');
  same(press('rain in:watch-later', 'sort', 'newest'), 'rain sort:newest in:watch-later', 'another filter keeps the source, and the word stays last');
  same(press('rain in:watch-later', 'in', 'all'), 'rain', 'ALL takes it out');
  same(press('rain in:your-youtube', 'in', watchLater), 'rain in:watch-later', 'one own list replaces the other');
  same(press('rain in:watch-later', 'in', blank.QUEUE_MINE_SOURCE), 'rain in:your-youtube', '...and back');
  same(rows('in:watch-later'), ['Rain on a window', 'Alien Isolation review'], 'newest saved first; the DONE one and the page a room cannot play are not listed');
  same(rows('rain in:watch-later'), ['Rain on a window'], 'the words narrow it, against the title');
  same(rows('games in:watch-later'), ['Alien Isolation review'], '...and the channel');
  same(rows('rain alien vibe:on in:watch-later'), ['Rain on a window', 'Alien Isolation review'], 'VIBE takes any word');
  same(rows('from:calm in:watch-later'), ['Rain on a window'], 'from: keeps a channel');
  same(rows('sort:oldest in:watch-later'), ['Alien Isolation review', 'Rain on a window'], 'DATE oldest first turns it round');
  ok(blank.laterRows(things, blank.queueSearchPlan('in:watch-later'))[0].platform === 'youtube', 'a row is the MEDIA card it was saved from, so QUEUE draws it as it draws any result');
  const win = require('node:fs').readFileSync(path.join(__dirname, '..', 'app', 'components', 'StreamQueueWindow.tsx'), 'utf8').replace(/\r\n/g, '\n');
  ok(/plan\.source === QUEUE_LATER_SOURCE[\s\S]{0,900}laterRows\(things, plan\)/.test(win), 'the window reads their list and narrows it with the plan');
  ok(/userId === null[\s\S]{0,200}LOG IN TO USE IT/.test(win), 'signed out it asks for an account and shows nothing of anybody');
}

console.log(`${failures === 0 ? 'PASS' : 'FAIL'}: ${passes} passed, ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
