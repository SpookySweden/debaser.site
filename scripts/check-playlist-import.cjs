/*
 * Importing a playlist (SPEC-downloads-playlists.md part 3, build order 4, IMPORT 1; Luke, 2026-12-01: "import
 * playlists from other platforms, if its something like spotify use a pristine alogrithm to find the alternatives").
 *   npx tsc app/lib/playlists/import-parse.ts app/lib/playlists/match.ts app/lib/playlists/import-draft.ts app/lib/playlists/match-route.ts --outDir Temp/out-playlist-import --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - reading: pasted "Artist - Title" lines (numbered, timed, en dash, "Title by Artist", tabs, featured artists), an
 *   .m3u, an Exportify CSV (quotes, commas and newlines inside fields, Duration (ms), Explicit; Popularity never read),
 *   a semicolon table, a file with no title column refused, the 500 cap, a YouTube playlist link, a Spotify link told to
 *   wait, another link refused
 * - the matcher (spotDL's scoring, MIT): the official audio first with its reasons; a remaster, a live version, a cover,
 *   karaoke, the same title by another artist, the wrong length and a title with no word in common left out or ranked
 *   below; "Remastered" in the song's own name not held against it; a featured artist; a pasted line with no artist;
 *   rapidfuzz's ratio; one result once; at most 8
 * - the draft: built from a read, a pick changed, skipped, moved, renamed, a song added by hand, the saved playlist's
 *   items (the picked video's link with the original's title and artist beside it; skipped and unmatched left out)
 * - the match route: signed out refused; a batch answered in order; too big or malformed refused; the same song asked
 *   twice searched once (the half-hour memory); one song's failed search said for that song only; the rate limit; a
 *   search by hand shows what passes first, then the rest marked YOUR SEARCH
 */
const { join } = require('node:path');

const OUT = join(__dirname, '..', 'Temp', 'out-playlist-import', 'lib', 'playlists');
const parse = require(join(OUT, 'import-parse.js'));
const match = require(join(OUT, 'match.js'));
const draftLib = require(join(OUT, 'import-draft.js'));
const routeLib = require(join(OUT, 'match-route.js'));
const sources = require(join(OUT, 'match-sources.js'));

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
const same = (actual, expected, message) => ok(JSON.stringify(actual) === JSON.stringify(expected), `${message}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(expected)}`);

// ---- reading pasted lines
{
  const read = parse.readLines(
    [
      '1. Queen - Bohemian Rhapsody (5:55)',
      '',
      'Bohemian Rhapsody by Queen',
      'Simon & Garfunkel – The Sound of Silence',
      'Daft Punk feat. Pharrell Williams - Get Lucky 4:08',
      'Clair de Lune\tClaude Debussy\tSuite bergamasque\t5:03',
      '   ',
      'Just A Title',
    ].join('\r\n'),
  );
  same(read.songs.length, 6, 'six songs read from the pasted lines');
  same(read.songs[0], { title: 'Bohemian Rhapsody', artists: ['Queen'], durationSeconds: 355 }, 'a numbered, timed line');
  same(read.songs[1], { title: 'Bohemian Rhapsody', artists: ['Queen'] }, '"Title by Artist"');
  same(read.songs[2].artists, ['Simon', 'Garfunkel'], 'an en dash and "&"');
  same(read.songs[3], { title: 'Get Lucky', artists: ['Daft Punk', 'Pharrell Williams'], durationSeconds: 248 }, 'a featured artist and a bare clock');
  same(read.songs[4], { title: 'Clair de Lune', artists: ['Claude Debussy'], album: 'Suite bergamasque', durationSeconds: 303 }, 'tab-separated columns');
  same(read.songs[5], { title: 'Just A Title', artists: [] }, 'a title alone');
  same(read.name, 'IMPORTED PLAYLIST', 'an unnamed paste');
  same(read.cut, false, 'not cut');
}
{
  const read = parse.readLines('#EXTM3U\n#PLAYLIST:Road Trip\n#EXTINF:215,Some Band - A Song\nC:\\Music\\a song.mp3\n#EXTINF:-1,Other Band - Second\nhttps://example.org/second.ogg\n');
  same(read.name, 'Road Trip', 'an .m3u names its list');
  same(read.songs, [{ title: 'A Song', artists: ['Some Band'], durationSeconds: 215 }, { title: 'Second', artists: ['Other Band'] }], 'an .m3u: songs from #EXTINF, the file paths skipped');
}
{
  const many = Array.from({ length: 600 }, (_, i) => `Band - Song ${i + 1}`).join('\n');
  const read = parse.readLines(many);
  same(read.songs.length, 500, 'at most 500 songs kept');
  same(read.cut, true, 'and the cut is said');
  same(read.songs[499].title, 'Song 500', 'the first 500, in order');
}

