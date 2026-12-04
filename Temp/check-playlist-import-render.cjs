/*
 * IMPORT A PLAYLIST on screen (SPEC-downloads-playlists.md part 3, R1201-43): the window shut and signed out, and one
 * song's section in each state. (The reader, matcher, route and draft rules are scripts/check-playlist-import.cjs; the
 * window driven in a browser is scripts/drive-playlist-import.cjs.) From the root:
 *   npx tsc app/components/PlaylistImportWindow.tsx app/components/PlaylistImportSection.tsx --rootDir app --outDir Temp/playlist-import-render-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-playlist-import-render.cjs
 *
 * - shut, or open but signed out, the window draws nothing
 * - a section's head: its place, title, "artist · album · length", ▲ (held on the first) ▼, INCLUDE; skipped, SKIP
 * - looking: LOOKING…; nothing found: says so; failed with nothing: MATCH AGAIN
 * - matched: the best 3 of 5, each with its source ("YOUTUBE · OFFICIAL AUDIO" for a Topic upload, the channel without
 *   " - Topic"), length, reasons, PLAY and PICK; the pick marked PICKED ✓; MORE (5); SEARCH BY HAND
 * - a song holding only its playlist's own video: FIND OTHER VERSIONS
 * - every key carries EXPLAIN words
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'playlist-import-render-out');

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

let auth = { status: 'anonymous', user: null };
stub(path.join(OUT, 'components/AuthProvider.js'), { useAuth: () => auth });
stub(path.join(OUT, 'components/DockWindow.js'), { default: ({ title, children }) => el('section', { 'data-window': title }, children) });
stub(path.join(OUT, 'components/MusicLibraryProvider.js'), { useMusicLibrary: () => ({ playlists: [], reload: () => undefined }) });
// The player, the press and the browser's own storage are the drive's.
stub(path.join(OUT, 'components/PlayerBox.js'), { default: () => el('div', { 'data-player-box': '' }), PipKey: () => null, usePlayingHere: () => false });
stub(path.join(OUT, 'lib/playlists/import-client.js'), {
  loadDraft: async () => null,
  keepDraft: async () => true,
  dropDraft: async () => undefined,
  askMatches: async () => ({ refused: 'broken', words: '' }),
  askByHand: async () => ({ words: '' }),
  readYouTubePlaylist: async () => ({ words: '' }),
});
stub('next/navigation', { useSearchParams: () => new URLSearchParams(''), usePathname: () => '/forum', useRouter: () => ({ replace: () => undefined, push: () => undefined }) });
stub('next/link', { default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) });

const { default: PlaylistImportWindow } = require('./playlist-import-render-out/components/PlaylistImportWindow.js');
const { default: Section } = require('./playlist-import-render-out/components/PlaylistImportSection.js');
const { openImport, closeImport } = require('./playlist-import-render-out/lib/playlists/import-window.js');

/* --- the window ------------------------------------------------------------------------------------ */
closeImport();
auth = { status: 'signed-in', user: { id: 'u1' } };
assert.equal(renderToStaticMarkup(el(PlaylistImportWindow)), '', 'shut, it draws nothing');
// (Server rendering reads the window's server state, which is shut, so open is the drive's to prove.)
openImport();
auth = { status: 'anonymous', user: null };
assert.equal(renderToStaticMarkup(el(PlaylistImportWindow)), '', 'signed out, it draws nothing');
closeImport();
console.log('  ok    the window draws nothing shut, or signed out');

