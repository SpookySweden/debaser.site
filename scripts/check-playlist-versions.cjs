/*
 * KEEP THE VERSIONS (SPEC-playlist-versions.md push 1, card R1206-06; Luke, 2026-12-06: "for an imported platlist,
 * considering that it has multiple versions and choices of the same song, for which we are aware there is a scale on
 * which are the closest match to what they want, this information needs to be neatly and cleanly presented and
 * accessable in a way that still has the best version of the playlist play by default uninterupted"). Data only.
 *   npx tsc app/lib/playlists/import-draft.ts app/lib/playlists/versions-view.ts app/lib/playlists/play-versions.ts app/lib/audio/mock-music-repository.ts app/lib/audio/supabase-music-repository.ts --outDir Temp/out-playlist-versions --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - SAVE keeps, per imported song, the picked version's score and reasons (`fit`) and up to 4 other versions (`alts`),
 *   best first; a person's own pick (not the best) keeps its own fit and the best among the alts; a gone video, the
 *   picked one and a saved playlist's unscored old pick are never alts; no alts key when there are none
 * - re-opened (RE-PICK), the song has its kept versions back, the pick on its own score; saved again, the same fit and
 *   alts; an old imported song (no fit) is saved again with no fit, as before
 * - the one read guard: at most 4 alts, a valid id only (a video id, or a file source whose id, track id and address
 *   agree), titles cut to 120, a score outside 0-100 drops the alt, reasons only from the matcher's own list, the
 *   song's own version and a repeat dropped, a bad fit dropped; every other field of the item as it was
 * - both repositories read every playlist through it (the mock from this browser's storage, Supabase from the row),
 *   the owner's own lists and another person's public ones; the kept draft's other songs too
 * - size: a 500-song playlist with 4 versions a song, said in bytes
 */
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'out-playlist-versions');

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

function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

// This browser's storage, stood in for the mock repository, with a playlist planted in it before the first read.
const storage = new Map();
global.window = {
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
  dispatchEvent: () => true,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};

// The Supabase client, stood in: one table, the filters applied.
let table = [];
function query() {
  const filters = [];
  const builder = {
    select: () => builder,
    eq: (column, value) => (filters.push([column, value]), builder),
    order: () => builder,
    limit: () => builder,
    then: (resolve) => resolve({ data: table.filter((row) => filters.every(([c, v]) => row[c] === v)).map((row) => JSON.parse(JSON.stringify(row))), error: null }),
  };
  return builder;
}
stub('lib/supabase/client.js', { getSupabaseBrowserClient: () => ({ from: query }), isSupabaseConfigured: true });

const draftLib = require(path.join(OUT, 'lib', 'playlists', 'import-draft.js'));

const NOW = '2026-12-06T10:00:00.000Z';
const v = (n) => `vid${String(n).padStart(8, '0')}`; // an 11-character video id
const yt = (n, score, reasons = ['SAME ARTIST'], extra = {}) => ({ id: v(n), title: `Pier Song ${n}`, channel: `Channel ${n}`, durationSeconds: 200 + n, source: 'youtube', score, official: false, reasons, ...extra });
const archive = { id: 'ia:pier1999:2', title: 'Pier Song (live tape)', channel: 'Harbour', source: 'archive', trackId: 'web:internet_archive:pier1999:2', url: '/api/web/audio/internet_archive/pier1999/2', score: 61, official: false, reasons: ['LIVE'] };
const song = { title: 'Pier Song', artists: ['Harbour'] };

function draftWith(matches) {
  let draft = draftLib.draftFromVideos('Imported', [], 'user-1');
  draft = draftLib.addSong(draft, song);
  return draftLib.withMatches(draft, draft.sections[0].key, matches);
}

