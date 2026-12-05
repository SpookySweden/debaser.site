/*
 * PLAYLISTS on a profile, beside LETTERS (SPEC-downloads-playlists.md part 1, card R1201-42; Luke, 2026-12-01): what the
 * shelf draws for the profile's owner and for anyone else, where it sits on the profile, and PUBLIC / PRIVATE in both
 * repositories (decision 4: "Private or public each (Recommended)"). Run from the root:
 *   npx tsc app/components/ProfilePlaylists.tsx app/lib/profile/layout.ts app/lib/audio/mock-music-repository.ts app/lib/audio/supabase-music-repository.ts --rootDir app --outDir Temp/playlists-shelf-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node scripts/check-playlists-shelf.cjs
 *
 * The rows are the QUEUE window's PLAYLISTS list itself (QueuePlaylists.tsx), rendered here with its providers stood in.
 * The Supabase repository is run against a stand-in client that keeps a small table and applies the filters it is
 * asked for, so what is checked is what each call asks the database and what it hands back.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, '..', 'Temp', 'playlists-shelf-out');

function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

const ME = { id: 'owner-1', displayName: 'OWNER' };
let auth = { status: 'authenticated', user: ME };
const LISTS = [
  {
    id: 'owner-1:late-night',
    ownerId: 'owner-1',
    name: 'LATE NIGHT',
    createdAt: '2026-12-01T10:00:00.000Z',
    items: [
      { trackId: 'yt:abcdefghijk', addedAt: '2026-12-01T10:00:00.000Z', link: { url: 'https://www.youtube.com/watch?v=abcdefghijk', kind: 'youtube', title: 'Harbour Walk' } },
      { trackId: 'song:tide', addedAt: '2026-12-01T10:01:00.000Z', link: { url: 'https://example.org/tide.mp3', kind: 'audio', title: 'Tide Song' } },
    ],
  },
  { id: 'owner-1:empty', ownerId: 'owner-1', name: 'EMPTY ONE', createdAt: '2026-12-01T11:00:00.000Z', items: [], isPublic: true },
];
let library = { playlists: LISTS, canWrite: true, togglePlaylistTrack: async () => LISTS[0], reload: () => undefined };

stub('components/AuthProvider.js', { useAuth: () => auth });
stub('components/MusicLibraryProvider.js', { useMusicLibrary: () => library });
stub('components/MusicPlayerProvider.js', { useMusicPlayer: () => ({ queue: [], room: null, next: () => undefined }) });
stub('lib/media/catalogue.js', { useCatalogue: () => ({ items: [] }) });
stub('lib/watch/own-room-client.js', { ownRoomState: () => ({ roomId: null, session: null }), subscribeToOwnRoom: () => () => undefined });
stub('lib/watch/use-watch-room.js', { useWatchRoom: () => ({ read: null }) });

// The Supabase client, stood in: one table, the filters applied, an update applied to the rows it matches.
const asked = [];
let table = [];
function query(name) {
  const call = { table: name, filters: [], update: null };
  asked.push(call);
  const rows = () => table.filter((row) => call.filters.every(([column, value]) => row[column] === value));
  const builder = {
    select: () => builder,
    eq: (column, value) => (call.filters.push([column, value]), builder),
    order: () => builder,
    limit: () => builder,
    update: (values) => ((call.update = values), builder),
    then: (resolve) => {
      const hit = rows();
      if (call.update !== null) for (const row of hit) Object.assign(row, call.update);
      return resolve({ data: hit.map((row) => ({ ...row })), error: null });
    },
  };
  return builder;
}
stub('lib/supabase/client.js', { getSupabaseBrowserClient: () => ({ from: query }), isSupabaseConfigured: true });

const { default: ProfilePlaylists } = require(path.join(OUT, 'components/ProfilePlaylists.js'));
const { default: QueuePlaylists } = require(path.join(OUT, 'components/QueuePlaylists.js'));
const { getMockMusicRepository } = require(path.join(OUT, 'lib/audio/mock-music-repository.js'));
const { getSupabaseMusicRepository } = require(path.join(OUT, 'lib/audio/supabase-music-repository.js'));
const draw = (owner) => renderToStaticMarkup(el(ProfilePlaylists, { userId: owner ? 'owner-1' : 'someone-else', owner }));
const count = (markup, what) => (markup.match(new RegExp(what, 'g')) ?? []).length;

(async () => {
  // Someone else's profile, before their public lists have been read: no shelf (and none when they have none).
  assert.equal(draw(false), '', "another person's profile draws nothing until it has public playlists to show");

  // The owner's profile: the PLAYLISTS title, each playlist by name with what is in it, PLAY and QUEUE on each.
  const mine = draw(true);
  assert.match(mine, /<h2 id="profile-playlists">PLAYLISTS<\/h2>/, 'the shelf has its PLAYLISTS title');
  assert.match(mine, /data-profile-playlists="owner"/, "the owner's shelf is marked for the drive");
  assert.match(mine, /LATE NIGHT \(2\)/, 'a playlist shows by its name, with how many things are in it');
  assert.match(mine, /EMPTY ONE \(0\)/, 'an empty playlist shows too');
  assert.equal(count(mine, 'data-playlist-play'), 2, 'PLAY on each playlist');
  assert.equal(count(mine, 'data-playlist-queue'), 2, 'QUEUE on each playlist');
  assert.match(mine, /\[ ▶ PLAY \]/, 'PLAY reads as the QUEUE window reads it');
  assert.match(mine, /\[ \+ QUEUE \]/, 'QUEUE reads as the QUEUE window reads it');
  assert.ok(!/data-playlist-item/.test(mine), 'the playlists start folded: their songs show only when opened');

  // The owner's switch: PRIVATE where it is not public (every playlist's start), PUBLIC where it is, pressed.
  assert.match(mine, /aria-pressed="false"[^>]*data-playlist-public="private"[^>]*>\[ PRIVATE \]/, 'a private playlist shows [ PRIVATE ], not pressed');
  assert.match(mine, /aria-pressed="true"[^>]*data-playlist-public="public"[^>]*>\[ PUBLIC \]/, 'a public playlist shows [ PUBLIC ], pressed');

  // The owner with no playlists yet: says how to make one, rather than an empty box.
  library = { ...library, playlists: [] };
  assert.match(draw(true), /NO PLAYLISTS YET/, 'no playlists yet says so');

  // Someone else's PUBLIC playlists, as the profile hands them over: shown the same, read-only, no switch.
  const theirs = [{ ...LISTS[1], id: 'them:mix', ownerId: 'them', name: 'THEIR MIX', items: LISTS[0].items, isPublic: true }];
  const visiting = renderToStaticMarkup(el(QueuePlaylists, { lists: theirs }));
  assert.match(visiting, /data-queue-playlists="theirs"/, "someone else's lists are drawn as theirs");
  assert.match(visiting, /THEIR MIX \(2\)/, 'their playlist by name, with its count');
  assert.equal(count(visiting, 'data-playlist-play'), 1, 'a signed-in visitor may PLAY it');
  assert.equal(count(visiting, 'data-playlist-queue'), 1, 'and QUEUE it');
  assert.ok(!/data-playlist-public/.test(visiting), 'a visitor has no PUBLIC / PRIVATE switch');
  assert.ok(!/NO PLAYLISTS YET/.test(visiting), "a visitor is not told how to make the owner's playlists");
  assert.equal(renderToStaticMarkup(el(QueuePlaylists, { lists: [] })), '', 'no public playlists: nothing at all');

  // Signed out: their public playlists still show and open, PLAY and QUEUE ask you to log in.
  auth = { status: 'anonymous', user: null };
  const signedOut = renderToStaticMarkup(el(QueuePlaylists, { lists: theirs }));
  assert.match(signedOut, /THEIR MIX \(2\)/, 'signed out, their public playlist shows');
  assert.ok(!/data-playlist-play|data-playlist-queue/.test(signedOut), 'signed out, no PLAY or QUEUE');
  assert.match(signedOut, /data-playlists-log-in[^]*\[ LOG IN \][^]*TO PLAY THESE/, 'signed out, it says to log in to play them');
  // The queue window's own tab is unchanged: signed out, it says to log in to keep playlists.
  assert.match(renderToStaticMarkup(el(QueuePlaylists)), /TO KEEP PLAYLISTS/, "the queue window's tab, signed out, is as it was");
  auth = { status: 'authenticated', user: ME };

  // The mock repository: the database's rule kept (another account reads only public ones), and an edit keeps PUBLIC.
  const mock = getMockMusicRepository();
  await mock.savePlaylist({ ownerId: 'm-owner', name: 'SHOWN', items: [] });
  await mock.savePlaylist({ ownerId: 'm-owner', name: 'KEPT', items: [] });
  assert.deepEqual((await mock.listPublicPlaylists('m-owner')).items, [], 'mock: every playlist starts private');
  const shown = (await mock.listPlaylists('m-owner')).items.find((list) => list.name === 'SHOWN');
  const turned = await mock.setPlaylistPublic({ ownerId: 'm-owner', playlistId: shown.id, isPublic: true });
  assert.equal(turned.isPublic, true, 'mock: the switch turns it public');
  assert.deepEqual((await mock.listPublicPlaylists('m-owner')).items.map((list) => list.name), ['SHOWN'], 'mock: only the public one is read by others');
  await mock.savePlaylist({ ownerId: 'm-owner', name: 'SHOWN', items: [{ trackId: 'song:a', addedAt: '2026-12-02T00:00:00.000Z' }] });
  assert.equal((await mock.listPublicPlaylists('m-owner')).items[0]?.items.length, 1, 'mock: editing a public playlist keeps it public');
  await mock.setPlaylistPublic({ ownerId: 'm-owner', playlistId: shown.id, isPublic: false });
  assert.deepEqual((await mock.listPublicPlaylists('m-owner')).items, [], 'mock: and back to private');
  await assert.rejects(mock.setPlaylistPublic({ ownerId: 'm-owner', playlistId: 'm-owner:none', isPublic: true }), /NO PLAYLIST/, 'mock: an unknown playlist is refused');

  // The Supabase repository: what it asks for, and what it hands back.
  const supabase = getSupabaseMusicRepository();
  const row = (id, owner, isPublic) => ({ id, owner_id: owner, name: id.toUpperCase(), created_at: '2026-12-02T00:00:00.000Z', items: [], is_public: isPublic });
  table = [row('open', 's-owner', true), row('closed', 's-owner', false), row('elsewhere', 'other', true)];
  asked.length = 0;
  const read = await supabase.listPublicPlaylists('s-owner');
  assert.deepEqual(read.items.map((list) => [list.name, list.isPublic]), [['OPEN', true]], 'supabase: only that owner\'s public playlists come back');
  assert.deepEqual(asked[0].filters, [['owner_id', 's-owner'], ['is_public', true]], 'supabase: it asks by owner AND public, not only by the read rule');
  const own = await supabase.listPlaylists('s-owner');
  assert.deepEqual(own.items.map((list) => [list.name, list.isPublic]), [['OPEN', true], ['CLOSED', false]], "supabase: the owner's own read carries PUBLIC / PRIVATE");
  asked.length = 0;
  const flipped = await supabase.setPlaylistPublic({ ownerId: 's-owner', playlistId: 'closed', isPublic: true });
  assert.equal(flipped.isPublic, true, 'supabase: the switch hands back the playlist, public');
  assert.deepEqual(asked[0].update, { is_public: true }, 'supabase: the switch writes is_public and nothing else');
  assert.deepEqual(asked[0].filters, [['id', 'closed'], ['owner_id', 's-owner']], "supabase: by the playlist and its owner");
  await assert.rejects(supabase.setPlaylistPublic({ ownerId: 'not-the-owner', playlistId: 'open', isPublic: false }), /REFUSED/, 'supabase: a write that touches no row is told as refused');
  assert.equal(table.find((entry) => entry.id === 'open').is_public, true, 'supabase: and changed nothing');

  // Where it sits: on the profile, straight after LETTERS (Luke: "in your profile near letters"), given whose it is.
  // Updated on purpose (SPEC-profile-pages.md, R1205-11, 2026-12-05): the profile is now blocks on a grid, so the
  // default layout places them; PLAYLISTS is read right after LETTERS and sits on the rows beside them.
  const profile = fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'PublicProfileWindow.tsx'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(profile, /letters: \{ node: <ProfileLetters userId=\{userId\} owner=\{owner\} \/> \}/, 'the LETTERS block draws the letters shelf');
  assert.match(profile, /playlists: \{ node: <ProfilePlaylists userId=\{userId\} owner=\{owner\} \/> \}/, 'the PLAYLISTS block draws this shelf, given whose it is');
  const { DEFAULT_PROFILE_LAYOUT, readingOrder } = require(path.join(OUT, 'lib', 'profile', 'layout.js'));
  const order = readingOrder(DEFAULT_PROFILE_LAYOUT).map((block) => block.kind);
  assert.equal(order[order.indexOf('letters') + 1], 'playlists', 'PLAYLISTS is read right after LETTERS');
  const letters = DEFAULT_PROFILE_LAYOUT.find((block) => block.kind === 'letters');
  const playlists = DEFAULT_PROFILE_LAYOUT.find((block) => block.kind === 'playlists');
  assert.ok(playlists.y < letters.y + letters.h && letters.y < playlists.y + playlists.h, 'and sits beside LETTERS, on the same rows');

  console.log('check-playlists-shelf: all passed');
})().catch((failure) => {
  console.error(failure);
  process.exitCode = 1;
});