// ---- reading tables
{
  const csv = [
    '﻿"Track URI","Track Name","Album Name","Artist Name(s)","Release Date","Duration (ms)","Popularity","Explicit"',
    '"spotify:track:1","Bohemian Rhapsody - Remastered 2011","A Night At The Opera","Queen","1975-11-21","354320","80","false"',
    '"spotify:track:2","Hello, Goodbye","Magical Mystery Tour","The Beatles","1967-11-27","208000","70","false"',
    '"spotify:track:3","Say ""Hi""","Two\nLines","Daft Punk,Pharrell Williams","2013","248000","60","true"',
    '"spotify:track:4","","Nothing","Nobody","2000","1000","1","false"',
  ].join('\r\n');
  const read = parse.readTable(csv, 'My_Road_Trip.csv');
  ok(!('words' in read), 'an Exportify CSV is read');
  same(read.name, 'My Road Trip', 'named from the file');
  same(read.songs.length, 3, 'three songs; the row with no title left out');
  same(read.dropped, 1, 'and counted');
  same(read.songs[0], { title: 'Bohemian Rhapsody - Remastered 2011', artists: ['Queen'], album: 'A Night At The Opera', durationSeconds: 354, explicit: false }, 'Exportify fields, Duration (ms) as seconds');
  same(read.songs[1].title, 'Hello, Goodbye', 'a comma inside quotes');
  same(read.songs[2].title, 'Say "Hi"', 'doubled quotes');
  same(read.songs[2].album, 'Two Lines', 'a newline inside quotes, kept on one line');
  same(read.songs[2].artists, ['Daft Punk', 'Pharrell Williams'], 'artists split');
  same(read.songs[2].explicit, true, 'explicit read');
  ok(read.songs.every((song) => !('popularity' in song)) && !JSON.stringify(read).includes('"80"'), 'popularity is never read');
}
{
  const read = parse.readTable('Title;Artist;Time\nSong One;Band;3:00\n', 'list.csv');
  same(read.songs, [{ title: 'Song One', artists: ['Band'], durationSeconds: 180 }], 'a semicolon table with a clock');
  const playlistNamed = parse.readTable('Track name,Artist name,Album,Playlist name\nA,B,C,Summer\n', 'export.csv');
  same(playlistNamed.name, 'Summer', 'a "Playlist name" column names the list');
  const refused = parse.readTable('Foo,Bar\n1,2\n', 'x.csv');
  ok('words' in refused && /TITLE COLUMN/.test(refused.words), 'a table with no title column is refused with words');
}

