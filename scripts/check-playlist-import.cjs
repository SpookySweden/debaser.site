/*
 * Importing a playlist (SPEC-downloads-playlists.md part 3, build order 4, IMPORT 1; Luke, 2026-12-01: "import
 * playlists from other platforms, if its something like spotify use a pristine alogrithm to find the alternatives").
 *   npx tsc app/lib/playlists/import-parse.ts app/lib/playlists/match.ts app/lib/playlists/import-draft.ts app/lib/playlists/match-route.ts app/lib/playlists/source-debaser.ts app/lib/playlists/read-pages.ts app/lib/playlists/read-route.ts --outDir Temp/out-playlist-import --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - reading: pasted "Artist - Title" lines (numbered, timed, en dash, "Title by Artist", tabs, featured artists), an
 *   .m3u, an Exportify CSV (quotes, commas and newlines inside fields, Duration (ms), Explicit; Popularity never read),
 *   a semicolon table, a file with no title column refused, the 500 cap, a YouTube playlist link, a Spotify or Apple Music link sent to
 *   the server, another link refused
 * - the matcher (spotDL's scoring, MIT): the official audio first with its reasons; a remaster, a live version, a cover,
 *   karaoke, the same title by another artist, the wrong length and a title with no word in common left out or ranked
 *   below; "Remastered" in the song's own name not held against it; a featured artist; a pasted line with no artist;
 *   rapidfuzz's ratio; one result once; at most 8
 * - the draft: built from a read, a pick changed, skipped, moved, renamed, a song added by hand, the saved playlist's
 *   items (the picked video's link with the original's title and artist beside it; skipped and unmatched left out)
 * - the match route: signed out refused; a batch answered in order; too big or malformed refused; the same song asked
 *   twice searched once (the half-hour memory); one song's failed search said for that song only; the rate limit; a
 *   search by hand shows what passes first, then the rest marked YOUR SEARCH
 * - IMPORT 2's sources: YouTube Music's song rows read from a trimmed real answer (title, video id, artists, album,
 *   length; the play-count column never read) and ranked with SAME ALBUM; the Internet Archive's words, query and files
 *   (a file per candidate, its MEDIA track id and the site's own address for it); the site's own songs matched in the
 *   browser and ranked with the rest; all sources asked at once, YouTube Music winning a video both found, a slow source
 *   left behind at its deadline, a song failed when nothing usable came back while a source failed (NOTHING FOUND only when all answered); an Archive or site pick saved by its track
 *   id with a song link, re-opened and kept; a stored draft's file match checked
 * - build 6, a Spotify or Apple Music link read by SERVER from the public page: links read as their checked parts (song
 *   links, short links, look-alike hosts and path tricks refused); the Spotify embed's and Apple page's songs read from
 *   fixtures cut from the real pages (artists, album, length, explicit; Apple's popularity mark never read); 100 Spotify
 *   songs and an Apple list longer than its page marked partial; Apple's schema block read as THIN; a page of another
 *   shape reads nothing; the route: signed out refused, the address built from the parts, a redirect off the host never
 *   followed, a list kept 10 minutes, private / changed / unreachable each said with the paste way, the rate limit
 */
const { join } = require('node:path');

