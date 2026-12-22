/*
 * THE PERSONAL SCREEN on screen (SPEC-player-bars.md, step 5; l2-bars-4): the window as it first draws, and its inside with and without a
 * video on the personal bar. From the root:
 *   npx tsc app/components/PersonalScreen.tsx --rootDir app --outDir Temp/personal-screen-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-personal-screen-render.cjs
 *
 * - shut, the window draws nothing; opened, it is a window named PERSONAL SCREEN
 * - with nothing on the personal bar it says so and shows no keys
 * - with a video of the site's own files on the personal bar: the player's box, its title, play and 10 s keys, the time line, the clock, FULL and PIP,
 *   and ADD TO ROOM (the video has a room source); no ANNOTATE key (it waits for its database change)
 * - the site's own keys (SPEC-player-bars.md): + QUEUE (your own queue only), + LETTER / + PLAYLIST, DISCUSS, DETAILS, SOURCE, speed, BKG;
 *   no like key (the site has likes for songs only); a key the video cannot use is not drawn
 * - a video that cannot go in a room has no ADD TO ROOM; a video that is not a file or a frame that takes orders says its player has its own controls
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'personal-screen-out');

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

stub(path.join(OUT, 'components/DockWindow.js'), { default: ({ title, status, children }) => el('section', { 'data-window': title, 'data-status': status }, children) });
stub(path.join(OUT, 'components/PlayerBox.js'), { default: ({ id }) => el('div', { 'data-player-box': id }), PipKey: ({ id }) => el('button', { 'data-pip': id }, '[ PIP ]') });
stub(path.join(OUT, 'components/StreamBarKeys.js'), { SpeakerKey: () => el('button', { 'data-speaker': '' }, 'SOUND') });

// The keys that need the site's providers (an account, the library, the forum) are stood in for: what is held here is which keys are drawn and what each is given.
stub(path.join(OUT, 'components/QueueHalf.js'), { useQueueHalf: (asked) => (asked.room === undefined ? null : { words: '+ QUEUE', label: 'queue', data: asked.ownOnly === true ? 'own-only' : 'any', press: () => {} }) });
stub(path.join(OUT, 'components/SplitKey.js'), { default: ({ first }) => el('button', { 'data-split-half': first.data }, first.words) });
stub(path.join(OUT, 'components/WebRowKeys.js'), { LetterPlaylistKey: ({ letter, playlist }) => el('span', { 'data-letter': JSON.stringify(letter), 'data-playlist': JSON.stringify(playlist) }) });
stub(path.join(OUT, 'components/AddToPlaylistKey.js'), { default: ({ thing }) => el('button', { 'data-playlist': JSON.stringify(thing) }, '[ + PLAYLIST ]') });
stub(path.join(OUT, 'components/NewPostForm.js'), { default: () => null });
stub(path.join(OUT, 'components/StageKey.js'), { default: ({ row }) => el('button', { 'data-bkg': row === true ? 'row' : 'corner' }, '[ BKG ]') });
stub('next/link', { default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) });

const screen = require('./personal-screen-out/components/PersonalScreen.js');
const store = require('./personal-screen-out/lib/ui/personal-screen.js');
const floating = require('./personal-screen-out/lib/ui/floating-player.js');

assert.equal(renderToStaticMarkup(el(screen.default)), '', 'shut, it draws nothing');
assert.equal(store.personalScreenState().open, false);
const noVideo = renderToStaticMarkup(el(screen.PersonalScreenInside));
assert.match(noVideo, /NOTHING IS PLAYING ON YOUR PERSONAL BAR/);
assert.doesNotMatch(noVideo, /data-personal-screen-play/, 'no keys without a video');

floating.playFloating({ id: 'file:v1', title: 'A VIDEO', shape: 'video', bar: 'personal', room: { mediaItemId: 'v1' }, player: { kind: 'file', src: '/assets/v.webm' } });
const withVideo = renderToStaticMarkup(el(screen.PersonalScreenInside));
for (const mark of ['data-player-box="file:v1"', 'data-personal-screen-title', 'data-personal-screen-play', 'data-personal-screen-back', 'data-personal-screen-forward', 'data-personal-screen-clock', 'data-pip="file:v1"', 'data-personal-screen-add-to-room', 'data-speaker'])
  assert.ok(withVideo.includes(mark), mark);
assert.doesNotMatch(withVideo, /ANNOTATE/, 'no ANNOTATE key: it waits for its database change');

const decoded = withVideo.replaceAll('&quot;', '"');
for (const mark of ['data-split-half="own-only"', 'data-personal-screen-discuss', 'data-personal-screen-details', 'data-personal-screen-source', 'data-personal-screen-speed', 'data-bkg="row"'])
  assert.ok(withVideo.includes(mark), mark);
assert.match(decoded, /"kind":"file","ref":"v1"/, 'the letter gets the file');
assert.match(decoded, /"url":"\/assets\/v\.webm","kind":"file"/, 'the playlist gets its address');
assert.match(withVideo, /href="\/files\?item=v1"/, 'DETAILS goes to the file’s own row');
assert.match(withVideo, /href="\/assets\/v\.webm"/, 'SOURCE is the file it plays');
assert.doesNotMatch(withVideo, /LIKE/, 'no like key: likes are for songs');

floating.playFloating({ id: 'web:yt', title: 'A TUBE VIDEO', shape: 'video', bar: 'personal', room: { link: { url: 'https://www.youtube.com/watch?v=abc', kind: 'youtube', title: 'A TUBE VIDEO' } }, player: { kind: 'frame', src: 'https://www.youtube.com/embed/abc', frameTitle: 'x', referrerPolicy: 'no-referrer', sandbox: '', allow: '', allowFullScreen: false, timeFrom: 'youtube' } });
const tube = renderToStaticMarkup(el(screen.PersonalScreenInside));
assert.doesNotMatch(tube, /data-personal-screen-speed/, 'no speed where the player does not take it');
assert.doesNotMatch(tube, /data-personal-screen-details/, 'no DETAILS for a video that is no file of ours');
assert.doesNotMatch(tube, /data-letter=/, 'no letter for a link with no MEDIA result behind it');
assert.match(tube, /href="https:\/\/www\.youtube\.com\/watch\?v=abc"/, 'SOURCE is the video’s own page');

floating.playFloating({ id: 'file:v2', title: 'NO ROOM', shape: 'video', bar: 'personal', player: { kind: 'file', src: '/assets/w.webm' } });
const noRoom = renderToStaticMarkup(el(screen.PersonalScreenInside));
assert.doesNotMatch(noRoom, /ADD TO ROOM/, 'a video no room can play has no ADD TO ROOM');
for (const mark of ['data-split-half', 'data-personal-screen-details', 'data-letter=', 'data-playlist=']) assert.ok(!noRoom.includes(mark), 'not usable, not drawn: ' + mark);
floating.playFloating({ id: 'file:v4', title: 'KEPT COPY', shape: 'video', bar: 'personal', player: { kind: 'file', src: 'blob:abc' } });
assert.doesNotMatch(renderToStaticMarkup(el(screen.PersonalScreenInside)), /data-personal-screen-source/, 'no SOURCE for an address only this tab has');
floating.playFloating({ id: 'web:v3', title: 'THEIR PLAYER', shape: 'video', bar: 'personal', player: { kind: 'frame', src: 'https://example.com/embed', frameTitle: 'x', referrerPolicy: 'no-referrer', sandbox: '', allow: '', allowFullScreen: false, timeFrom: null } });
assert.match(renderToStaticMarkup(el(screen.PersonalScreenInside)), /OWN CONTROLS/, 'a player that takes no orders says it has its own controls');
floating.closeFloating();
console.log('check-personal-screen-render: ok');
