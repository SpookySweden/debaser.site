/*
 * THE MEDIA window (SPEC-dock.md step 5, R1202-12; Luke, 2026-12-02: "add a few more like media, forum, account, etc and have
 * them each open uniquely curated windows suiting to their purpose and contents"): what it shows at each size, the finds
 * with pictures, its address, and that it is built from MEDIA's parts without the page's own stream.
 *   npx tsc app/lib/web/media-window.ts --rootDir app --outDir Temp/media-window-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const W = require('./media-window-out/lib/web/media-window.js');

// 1. Three sizes, read off the body's width, the FORUM window's breaks.
assert.equal(W.mediaTier(0), 'small', 'not measured yet: small');
assert.equal(W.mediaTier(W.MEDIA_WINDOW.size.w), 'small', 'its first box is the small window');
assert.equal(W.mediaTier(W.MEDIA_TIER_WIDER - 1), 'small');
assert.equal(W.mediaTier(W.MEDIA_TIER_WIDER), 'wider', 'pulled out past the first step: wider');
assert.equal(W.mediaTier(W.MEDIA_TIER_BIG - 1), 'wider');
assert.equal(W.mediaTier(W.MEDIA_TIER_BIG), 'big', 'filled on a laptop (1366): big');
assert.ok(W.MEDIA_WINDOW.min.w < W.MEDIA_TIER_WIDER, 'it can be made small again by hand');

// 2. The wider window's finds: rows with a picture, in the stream's order, each once, a strip of them.
const row = (id, thumbnailUrl) => ({ id, platform: 'youtube', externalId: id, kind: 'video', url: '', canonicalUrl: '', title: id, thumbnailUrl, alsoOn: [] });
const items = [row('a', 'https://i.ytimg.com/vi/a/hq.jpg'), row('b'), row('c', ''), row('a', 'https://i.ytimg.com/vi/a/hq.jpg'), row('d', 'https://i.ytimg.com/vi/d/hq.jpg')];
assert.deepEqual(W.findsWithPictures(items, 6).map((r) => r.id), ['a', 'd'], 'only rows with a picture, each once, in order');
const many = Array.from({ length: 20 }, (_, i) => row(`r${i}`, `https://i.ytimg.com/vi/r${i}/hq.jpg`));
assert.equal(W.findsWithPictures(many, W.MEDIA_FINDS_WIDER).length, W.MEDIA_FINDS_WIDER, 'a strip of them at the wider size');
assert.ok(W.MEDIA_FINDS_PAGE >= W.MEDIA_FINDS_WIDER, 'the big window reads a screen at a time');

// 2b. Reading the finds (the step 5 follow-up review, I:/DEBASER/sessions/reviews/20261204T194127Z-dock-review-85525421-*.md).
const screen = (ids, nextCursor) => ({ items: ids.map((id) => row(id, `https://i.ytimg.com/vi/${id}/hq.jpg`)), nextCursor });
let finds = W.findsLanded(W.findsReading(W.NO_FINDS, null), null, screen(['a', 'b'], 'p2'));
finds = W.findsLanded(W.findsReading(finds, 'p2'), 'p2', screen(['b', 'c'], 'p3'));
assert.deepEqual(finds.items.map((r) => r.id), ['a', 'b', 'c'], 'MORE adds the next screen, no find twice');
// A failed MORE keeps the screens read, and TRY AGAIN reads that same screen again, not the first.
const failedMore = W.findsFailed(W.findsReading(finds, 'p3'), 'p3');
assert.deepEqual(failedMore.items.map((r) => r.id), ['a', 'b', 'c'], 'a failed MORE keeps what is shown');
assert.equal(failedMore.retry, 'p3', 'TRY AGAIN after a failed MORE reads that screen again');
assert.equal(W.findsLanded(W.findsReading(failedMore, failedMore.retry), failedMore.retry, screen(['d'], null)).items.length, 4, 'and adds it on');
// A new search starts empty: when it fails, the last search's finds and next screen are not left under its heading.
const failedSearch = W.findsFailed(W.findsReading(finds, null), null);
assert.deepEqual(failedSearch.items, [], 'a failed new search shows none of the last search\'s finds');
assert.equal(failedSearch.next, null, 'and no MORE onto the last search\'s next screen');
assert.equal(failedSearch.retry, null, 'TRY AGAIN runs the search again from its first screen');
const win0 = read('app/components/MediaWindow.tsx');
assert.match(win0, /read\(ran, finds\.retry\)/, 'TRY AGAIN reads from where the failed read started');
assert.match(win0, /big && !finds\.failed && finds\.next !== null/, 'MORE hides while TRY AGAIN shows');

// 3. The address opens it; shutting spends only its own part; `?media=` stays the stream room's word.
assert.equal(W.mediaWindowRequested('mediawin=1'), true);
assert.equal(W.mediaWindowRequested('q=cats&mediawin=1'), true);
assert.equal(W.mediaWindowRequested('watch=new&media=abc'), false, 'a stream room\'s ?media= does not open it');
assert.equal(W.MEDIA_WINDOW_HREF, '/media?mediawin=1');
// The page keeps its own part of the address only (M14), so plain /media never takes back `?mediawin=1` after OPEN IN OS.
assert.equal(W.pageAddress('?mediawin=1'), '', 'the window\'s word alone: nothing kept');
assert.equal(W.pageAddress('?q=cats&mediawin=1'), 'q=cats', 'the page\'s search kept, the window\'s word dropped');
assert.equal(W.pageAddress('?q=a%20b&type=video'), 'q=a%20b&type=video', 'an address without it is kept as it was');
assert.match(read('app/components/WebStream.tsx'), /pathname === '\/media' \? pageAddress\(window\.location\.search\)/, 'the MEDIA page keeps its address through pageAddress');
assert.equal(W.mediaWindowState().open, false, 'shut on a first visit');
W.toggleMediaWindow();
assert.equal(W.mediaWindowState().open, true, 'the dock\'s key opens it');
W.toggleMediaWindow();
assert.equal(W.mediaWindowState().open, false, 'and shuts it');

// 4. Wired: the dock opens the window (not the page), the shell draws it.
const dock = read('app/components/dock/Dock.tsx');
assert.match(dock, /media: \(\) => pressShelf\(mediaWindowState\(\)\.open, no, toggleMediaWindow\)/, 'the dock\'s MEDIA key opens the MEDIA window');
assert.doesNotMatch(dock, /media: '\/media'/, 'MEDIA is not a page key any more (it lights only while its window is open)');
assert.match(dock, /media: useOpen\(subscribeToMediaWindow, mediaOpen\)/, 'its tile lights while the window is open');
assert.match(read('app/layout.tsx'), /<MediaWindow \/>/, 'the shell draws it, with the other windows');

// 5. Built from MEDIA's parts: never the page's own stream, never the address but its own word.
const win = read('app/components/MediaWindow.tsx');
assert.doesNotMatch(win, /<WebStream|from '\.\/WebStream'/, 'the page\'s stream is not drawn in it: it writes the address and keeps one place');
assert.doesNotMatch(win, /history\.(replaceState|pushState)|media-keep/, 'it writes no address of its own and keeps no MEDIA place');
assert.match(win, /<QueuePlaylists \/>/, 'your playlists: the queue window\'s own tab');
assert.match(win, /useMusicPlayer\(\)/, 'what is playing: the music bar');
assert.match(win, /subscribeToFloating, floatingState/, 'and the floating player');
assert.match(win, /rowAddresses\(item\)/, 'a find\'s picture and link pass MEDIA\'s own allow-list');

console.log('media window: all checks passed');