// ---- SAVE keeps the fit and the other versions
{
  const six = [yt(1, 97, ['OFFICIAL AUDIO', 'SAME LENGTH', 'SAME ARTIST']), yt(2, 91), yt(3, 88, ['12S LONGER']), archive, yt(4, 55, ['COVER']), yt(5, 40)];
  const draft = draftWith(six);
  const [item] = draftLib.playlistItems(draft, NOW);
  same(item.trackId, `youtube:${v(1)}`, 'the best is saved as the song (picked by default)');
  same(item.fit, { score: 97, reasons: ['OFFICIAL AUDIO', 'SAME LENGTH', 'SAME ARTIST'] }, "the pick's score and reasons are kept beside it");
  ok(Array.isArray(item.alts), 'the other versions are kept');
  same(item.alts.length, 4, 'at most 4 other versions (the matcher found 6)');
  same(item.alts.map((a) => a.id), [v(2), v(3), archive.id, v(4)], 'best first, the pick not among them');
  same(item.alts[0], { id: v(2), title: 'Pier Song 2', channel: 'Channel 2', seconds: 202, source: 'youtube', score: 91, reasons: ['SAME ARTIST'] }, 'an alt: id, title, channel, length, source, score, reasons');
  same(item.alts[2], { id: archive.id, title: archive.title, channel: 'Harbour', source: 'archive', score: 61, reasons: ['LIVE'], trackId: archive.trackId, url: archive.url }, 'an Archive alt keeps its track id and address, so it can play');
  same(item.from, { title: 'Pier Song', artist: 'Harbour' }, 'the original stays beside it, as before');

  const mine = draftLib.pick(draft, draft.sections[0].key, v(3));
  const [chosen] = draftLib.playlistItems(mine, NOW);
  same(chosen.trackId, `youtube:${v(3)}`, "the person's own pick is what is saved");
  same(chosen.fit, { score: 88, reasons: ['12S LONGER'] }, 'with its own score and reasons, not the best one\'s');
  same(chosen.alts.map((a) => a.id), [v(1), v(2), archive.id, v(4)], 'and the best leads the other versions');

  const gone = draftLib.markGone(draft, [v(2)]);
  const healed = draftLib.withMatches(gone, gone.sections[0].key, [yt(6, 93), ...six]);
  const [afterHeal] = draftLib.playlistItems(healed, NOW);
  ok(!afterHeal.alts.some((a) => a.id === v(2)), 'a video found gone is never kept as another version');
  // A draft this browser kept that still lists a gone video among its matches (written by hand, or by an older build).
  const kept = JSON.parse(JSON.stringify(draft));
  kept.sections[0].gone = [v(2)];
  const [fromKept] = draftLib.playlistItems(draftLib.readDraft(kept, 'user-1'), NOW);
  ok(!fromKept.alts.some((a) => a.id === v(2)), 'not even when a kept draft still lists it among the matches');

  const single = draftLib.playlistItems(draftWith([yt(7, 80)]), NOW)[0];
  same(single.fit, { score: 80, reasons: ['SAME ARTIST'] }, 'one version found: its fit kept');
  ok(!('alts' in single), 'and no alts key at all when there are none');

  const youtubeList = draftLib.playlistItems(draftLib.draftFromVideos('YT', [{ song, id: v(8), title: 'Pier Song', seconds: 200 }], 'user-1'), NOW)[0];
  same(youtubeList.fit, { score: 100, reasons: ['FROM THE PLAYLIST'] }, "a YouTube playlist's own video: its fit says so");
}

