/*
 * THE MEDIA window (R1205-10 stage 1, SPEC-media-window.md; Luke, 2026-12-05: "can we create a new medium sized media tab that
 * will replace it, and have all of the features of the media tab that opens in the main page"): its box and new layout id,
 * the grid's columns by width, the arrows between cards, its address, and that it is MEDIA's own search and feed, never the
 * page's stream or the page's address. It replaced the small window of R1202-12 (SPEC-dock.md step 5).
 *   npx tsc app/lib/web/media-window.ts --rootDir app --outDir Temp/media-window-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const W = require('./media-window-out/lib/web/media-window.js');

// 1. Its box: 760 x 620 on its first opening, under a new layout id so the small window's saved 400 x 560 isn't given back.
assert.deepEqual(W.MEDIA_WINDOW.size, { w: 760, h: 620 }, 'medium: 760 x 620');
assert.equal(W.MEDIA_WINDOW_ID, 'media-medium', 'a new layout id');
assert.notEqual(W.MEDIA_WINDOW_ID, 'media-window', 'not the small window\'s id, whose saved size would come back');
assert.ok(W.MEDIA_WINDOW.min.w < W.MEDIA_GRID_THREE, 'it can be made narrow enough for two across');

// 2. Columns by the body's width: 2 narrowed, 3 at its first size, 4 filled on a 1366 screen.
assert.equal(W.gridColumns(0), 3, 'not measured yet: three, its first size');
assert.equal(W.gridColumns(360), 2);
assert.equal(W.gridColumns(W.MEDIA_GRID_THREE - 1), 2, 'narrowed under 560: two across');
assert.equal(W.gridColumns(W.MEDIA_GRID_THREE), 3);
assert.equal(W.gridColumns(W.MEDIA_WINDOW.size.w - 24), 3, 'its first box: three across');
assert.equal(W.gridColumns(W.MEDIA_GRID_FOUR), 3);
assert.equal(W.gridColumns(W.MEDIA_GRID_FOUR + 1), 4, 'wider: four across');
assert.equal(W.gridColumns(1340), 4, 'filled on a 1366 screen: four across');

// 3. The arrows: one card left and right, a row up and down, never off the grid.
assert.equal(W.moveInGrid(0, 'ArrowRight', 3, 10), 1);
assert.equal(W.moveInGrid(9, 'ArrowRight', 3, 10), 9, 'the last card stays');
assert.equal(W.moveInGrid(0, 'ArrowLeft', 3, 10), 0, 'the first card stays');
assert.equal(W.moveInGrid(4, 'ArrowLeft', 3, 10), 3);
assert.equal(W.moveInGrid(1, 'ArrowDown', 3, 10), 4, 'down a row, 3 across');
assert.equal(W.moveInGrid(1, 'ArrowDown', 4, 10), 5, 'down a row, 4 across');
assert.equal(W.moveInGrid(8, 'ArrowDown', 3, 10), 8, 'no row below it: stays');
assert.equal(W.moveInGrid(4, 'ArrowUp', 3, 10), 1);
assert.equal(W.moveInGrid(1, 'ArrowUp', 3, 10), 1, 'the top row stays');
assert.equal(W.moveInGrid(2, 'Enter', 3, 10), 2, 'another key: nowhere');
assert.equal(W.moveInGrid(0, 'ArrowRight', 3, 0), 0, 'an empty grid: nowhere');
assert.equal(W.mediaCardTitleId('youtube:a/b c'), 'media-card-youtube-a-b-c', 'a card title id fit for an id');

// 4. The address opens it; shutting spends only its own part; `?media=` stays the stream room's word.
assert.equal(W.mediaWindowRequested('mediawin=1'), true);
assert.equal(W.mediaWindowRequested('q=cats&mediawin=1'), true);
assert.equal(W.mediaWindowRequested('watch=new&media=abc'), false, 'a stream room\'s ?media= does not open it');
assert.equal(W.MEDIA_WINDOW_HREF, '/media?mediawin=1');
assert.equal(W.pageAddress('?mediawin=1'), '', 'the window\'s word alone: nothing kept');
assert.equal(W.pageAddress('?q=cats&mediawin=1'), 'q=cats', 'the page\'s search kept, the window\'s word dropped');
assert.equal(W.pageAddress('?q=a%20b&type=video'), 'q=a%20b&type=video', 'an address without it is kept as it was');
assert.match(read('app/components/WebStream.tsx'), /pathname === '\/media' \? pageAddress\(window\.location\.search\)/, 'the MEDIA page keeps its address through pageAddress');
assert.equal(W.mediaWindowState().open, false, 'shut on a first visit');
W.toggleMediaWindow();
assert.equal(W.mediaWindowState().open, true, 'the dock\'s key opens it');
W.toggleMediaWindow();
assert.equal(W.mediaWindowState().open, false, 'and shuts it');
// Leaving for the page (OPEN IN OS): said once, spent once.
assert.equal(W.leftForPage(), false);
W.leaveForPage();
assert.equal(W.leftForPage(), true, 'the window shut to move the page');
assert.equal(W.leftForPage(), false, 'and asking spent it');

// 5. Wired: the dock opens the window (not the page), the shell draws it.
const dock = read('app/components/dock/Dock.tsx');
// Updated on purpose 2026-12-25 (WINDOW FOLD): the press goes through `pressWindow`, which brings a folded window back before it shuts one.
assert.match(dock, /media: \(\) => pressWindow\('media', mediaWindowState\(\)\.open, no, toggleMediaWindow\)/, 'the dock\'s MEDIA key opens the MEDIA window');
assert.doesNotMatch(dock, /media: '\/media'/, 'MEDIA is not a page key');
assert.match(dock, /media: useOpen\(subscribeToMediaWindow, mediaOpen\)/, 'its tile lights while the window is open');
assert.match(read('app/layout.tsx'), /<MediaWindow \/>/, 'the shell draws it, with the other windows');

// 6. MEDIA's own search and feed, never the page's stream, never the page's address.
const win = read('app/components/MediaWindow.tsx');
assert.doesNotMatch(win, /<WebStream|from '\.\/WebStream'/, 'the page\'s stream is not drawn in it');
assert.doesNotMatch(win, /history\.(replaceState|pushState)|media-keep/, 'it writes no address of its own and keeps no MEDIA place');
assert.match(win, /useMediaFeed\(NO_PARAMS, \{ address: NO_ADDRESS \}\)/, 'MEDIA\'s own feed and search, starting from nothing');
assert.match(win, /const NO_ADDRESS = \(\) => null;/, 'and told to write no address');
const search = read('app/lib/web/use-media-search.ts');
assert.match(search, /if \(written !== null\) window\.history\.replaceState/, 'the shared search writes no address when told null');
assert.match(read('app/lib/phone/media/use-media-feed.ts'), /address: options\.address \?\? phoneMediaAddress/, 'the phone keeps its own /m addresses');
assert.match(win, /id=\{MEDIA_WINDOW_ID\}/, 'the window is drawn under its new id');
assert.match(win, /data-keeps-escape/, 'ESC in its search box goes back to the cards, the window stays');
assert.match(win, /new IntersectionObserver/, 'more cards come by themselves at the foot');
assert.match(win, /data-media-window-more/, 'with LOAD MORE kept');
const card = read('app/components/MediaGridCard.tsx');
assert.match(card, /rowAddresses\(item, extraHosts\)/, 'a card\'s picture, link and player pass MEDIA\'s own allow-list');
assert.match(card, /noteRowOpened\(item, found\)/, 'and teach what the page\'s row teaches');
assert.match(card, /import\('\.\/WebStream'\)\.then/, 'DETAILS is the page\'s own pop-up, loaded only when asked');

// 7. Stage 2, WATCHING (Luke, 2026-12-05: "Your room + WATCHING (Recommended)"): what RELATED searches for, and UP NEXT's pictures.
assert.equal(typeof W.relatedQuery, 'function', 'RELATED has its words');
assert.equal(W.relatedQuery('Big Buck Bunny (Official Trailer) [4K] | Blender'), 'big buck bunny', 'the title\'s words, without brackets, trailer words or what follows a bar');
assert.equal(W.relatedQuery('Sintel - Third Open Movie by Blender Foundation'), 'sintel third open movie by blender', 'at most six words');
assert.equal(W.relatedQuery('  '), '', 'nothing to search: nothing');
assert.equal(W.relatedQuery('「 」'), '', 'no letters: nothing');
assert.equal(W.relatedQuery('Ça va — l\'été'), 'ça va l\'été', 'letters of every language kept');
assert.equal(W.queuePicture({ url: 'https://www.youtube.com/watch?v=abcdefghijk', kind: 'youtube', title: 'X' }), 'https://i.ytimg.com/vi/abcdefghijk/mqdefault.jpg', 'a YouTube queue row: its own picture');
assert.equal(W.queuePicture({ url: 'https://example.com/a.mp4', kind: 'file', title: 'X' }), null, 'a file: no picture (its kind\'s mark)');
assert.equal(W.queuePicture(null), null, 'one of the site\'s own files: its kind\'s mark');
const watching = read('app/components/MediaWatching.tsx');
assert.match(watching, /useWatchRoom\(own\.roomId, \{ follow: false \}\)/, 'UP NEXT reads your room\'s queue as the bar does, opening no feed of its own');
assert.match(watching, /upcoming\(/, 'in the order it plays');
assert.match(watching, /canPreview=\{false\}/, 'no preview on WATCHING\'s cards while a video plays');
assert.match(watching, /data-keeps-escape/, 'Esc on WATCHING goes back to the grid, the window stays');
assert.match(card, /onWatch/, 'a card tells the window what it put on');
assert.match(read('app/lib/watch/main-room-play.ts'), /export function showMainRoom/, 'SHOW YOUR ROOM brings your room\'s window forward');

// 8. WATCHING beside your room: the room opens over the MEDIA window (drive run 14 found WATCHING's keys under it); the two
// are set side by side, neither covering the other, the room in its own shape and never below its least size.
const ROOM_MIN = { w: 560, h: 420 };
const MEDIA_MIN = { w: 360, h: 360 };
const roomBox = { x: 150, y: 60, w: 1055, h: 600 };
const mediaBox = { x: 300, y: 80, w: 760, h: 620 };
const placed = W.besideRoom(roomBox, mediaBox, 1366, ROOM_MIN, MEDIA_MIN);
assert.ok(placed !== null, 'overlapping on a 1366 screen: both move');
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x;
assert.ok(apart(placed.room, placed.media), 'side by side, neither over the other');
assert.ok(placed.room.x >= 0 && placed.media.x + placed.media.w <= 1366 && placed.room.x + placed.room.w <= 1366, 'both on screen');
assert.ok(placed.room.w >= ROOM_MIN.w && placed.media.w >= MEDIA_MIN.w, 'neither below its least width');
assert.ok(Math.abs(placed.room.w / placed.room.h - roomBox.w / roomBox.h) < 0.02, 'the room keeps its picture\'s shape');
assert.ok(placed.room.x < placed.media.x, 'the room nearer the left stays on the left');
assert.ok(placed.room.x + placed.room.w + 8 <= placed.media.x, 'a gap between, so they never join into one group');
const flipped = W.besideRoom({ x: 600, y: 60, w: 700, h: 400 }, mediaBox, 1366, ROOM_MIN, MEDIA_MIN);
assert.ok(flipped !== null && flipped.room.x > flipped.media.x, 'the room nearer the right stays on the right');
assert.equal(W.besideRoom({ x: 0, y: 60, w: 560, h: 420 }, { x: 700, y: 80, w: 600, h: 600 }, 1366, ROOM_MIN, MEDIA_MIN), null, 'already apart: nothing moves');
assert.equal(W.besideRoom(roomBox, mediaBox, 800, ROOM_MIN, MEDIA_MIN), null, 'too narrow for both: nothing moves (MEDIA only comes to the front)');
const small = W.besideRoom({ x: 100, y: 60, w: 600, h: 450 }, mediaBox, 1366, ROOM_MIN, MEDIA_MIN);
assert.ok(small !== null && small.room.w === 600, 'a room that already fits keeps its size');
const beside = read('app/lib/web/media-beside-room.ts');
assert.match(beside, /bringToFront\(MEDIA_WINDOW_ID\)/, 'MEDIA comes to the front once the room has opened');
assert.match(beside, /restore === null/, 'a maximised window is left as it is');
assert.match(watching, /useBesideRoom\(\)/, 'WATCHING sets the two side by side');
assert.match(beside, /OPEN_MOST_MS/, 'a room slow to open is still waited for (its 3 s for fitting count from when it opened)');
assert.match(win, /focusCard\(left\.card, true\)/, 'only BACK keeps the scroll it put back; Esc from the box brings the card into view');

// 9. Stage 3, FILTERS (SPEC-media-window.md stage 3): one key that says how many filters are on, the fold beneath it.
const none = { source: 'all', type: 'all' };
assert.equal(W.filtersOn(none), 0, 'nothing picked: none on');
assert.equal(W.filtersKeyWord(0), 'FILTERS', 'none on: the key says FILTERS alone');
assert.equal(W.filtersOn({ source: 'all', type: 'video' }), 1, 'a kind picked: one on');
assert.equal(W.filtersOn({ source: 'youtube', type: 'video', sort: 'newest' }), 3, 'where from, kind and order: three on');
assert.equal(W.filtersOn({ ...none, lang: 'fr', live: true, vibe: true, authors: ['someone'] }), 4, 'language, live, mood and a creator each count once');
assert.equal(W.filtersOn({ ...none, authors: ['a', 'b'] }), 1, 'two creators are one filter');
assert.equal(W.filtersOn({ ...none, live: false, authors: [] }), 0, 'live off and no creators: none on');
assert.equal(W.filtersKeyWord(2), 'FILTERS · 2', 'two on: the key says so');
const filtersFold = read('app/components/MediaWindowFilters.tsx');
for (const row of ['WHERE FROM', 'WHAT KIND', 'SORT', 'LANGUAGE']) assert.ok(filtersFold.includes(`label="${row}"`), `the fold has ${row}`);
assert.ok(filtersFold.includes('data-media-window-live'), 'the fold has the LIVE key');
assert.match(win, /data-media-window-filters-key/, 'the window draws the FILTERS key');
assert.match(win, /aria-controls=\{MEDIA_WINDOW_FILTERS_ID\}/, 'the key names the fold it opens');
assert.match(win, /<DidYouMean/, 'the window offers DID YOU MEAN');
assert.match(win, /<WebSiteFiles/, 'the window lists the site\'s own files it finds');
assert.match(win, /useFilterSuggestions\(/, 'the search box offers filter values as they are typed');

// 10. Stage 4, YOURS (SPEC-media-window.md stage 4): one key, five lists, each the site's own piece, never a copy.
const yours = read('app/components/MediaWindowYours.tsx');
assert.match(win, /data-media-window-yours-key/, 'the window draws the YOURS key');
assert.match(win, /aria-controls=\{MEDIA_WINDOW_YOURS_ID\}/, 'the YOURS key names what it opens');
assert.match(win, /hidden=\{watched !== null \|\| titled !== null \|\| art \|\| yoursOpen\}/, 'YOURS (and TITLE, STREAM ART) stand in the grid\'s place, the feed kept underneath');
for (const list of ["'up-next'", "'later'", "'playlists'", "'kept'", "'history'", "'youtube'"]) assert.ok(yours.includes(`list: ${list}`), `YOURS has ${list}`);
assert.match(yours, /useState<YoursList>\('up-next'\)/, 'it opens on UP NEXT (coordinator-1206, 2026-12-06)');
assert.match(yours, /<QueuePlaylists key=\{chosen\.id\} only=\{chosen\.id\} \/>/, "a playlist's songs are QUEUE's own list, not a copy");
assert.match(yours, /<QueuedCard /, "UP NEXT is WATCHING's own queue card");
assert.match(yours, /resume\(play, player/, "HISTORY's press is HISTORY's own [ ▶ ]");
assert.match(yours, /<WebYouTubeHome /, "YOUR YOUTUBE is the MEDIA page's own");
assert.match(yours, /page\.ownerId === me/, 'KEPT lists your own pages only');
assert.match(yours, /user !== null && user\.email !== ''/, "a room's guest (no address) is not an account");
assert.match(yours, /ACCOUNT_GIVES\.map/, 'signed out it says what an account adds, in the ACCOUNT window\'s words');
assert.match(yours, /NEEDS_ACCOUNT: readonly YoursList\[\] = \['later', 'playlists', 'kept', 'youtube'\]/, 'signed out, UP NEXT and HISTORY still show; only PLAYLISTS, KEPT and YOUR YOUTUBE ask for an account (coordinator-1206, (C))');
// QUEUE's own list, borrowed with `only`: without it, it starts shut and lists every playlist, as before.
const queueLists = read('app/components/QueuePlaylists.tsx');
assert.match(queueLists, /useState<string \| null>\(only \?\? null\)/, 'QueuePlaylists without `only` starts with nothing open');
assert.match(queueLists, /lists \?\? \(only === undefined \? library\.playlists : /, 'QueuePlaylists without `only` lists every playlist');

// 11. Stage 5, LIVE AND MORE (coordinator-1206's GO, 2026-12-06): the page's own pieces, borrowed whole.
const live = read('app/components/MediaWindowLive.tsx');
const title = read('app/components/MediaWindowTitle.tsx');
const finds = read('app/components/WebCatalogueFinds.tsx');
const page = read('app/components/WebStream.tsx');
assert.match(live, /useLiveStreams\(\)/, "live rooms are the ROOM list's own (never a private one)");
assert.match(live, /roomsMatching\(rooms, query\)/, 'matched as the MEDIA page matches them');
assert.match(live, /enterRoom\(room\.roomId, room\.kind\)/, "a press joins as the page's JOIN does");
assert.match(win, /shown\.kind === 'search' \|\| \(shown\.kind === 'stream' && shown\.filters\.live === true\)/, 'live rooms only under a search or LIVE ONLY (add 4)');
assert.match(title, /<WebMediaRow item=\{item\} titleId=\{titleId\} \/> : <KinoRow item=\{item\} titleId=\{titleId\} \/>/, "TITLE draws the page's own row whole");
assert.match(title, /data-keeps-escape/, 'TITLE keeps the first Esc from the window (add 1)');
assert.match(win, /function MediaWindowArt[\s\S]*data-keeps-escape[\s\S]*<StreamArtShelf \/>/, 'STREAM ART is the shelf whole and keeps the first Esc (add 1)');
assert.match(filtersFold, /<FilterRow label="LANGUAGE">[\s\S]*>ALSO:<\/span>\s*<button[\s\S]*data-media-window-art-key[\s\S]*<\/FilterRow>\s*<\/div>/, "STREAM ART ends FILTERS, after ALSO: in its last row ((b))");
assert.match(card, /useSeriesCount\(item\)/, "the SERIES mark is the page's own count");
assert.match(card, /data-series-mark/, 'the SERIES mark is drawn on the card');
assert.match(win, /<WebCatalogueFinds[\s\S]*listClass=/, "the window passes its grid to the catalogue's finds");
// (a): the page passes no listClass, so its list is as before (the render check draws both).
assert.match(page, /<WebCatalogueFinds key=\{`finds:\$\{searchAddress\(\{ \.\.\.shown\.filters, text: shown\.query \}\)\}`\} finds=\{finds\} resultIds=\{resultIds\} renderRow=/, 'the MEDIA page passes no listClass');
// Its siblings keyed apart (coordinator-1206): the same key twice and React warns; drive step 17 asserts the warning is gone.
assert.match(page, /<WebLiveRooms key=\{`live:\$\{searchAddress\(/, "the MEDIA page's live rooms keyed live:");
assert.doesNotMatch((page.match(/<WebCatalogueFinds[^\n]*/) ?? [''])[0], /listClass/, 'the MEDIA page passes WebCatalogueFinds no listClass');
assert.match(finds, /className=\{listClass \?\? viewListClass\(view\)\}/, "no listClass: the view's own list, as before");

console.log('media window: all checks passed');