// ---- links and what goes where
{
  same(parse.readImport('https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'), { kind: 'youtube', list: 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG' }, 'a YouTube playlist link');
  same(parse.readImport('https://music.youtube.com/playlist?list=OLAK5uy_kXyz1234567890abc').kind, 'youtube', 'a YouTube Music playlist link');
  const spotify = parse.readImport('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M');
  ok(spotify.kind === 'refused' && /EXPORTIFY/.test(spotify.words), 'a Spotify link: told to wait, pointed at a CSV');
  same(parse.readImport('https://example.org/list').kind, 'refused', 'another link refused');
  same(parse.readImport('   ').kind, 'refused', 'nothing pasted');
  same(parse.readImport('Queen - Bohemian Rhapsody').kind, 'songs', 'a line is songs');
  same(parse.readImport('#EXTM3U\n#EXTINF:10,A - B\nb.mp3', 'mix.m3u').read.name, 'mix', 'an uploaded .m3u');
  same(parse.songFromVideoTitle('Queen – Bohemian Rhapsody (Official Video Remastered)', 359), { title: 'Bohemian Rhapsody', artists: ['Queen'], durationSeconds: 359 }, 'a video title as a song');
  same(parse.songFromVideoTitle('Get Lucky', 248, 'Daft Punk - Topic').artists, ['Daft Punk'], 'a Topic channel as the artist');
}

// ---- the matcher
{
  same(Math.round(match.ratio('kitten', 'sitting') * 100) / 100, 61.54, "rapidfuzz's ratio");
  same(match.ratio('abc', 'abc'), 100, 'the same text');
  same(match.ratio('ab', ''), 0, 'nothing in common');
  same(match.ratio(['a', 'b'], ['a', 'b']), 100, 'word lists');
  same(match.slugify("Beyoncé's Song (feat. Jay-Z)"), 'beyonces-song-feat-jay-z', 'slugify');
}
const song = { title: 'Bohemian Rhapsody', artists: ['Queen'], durationSeconds: 355 };
const queen = [
  { id: 'cover', title: 'Bohemian Rhapsody - Cover by The Tribute Band', channel: 'The Tribute Band', durationSeconds: 356 },
  { id: 'live', title: 'Queen - Bohemian Rhapsody (Live Aid 1985)', channel: 'Queen Official', durationSeconds: 357 },
  { id: 'remaster', title: 'Queen - Bohemian Rhapsody (Remastered 2011)', channel: 'Queen Official', durationSeconds: 355 },
  { id: 'karaoke', title: 'Bohemian Rhapsody (Karaoke Version)', channel: 'Sing King', durationSeconds: 355 },
  { id: 'long', title: 'Queen - Bohemian Rhapsody', channel: 'Queen Official', durationSeconds: 600 },
  { id: 'nothing', title: 'Another One Bites The Dust', channel: 'Queen - Topic', durationSeconds: 355 },
  { id: 'video', title: 'Queen – Bohemian Rhapsody (Official Video)', channel: 'Queen Official', durationSeconds: 359 },
  { id: 'topic', title: 'Bohemian Rhapsody', channel: 'Queen - Topic', durationSeconds: 355 },
];
{
  const ranked = match.rankCandidates(song, queen);
  const ids = ranked.map((m) => m.id);
  same(ids[0], 'topic', 'the official audio comes first');
  ok(ranked[0].official && ranked[0].reasons.includes('SAME LENGTH') && ranked[0].reasons.includes('OFFICIAL AUDIO'), `its reasons say why: ${ranked[0].reasons.join(' · ')}`);
  ok(ids.includes('video'), 'the official video is kept');
  ok(ids.indexOf('video') > 0, 'below the official audio');
  for (const trap of ['cover', 'karaoke', 'long', 'nothing']) ok(!ids.includes(trap), `the ${trap} trap is left out (kept: ${ids.join(', ')})`);
  for (const trap of ['live', 'remaster']) {
    ok(!ids.includes(trap) || ids.indexOf(trap) > ids.indexOf('video'), `the ${trap} trap is left out or ranked under the real one (kept: ${ids.join(', ')})`);
  }
  same(match.forbiddenWordsIn('Bohemian Rhapsody', 'Bohemian Rhapsody (Live Aid 1985)'), ['live'], 'a live version found');
  ok(ranked.every((m) => !('views' in m) && !('viewCount' in m)), 'no views in what the matcher gives');
}
{
  const ranked = match.rankCandidates({ title: 'Bohemian Rhapsody - Remastered 2011', artists: ['Queen'], durationSeconds: 355 }, [
    { id: 'rem', title: 'Bohemian Rhapsody (Remastered 2011)', channel: 'Queen - Topic', durationSeconds: 355 },
  ]);
  same(ranked.map((m) => m.id), ['rem'], '"Remastered" in the song\'s own name is not held against a remaster');
  ok(!ranked[0].reasons.includes('REMASTERED'), 'and is not marked');
}
{
  const ranked = match.rankCandidates({ title: 'Hurt', artists: ['Nine Inch Nails'], durationSeconds: 373 }, [
    { id: 'cash-topic', title: 'Hurt', channel: 'Johnny Cash - Topic', durationSeconds: 218 },
    { id: 'cash-video', title: 'Johnny Cash - Hurt', channel: 'Johnny Cash', durationSeconds: 218 },
    { id: 'cash-same-length', title: 'Hurt', channel: 'Johnny Cash - Topic', durationSeconds: 373 },
    { id: 'nin', title: 'Hurt', channel: 'Nine Inch Nails - Topic', durationSeconds: 373 },
  ]);
  same(ranked.map((m) => m.id), ['nin'], 'the same title by another artist is left out, even at the same length');
}
{
  const ranked = match.rankCandidates({ title: 'Stay', artists: ['The Kid LAROI', 'Justin Bieber'], durationSeconds: 141 }, [
    { id: 'rihanna', title: 'Stay', channel: 'Rihanna - Topic', durationSeconds: 141 },
    { id: 'video', title: 'The Kid LAROI, Justin Bieber - STAY (Official Video)', channel: 'TheKidLAROIVEVO', durationSeconds: 143 },
    { id: 'topic', title: 'STAY', channel: 'The Kid LAROI - Topic', durationSeconds: 141 },
  ]);
  const ids = ranked.map((m) => m.id);
  ok(ids.includes('video') && ids.includes('topic'), `both of the featured song's versions are found (kept: ${ids.join(', ')})`);
  ok(!ids.includes('rihanna'), 'another artist\'s "Stay" is left out');
}
{
  const ranked = match.rankCandidates({ title: 'Clair de Lune', artists: [] }, [
    { id: 'a', title: 'Debussy - Clair de Lune', channel: 'Rousseau', durationSeconds: 300 },
    { id: 'b', title: 'Totally Unrelated', channel: 'Rousseau', durationSeconds: 300 },
  ]);
  same(ranked.map((m) => m.id), ['a'], 'a pasted title with no artist or length still matches by name');
  // Only the common-word rule stops this one: the artist's name fills the match strings far enough to pass the name.
  same(match.rankCandidates({ title: 'Hello', artists: ['Adele'] }, [{ id: 'adele', title: 'Adele', channel: 'Adele - Topic' }]), [], 'a result sharing no word with the title is left out');
}
{
  const many = Array.from({ length: 12 }, (_, i) => ({ id: `v${i}`, title: 'Bohemian Rhapsody', channel: 'Queen - Topic', durationSeconds: 355 }));
  const ranked = match.rankCandidates(song, [...many, many[0]]);
  same(ranked.length, match.MAX_MATCHES, 'at most 8 kept');
  same(new Set(ranked.map((m) => m.id)).size, ranked.length, 'one result once');
  same(match.searchWordsFor({ title: 'Stay', artists: ['A', 'B', 'C'] }), 'A, B - Stay', 'searched by "Artist - Title"');
}

// ---- the draft
{
  const read = parse.readLines('Queen - Bohemian Rhapsody\nNobody - Nothing Found\nDaft Punk - Get Lucky');
  let draft = draftLib.draftFromRead(read, 'user-1');
  same(draft.sections.length, 3, 'one section per song');
  same(draft.sections.map((s) => s.state), ['waiting', 'waiting', 'waiting'], 'all waiting for matches');
  const topicMatch = match.rankCandidates(song, queen);
  draft = draftLib.withMatches(draft, draft.sections[0].key, topicMatch);
  same(draft.sections[0].picked, 'topic', 'the best is picked to start');
  same(draft.sections[0].state, 'matched', 'and the section is matched');
  draft = draftLib.withMatches(draft, draft.sections[1].key, []);
  same(draft.sections[1].state, 'none', 'nothing found is said');
  same(draftLib.progress(draft), { matched: 1, asked: 2, total: 3 }, 'MATCHED 1 OF 3, two asked');
  draft = draftLib.pick(draft, draft.sections[0].key, 'video');
  same(draft.sections[0].picked, 'video', 're-picked');
  draft = draftLib.pick(draft, draft.sections[0].key, 'not-there');
  same(draft.sections[0].picked, 'video', 'a pick that is not among the matches is ignored');
  draft = draftLib.withMatches(draft, draft.sections[2].key, [{ id: 'luckyvideo1', title: 'Get Lucky', channel: 'Daft Punk - Topic', score: 95, official: true, reasons: [] }]);
  same(draft.sections[2].picked, 'luckyvideo1', 'a third song matched');
  draft = draftLib.setIncluded(draft, draft.sections[2].key, false);
  same(draft.sections[2].included, false, 'skipped');
  draft = draftLib.move(draft, draft.sections[2].key, -2);
  same(draft.sections.map((s) => s.song.title), ['Get Lucky', 'Bohemian Rhapsody', 'Nothing Found'], 'moved up to the top');
  draft = draftLib.move(draft, draft.sections[0].key, -1);
  same(draft.sections[0].song.title, 'Get Lucky', 'not past the top');
  draft = draftLib.rename(draft, '  Road   Trip  ');
  same(draft.name, 'Road Trip', 'renamed, tidied');
  draft = draftLib.addSong(draft, { title: 'Under Pressure', artists: ['Queen', 'David Bowie'] });
  same(draft.sections.length, 4, 'a song added by hand');
  same(draft.sections[3].state, 'waiting', 'and waits for its matches');
  const items = draftLib.playlistItems(draft, '2026-12-04T10:00:00.000Z');
  same(items.length, 1, 'only included sections with a pick are saved (the skipped one with a pick is not)');
  same(items[0].link, { url: 'https://www.youtube.com/watch?v=video', kind: 'youtube', title: 'Queen – Bohemian Rhapsody (Official Video)' }, 'the picked video as a link');
  same(items[0].from, { title: 'Bohemian Rhapsody', artist: 'Queen' }, "the original's title and artist beside it");
  same(items[0].trackId, 'youtube:video', 'its track id');
  same(draftLib.readDraft(JSON.parse(JSON.stringify(draft)), 'user-1')?.sections.length, 4, 'a stored draft is read back');
  same(draftLib.readDraft(JSON.parse(JSON.stringify(draft)), 'user-2'), null, "another account's draft is not");
  same(draftLib.readDraft({ nonsense: true }, 'user-1'), null, 'a malformed draft is dropped');
  // RE-PICK: a saved import opened again, with one of the site's own songs in it.
  const realId = 'fJ9rUzIMcZQ';
  const savedVideo = { trackId: `youtube:${realId}`, addedAt: '2026-12-04T10:00:00.000Z', link: { url: `https://www.youtube.com/watch?v=${realId}`, kind: 'youtube', title: 'Queen – Bohemian Rhapsody (Official Video)' }, from: { title: 'Bohemian Rhapsody', artist: 'Queen' } };
  const saved = { id: 'p1', ownerId: 'user-1', name: 'Road Trip', createdAt: '2026-12-04', items: [savedVideo, { trackId: 'site:song-1', addedAt: '2026-12-01T00:00:00.000Z' }] };
  const reopened = draftLib.draftFromPlaylist(saved);
  same(reopened.playlistId, 'p1', 'a saved playlist re-opened knows which');
  same(reopened.sections.map((s) => [s.song.title, s.song.artists, s.picked]), [['Bohemian Rhapsody', ['Queen'], realId]], 'its songs from the originals, the current video picked');
  same(draftLib.playlistItems(reopened, '2026-12-05T00:00:00.000Z').map((i) => i.trackId), [`youtube:${realId}`, 'site:song-1'], 'saving it again keeps the site own song, after the rest');
  same(draftLib.readDraft(JSON.parse(JSON.stringify(reopened)), 'user-1').others.length, 1, 'and so does the kept draft');
}

// ---- the match route
async function routeChecks() {
  const env = { NODE_ENV: 'test' };
  const searched = [];
  const source = async (words) => {
    searched.push(words);
    if (/broken/i.test(words)) throw new Error('youtube changed shape');
    return queen;
  };
  const roomy = () => ({ allow: () => true });
  const deps = (extra = {}) => ({ env, source, cache: sources.makeAnswerCache(), limits: { account: roomy(), server: roomy() }, ...extra });
  const ask = (body, headers = { 'x-debaser-mock-user': 'test-a' }) =>
    new Request('http://localhost/api/playlists/match', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

  const signedOut = await routeLib.matchSongs(ask({ songs: [song] }, {}), deps());
  same(signedOut.status, 401, 'signed out is refused');
  same((await signedOut.json()).error, routeLib.SIGN_IN_TO_IMPORT, 'with words');
  same(searched.length, 0, 'and nothing is searched');
  const prod = await routeLib.matchSongs(ask({ songs: [song] }), deps({ env: { NODE_ENV: 'production' } }));
  same(prod.status, 401, 'a production server without sign-in settings never takes the mock header');

  const shared = deps();
  const batch = await routeLib.matchSongs(ask({ songs: [song, { title: 'Broken Song', artists: ['X'] }, song] }), shared);
  same(batch.status, 200, 'a batch is answered');
  const { results } = await batch.json();
  same(results.length, 3, 'one answer per song');
  same(results[0].matches[0].id, 'topic', 'in order, best first');
  same(results[1], { failed: true }, "one song's failed search is said for that song only");
  same(results[2].matches[0].id, 'topic', 'and the next still answered');
  same(searched.filter((w) => w === 'Queen - Bohemian Rhapsody').length, 1, 'the same song asked twice is searched once');
  await routeLib.matchSongs(ask({ songs: [song] }), shared);
  same(searched.filter((w) => w === 'Queen - Bohemian Rhapsody').length, 1, 'and again later, from memory');
  await routeLib.matchSongs(ask({ songs: [{ title: 'Broken Song', artists: ['X'] }] }), shared);
  same(searched.filter((w) => w === 'X - Broken Song').length, 2, 'a failed search is not remembered: asked again, it searches again');

  const tooMany = await routeLib.matchSongs(ask({ songs: Array.from({ length: routeLib.MAX_BATCH + 1 }, () => song) }), deps());
  same(tooMany.status, 400, 'a batch over the limit is refused');
  same((await routeLib.matchSongs(ask({ songs: [{ artists: ['no title'] }] }), deps())).status, 400, 'a song with no title is refused');
  same((await routeLib.matchSongs(ask({ nothing: 1 }), deps())).status, 400, 'a malformed ask is refused');
  same(routeLib.songFromBody({ title: ' A B ', artists: ['x', 5, ''], durationSeconds: -3, popularity: 99 }), { title: 'A B', artists: ['x'] }, 'a sent song is cleaned, extra fields dropped');

  let calls = 0;
  const limited = await routeLib.matchSongs(ask({ songs: [song] }), deps({ limits: { account: { allow: () => (calls += 1) < 1 }, server: roomy() } }));
  same(limited.status, 429, 'the rate limit refuses');

  const hand = await routeLib.matchSongs(ask({ search: 'bohemian rhapsody queen', song }), deps());
  const handBody = await hand.json();
  same(handBody.matches[0].id, 'topic', 'a search by hand: what passes first');
  ok(handBody.matches.some((m) => m.id === 'cover' && m.reasons.includes('YOUR SEARCH')), 'then the rest, marked YOUR SEARCH');
  ok(handBody.matches.length <= match.MAX_MATCHES, 'at most 8');
}

routeChecks().then(() => {
console.log(`PASS check-playlist-import: ${passed} checks`);
process.exitCode = 0;
}, (error) => fail(error && error.stack ? error.stack : String(error)));