// ---- RE-PICK: the versions come back, and saving again keeps them
{
  const draft = draftWith([yt(1, 97, ['OFFICIAL AUDIO']), yt(2, 91), yt(3, 88), yt(4, 70)]);
  const items = draftLib.playlistItems(draft, NOW);
  const handAdded = { trackId: 'site:song-1', addedAt: NOW };
  const playlist = { id: 'p1', ownerId: 'user-1', name: 'Imported', createdAt: NOW, items: [...items, handAdded] };
  const reopened = draftLib.draftFromPlaylist(playlist);
  const section = reopened.sections[0];
  same(section.matches.map((m) => m.id), [v(1), v(2), v(3), v(4)], 're-opened: the pick and its kept versions, best first');
  same(section.picked, v(1), 'the saved version still picked');
  same(section.matches[0].score, 97, 'the pick shows its own score, not a made-up 100');
  ok(section.matches[0].reasons.includes('OFFICIAL AUDIO'), 'and its own reasons');
  same(section.matches[1].durationSeconds, 202, 'a kept version has its length back');
  const again = draftLib.playlistItems(reopened, NOW);
  same(again[0].fit, items[0].fit, 'saved again: the same fit');
  same(again[0].alts, items[0].alts, 'saved again: the same other versions');
  ok(!again[0].fit.reasons.includes('IN THE PLAYLIST NOW'), "the window's own IN THE PLAYLIST NOW is never stored as a reason");
  same(again[1], handAdded, 'a song added by hand is kept as it was');

  const swapped = draftLib.playlistItems(draftLib.pick(reopened, section.key, v(2)), NOW)[0];
  same(swapped.trackId, `youtube:${v(2)}`, 're-picked to another kept version');
  same(swapped.alts.map((a) => a.id), [v(1), v(3), v(4)], 'the old pick joins the versions in its place by score');
  same(swapped.alts[0].score, 97, 'with its own score');

  // An imported song saved before this push: no fit, no alts.
  const old = { trackId: `youtube:${v(9)}`, addedAt: NOW, link: { url: `https://www.youtube.com/watch?v=${v(9)}`, kind: 'youtube', title: 'Pier Song' }, from: { title: 'Pier Song', artist: 'Harbour' } };
  const oldReopened = draftLib.draftFromPlaylist({ ...playlist, items: [old] });
  const oldAgain = draftLib.playlistItems(oldReopened, NOW)[0];
  ok(!('fit' in oldAgain), 'an old imported song saved again has no fit made up for it');
  ok(!('alts' in oldAgain), 'nor versions');
  const oldFound = draftLib.withMatches(oldReopened, oldReopened.sections[0].key, [yt(10, 92)]);
  const oldNew = draftLib.playlistItems(draftLib.pick(oldFound, oldReopened.sections[0].key, v(10)), NOW)[0];
  same(oldNew.fit, { score: 92, reasons: ['SAME ARTIST'] }, 'FIND OTHER VERSIONS then a new pick: the new fit is kept');
  ok(!(oldNew.alts ?? []).some((a) => a.id === v(9)), 'the old pick, whose score was never known, is not kept as a version');
}

// ---- Every reason the real matcher gives is one the guard keeps (the review's point 2: a new reason the guard does not
// know would be lost on every save). Candidates made to bring out each kind: lengths, official, Vevo, lyrics, the
// album, every forbidden word.
{
  const matchLib = require(path.join(OUT, 'lib', 'playlists', 'match.js'));
  const wanted = { title: 'Pier Song', artists: ['Harbour'], album: 'Shore Lines', durationSeconds: 200 };
  const candidates = [
    { id: v(21), title: 'Pier Song', channel: 'Harbour - Topic', durationSeconds: 201, album: 'Shore Lines', artists: ['Harbour'], source: 'youtube-music' },
    { id: v(22), title: 'Harbour - Pier Song (Official Video)', channel: 'HarbourVEVO', durationSeconds: 206 },
    { id: v(23), title: 'Harbour - Pier Song (Lyrics)', channel: 'Harbour', durationSeconds: 203 },
    { id: v(24), title: 'Harbour - Pier Song (Official Audio)', channel: 'Harbour', durationSeconds: 199 },
    { id: v(25), title: 'Harbour - Pier Song', channel: 'Harbour', durationSeconds: 214 },
    { id: v(26), title: 'Harbour - Pier Song', channel: 'Harbour', durationSeconds: 187 },
    ...matchLib.FORBIDDEN_WORDS.map((word, n) => ({ id: v(30 + n), title: `Harbour - Pier Song (${word})`, channel: 'Harbour', durationSeconds: 200 })),
  ];
  const given = new Set(matchLib.rankCandidates(wanted, candidates).flatMap((m) => m.reasons));
  for (const one of candidates) for (const r of matchLib.scoreCandidate?.(wanted, one)?.reasons ?? []) given.add(r);
  for (const kind of ['SAME LENGTH', 'OFFICIAL AUDIO', 'OFFICIAL VIDEO', 'LYRIC VIDEO', 'SAME ARTIST', 'SAME ALBUM', 'LIVE']) ok(given.has(kind), `the sweep brings out ${kind} (it gave: ${[...given].join(', ')})`);
  ok([...given].some((r) => /S APART$/.test(r)) && [...given].some((r) => /S (LONGER|SHORTER)$/.test(r)), `the sweep brings out the lengths apart, longer and shorter (it gave: ${[...given].join(', ')})`);
  const unknown = [...given].filter((r) => !matchLib.isMatchReason(r));
  same(unknown, [], 'every reason the matcher gives is one the guard keeps');
}