const OUT = join(__dirname, '..', 'Temp', 'out-playlist-import', 'lib', 'playlists');
const parse = require(join(OUT, 'import-parse.js'));
const match = require(join(OUT, 'match.js'));
const draftLib = require(join(OUT, 'import-draft.js'));
const routeLib = require(join(OUT, 'match-route.js'));
const sources = require(join(OUT, 'match-sources.js'));
const ytMusic = require(join(OUT, 'source-youtube-music.js'));
const archive = require(join(OUT, 'source-archive.js'));
const site = require(join(OUT, 'source-debaser.js'));
const pages = require(join(OUT, 'read-pages.js'));
const readRoute = require(join(OUT, 'read-route.js'));
const { readFileSync } = require('node:fs');
const YTM_FIXTURE = require(join(__dirname, 'fixtures', 'playlists', 'ytmusic-search-radiohead-weird-fishes.json'));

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
  same(parse.readImport('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc123'), { kind: 'page', link: { platform: 'spotify', what: 'playlist', id: '37i9dQZF1DXcBWIGoYBM5M' } }, 'a Spotify playlist link is read by the server (its parts only)');
  same(parse.pageLinkOf('https://open.spotify.com/intl-de/album/4m2880jivSbbyEGAKfITCa'), { platform: 'spotify', what: 'album', id: '4m2880jivSbbyEGAKfITCa' }, 'a Spotify album link with a country part');
  same(parse.pageLinkOf('https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M'), { platform: 'spotify', what: 'playlist', id: '37i9dQZF1DXcBWIGoYBM5M' }, 'a Spotify embed link');
  same(parse.pageLinkOf('spotify:playlist:37i9dQZF1DXcBWIGoYBM5M'), { platform: 'spotify', what: 'playlist', id: '37i9dQZF1DXcBWIGoYBM5M' }, 'a spotify: address');
  same(parse.pageLinkOf('https://music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb'), { platform: 'apple', what: 'playlist', id: 'pl.f4d106fed2bd41149aaacabb233eb5eb', storefront: 'us' }, 'an Apple Music playlist link');
  same(parse.pageLinkOf('https://music.apple.com/GB/album/in-rainbows/1109714933'), { platform: 'apple', what: 'album', id: '1109714933', storefront: 'gb' }, 'an Apple Music album link');
  for (const bad of ['https://open.spotify.com/track/3sK8wGT43QFpWrvNQsrQya', 'https://open.spotify.com/playlist/short', 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M/../../x', 'https://music.apple.com/us/playlist/x/notanid', 'https://music.apple.com/../playlist/pl.f4d106fed2bd41149aaacabb233eb5eb', 'https://music.apple.com.evil.example/us/playlist/x/pl.f4d106fed2bd41149aaacabb233eb5eb', 'spotify:track:3sK8wGT43QFpWrvNQsrQya']) {
    same(parse.pageLinkOf(bad), null, `not a list link: ${bad}`);
  }
  const track = parse.readImport('https://open.spotify.com/track/3sK8wGT43QFpWrvNQsrQya');
  ok(track.kind === 'refused' && track.words.endsWith(parse.PASTE_INSTEAD), 'a Spotify song link: refused, with the paste way');
  const short = parse.readImport('https://spotify.link/AbCdEf');
  ok(short.kind === 'refused' && /SHORT SPOTIFY LINK/.test(short.words), 'a short Spotify link: told to open it for the full address');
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

// ---- IMPORT 2: YouTube Music, read from a trimmed real answer (2026-12-04)
const weird = { title: 'Weird Fishes/Arpeggi', artists: ['Radiohead'], album: 'In Rainbows', durationSeconds: 318 };
{
  const rows = ytMusic.parseYtMusic(YTM_FIXTURE);
  same(rows.length, 8, 'every song row read');
  same(rows[0], { id: 'LUjGtyYEi90', title: 'Weird Fishes / Arpeggi', channel: 'Radiohead', durationSeconds: 319, source: 'youtube-music', artists: ['Radiohead'], album: 'In Rainbows' }, 'a row: title, video id, artist, album, length');
  ok(!JSON.stringify(rows).includes('PLAYS-NEVER-READ'), 'the play-count column is never read');
  same(ytMusic.ytMusicRow({ flexColumns: [{ musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ text: 'No Id' }] } } }] }), null, 'a row with no video id is dropped');
  let threw = false;
  try {
    ytMusic.parseYtMusic({ error: 'changed' });
  } catch {
    threw = true;
  }
  ok(threw, 'an answer of another shape throws (so the other sources carry the song)');
  const ranked = match.rankCandidates(weird, rows);
  same(ranked[0].id, 'LUjGtyYEi90', 'the album track first');
  ok(ranked[0].official && ranked[0].reasons.includes('SAME ALBUM') && ranked[0].reasons.includes('SAME ARTIST'), `with SAME ALBUM and SAME ARTIST: ${ranked[0].reasons}`);
  ok(!ranked.some((m) => m.id === 's2-9nUsDlxs'), 'the same title by another artist (MiLANE) left out');
  ok(ranked.every((m) => m.source === 'youtube-music'), 'each marked YOUTUBE MUSIC');
  // Real YouTube Music rows for "Daft Punk, Pharrell Williams - Get Lucky" (2026-12-04): the album track names its
  // featured artists in its title; a pasted "Get Lucky" must still take it, and the karaoke and covers still stay out.
  const lucky = { title: 'Get Lucky', artists: ['Daft Punk', 'Pharrell Williams', 'Nile Rodgers'], durationSeconds: 369 };
  const luckyRows = [
    { id: '5NV6Rdv1a3I', title: 'Get Lucky (feat. Pharrell Williams and Nile Rodgers)', channel: 'Daft Punk, Pharrell Williams, Nile Rodgers', artists: ['Daft Punk', 'Pharrell Williams', 'Nile Rodgers'], album: 'Random Access Memories', durationSeconds: 370, source: 'youtube-music' },
    { id: 'karaoke0001', title: 'Get Lucky (Originally Performed by Daft Punk & Pharrell Williams) [Instrumental]', channel: 'DJ Cocktail', artists: ['DJ Cocktail'], durationSeconds: 362, source: 'youtube-music' },
    { id: 'cover000001', title: 'Get Lucky', channel: 'Los del Fuego', artists: ['Los del Fuego'], durationSeconds: 179, source: 'youtube-music' },
  ];
  const luckyRanked = match.rankCandidates(lucky, luckyRows);
  same(luckyRanked.map((m) => m.id), ['5NV6Rdv1a3I'], 'a YouTube Music title with its "(feat. ...)" credit still matches a pasted title without one; the instrumental and the cover stay out');
  same(match.rankCandidates({ ...lucky, title: 'Get Lucky (feat. Pharrell Williams and Nile Rodgers)' }, luckyRows).map((m) => m.id), ['5NV6Rdv1a3I'], 'and a title with the credit (Spotify) as before');
  const remastered = match.rankCandidates(lucky, [{ ...luckyRows[0], id: 'remaster001', title: 'Get Lucky ft. Pharrell Williams - Remastered 2023' }]);
  ok(remastered.length === 0 || remastered[0].reasons.includes('REMASTERED'), `a bare "ft." credit is dropped only up to " - ": the REMASTERED trap after it still counts (${JSON.stringify(remastered.map((m) => m.reasons))})`);
}