/* --- a section ------------------------------------------------------------------------------------- */
const actions = { pick() {}, include() {}, move() {}, dropOn() {}, again() {}, search: async () => null };
const song = { title: 'Pier Song', artists: ['Harbour Band', 'Guest'], album: 'Shore', durationSeconds: 201 };
const match = (n, extra = {}) => ({ id: `abcdefghij${n}`, title: `Pier Song ${n}`, channel: `Channel ${n}`, durationSeconds: 200 + n, score: 90 - n, official: false, reasons: ['TITLE MATCHES'], ...extra });
const draw = (section, place = 0, total = 3) => renderToStaticMarkup(el(Section, { section: { key: 'k', song, included: true, picked: null, matches: [], state: 'waiting', ...section }, place, total, actions }));
const keys = (html) => html.match(/<button[^>]*>/g) ?? [];
const explained = (html) => keys(html).every((key) => /data-explain="/.test(key));

const looking = draw({});
assert.match(looking, /data-import-song-title="true">Pier Song</, 'the title');
assert.match(looking, /Harbour Band, Guest · Shore · 3:21/, 'artist · album · length');
assert.match(looking, />1</, 'its place');
assert.match(looking, /<button[^>]*disabled=""[^>]*data-import-up/, '▲ held on the first');
assert.match(looking, /\[ INCLUDE \]/, 'INCLUDE');
assert.match(looking, /LOOKING…/, 'LOOKING…');
assert.ok(explained(looking), 'every key explained (looking)');
assert.match(draw({}, 2, 3), /<button[^>]*disabled=""[^>]*data-import-down/, '▼ held on the last');
assert.match(draw({ included: false }), /\[ SKIP \]/, 'skipped: SKIP');
console.log('  ok    the head: place, title, artist · album · length, ▲ ▼ held at the ends, INCLUDE / SKIP; LOOKING…');

assert.match(draw({ state: 'none' }), /NOTHING FOUND THAT IS CLEARLY THIS SONG/, 'nothing found says so');
const failed = draw({ state: 'failed' });
assert.match(failed, /\[ MATCH AGAIN \]/, 'failed: MATCH AGAIN');
assert.ok(explained(failed), 'every key explained (failed)');
console.log('  ok    nothing found says so; failed with nothing offers MATCH AGAIN');

const five = [match(1, { channel: 'Harbour Band - Topic', official: true, reasons: ['OFFICIAL AUDIO', 'SAME LENGTH'] }), match(2), match(3), match(4), match(5)];
const matched = draw({ state: 'matched', matches: five, picked: five[1].id });
assert.equal((matched.match(/data-import-match="/g) ?? []).length, 3, 'the best 3 shown');
assert.match(matched, /YOUTUBE · OFFICIAL AUDIO · Harbour Band · 3:21/, 'a Topic upload: official audio, the channel without " - Topic"');
assert.doesNotMatch(matched, /Harbour Band - Topic/, 'never " - Topic"');
assert.match(matched, /data-import-reasons="true">SAME LENGTH</, 'its reasons (OFFICIAL AUDIO said once, in the source)');
assert.match(matched, /YOUTUBE · Channel 2 · 3:22/, 'a plain video: YOUTUBE, its channel, length');
assert.equal((matched.match(/\[ ▶ PLAY \]/g) ?? []).length, 3, 'PLAY on each');
assert.match(matched, /data-import-match="abcdefghij2" data-import-source="youtube" data-import-picked="yes"/, 'the pick marked, with its source');
assert.equal((matched.match(/\[ PICKED ✓ \]/g) ?? []).length, 1, 'one PICKED ✓');
assert.match(matched, /\[ MORE \(5\) \]/, 'MORE (5)');
assert.match(matched, /\[ SEARCH BY HAND \]/, 'SEARCH BY HAND');
assert.doesNotMatch(matched, /FIND OTHER VERSIONS/, 'no FIND OTHER VERSIONS once others are found');
assert.ok(explained(matched), 'every key explained (matched)');
console.log('  ok    matched: the best 3 of 5 with source, channel, length, reasons, PLAY and PICK; PICKED ✓; MORE (5); SEARCH BY HAND');

const further = draw({ state: 'matched', matches: five, picked: five[3].id });
assert.equal((further.match(/data-import-match="/g) ?? []).length, 4, 'folded, a pick further down shows after the best 3');
assert.match(further, /data-import-match="abcdefghij4" data-import-source="youtube" data-import-picked="yes"/, 'and it is the pick');
console.log('  ok    folded, a pick further down than the best 3 stays in view');

const own = draw({ state: 'matched', matches: [match(7, { reasons: ['FROM THE PLAYLIST'] })], picked: 'abcdefghij7' });
assert.match(own, /\[ FIND OTHER VERSIONS \]/, "a song holding only its playlist's own video can look for others");
assert.ok(explained(own), 'every key explained (own video)');
console.log("  ok    a song holding only its playlist's own video offers FIND OTHER VERSIONS");

console.log('PASS check-playlist-import-render');