// ---- The one read guard
const LONG = 'x'.repeat(900);
const goodAlt = (n, score = 80) => ({ id: v(n), title: `Pier Song ${n}`, channel: 'Harbour', seconds: 201, source: 'youtube', score, reasons: ['SAME ARTIST'] });
const planted = {
  trackId: `youtube:${v(1)}`,
  addedAt: NOW,
  link: { url: `https://www.youtube.com/watch?v=${v(1)}`, kind: 'youtube', title: 'Pier Song' },
  from: { title: 'Pier Song', artist: 'Harbour' },
  fit: { score: 95, reasons: ['OFFICIAL AUDIO', 'MADE UP', 7] },
  alts: [
    goodAlt(2),
    { ...goodAlt(3), id: 'not a video id' },
    { ...goodAlt(4), title: LONG },
    { ...goodAlt(5), score: 400 },
    { ...goodAlt(6), reasons: ['SAME LENGTH', 'CLICK HERE', '<b>'] },
    { ...goodAlt(1) },
    { ...goodAlt(2) },
    { ...archive, seconds: undefined, url: 'https://elsewhere.example/evil.mp3' },
    { ...goodAlt(7) },
    { ...goodAlt(8) },
  ],
};
{
  const read = draftLib.readItemVersions(JSON.parse(JSON.stringify(planted)));
  same([read.trackId, read.addedAt, read.link, read.from], [planted.trackId, planted.addedAt, planted.link, planted.from], 'every other field of the item as it was');
  same(read.fit, { score: 95, reasons: ['OFFICIAL AUDIO'] }, "a fit keeps only the matcher's own reasons");
  same(read.alts.length, 4, 'at most 4 alts');
  same(read.alts.map((a) => a.id), [v(2), v(4), v(6), v(7)], 'a bad id, a score of 400, the song\'s own version, a repeat and an Archive file sent elsewhere are dropped');
  same(read.alts[1].title.length, 120, 'a 900-character title is cut to 120');
  same(read.alts[2].reasons, ['SAME LENGTH'], 'an unknown reason is dropped, the rest kept');
  ok(read.alts.every((a) => typeof a.score === 'number' && a.score >= 0 && a.score <= 100), 'every score 0-100');
  same(draftLib.readItemVersions({ ...planted, fit: { score: 400, reasons: [] } }).fit, undefined, 'a fit scored 400 is dropped');
  same(draftLib.readItemVersions({ ...planted, fit: 'nonsense', alts: 'nonsense' }).alts, undefined, 'alts that are not a list are dropped');
  ok(!('fit' in draftLib.readItemVersions({ ...planted, fit: null })), 'no fit key left for a dropped fit');
  const plain = { trackId: 'site:song-1', addedAt: NOW };
  same(draftLib.readItemVersions(plain), plain, 'a song added by hand reads exactly as it was');
  same(draftLib.readPlaylistItems('nonsense'), [], 'items that are not a list read as none');
  same(draftLib.readPlaylistItems([planted]).map((i) => i.alts.length), [4], 'a list of items: each through the guard');

  const keptDraft = JSON.parse(JSON.stringify({ ...draftWith([yt(1, 90)]), others: [planted] }));
  same(draftLib.readDraft(keptDraft, 'user-1').others[0].alts.length, 4, "the kept draft's other songs go through the guard too");
}