// ---- IMPORT 2: the Internet Archive
const ARCHIVE_ITEM = { title: 'Radiohead Live 2008-06-01', creator: 'Radiohead', files: [{ title: '15 Step', seconds: 240, url: 'https://archive.org/download/rh2008/01.mp3' }, { title: 'Weird Fishes/Arpeggi', seconds: 330.4, url: 'https://archive.org/download/rh2008/02.mp3' }, { title: '', seconds: 12, url: 'https://archive.org/download/rh2008/03.mp3' }] };
async function archiveChecks() {
  same(archive.archiveWords({ title: 'Weird Fishes/Arpeggi (Remastered 2011) - Live', artists: ['Radiohead', 'Other'] }), 'weird fishes arpeggi|radiohead', "the Archive's words: the bare name and the main artist");
  same(archive.archiveWords({ title: '???', artists: ['X'] }), '', 'nothing left: not asked');
  same(archive.archiveQuery('weird fishes|radiohead'), '(title:(weird AND fishes) OR description:(weird AND fishes)) AND creator:(radiohead) AND mediatype:(audio OR etree) AND NOT access-restricted-item:true', 'the query: title or description, by the artist, audio only');
  same(archive.archiveQuery('gymnopedie|'), '(title:(gymnopedie) OR description:(gymnopedie)) AND mediatype:(audio OR etree) AND NOT access-restricted-item:true', 'no artist: no creator part');
  const asked = [];
  const fakeFetch = async (url) => {
    asked.push(url);
    return new Response(JSON.stringify({ response: { numFound: 2, docs: [{ identifier: 'rh2008', title: 'Radiohead Live 2008-06-01', creator: 'Radiohead', mediatype: 'etree', publicdate: '2008-06-02T00:00:00Z' }, { identifier: 'gone', title: 'Gone', mediatype: 'audio', publicdate: '2008-06-02T00:00:00Z' }] } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const resolve = async (id) => {
    if (id === 'gone') throw new Error('metadata failed');
    return ARCHIVE_ITEM;
  };
  const found = await archive.archiveSearch('weird fishes arpeggi|radiohead', { fetch: fakeFetch, resolve });
  ok(asked.length === 1 && new URL(asked[0]).hostname === 'archive.org' && new URL(asked[0]).searchParams.get('q').includes('creator:(radiohead)'), 'one search, at the Archive, by the artist');
  same(found.map((c) => c.id), ['ia:rh2008:0', 'ia:rh2008:1'], 'a candidate per titled file; an item that failed to read left out, an untitled file in an album too');
  same(found[1], { id: 'ia:rh2008:1', title: 'Weird Fishes/Arpeggi', channel: 'Radiohead', durationSeconds: 330, source: 'archive', artists: ['Radiohead'], album: 'Radiohead Live 2008-06-01', trackId: 'web:internet_archive:rh2008:1', url: '/api/web/audio/internet_archive/rh2008/1' }, "a file: its MEDIA track id and the site's own address");
  const ranked = match.rankCandidates(weird, found);
  same(ranked[0].id, 'ia:rh2008:1', 'the right file first');
  ok(!ranked[0].reasons.includes('OFFICIAL AUDIO') && !ranked[0].official, 'an Archive file is never called official audio');
}

// ---- IMPORT 2: the site's own songs
const SHELF = [
  { id: 'hexham-gridlock', title: 'Gridlock', credit: 'Hexham', kind: 'theme', src: '/audio/gridlock.mp3', length: '3:07', tags: [], folderPath: null },
  { id: 'web:internet_archive:x:0', title: 'Gridlock', credit: 'Hexham', kind: '', src: '/api/web/audio/internet_archive/x/0', length: '3:07', tags: [], folderPath: null },
  { id: 'other', title: 'Something Else', credit: 'Nobody', kind: '', src: '/audio/else.mp3', length: '--:--', tags: [], folderPath: null },
];
{
  const candidates = site.siteCandidates(SHELF);
  same(candidates.map((c) => c.id), ['site:hexham-gridlock', 'site:other'], "the shelf's own uploads only (a MEDIA track is not one)");
  same(candidates[0], { id: 'site:hexham-gridlock', title: 'Gridlock', channel: 'Hexham', durationSeconds: 187, source: 'debaser', artists: ['Hexham'], trackId: 'hexham-gridlock', url: '/audio/gridlock.mp3' }, 'a site song as a candidate');
  const gridlock = { title: 'Gridlock', artists: ['Hexham'], durationSeconds: 188 };
  const fromServer = [{ id: 'abcdefghijk', title: 'Gridlock (cover)', channel: 'Someone', score: 70, official: false, reasons: [], source: 'youtube' }];
  const joined = site.withSiteMatches(gridlock, fromServer, candidates);
  same(joined.map((m) => m.id), ['site:hexham-gridlock', 'abcdefghijk'], "the site's song ranked with what the server found");
  ok(joined[0].reasons.includes('SAME ARTIST') && !joined[0].official, 'SAME ARTIST, not official audio');
  same(site.withSiteMatches(gridlock, fromServer, []).map((m) => m.id), ['abcdefghijk'], 'no shelf: the server alone');
}

// ---- IMPORT 2: saving a file pick, re-opening it
{
  let draft = draftLib.draftFromRead(parse.readLines('Radiohead - Weird Fishes/Arpeggi\nHexham - Gridlock\nQueen - Bohemian Rhapsody'), 'user-1');
  const archiveMatch = { id: 'ia:rh2008:1', title: 'Weird Fishes/Arpeggi', channel: 'Radiohead', source: 'archive', trackId: 'web:internet_archive:rh2008:1', url: '/api/web/audio/internet_archive/rh2008/1', score: 90, official: false, reasons: [] };
  const siteMatch = { id: 'site:hexham-gridlock', title: 'Gridlock', channel: 'Hexham', source: 'debaser', trackId: 'hexham-gridlock', url: '/audio/gridlock.mp3', score: 95, official: false, reasons: [] };
  draft = draftLib.withMatches(draft, draft.sections[0].key, [archiveMatch]);
  draft = draftLib.withMatches(draft, draft.sections[1].key, [siteMatch]);
  draft = draftLib.withMatches(draft, draft.sections[2].key, [{ id: 'fJ9rUzIMcZQ', title: 'Bohemian Rhapsody', channel: 'Queen', source: 'youtube-music', artists: ['Queen'], score: 99, official: true, reasons: [] }]);
  const items = draftLib.playlistItems(draft, '2026-12-04T10:00:00.000Z');
  same(items[0], { trackId: 'web:internet_archive:rh2008:1', addedAt: '2026-12-04T10:00:00.000Z', link: { url: '/api/web/audio/internet_archive/rh2008/1', kind: 'audio', title: 'Weird Fishes/Arpeggi' }, from: { title: 'Weird Fishes/Arpeggi', artist: 'Radiohead' }, fit: { score: 90, reasons: [] } }, 'an Archive pick: its MEDIA track id, a song link, the original beside it, its fit (R1206-06: updated on purpose)');
  same(items[1].trackId, 'hexham-gridlock', "a site pick: the song's own track id");
  same(items[1].link, { url: '/audio/gridlock.mp3', kind: 'audio', title: 'Gridlock' }, 'with a song link');
  same(items[2].trackId, 'youtube:fJ9rUzIMcZQ', 'a YouTube Music pick: a YouTube link, as before');
  const reopened = draftLib.draftFromPlaylist({ id: 'p2', ownerId: 'user-1', name: 'Mixed', createdAt: '2026-12-04', items: [...items, { trackId: 'hexham-gridlock', addedAt: '2026-12-01T00:00:00.000Z' }] });
  same(reopened.sections.map((s) => s.picked), ['ia:rh2008:1', 'site:hexham-gridlock', 'fJ9rUzIMcZQ'], 're-opened: each imported song with its current pick, whatever the source');
  same(reopened.sections[0].matches[0].url, '/api/web/audio/internet_archive/rh2008/1', 'the Archive file still plays');
  same(reopened.others.length, 1, 'a song added by hand stays as it is');
  same(draftLib.playlistItems(reopened, '2026-12-05T00:00:00.000Z').map((i) => i.trackId), ['web:internet_archive:rh2008:1', 'hexham-gridlock', 'youtube:fJ9rUzIMcZQ'], 'saved again: the same songs, the hand-added copy of one already there not doubled');
  const stored = JSON.parse(JSON.stringify(draft));
  same(draftLib.readDraft(stored, 'user-1').sections[0].matches[0].trackId, 'web:internet_archive:rh2008:1', "a kept draft keeps the Archive file's track id");
  same(draftLib.readDraft(stored, 'user-1').sections[1].matches[0].url, '/audio/gridlock.mp3', "a kept draft keeps the site song's address (PLAY works after a reload)");
  const localShelf = JSON.parse(JSON.stringify(draft));
  localShelf.sections[1].matches[0].url = 'http://localhost:3000/audio/gridlock.mp3';
  same(draftLib.readDraft(localShelf, 'user-1').sections[1].matches[0].url, 'http://localhost:3000/audio/gridlock.mp3', 'and a shelf served from a local http address too');
  localShelf.sections[1].matches[0].url = 'javascript:alert(1)';
  same(draftLib.readDraft(localShelf, 'user-1').sections[1].matches[0].url, undefined, 'never an address of another kind');
  stored.sections[0].matches[0].id = 'ia:other:1';
  same(draftLib.readDraft(stored, 'user-1').sections[0].matches.length, 0, 'a kept file match whose id and track id disagree is dropped');
  stored.sections[1].matches[0].source = 'spotify';
  same(draftLib.readDraft(stored, 'user-1').sections[1].matches.length, 0, 'an unknown source is dropped');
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

  // IMPORT 2: every source at once.
  const ytmRows = ytMusic.parseYtMusic(YTM_FIXTURE);
  const shared2 = sources.makeAnswerCache();
  const asked = { ytm: [], yt: [], ia: [] };
  const ytm = { name: 'youtube-music', deadlineMs: 500, byHand: true, words: match.searchWordsFor, search: async (w) => (asked.ytm.push(w), /dead/i.test(w) ? Promise.reject(new Error('gone')) : ytmRows) };
  // YouTube finds the album track too, under its own channel name: YouTube Music's row (with the album) must win it.
  const yt = { name: 'youtube', deadlineMs: 500, byHand: true, words: match.searchWordsFor, search: async (w) => (asked.yt.push(w), /dead/i.test(w) ? Promise.reject(new Error('gone')) : [{ id: 'LUjGtyYEi90', title: 'Weird Fishes / Arpeggi', channel: 'Radiohead - Topic', durationSeconds: 319 }]) };
  const slow = { name: 'archive', deadlineMs: 50, byHand: false, words: archive.archiveWords, search: (w) => (asked.ia.push(w), new Promise(() => {})) };
  const many = (list) => deps({ sources: list, cache: shared2 });
  const started = Date.now();
  const mixed = await (await routeLib.matchSongs(ask({ songs: [weird] }), many([ytm, yt, slow]))).json();
  ok(Date.now() - started < 400, `a source that never answers is left behind at its deadline (${Date.now() - started} ms)`);
  same(mixed.results[0].matches[0].id, 'LUjGtyYEi90', 'the song still matched by the others');
  same(mixed.results[0].matches[0].source, 'youtube-music', 'a video both found keeps YouTube Music’s row');
  ok(mixed.results[0].matches[0].reasons.includes('SAME ALBUM'), 'and its album');
  same([asked.ytm.length, asked.yt.length, asked.ia.length], [1, 1, 1], 'each source asked once');
  same(asked.ia[0], 'weird fishes arpeggi|radiohead', 'the Archive with its own words');
  const deadSong = { title: 'Dead Song', artists: ['Nobody'] };
  const dead = await (await routeLib.matchSongs(ask({ songs: [deadSong] }), many([ytm, yt]))).json();
  same(dead.results[0], { failed: true }, 'a song every source failed on is failed');
  const emptyArchive = { ...ytm, name: 'archive', words: () => 'dead|', search: async () => [] };
  const half = await (await routeLib.matchSongs(ask({ songs: [deadSong] }), many([ytm, yt, emptyArchive]))).json();
  same(half.results[0], { failed: true }, 'YouTube and YouTube Music down while the Archive answers with nothing: failed (MATCH AGAIN), not NOTHING FOUND');
  const quietYt = { ...yt, name: 'youtube', search: async () => [] };
  const none = await (await routeLib.matchSongs(ask({ songs: [deadSong] }), many([{ ...ytm, search: async () => [] }, quietYt, emptyArchive]))).json();
  same(none.results[0], { matches: [] }, 'every source answering without the song: NOTHING FOUND');
  same(await sources.findMatches(deadSong, [], sources.makeAnswerCache()), [], 'no source at all: nothing found, not a failure MATCH AGAIN could never mend');
  const oneDown = await (await routeLib.matchSongs(ask({ songs: [weird] }), many([ytm, { ...yt, search: async () => Promise.reject(new Error('gone')) }, emptyArchive]))).json();
  ok(oneDown.results[0].matches?.length > 0, 'one source down while another found it: matched');
  const handMixed = await (await routeLib.matchSongs(ask({ search: 'weird fishes radiohead', song: weird }), many([ytm, yt, slow]))).json();
  same(asked.ia.length, 1, 'a search by hand does not ask the Archive');
  same(handMixed.matches[0].id, 'LUjGtyYEi90', 'a search by hand asks YouTube Music and YouTube');

  // The real YouTube Music request, against a fake YouTube Music.
  let seen = null;
  const fakeYtm = async (url, init) => {
    seen = { url, init };
    return new Response(JSON.stringify(YTM_FIXTURE), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const fetched = await ytMusic.ytMusicSearch('Radiohead - Weird Fishes', fakeYtm);
  same(new URL(seen.url).hostname, 'music.youtube.com', 'YouTube Music is asked at its own address');
  const sent = JSON.parse(seen.init.body);
  same([seen.init.method, sent.query, sent.params, sent.context.client.clientName], ['POST', 'Radiohead - Weird Fishes', ytMusic.YT_MUSIC_SONGS, 'WEB_REMIX'], 'as its web player, songs only, with the words alone');
  ok(seen.init.credentials === 'omit' && !('cookie' in (seen.init.headers ?? {})), 'with no cookies');
  same(fetched[0].id, 'LUjGtyYEi90', 'and read');
}

// ---- build 6: a Spotify or Apple Music page, read by SERVER (fixtures cut from the real pages, 2026-12-04)
async function pageChecks() {
  const SPOTIFY_PAGE = readFileSync(join(__dirname, 'fixtures', 'playlists', 'spotify-embed-playlist.html'), 'utf8');
  const APPLE_PAGE = readFileSync(join(__dirname, 'fixtures', 'playlists', 'apple-music-playlist.html'), 'utf8');

  const s = pages.parseSpotifyEmbed(SPOTIFY_PAGE);
  same(s.read.name, 'Today’s Top Hits', 'Spotify: the list’s name');
  same(s.read.songs[0], { title: 'DtMF', artists: ['Bad Bunny'], durationSeconds: 237, explicit: true }, 'Spotify: a song with its artist, length and explicit mark');
  same(s.read.songs[1].artists, ['Justice', 'Tame Impala', 'SZA', 'Grand Theft Auto VI', 'King Gizzard & The Lizard Wizard'], 'Spotify: several artists split on ", ", an artist’s own "&" kept');
  ok(s.partial === undefined, 'a 3-song list is whole');
  const data = JSON.parse(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(SPOTIFY_PAGE)[1]);
  const list = data.props.pageProps.state.data.entity.trackList;
  data.props.pageProps.state.data.entity.trackList = Array.from({ length: 100 }, (_, i) => ({ ...list[i % 3] }));
  const hundred = pages.parseSpotifyEmbed(SPOTIFY_PAGE.replace(/(<script id="__NEXT_DATA__"[^>]*>)[\s\S]*?(<\/script>)/, (_, a, b) => `${a}${JSON.stringify(data)}${b}`));
  ok(hundred.partial === true && hundred.read.songs.length === 100, 'Spotify: 100 songs (the embed’s cap) is marked partial');
  ok(/AT MOST 100 SONGS, SO A LONGER LIST STOPS HERE/.test(draftLib.pageNote(hundred.read, { platform: 'spotify', partial: true })), 'and the window’s note says the page shows at most 100 (a list of exactly 100 is never told it has more)');
  data.props.pageProps.state.data.entity.trackList = [{ title: '', subtitle: 'X' }, list[0]];
  same(pages.parseSpotifyEmbed(SPOTIFY_PAGE.replace(/(<script id="__NEXT_DATA__"[^>]*>)[\s\S]*?(<\/script>)/, (_, a, b) => `${a}${JSON.stringify(data)}${b}`)).read.dropped, 1, 'Spotify: a song with no title is left out and counted');
  same(pages.parseSpotifyEmbed('<html><script id="__NEXT_DATA__">{"props":{}}</script></html>'), null, 'Spotify: a page of another shape reads nothing (never a made-up list)');
  same(pages.parseSpotifyEmbed('<html>no data</html>'), null, 'Spotify: a page with no data reads nothing');

  const a = pages.parseApplePage(APPLE_PAGE);
  same(a.read.name, 'Today’s Hits', 'Apple: the list’s name');
  same(a.read.songs[0], { title: 'BbY WOW', artists: ['KAROL G', 'Judeline', 'rusowsky'], album: 'NO ME ARREPIENTO DE SENTIR TANTO', durationSeconds: 226, explicit: false }, 'Apple: a song with each artist from its links, the album, length and explicit mark');
  ok(!('popularity' in a.read.songs[0]) && !JSON.stringify(a).includes('Popularity'), 'Apple: the popularity mark is never read');
  ok(a.thin === undefined && a.partial === undefined, 'Apple: whole, with artists');
  const cut = pages.parseApplePage(APPLE_PAGE.replace('"trackCount":3', '"trackCount":250'));
  ok(cut.partial === true && cut.total === 250, 'Apple: a list longer than the page holds is marked partial with its size');
  ok(/FIRST 3 OF ITS 250 SONGS/.test(draftLib.pageNote(cut.read, cut)), 'and the note says how many of how many');
  same(pages.parseApplePage(APPLE_PAGE.replace('"artistName":"KAROL G, Judeline & rusowsky"', '"artistName":"KAROL G and others"')).read.songs[0].artists, ['KAROL G', 'Judeline', 'rusowsky'], 'Apple: the artists come from their links before the joined line');
  const noLinks = pages.parseApplePage(APPLE_PAGE.replace(/"subtitleLinks":\[[^\]]*\]/, '"subtitleLinks":[]'));
  same(noLinks.read.songs[0].artists, ['KAROL G', 'Judeline', 'rusowsky'], 'Apple: with no artist links, the artist line is split');
  const thin = pages.parseApplePage(APPLE_PAGE.replace('id="serialized-server-data"', 'id="gone"'));
  same([thin.thin, thin.read.name, thin.read.songs[0]], [true, 'Today’s Hits', { title: 'BbY WOW', artists: [], durationSeconds: 225 }], 'Apple: when that shape is gone, the schema block still gives titles and lengths, marked THIN');
  ok(/MATCHES MAY BE LOOSER/.test(draftLib.pageNote(thin.read, thin)), 'and the window says the matches may be looser');
  same(pages.parseApplePage('<html></html>'), null, 'Apple: a page with neither reads nothing');
  const drafted = draftLib.draftFromPage(thin.read, thin, 'test-a');
  ok(drafted.sections.length === 3 && /LOOSER/.test(drafted.note), 'a page’s draft has a section a song, with the note');
  ok(draftLib.readDraft(JSON.parse(JSON.stringify(drafted)), 'test-a').note === drafted.note, 'the note survives the draft kept in this browser');
  ok(draftLib.draftFromPage(a.read, a, 'test-a').note === undefined, 'a whole list read with artists has no note');

  same(pages.pageAddress({ platform: 'spotify', what: 'playlist', id: '37i9dQZF1DXcBWIGoYBM5M' }), 'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M', 'Spotify is read from its embed page');
  same(pages.pageAddress({ platform: 'apple', what: 'album', id: '1109714933', storefront: 'gb' }), 'https://music.apple.com/gb/album/1109714933', 'Apple from its own page');

  // The route.
  const env = { NODE_ENV: 'test' };
  const roomy = () => ({ allow: () => true });
  const asked = [];
  const fakePages = async (url) => {
    asked.push(url);
    if (url.includes('pl.gone0000000')) return new Response('gone', { status: 404 });
    if (url.includes('pl.broken00000')) return new Response('<html>changed</html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
    if (url.includes('pl.slow00000000')) return Promise.reject(new TypeError('fetch failed'));
    if (url.includes('/us/playlist/pl.f4d106fed2bd41149aaacabb233eb5eb')) return new Response('', { status: 301, headers: { Location: 'https://music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb' } });
    if (url.includes('music.apple.com/us/playlist/todays-hits/')) return new Response(APPLE_PAGE, { status: 200, headers: { 'Content-Type': 'text/html' } });
    if (url.startsWith('https://open.spotify.com/embed/')) return new Response(SPOTIFY_PAGE, { status: 200, headers: { 'Content-Type': 'text/html' } });
    return new Response('?', { status: 500 });
  };
  const deps = (extra = {}) => ({ env, fetchImpl: fakePages, kept: new Map(), limits: { account: roomy(), server: roomy() }, ...extra });
  const ask = (body, headers = { 'x-debaser-mock-user': 'test-a' }) =>
    new Request('http://localhost/api/playlists/read', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

  const out = await readRoute.readPlaylistPage(ask({ link: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M' }, {}), deps());
  same([out.status, (await out.json()).error, asked.length], [401, routeLib.SIGN_IN_TO_IMPORT, 0], 'the read route: signed out refused, nothing fetched');
  const prod = await readRoute.readPlaylistPage(ask({ link: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M' }), deps({ env: { NODE_ENV: 'production' } }));
  same(prod.status, 401, 'a production server without sign-in settings never takes the mock header');
  const kept = deps();
  const sp = await readRoute.readPlaylistPage(ask({ link: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x' }), kept);
  const spBody = await sp.json();
  same([sp.status, spBody.platform, spBody.name, spBody.songs.length, sp.headers.get('cache-control')], [200, 'spotify', 'Today’s Top Hits', 3, 'no-store'], 'a Spotify link is read, not kept by any cache on the way');
  same(asked.pop(), 'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M', 'from the address built from its parts (the ?si= part never sent on)');
  await readRoute.readPlaylistPage(ask({ link: 'spotify:playlist:37i9dQZF1DXcBWIGoYBM5M' }), kept);
  same(asked.length, 0, 'the same list asked again is answered from memory: nobody asked');
  const ap = await readRoute.readPlaylistPage(ask({ link: 'https://music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb' }), deps());
  const apBody = await ap.json();
  same([ap.status, apBody.platform, apBody.songs[0].artists, asked.length], [200, 'apple', ['KAROL G', 'Judeline', 'rusowsky'], 2], 'an Apple link is read, its redirect to the named page followed on the same host');
  asked.length = 0;
  const thinPage = APPLE_PAGE.replace('id="serialized-server-data"', 'id="gone"');
  const thinDeps = deps({ fetchImpl: async (url) => (asked.push(url), new Response(thinPage, { status: 200 })) });
  const thinLink = { link: 'https://music.apple.com/us/playlist/x/pl.f4d106fed2bd41149aaacabb233eb5eb' };
  const thinBody = await (await readRoute.readPlaylistPage(ask(thinLink), thinDeps)).json();
  await readRoute.readPlaylistPage(ask(thinLink), thinDeps);
  same([thinBody.thin, asked.length], [true, 2], 'a THIN read is not kept: the next ask tries the full page again');
  asked.length = 0;
  const elsewhere = await readRoute.readPlaylistPage(ask({ link: 'https://music.apple.com/us/playlist/x/pl.f4d106fed2bd41149aaacabb233eb5eb' }), deps({ fetchImpl: async (url) => (asked.push(url), url.startsWith('https://evil.example/') ? new Response(APPLE_PAGE, { status: 200 }) : new Response('', { status: 302, headers: { Location: 'https://evil.example/' } })) }));
  same([elsewhere.status, asked.some((url) => url.includes('evil.example'))], [502, false], 'a redirect off the platform’s host is never followed');
  for (const [link, status, words, label] of [
    ['https://example.org/playlist/37i9dQZF1DXcBWIGoYBM5M', 400, readRoute.NOT_A_LINK, 'another site'],
    ['https://open.spotify.com/track/3sK8wGT43QFpWrvNQsrQya', 400, readRoute.NOT_A_LINK, 'a song link'],
    ['https://music.apple.com/us/playlist/x/pl.gone0000000', 404, readRoute.PAGE_UNREAD, 'a private or gone list'],
    ['https://music.apple.com/us/playlist/x/pl.broken00000', 422, readRoute.PAGE_UNREAD, 'a page that changed shape'],
    ['https://music.apple.com/us/playlist/x/pl.slow00000000', 502, readRoute.PAGE_UNREACHED, 'a platform that does not answer'],
  ]) {
    const answer = await readRoute.readPlaylistPage(ask({ link }), deps());
    const body = await answer.json();
    same([answer.status, body.error], [status, words], `the read route: ${label}`);
    ok(body.error.endsWith(parse.PASTE_INSTEAD), `${label}: the words end with the paste way`);
  }
  same((await readRoute.readPlaylistPage(ask({ link: 5 }), deps())).status, 400, 'a malformed ask is refused');
  let calls = 0;
  const limited = await readRoute.readPlaylistPage(ask({ link: 'spotify:album:4m2880jivSbbyEGAKfITCa' }), deps({ limits: { account: { allow: () => (calls += 1) < 1 }, server: roomy() } }));
  same(limited.status, 429, 'the read route’s rate limit');
}

Promise.all([archiveChecks(), routeChecks(), pageChecks()]).then(() => {
console.log(`PASS check-playlist-import: ${passed} checks`);
process.exitCode = 0;
}, (error) => fail(error && error.stack ? error.stack : String(error)));
