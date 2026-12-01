/*
 * PLAYLISTS on a profile, beside LETTERS (SPEC-downloads-playlists.md part 1, card R1201-42; Luke, 2026-12-01): what the
 * shelf draws for the profile's owner and for anyone else, and where it sits on the profile. Run from the root:
 *   npx tsc app/components/ProfilePlaylists.tsx --rootDir app --outDir Temp/playlists-shelf-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node scripts/check-playlists-shelf.cjs
 *
 * The rows are the QUEUE window's PLAYLISTS list itself (QueuePlaylists.tsx), rendered here with its providers stood in:
 * the owner's playlists come from the stand-in library exactly as the music library hands them over.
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
  { id: 'owner-1:empty', ownerId: 'owner-1', name: 'EMPTY ONE', createdAt: '2026-12-01T11:00:00.000Z', items: [] },
];
let library = { playlists: LISTS, canWrite: true, togglePlaylistTrack: async () => LISTS[0] };

stub('components/AuthProvider.js', { useAuth: () => auth });
stub('components/MusicLibraryProvider.js', { useMusicLibrary: () => library });
stub('components/MusicPlayerProvider.js', { useMusicPlayer: () => ({ queue: [], room: null, next: () => undefined }) });
stub('lib/media/catalogue.js', { useCatalogue: () => ({ items: [] }) });
stub('lib/watch/own-room-client.js', { ownRoomState: () => ({ roomId: null, session: null }), subscribeToOwnRoom: () => () => undefined });
stub('lib/watch/use-watch-room.js', { useWatchRoom: () => ({ read: null }) });

const { default: ProfilePlaylists } = require(path.join(OUT, 'components/ProfilePlaylists.js'));
const draw = (owner) => renderToStaticMarkup(el(ProfilePlaylists, { owner }));

// Someone else's profile: no shelf at all (playlists are private to their owner until the PUBLIC marker exists).
assert.equal(draw(false), '', "another person's profile draws nothing");

// The owner's profile: the PLAYLISTS title, each playlist by name with what is in it, PLAY and QUEUE on each.
const mine = draw(true);
assert.match(mine, /<h2 id="profile-playlists">PLAYLISTS<\/h2>/, 'the shelf has its PLAYLISTS title');
assert.match(mine, /data-profile-playlists/, 'the shelf is marked for the drive');
assert.match(mine, /LATE NIGHT \(2\)/, 'a playlist shows by its name, with how many things are in it');
assert.match(mine, /EMPTY ONE \(0\)/, 'an empty playlist shows too');
assert.equal((mine.match(/data-playlist-play/g) ?? []).length, 2, 'PLAY on each playlist');
assert.equal((mine.match(/data-playlist-queue/g) ?? []).length, 2, 'QUEUE on each playlist');
assert.match(mine, /\[ ▶ PLAY \]/, 'PLAY reads as the QUEUE window reads it');
assert.match(mine, /\[ \+ QUEUE \]/, 'QUEUE reads as the QUEUE window reads it');
assert.ok(!/data-playlist-item/.test(mine), 'the playlists start folded: their songs show only when opened');

// The owner with no playlists yet: says how to make one, rather than an empty box.
library = { ...library, playlists: [] };
assert.match(draw(true), /NO PLAYLISTS YET/, 'no playlists yet says so');

// Where it sits: on the profile, straight after LETTERS (Luke: "in your profile near letters").
const profile = fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'PublicProfileWindow.tsx'), 'utf8').replace(/\r\n/g, '\n');
assert.match(profile, /<ProfileLetters userId=\{userId\} owner=\{owner\} \/>\n\s*(\{\/\*[^]*?\*\/\}\n\s*)?<ProfilePlaylists owner=\{owner\} \/>/, 'PLAYLISTS is drawn right after LETTERS');

console.log('check-playlists-shelf: all passed');