// ---- Both repositories read through it
(async () => {
  storage.set('debaser.audio.library.v1', JSON.stringify({ 'm-owner': { likes: [], playlists: [{ id: 'm-owner:mix', ownerId: 'm-owner', name: 'MIX', createdAt: NOW, items: [planted], isPublic: true }] } }));
  const { getMockMusicRepository } = require(path.join(OUT, 'lib', 'audio', 'mock-music-repository.js'));
  const mock = getMockMusicRepository();
  const mockOwn = (await mock.listPlaylists('m-owner')).items[0].items[0];
  same(mockOwn.alts.map((a) => a.id), [v(2), v(4), v(6), v(7)], "mock: the owner's own list is read through the guard");
  same(mockOwn.fit, { score: 95, reasons: ['OFFICIAL AUDIO'] }, 'mock: its fit too');
  const mockPublic = (await mock.listPublicPlaylists('m-owner')).items[0].items[0];
  same(mockPublic.alts.length, 4, "mock: another person's public list is read through the guard");
  const fresh = draftLib.playlistItems(draftWith([yt(1, 97), yt(2, 91)]), NOW);
  await mock.savePlaylist({ ownerId: 'm-owner', name: 'SAVED', items: fresh });
  const back = (await mock.listPlaylists('m-owner')).items.find((list) => list.name === 'SAVED').items[0];
  same([back.fit, back.alts], [fresh[0].fit, fresh[0].alts], 'mock: SAVE then read keeps the fit and the versions');

  const { getSupabaseMusicRepository } = require(path.join(OUT, 'lib', 'audio', 'supabase-music-repository.js'));
  const supabase = getSupabaseMusicRepository();
  table = [{ id: 's-owner:mix', owner_id: 's-owner', name: 'MIX', created_at: NOW, items: [planted], is_public: true }];
  const supaOwn = (await supabase.listPlaylists('s-owner')).items[0].items[0];
  same(supaOwn.alts.map((a) => a.id), [v(2), v(4), v(6), v(7)], "supabase: the owner's own list is read through the guard");
  same(supaOwn.alts[1].title.length, 120, 'supabase: titles cut');
  const supaPublic = (await supabase.listPublicPlaylists('s-owner')).items[0].items[0];
  same(supaPublic.fit, { score: 95, reasons: ['OFFICIAL AUDIO'] }, "supabase: another person's public list is read through the guard");

  // ---- Push 2: SEE THEM (what the row shows), USE THIS, and the FALLBACK
  {
    const view = require(path.join(OUT, 'lib', 'playlists', 'versions-view.js'));
    const plays = require(path.join(OUT, 'lib', 'playlists', 'play-versions.js'));
    const six = [yt(1, 97, ['OFFICIAL AUDIO', 'SAME LENGTH', 'SAME ARTIST']), yt(2, 91), yt(3, 88, ['12S LONGER']), archive, yt(4, 55, ['COVER']), yt(5, 40)];
    const [item] = draftLib.playlistItems(draftWith(six), NOW);
    const before = JSON.stringify(item);

    const row = view.versionsRow(item);
    same([row.match, row.found, row.versions.map((a) => a.id)], [97, 5, [v(2), v(3), archive.id, v(4)]], 'the row: MATCH is the fit of what plays, the versions best first, 5 found in all');
    same(view.matchWhy(row), 'OFFICIAL AUDIO, SAME LENGTH, SAME ARTIST: THE CLOSEST OF THE 5 VERSIONS FOUND', "MATCH's explain: its reasons and how many were found");
    same(view.versionWords(row.versions[2]), '61% · INTERNET ARCHIVE · Harbour · LIVE', 'a version line: score, source, channel, reasons (no length when not known)');
    same(view.versionWords(row.versions[0]), '91% · YOUTUBE · Channel 2 · 3:22 · SAME ARTIST', 'and its length when known');
    same(view.versionDetails(row.versions[0]), 'YOUTUBE · Channel 2 · 3:22 · SAME ARTIST', "the row's line beside its own % column: the same without the score");
    same(view.versionsRow({ trackId: 'site:song-1', addedAt: NOW }), null, 'a song added by hand: no MATCH, no VERSIONS');
    same(view.versionsRow({ trackId: `youtube:${v(9)}`, addedAt: NOW, link: { url: 'https://www.youtube.com/watch?v=x', kind: 'youtube', title: 'x' }, from: { title: 'Old', artist: 'A' } }), null, 'an import saved before scores were kept: no MATCH either');
    same(view.versionsRow(draftLib.playlistItems(draftWith([yt(7, 80)]), NOW)[0]).found, 1, 'one version found: MATCH, and no others');
    same(view.versionKeys({ owner: true, canPlay: true }), ['try', 'use'], 'the owner: TRY and USE THIS');
    same(view.versionKeys({ owner: false, canPlay: true }), ['try'], 'a visitor signed in: TRY only, never USE THIS');
    same(view.versionKeys({ owner: false, canPlay: false }), [], 'signed out: neither');
    same(view.fallbackNote('Pier Song'), "PIER SONG: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST", "the bar's note, with the song's real title");

    // USE THIS
    const used = draftLib.pickVersion(item, v(2));
    same([used.trackId, used.link.url, used.link.kind], [`youtube:${v(2)}`, `https://www.youtube.com/watch?v=${v(2)}`, 'youtube'], 'USE THIS: the version becomes what the playlist plays');
    same(used.fit, { score: 91, reasons: ['SAME ARTIST'] }, 'with its own score and reasons');
    same(used.alts.map((a) => a.id), [v(1), v(3), archive.id, v(4)], 'the old pick joins the versions in its place by score, still 4 at most');
    same([used.alts[0].score, used.alts[0].reasons], [97, ['OFFICIAL AUDIO', 'SAME LENGTH', 'SAME ARTIST']], 'the old pick keeps its own score and reasons');
    same(used.from, item.from, 'the original stays beside it');
    same(JSON.stringify(draftLib.readItemVersions(used)), JSON.stringify(used), 'what USE THIS saves passes the read guard whole');
    const back = draftLib.pickVersion(used, v(1));
    same([back.trackId, back.fit, back.alts.map((a) => a.id)], [item.trackId, item.fit, item.alts.map((a) => a.id)], 'and back again: as it was');
    const toFile = draftLib.pickVersion(item, archive.id);
    same([toFile.trackId, toFile.link.kind, toFile.link.url], [archive.trackId, 'audio', archive.url], 'USE THIS on an Archive version: kept as its track and song link, as SAVE keeps a file');
    ok(toFile.alts.some((a) => a.id === v(1)) && !toFile.alts.some((a) => a.id === archive.id), 'the old video joins the versions, the file leaves them');
    same(draftLib.pickVersion({ ...item, fit: undefined }, v(2)), null, 'no USE THIS on a song with no fit');
    same(draftLib.pickVersion(item, v(9)), null, 'nor for a version it does not have');
    const untitled = draftLib.pickVersion({ ...item, link: { ...item.link, title: '' } }, v(2));
    same(untitled.alts.find((a) => a.id === v(1))?.title, item.from.title, "a pick saved with no title still joins the versions, by the original song's title");
    same(JSON.stringify(item), before, 'USE THIS hands back a new item; the old one is untouched');

    // The FALLBACK
    plays.forgetVersions();
    const handList = [{ trackId: `youtube:${v(9)}`, addedAt: NOW, link: { url: `https://www.youtube.com/watch?v=${v(9)}`, kind: 'youtube', title: 'By Hand' } }];
    plays.rememberVersions([item, ...handList]);
    same(plays.nextVersion(handList[0].link), null, 'a song with no kept versions: nothing in its place (the room moves on as before)');
    ok(!plays.wontPlay(item.trackId), 'nothing marked before anything fails');
    const first = plays.nextVersion(item.link);
    same([first.link.url, first.note], [`https://www.youtube.com/watch?v=${v(2)}`, "PIER SONG: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST"], 'the pick won\'t play: the next best plays in its place, with the note');
    ok(plays.wontPlay(item.trackId), "the owner's row is marked WON'T PLAY");
    same(plays.nextVersion(item.link).link.url, first.link.url, 'told twice of one failure (two windows): the same version, no second try spent');
    same(plays.nextVersion({ url: `https://youtu.be/${v(2)}`, kind: 'youtube' }).link.url, `https://www.youtube.com/watch?v=${v(3)}`, 'that one fails too (its address written another way): the next best, never back to the pick');
    plays.rememberVersions([item]);
    same(plays.nextVersion({ url: `https://www.youtube.com/watch?v=${v(3)}`, kind: 'youtube' }).link.url, archive.url, 'played again in the same visit: still never a version that failed');
    same(plays.nextVersion({ url: archive.url, kind: 'audio' }).link.url, `https://www.youtube.com/watch?v=${v(4)}`, 'a file version that fails: on to the next');
    same(plays.nextVersion({ url: `https://www.youtube.com/watch?v=${v(4)}`, kind: 'youtube' }), null, `none left after ${plays.FALLBACK_TRIES} tries: the room moves on as it always did`);
    same(JSON.stringify(item), before, 'a fallback saves nothing: the playlist item is as it was');
    plays.forgetVersions();
    ok(!plays.wontPlay(item.trackId), 'a new visit forgets it all');
    // The limit itself: a song handed more versions than the guard keeps still gets FALLBACK_TRIES tries, no more.
    const many = { ...item, alts: [5, 6, 7, 8, 2, 3].map((n, at) => ({ id: v(n), title: `Pier Song (${n})`, channel: '', seconds: 200, source: 'youtube', score: 90 - at, reasons: [] })) };
    plays.rememberVersions([many]);
    let failing = many.link;
    for (let tried = 0; tried < plays.FALLBACK_TRIES; tried += 1) failing = plays.nextVersion(failing).link;
    same(plays.nextVersion(failing), null, `${plays.FALLBACK_TRIES} tries at most for a song, even with versions left`);
    plays.forgetVersions();
  }

  // ---- Size
  const big = draftLib.playlistItems(
    (() => {
      let d = draftLib.draftFromVideos('Big', [], 'user-1');
      for (let n = 0; n < 500; n += 1) d = draftLib.addSong(d, { title: `Song number ${n} with a longer title`, artists: ['A Band With A Name'] });
      for (const [i, s] of d.sections.entries()) {
        d = draftLib.withMatches(d, s.key, [0, 1, 2, 3, 4].map((k) => ({ id: `v${String(i).padStart(4, '0')}k${k}xxxxx`.slice(0, 11), title: `Song number ${i} with a longer title (Official Audio) ${k}`, channel: 'A Band With A Name - Topic', durationSeconds: 240, source: 'youtube', score: 95 - k * 5, official: k === 0, reasons: ['OFFICIAL AUDIO', 'SAME LENGTH', 'SAME ARTIST'] })));
      }
      return d;
    })(),
    NOW,
  );
  const bytes = Buffer.byteLength(JSON.stringify(big));
  same(big.filter((i) => i.alts?.length === 4).length, 500, 'size: 500 songs, 4 versions each');
  ok(bytes < 1_000_000, `size: a 500-song playlist with its versions stays under 1 MB in its row (${bytes} bytes)`);

  console.log(`check-playlist-versions: ${passed} passed (a 500-song playlist with 4 versions a song: ${Math.round(bytes / 1024)} KB)`);
})().catch((failure) => fail(failure.stack ?? String(failure)));
