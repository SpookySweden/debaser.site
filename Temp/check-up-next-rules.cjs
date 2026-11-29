/*
 * UP NEXT's rules underneath the three cards (SPEC-up-next.md step 2; Luke, 2026-11-28: "ensure the up next format
 * matches ... separate audio books, podcasts and music", "episodic series only being reccomended as an episode one ...
 * but shows like regular show or gumball ... okay to reccomend from any episode"): which format a thing is and nothing
 * mixes; whether a show is story-in-order or any-episode and which episode may be offered; and the three readings the
 * second rule needs (podcast `itunes:type`, TMDB's type and keywords, the Archive's `collection`). Offline.
 *   npx tsc app/lib/watch/up-next-format.ts app/lib/watch/up-next-series.ts app/lib/web/adapters/podcast.ts app/lib/web/adapters/internet-archive.ts app/lib/web/audio-files.ts app/lib/web/tmdb.ts app/lib/web/media-rows.ts app/lib/web/web-audio.ts --outDir Temp/out-up-next-rules --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');

const { readFormat, sameFormat, cluesFromEntry, cluesFromTrack, cluesFromItem } = require('./out-up-next-rules/lib/watch/up-next-format.js');
const { showOrder, showCluesFromDetails, offerableEpisodes, loneEpisodeAllowed } = require('./out-up-next-rules/lib/watch/up-next-series.js');
const podcastAdapter = require('./out-up-next-rules/lib/web/adapters/podcast.js');
const archiveAdapter = require('./out-up-next-rules/lib/web/adapters/internet-archive.js');
const audioFiles = require('./out-up-next-rules/lib/web/audio-files.js');
const tmdb = require('./out-up-next-rules/lib/web/tmdb.js');
const mediaRows = require('./out-up-next-rules/lib/web/media-rows.js');
const { readWebAudioAnswer } = require('./out-up-next-rules/lib/web/web-audio.js');
const { PODCAST_FEEDS } = require('./out-up-next-rules/lib/web/hosts.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

// --- which format -----------------------------------------------------------------------------------------------
const link = (url, kind, title) => ({ url, kind, title });
const entry = (over) => ({ link: null, mediaItemId: null, webRef: null, ...over });
const track = (over) => ({ id: 'x', src: '', title: 'A TRACK', credit: '', shelf: 'bucket', ...over });
const item = (over) => ({ id: 'internet_archive:x', kind: 'audio', title: 'A THING', url: 'https://archive.org/details/x', ...over });

const youtube = cluesFromEntry(entry({ link: link('https://www.youtube.com/watch?v=aaaaaaaaaaa', 'youtube', 'A video') }));
const song = cluesFromEntry(entry({ link: link('/assets/audio/sleep-static/tape.mp3', 'audio', 'TAPE') }));
const bucketSong = cluesFromTrack(track({ id: 'demo', src: 'https://api.debaser.site/storage/v1/object/public/mp3/demo.mp3' }));
const podcast = cluesFromTrack(track({ id: 'web:podcast:hpr.4500:0', src: '/api/web/audio/podcast/hpr.4500/0', title: 'HPR 4500', credit: 'Ken', shelf: 'web' }));
const librivox = cluesFromEntry(entry({ link: link('/api/web/audio/audiobooks/59/0', 'audio', 'Chapter 1'), webRef: 'audiobooks:59' }));
const archivePoems = cluesFromItem(item({ id: 'internet_archive:300_tang_poems_vol_3_librivox', creator: 'LibriVox' }), { collections: ['librivoxaudio', 'audio_bookspoetry'] });
const netlabel = cluesFromItem(item({ id: 'internet_archive:DDN-001' }), { collections: ['netlabels'] });
const untold = cluesFromTrack(track({ id: 'web:internet_archive:tape1:0', src: '/api/web/audio/internet_archive/tape1/0', credit: 'The Tapers', shelf: 'web' }));

check('a video is a video; a picture is on screen, so a video', () => {
  assert.equal(readFormat(youtube), 'video');
  assert.equal(readFormat({ linkKind: 'file', src: 'https://archive.org/download/x/x.mp4', title: 'x' }), 'video');
  assert.equal(readFormat({ linkKind: 'picture', src: '/assets/images/x.png' }), 'video');
  assert.equal(readFormat(cluesFromItem(item({ kind: 'video' }))), 'video');
});

check('site songs, Openverse sound, etree and netlabels, YouTube Music are music', () => {
  assert.equal(readFormat(song), 'music');
  assert.equal(readFormat(bucketSong), 'music');
  assert.equal(readFormat(cluesFromTrack(track({ id: 'manifest-id', src: '/elsewhere/a.mp3', shelf: 'archive' }))), 'music');
  assert.equal(readFormat(cluesFromEntry(entry({ mediaItemId: 'm1' }), { kind: 'audio' })), 'music');
  assert.equal(readFormat(cluesFromItem(item({ id: 'openverse:abc' }))), 'music');
  assert.equal(readFormat(netlabel), 'music');
  assert.equal(readFormat(cluesFromItem(item({}), { collections: ['Deadstein', 'etree'] })), 'music');
  assert.equal(readFormat({ ...youtube, youtubeCategory: '10' }), 'music');
  assert.equal(readFormat({ ...youtube, youtubeCategory: '24' }), 'video');
});

check('an Openverse picture and a catalogue video are not music', () => {
  assert.equal(readFormat(cluesFromItem(item({ id: 'openverse:abc', kind: 'image' }))), 'video');
  assert.equal(readFormat(cluesFromEntry(entry({ mediaItemId: 'm1' }), { kind: 'video' })), 'video');
});

check('a podcast is a podcast, by its ref, its bar id or its address', () => {
  assert.equal(readFormat(podcast), 'podcast');
  assert.equal(readFormat(cluesFromItem(item({ id: 'podcast:hpr.4500' }))), 'podcast');
  assert.equal(readFormat({ src: '/api/web/audio/podcast/hpr.4500/0' }), 'podcast');
  // A podcast about audiobooks stays a podcast.
  assert.equal(readFormat({ ...podcast, title: 'The Audiobook Club' }), 'podcast');
});

check('LibriVox, the Archive audiobook collections and "audiobook" in a title are audiobooks', () => {
  assert.equal(readFormat(librivox), 'audiobook');
  assert.equal(readFormat(archivePoems), 'audiobook');
  assert.equal(readFormat({ kind: 'audio', collections: ['noeticsociety', 'audio_bookspoetry'] }), 'audiobook');
  assert.equal(readFormat({ ...youtube, title: 'Dracula - Full Audiobook' }), 'audiobook');
  assert.equal(readFormat({ ...youtube, title: 'DRACULA (AUDIO BOOK)', youtubeCategory: '10' }), 'audiobook');
});

check('a text in the reader is a book', () => {
  assert.equal(readFormat({ ref: 'books:OL85892W' }), 'book');
  assert.equal(readFormat({ ref: 'internet_archive:somebook', inReader: true }), 'book');
  assert.equal(readFormat({ ref: 'shadow:0123456789abcdef0123456789abcdef' }), 'book');
  assert.equal(readFormat(cluesFromItem(item({ kind: 'text', title: 'A history of the audiobook' }))), 'book');
});

check('sound nothing tells apart stays untold, never guessed', () => {
  assert.equal(readFormat(untold), 'audio');
  assert.equal(readFormat(cluesFromItem(item({ id: 'internet_archive:x' }))), 'audio');
  // trackForSong calls any unknown address `bucket`: that alone is not a site song.
  assert.equal(readFormat(cluesFromTrack(track({ id: 'https://example.com/a.mp3', src: 'https://example.com/a.mp3' }))), 'audio');
});

// --- nothing mixes ----------------------------------------------------------------------------------------------
check('formats never mix: a podcast never follows music, an audiobook never a podcast', () => {
  const things = { video: youtube, music: song, podcast, audiobook: librivox, book: { ref: 'books:OL85892W' } };
  for (const [endedAs, ended] of Object.entries(things)) {
    for (const [nextAs, next] of Object.entries(things)) {
      // Same maker and source on both, so only the format can refuse.
      const allowed = sameFormat({ ...ended, maker: 'Same', source: 'same' }, { ...next, maker: 'Same', source: 'same' });
      assert.equal(allowed, endedAs === nextAs, `${nextAs} after ${endedAs}`);
    }
  }
});

check('after untold sound: only the same maker or source, and only sound', () => {
  assert.equal(sameFormat(untold, { ...untold, maker: 'the tapers', source: 'other' }), true);
  assert.equal(sameFormat(untold, { ...untold, maker: 'Somebody Else', source: untold.source }), true);
  assert.equal(sameFormat(untold, { ...untold, maker: 'Somebody Else', source: 'other' }), false);
  assert.equal(sameFormat(untold, { ...song, maker: 'Somebody Else' }), false);
  assert.equal(sameFormat(untold, { ...youtube, maker: 'The Tapers' }), false);
  assert.equal(sameFormat({ ...untold, maker: '', source: null }, { ...untold, maker: '', source: null }), false);
});

check('untold sound never follows a known format', () => {
  for (const ended of [song, podcast, librivox, youtube]) assert.equal(sameFormat({ ...ended, maker: 'The Tapers' }, untold), false);
});

check('two files of one thing, from queue rows or search rows, count as the same source', () => {
  const row = (url, webRef) => cluesFromEntry(entry({ link: link(url, 'audio', 'A file'), ...(webRef ? { webRef } : {}) }));
  assert.equal(sameFormat(row('/api/web/audio/internet_archive/tape1/0'), row('/api/web/audio/internet_archive/tape1/1')), true);
  assert.equal(sameFormat(row('/api/web/audio/internet_archive/tape1/0'), row('/api/web/audio/internet_archive/tape2/0')), false);
  assert.equal(sameFormat(untold, cluesFromItem(item({ id: 'internet_archive:tape1' }))), true);
});

check("MEDIA's queued Archive sound is told once the item's kind and collections are passed in", () => {
  const embed = entry({ link: link('https://archive.org/embed/DDN-001', 'embed', 'DDN-001'), webRef: 'internet_archive:DDN-001' });
  assert.equal(readFormat(cluesFromEntry(embed, { kind: 'audio', collections: ['netlabels'] })), 'music');
  assert.equal(readFormat(cluesFromEntry(embed, { kind: 'audio' })), 'audio');
});

// --- story, or any episode --------------------------------------------------------------------------------------
// Regular Show as debaser.site's KINO answered it on 2026-11-29: ~11 minutes, Animation + Comedy, English.
const regular = { genres: ['Animation', 'Comedy', 'Action & Adventure', 'Sci-Fi & Fantasy'], episodeMinutes: 11, language: 'en' };
const drama = { genres: ['Drama', 'Crime'], episodeMinutes: 55, language: 'en', tmdbShowType: 'Scripted' };

check('unknown is story; so is an ordinary drama', () => {
  assert.equal(showOrder({}), 'story');
  assert.equal(showOrder(drama), 'story');
});

check('a short western cartoon may offer any episode; a long, or an anime, one may not', () => {
  assert.equal(showOrder(regular), 'any');
  assert.equal(showOrder({ genres: ['Animation', 'Family'], episodeMinutes: 12, language: 'en-US' }), 'any');
  assert.equal(showOrder({ ...regular, episodeMinutes: 22 }), 'story');
  assert.equal(showOrder({ ...regular, episodeMinutes: null }), 'story');
  assert.equal(showOrder({ ...regular, language: 'ja' }), 'story');
  assert.equal(showOrder({ ...regular, language: null }), 'story');
  assert.equal(showOrder({ ...regular, genres: ['Animation', 'Sci-Fi & Fantasy'] }), 'story');
});

check('a plain sitcom is any; a sitcom with drama beside it, or a comedy nobody calls a sitcom, is story', () => {
  assert.equal(showOrder({ genres: ['Comedy'], keywords: ['sitcom', 'new york city'] }), 'any');
  assert.equal(showOrder({ genres: ['Comedy', 'Drama'], keywords: ['sitcom'] }), 'story');
  assert.equal(showOrder({ genres: ['Comedy'], keywords: ['workplace'] }), 'story');
  // A 22 minute cartoon sitcom is a plain sitcom too.
  assert.equal(showOrder({ genres: ['Animation', 'Comedy', 'Family'], keywords: ['sitcom'], episodeMinutes: 22, language: 'en' }), 'any');
});

check('the source says: itunes:type, TMDB Miniseries, anthology, reality, talk, news, game shows', () => {
  assert.equal(showOrder({ itunesType: 'serial' }), 'story');
  assert.equal(showOrder({ itunesType: 'episodic' }), 'any');
  assert.equal(showOrder({ ...regular, itunesType: 'serial' }), 'story');
  assert.equal(showOrder({ ...regular, tmdbShowType: 'Miniseries' }), 'story');
  assert.equal(showOrder({ ...drama, keywords: ['Anthology'] }), 'any');
  for (const genre of ['Reality', 'Talk', 'News', 'Game Show']) assert.equal(showOrder({ genres: [genre] }), 'any', genre);
  for (const type of ['Reality', 'Talk Show', 'News']) assert.equal(showOrder({ tmdbShowType: type }), 'any', type);
  assert.equal(showOrder({ genres: ['Comedy'], keywords: ['game show'] }), 'any');
});

check("the person's choice beats the label and the guess; an audiobook is always story", () => {
  assert.equal(showOrder({ ...regular, choice: 'story' }), 'story');
  assert.equal(showOrder({ itunesType: 'serial', choice: 'any' }), 'any');
  assert.equal(showOrder({ tmdbShowType: 'Miniseries', choice: 'any' }), 'any');
  assert.equal(showOrder({ itunesType: 'episodic', choice: 'story' }), 'story');
  assert.equal(showOrder({ format: 'audiobook', itunesType: 'episodic', choice: 'any' }), 'story');
});

const season = (...played) => Array.from({ length: 6 }, (_, at) => ({ number: at + 1, played: played.includes(at + 1) }));
const numbers = (list) => list.map((episode) => episode.number);

check('an unstarted story show is never offered mid-way', () => {
  assert.deepEqual(numbers(offerableEpisodes('story', season())), [1]);
  // A list without the show's start (a feed's newest only, a lone video) offers nothing.
  assert.deepEqual(offerableEpisodes('story', season(), false), []);
});

check('a started story show: the next unplayed one after the furthest played', () => {
  assert.deepEqual(numbers(offerableEpisodes('story', season(1))), [2]);
  assert.deepEqual(numbers(offerableEpisodes('story', season(1, 3))), [4]);
  assert.deepEqual(numbers(offerableEpisodes('story', season(3), false)), [4]);
  assert.deepEqual(offerableEpisodes('story', season(6)), []);
});

check('Regular Show-shaped data may offer any unplayed episode', () => {
  assert.deepEqual(numbers(offerableEpisodes(showOrder(regular), season())), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(numbers(offerableEpisodes(showOrder(regular), season(2, 5), false)), [1, 3, 4, 6]);
});

check('a lone "Episode 7" of an unstarted story show is not offered', () => {
  for (const title of ['Episode 7', 'The Show - Ep. 7', 'The Show S01E07', 'The Show, Part 7', 'The Show #7', 'The Show EP07', 'The Show Ep7']) {
    assert.equal(loneEpisodeAllowed('story', title, false), false, title);
  }
  // A later season's first episode is not the show's first.
  for (const title of ['The Show S03E01', 'The Show Season 3 Episode 1', 'The Show - Season 2']) {
    assert.equal(loneEpisodeAllowed('story', title, false), false, title);
  }
  for (const title of ['The Show S01E01', 'The Show Season 1 Episode 1', 'Episodes of a life']) assert.equal(loneEpisodeAllowed('story', title, false), true, title);
  assert.equal(loneEpisodeAllowed('story', 'Episode 1', false), true);
  assert.equal(loneEpisodeAllowed('story', 'Pilot', false), true);
  assert.equal(loneEpisodeAllowed('story', 'Episode 7', true), true);
  assert.equal(loneEpisodeAllowed('any', 'Episode 7', false), true);
});

// --- the three readings, from real answers ----------------------------------------------------------------------
const NOW = '2026-11-29T12:00:00.000Z';

// Serial's own feed (feeds.simplecast.com/xl36XBC2), read 2026-11-29, cut to one episode. Parsed as the listed feed:
// only listed feeds are ever read.
const feedXml = (typeLine) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
  <channel>
    <title>Serial</title>
    ${typeLine}
    <item>
      <guid isPermaLink="false">b80be7cc-1f91-4e1e-bc25-cbfef1e6fa13</guid>
      <title>METRO - Death &amp; Taxes. Rats &amp; Real Estate.</title>
      <pubDate>Thu, 19 Nov 2026 09:00:00 +0000</pubDate>
      <link>https://serialpodcast.org</link>
      <enclosure length="42342723" type="audio/mpeg" url="https://nyt.simplecastaudio.com/episodes/default.mp3"/>
      <itunes:duration>00:44:06</itunes:duration>
    </item>
  </channel>
</rss>`;

check("a podcast feed's itunes:type reaches its episodes and the bar's list; serial is story", () => {
  const [episode] = podcastAdapter.parseFeed(feedXml('<itunes:type>serial</itunes:type>'), PODCAST_FEEDS[0], NOW);
  assert.equal(episode.itunesType, 'serial');
  assert.equal(showOrder({ itunesType: episode.itunesType }), 'story');
  const listed = audioFiles.parsePodcastEpisode(feedXml('<itunes:type>Episodic</itunes:type>'), episode.externalId);
  const answer = readWebAudioAnswer(JSON.parse(JSON.stringify(audioFiles.answerFor(listed))));
  assert.equal(answer.itunesType, 'episodic');
  for (const other of ['', '<itunes:type>trailer</itunes:type>']) {
    const [plain] = podcastAdapter.parseFeed(feedXml(other), PODCAST_FEEDS[0], NOW);
    assert.equal('itunesType' in plain, false, other);
  }
});

// Three archive.org advancedsearch records, read 2026-11-29.
const netlabelDoc = { collection: ['de-dormitor', 'netlabels', 'fav-kempkeith'], creator: 'de dormitor', identifier: 'DDN-001_de_dormitor_001', licenseurl: 'http://creativecommons.org/licenses/by-nd/3.0/', mediatype: 'audio', publicdate: '2012-03-07T11:24:02Z', title: 'DDN-001_de_dormitor_001' };
const etreeDoc = { collection: ['Deadstein', 'etree'], creator: 'Deadstein', identifier: 'ds2022-08-31', mediatype: 'etree', publicdate: '2022-09-07T12:09:41Z', title: "Deadstein Live at Carroll's on 2022-08-31" };
const librivoxDoc = { collection: ['librivoxaudio', 'audio_bookspoetry', 'fav-alinso'], creator: 'Various', identifier: '300_tang_poems_vol_3_librivox', mediatype: 'audio', publicdate: '2008-07-19T23:46:19Z', title: 'Three Hundred Tang Poems, Volume 3' };

check("the Archive's collection is asked for, kept only where it tells the format, and tells it", () => {
  assert.equal(new URL(archiveAdapter.searchUrl('x')).searchParams.getAll('fl[]').includes('collection'), true);
  const [netlabelItem, etreeItem, librivoxItem] = [netlabelDoc, etreeDoc, librivoxDoc].map((doc) => archiveAdapter.toWebItem(doc, NOW));
  assert.deepEqual(netlabelItem.collections, ['netlabels']);
  assert.deepEqual(etreeItem.collections, ['etree']);
  assert.deepEqual(librivoxItem.collections, ['librivoxaudio', 'audio_bookspoetry']);
  assert.equal(readFormat(cluesFromItem(netlabelItem)), 'music');
  assert.equal(readFormat(cluesFromItem(etreeItem)), 'music');
  assert.equal(readFormat(cluesFromItem(librivoxItem)), 'audiobook');
  assert.equal('collections' in archiveAdapter.toWebItem({ ...netlabelDoc, collection: 'opensource_audio' }, NOW), false);
});

check("the Archive's collection reaches the bar's list too", () => {
  const listed = audioFiles.parseArchiveMetadata('x', { metadata: { title: 'A tape', collection: ['Deadstein', 'etree'] }, files: [{ name: 'a.mp3', format: 'VBR MP3' }] });
  const answer = readWebAudioAnswer(JSON.parse(JSON.stringify(audioFiles.answerFor(listed))));
  assert.deepEqual(answer.collections, ['etree']);
});

// TMDB's `/3/tv/{id}?append_to_response=keywords` in its documented shape (no key here to record a real one), with
// Regular Show's values as the live site gave them. The vote fields are there to be dropped.
const tvRecord = {
  name: 'Regular Show', type: 'Scripted', original_language: 'en', first_air_date: '2010-09-06', episode_run_time: [11],
  genres: [{ id: 16, name: 'Animation' }, { id: 35, name: 'Comedy' }], seasons: [{ season_number: 1, episode_count: 12 }],
  keywords: { results: [{ id: 1, name: 'surrealism' }, { id: 2, name: 'slacker' }] },
  vote_average: 8.6, vote_count: 3000, popularity: 99.5,
};

check("TMDB's type and keywords are asked for, kept, read back from the saved row, and nothing that rates", () => {
  assert.equal(new URL(tmdb.detailsWithKeywordsUrl('tv', 31132)).searchParams.get('append_to_response'), 'keywords');
  assert.equal(tmdb.detailsWithKeywordsUrl('movie', 1), tmdb.detailsUrl('movie', 1));
  const details = tmdb.toDetails(tvRecord, 'tv');
  assert.equal(details.showType, 'Scripted');
  assert.deepEqual(details.keywords, ['surrealism', 'slacker']);
  assert.doesNotMatch(JSON.stringify(details), /vote|popularity|"id"/);
  const saved = mediaRows.readDetails(JSON.parse(JSON.stringify(details)));
  assert.equal(saved.showType, 'Scripted');
  assert.deepEqual(saved.keywords, ['surrealism', 'slacker']);
  assert.equal(showOrder(showCluesFromDetails(saved)), 'any');
});

check('a deciding keyword far down a long list is kept', () => {
  const many = Array.from({ length: 40 }, (_, at) => ({ name: `word ${at}` }));
  const details = tmdb.toDetails({ ...tvRecord, genres: [{ name: 'Comedy' }], keywords: { results: [...many, { name: 'Sitcom' }] } }, 'tv');
  assert.equal(details.keywords.length, 30);
  assert.equal(showOrder(showCluesFromDetails(mediaRows.readDetails(JSON.parse(JSON.stringify(details))))), 'any');
});

check("with no episode length from TMDB, the last episode's own is used, and nothing else about it", () => {
  const unlisted = { ...tvRecord, episode_run_time: [], last_episode_to_air: { runtime: 11, name: 'The End', vote_average: 9.1, vote_count: 12 } };
  const details = tmdb.toDetails(unlisted, 'tv');
  assert.equal('runtimeMinutes' in details, false, 'what a row shows is unchanged');
  assert.equal(details.lastEpisodeMinutes, 11);
  assert.doesNotMatch(JSON.stringify(details), /vote|The End/);
  assert.equal(showOrder(showCluesFromDetails(mediaRows.readDetails(JSON.parse(JSON.stringify(details))))), 'any');
  // No length anywhere: the cartoon can't be called short, so story order.
  assert.equal(showOrder(showCluesFromDetails(tmdb.toDetails({ ...tvRecord, episode_run_time: [], last_episode_to_air: null }, 'tv'))), 'story');
  // The show's own length wins over a longer finale.
  assert.equal(showOrder(showCluesFromDetails(tmdb.toDetails({ ...tvRecord, last_episode_to_air: { runtime: 44 } }, 'tv'))), 'any');
});

check('a TMDB Miniseries is story, an anthology any; a film gets neither field', () => {
  const miniseries = tmdb.toDetails({ ...tvRecord, type: 'Miniseries' }, 'tv');
  assert.equal(showOrder(showCluesFromDetails(miniseries)), 'story');
  const anthology = tmdb.toDetails({ ...tvRecord, genres: [{ name: 'Drama' }], keywords: { results: [{ name: 'anthology' }] } }, 'tv');
  assert.equal(showOrder(showCluesFromDetails(anthology)), 'any');
  const film = tmdb.toDetails({ title: 'A Film', type: 'x', keywords: { keywords: [{ name: 'y' }] }, genres: [] }, 'movie');
  assert.equal('showType' in film || 'keywords' in film, false);
});

// What debaser.site's KINO answered on 2026-11-29 with these readings live (tmdb-tv-37606, 31132 and 1400): the site's
// parsed copy of TMDB's answer, not TMDB's own bytes (there is no key here), words about the show left out.
const gumballSaved = { title: 'The Amazing World of Gumball', date: '2011-05-03', language: 'en', genres: ['Animation', 'Family', 'Sci-Fi & Fantasy', 'Comedy'], showType: 'Scripted', keywords: ['cartoon cat', 'absurdist humor', 'ridiculous'], lastEpisodeMinutes: 11 };
const regularSaved = { title: 'Regular Show', date: '2010-09-06', language: 'en', genres: ['Animation', 'Comedy', 'Action & Adventure', 'Sci-Fi & Fantasy'], runtimeMinutes: 11, showType: 'Scripted', keywords: ['time travel', 'racoon', 'slacker', 'anthropomorphism', 'park', 'high school friends'], lastEpisodeMinutes: 22 };
const seinfeldSaved = { title: 'Seinfeld', date: '1989-07-05', language: 'en', genres: ['Comedy'], showType: 'Scripted', keywords: ['sitcom', 'new york city', 'observational comedy', 'manhattan, new york city', 'domineering', 'stand-up comedian', 'irreverent', 'sharp'], lastEpisodeMinutes: 28 };

check('the real answers for Gumball, Regular Show and Seinfeld all read any', () => {
  for (const details of [gumballSaved, regularSaved, seinfeldSaved]) {
    assert.equal(showOrder(showCluesFromDetails(mediaRows.readDetails(details))), 'any', details.title);
  }
  // Seinfeld by the plain-sitcom rule: without the word it is story order.
  assert.equal(showOrder(showCluesFromDetails({ ...seinfeldSaved, keywords: [] })), 'story');
});

console.log(`\n${passed} up-next rule checks passed`);
