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
assert.match(dock, /media: \(\) => pressShelf\(mediaWindowState\(\)\.open, no, toggleMediaWindow\)/, 'the dock\'s MEDIA key opens the MEDIA window');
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

console.log('media window: all checks passed');
