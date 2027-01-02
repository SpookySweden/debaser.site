/*
 * NOTES ON VIDEOS: the sums (app/lib/video-notes/book.ts, places.ts) and the pages as drawn. From the root:
 *   npx tsc app/components/video-notes/VideoNotesHost.tsx --rootDir app --outDir Temp/out-video-notes --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-video-notes.cjs
 *
 * - one video has one key, whichever row or outside player it ran in; a copy kept offline has its file's
 * - put on again it comes to the front with the place it had; one with notes is never dropped
 * - it goes on where one was, from the top once seen to its end, and no older start stays in the address
 * - a drawing comes back when the clock has come over its second: by running over it, once, or by a jump onto it
 * - what is drawn is kept in parts of the picture, whatever its size
 * - a note belongs to the second one pressed at, or where the player then came to stand
 * - the search asks for every word, in the name or the notes
 * - the keys and the page never lie over the player where there is room beside it
 * - without the switch nothing is drawn; the pages show what is kept, and say what a player cannot do
 *
 * In a browser: scripts/drive-video-notes.cjs.
 */
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = join(__dirname, 'out-video-notes');
const book = require(join(OUT, 'lib/video-notes/book.js'));
const drawing = require(join(OUT, 'lib/video-notes/drawing.js'));
const places = require(join(OUT, 'lib/video-notes/places.js'));
const VideoNotesHost = require('./out-video-notes/components/video-notes/VideoNotesHost.js').default;
const NotesPage = require('./out-video-notes/components/video-notes/NotesPage.js').default;

let passed = 0;
const same = (actual, expected, what) => {
  assert.deepEqual(actual, expected, what);
  passed += 1;
};

const frame = (src, timeFrom = null) => ({ kind: 'frame', src, timeFrom, frameTitle: '', referrerPolicy: 'no-referrer', sandbox: undefined, allow: '', allowFullScreen: true });
const entry = (id, player, more = {}) => ({ id, play: 1, title: id, shape: 'video', home: '/media', player, ...more });
const key = (src, more) => book.videoKey(entry('row', frame(src), more));

// ---------------------------------------------------------------- which video it is
same(key('https://www.youtube-nocookie.com/embed/abcDEF12345?autoplay=1&start=90'), 'youtube:abcDEF12345', 'YouTube');
same(key('https://player.vimeo.com/video/76979871?h=8272103f6e#t=40s'), 'vimeo:76979871', 'Vimeo');
same([key('https://vidsrc.sh/embed/movie/603?startAt=40'), key('https://vidlink.pro/movie/603'), key('https://www.nontongo.win/embed/movie/603')], ['movie:603', 'movie:603', 'movie:603'], 'a film is the same in each player');
same(key('https://vidlink.pro/tv/1399/2/7'), 'tv:1399:2:7', 'an episode is a video of its own');
same(key('https://a.friend/web/#/details?id=1') === key('https://a.friend/web/#/details?id=2'), false, 'two films of one media server are two');
same(book.videoKey(entry('f', { kind: 'file', src: 'https://files.here/a/b.mp4?token=1' })), 'files.here/a/b.mp4', 'a file without its pass');
same(book.videoKey(entry('f', { kind: 'file', src: 'blob:https://here/1' }, { details: { from: '/a/b.mp4' } })), '/a/b.mp4', 'a kept copy is its file');
same(book.videoKey(entry('f', { kind: 'file', src: 'blob:https://here/1' })), 'row:f', 'a kept copy nobody named is its row');
same([book.worthKeeping(entry('p', { kind: 'picture', src: 'x' })), book.worthKeeping(entry('a', frame('https://x.y/z'), { shape: 'audio' })), book.worthKeeping(null), book.worthKeeping(entry('v', frame('https://x.y/z')))], [false, false, false, true], 'videos only');

// ---------------------------------------------------------------- what was watched
const A = entry('a', frame('https://www.youtube-nocookie.com/embed/aaaaaaaaaaa', 'youtube'));
const B = entry('b', frame('https://www.youtube-nocookie.com/embed/bbbbbbbbbbb', 'youtube'));
let held = book.putOn(book.putOn(book.EMPTY_BOOK, A, 1), B, 2);
held = book.gotTo(held, 'youtube:aaaaaaaaaaa', 754.6, 2700);
held = book.putOn(held, A, 3);
same(held.watched.map((each) => [each.key, each.seconds, each.duration, each.at]), [['youtube:aaaaaaaaaaa', 754.6, 2700, 3], ['youtube:bbbbbbbbbbb', null, null, 2]], 'put on again: in front, once, with its place');
same(held.watched[0].picture, 'https://i.ytimg.com/vi/aaaaaaaaaaa/mqdefault.jpg', 'its picture');
const noted = { ...held, notes: [{ id: 'n', video: 'youtube:bbbbbbbbbbb', seconds: 5, text: 'x', at: 1 }] };
let many = noted;
for (let n = 0; n < book.MOST_WATCHED + 20; n += 1) many = book.putOn(many, entry(`m${n}`, frame(`https://x.y/${n}`)), 10 + n);
same([many.watched.length, many.watched.some((each) => each.key === 'youtube:bbbbbbbbbbb'), many.watched.some((each) => each.key === 'youtube:aaaaaaaaaaa')], [book.MOST_WATCHED + 1, true, false], 'the oldest go, the one with a note stays');

// ---------------------------------------------------------------- going on
same([book.startOf({ seconds: 754.6, duration: 2700 }), book.startOf({ seconds: 2695, duration: 2700 }), book.startOf({ seconds: null, duration: null }), book.startOf({ seconds: 20, duration: null })], [754, 0, 0, 20], 'where it goes on');
const from = (src, timeFrom, seconds) => book.askFrom({ id: 'a', title: 'a', shape: 'video', player: frame(src, timeFrom) }, seconds, 'https://here').player.src;
same(new URL(from('https://www.youtube-nocookie.com/embed/aaaaaaaaaaa?autoplay=1&start=90', 'youtube', 754)).searchParams.get('start'), '754', 'YouTube from the second');
same(new URL(from('https://www.youtube-nocookie.com/embed/aaaaaaaaaaa?autoplay=1&start=90', 'youtube', 0)).searchParams.get('start'), null, 'from the top, the older start is gone');
same(from('https://player.vimeo.com/video/1?autoplay=1#t=40s', 'vimeo', 12), 'https://player.vimeo.com/video/1?autoplay=1#t=12s', 'Vimeo');
same(from('https://vidsrc.sh/embed/movie/603?autoplay=1&startAt=5', 'vidsrc', 300), 'https://vidsrc.sh/embed/movie/603?autoplay=1&startAt=300', 'VidSrc');
same(from('https://a.friend/play?x=1', null, 300), 'https://a.friend/play?x=1', 'a player that takes no second is left alone');

// ---------------------------------------------------------------- notes
same([book.momentOf(95, { seconds: 95.8, paused: true }), book.momentOf(95, { seconds: 96, paused: false }), book.momentOf(95, { seconds: 300, paused: true }), book.momentOf(null, { seconds: 5, paused: true })], [95.8, 95, 95, null], 'the second of a note');
const notes = [
  { id: '1', video: 'youtube:bbbbbbbbbbb', seconds: 90, text: 'The Café scene', at: 1 },
  { id: '2', video: 'youtube:bbbbbbbbbbb', seconds: null, text: 'about it all', at: 2 },
  { id: '3', video: 'youtube:bbbbbbbbbbb', seconds: 12, text: 'first line', at: 3 },
];
const full = { ...held, notes };
same(book.notesOf(full, 'youtube:bbbbbbbbbbb').map((note) => note.id), ['3', '1', '2'], 'in the order they come, the one without a second last');
const find = (words) => book.findIn(full, words).map((each) => [each.watched.key.slice(8, 9), each.found.map((note) => note.id)]);
same([find(''), find('CAFE scene'), find('cafe nothing')], [[['a', []], ['b', []]], [['b', ['1']]], []], 'every word, no matter the accents');
const off = book.takeOff(full, 'youtube:bbbbbbbbbbb');
same([off.watched.map((each) => each.key), off.notes], [['youtube:aaaaaaaaaaa'], []], 'a video taken off the list goes with its notes');
same(book.giveBack(off, { watched: full.watched[1], notes }), full, 'UNDO gives all of it back, in its place');
same(book.giveBack(off, { watched: full.watched[0], notes: [] }), off, 'one that is there again meanwhile is not there twice');
same(book.readBook({ watched: [{ key: 1 }, held.watched[0]], notes: 'x' }), { watched: [held.watched[0]], notes: [] }, 'nonsense is left out');
same(book.readBook(undefined), { watched: [], notes: [] }, 'nothing kept');

// ---------------------------------------------------------------- drawings
const over = (...clock) => clock.map((now, n) => drawing.cameOver(n === 0 ? null : clock[n - 1], now, 96.7)).map(Number).join('');
same([over(95, 96, 97, 98, 99), over(95.2, 96.7, 97.7), over(90, 120, 121), over(120, 96.7, 97.7), over(120, 97.4, 98.4), over(50, 98.5, 99.5), over(97.2, 98.2), over(94, 98, 99)], ['00100', '010', '000', '010', '010', '000', '10', '010'], 'come over: run over, landed on, jumped past');
same(over(95, 97, 95, 97), '0101', 'each time the video runs over it again');
let stroke = { ink: 1, points: [] };
for (const [x, y] of [[0.1, 0.2], [0.1001, 0.2], [0.5, 1.4], [-1, 0.5]]) stroke = drawing.withPoint(stroke, x, y);
same(stroke.points, [0.1, 0.2, 0.5, 1, 0, 0.5], 'points in parts of the picture, a hand that stands still tells nothing');
const lines = [];
const context = { beginPath() {}, moveTo: (x, y) => lines.push([x, y]), lineTo: (x, y) => lines.push([x, y]), quadraticCurveTo() {}, stroke() {} };
drawing.paint(context, 400, 400, { shape: 16 / 9, strokes: [{ ink: 2, points: [0, 0, 1, 1] }] }, ['a', 'b', 'c']);
same([lines, context.strokeStyle], [[[0, 87.5], [400, 312.5]], 'c'], 'painted where the picture lies in its frame');
same([drawing.readDrawing({ shape: 1.5, strokes: [{ ink: 9, points: [0, 0] }] }), drawing.readDrawing('x'), drawing.readDrawing({ shape: 1.5, strokes: [stroke] })], [undefined, undefined, { shape: 1.5, strokes: [stroke] }], 'nonsense is left out');
const drawn = (id, text, what) => ({ id, video: 'v', seconds: 1, at: 1, text, drawing: what });
same(book.readBook({ notes: [drawn('1', '', { shape: 1.5, strokes: [stroke] }), drawn('2', '', 'x'), drawn('3', 'words', 'x')] }).notes.map((each) => [each.id, each.drawing !== undefined]), [['1', true], ['3', false]], 'a note whose drawing is broken keeps its words');

// ---------------------------------------------------------------- where it stands
const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const rect = ({ x, y }, { w, h }) => ({ left: x, top: y, right: x + w, bottom: y + h });
const KEYS = { w: 260, h: 48 };
for (const [name, player, screen, floor, inPage] of [
  ['a float in the corner', { left: 918, top: 340, right: 1358, bottom: 662 }, { w: 1366, h: 768 }, 98, false],
  ['a float at the top', { left: 0, top: 0, right: 440, bottom: 322 }, { w: 1366, h: 768 }, 98, false],
  ['a row of the page', { left: 200, top: 150, right: 900, bottom: 544 }, { w: 1366, h: 768 }, 98, true],
  ['a row whose foot is below the screen', { left: 200, top: 300, right: 1100, bottom: 806 }, { w: 1366, h: 768 }, 98, true],
  ['the phone', { left: 0, top: 96, right: 390, bottom: 315 }, { w: 390, h: 844 }, 64, true],
  ['the phone with its keyboard', { left: 0, top: 96, right: 390, bottom: 315 }, { w: 390, h: 560 }, 0, true],
  ["the phone's tile at the foot", { left: 0, top: 640, right: 390, bottom: 740 }, { w: 390, h: 844 }, 204, false],
]) {
  const at = places.placeKeys(player, KEYS, screen, floor, inPage);
  const keys = rect(at, KEYS);
  const page = places.placePage({ left: Math.min(player.left, keys.left), top: Math.min(player.top, keys.top), right: Math.max(player.right, keys.right), bottom: Math.max(player.bottom, keys.bottom) }, screen, floor);
  const sheet = rect(page, page);
  const inside = (each) => each.left >= 0 && each.top >= 0 && each.right <= screen.w && each.bottom <= screen.h - floor;
  if (name !== 'a row whose foot is below the screen') same([meets(keys, player), meets(sheet, player), meets(sheet, keys)], [false, false, false], `${name}: nothing lies over the player`);
  same([inside(keys), inside(sheet)], [true, true], `${name}: whole on the screen`);
}

// ---------------------------------------------------------------- the pages as drawn
same(renderToStaticMarkup(createElement(VideoNotesHost)), '', 'nothing is drawn by itself');
const nothing = () => undefined;
const on = (what, orders) => ({ mark: 'm', entry: what, key: 'youtube:bbbbbbbbbbb', inRoom: false, orders, tells: what.player.timeFrom !== null, clock: () => null, listen: () => nothing, order: nothing });
const drawnPage = (more) =>
  renderToStaticMarkup(createElement(NotesPage, { ref: null, view: 'video', onView: nothing, onShut: nothing, on: on(B, true), book: full, keeps: true, draft: null, onDraft: nothing, taken: null, onTaken: nothing, onShow: nothing, onPutAway: null, ...more }))
    .replace(/<!-- -->/g, '')
    .replace(/<[^>]+>/g, '|');
const has = (text, ...words) => words.map((word) => text.includes(word));
same(has(drawnPage({}), '[ ▶ 00:12 ]', '[ ▶ 01:30 ]', 'about it all', 'THIS PLAYER'), [true, true, true, false], 'the notes with their times; nothing said of a player that can do all');
same(has(drawnPage({ on: on(entry('c', frame('https://vidsrc.sh/embed/movie/603', 'vidsrc')), false) }), 'CANNOT BE PAUSED', 'DOES NOT SAY'), [true, false], 'a player that cannot be paused');
same(has(drawnPage({ on: on(entry('c', frame('https://a.friend/1')), false) }), 'CANNOT BE PAUSED', 'DOES NOT SAY'), [false, true], 'a player that says nothing');
same(has(drawnPage({ view: 'watched' }), 'AT 12:34 OF 45:00', 'HOW FAR IS NOT KNOWN', '3 NOTES', 'KEEPS NOTHING'), [true, true, true, false], 'what one watched');
same(has(drawnPage({ keeps: false }), 'KEEPS NOTHING'), [true], 'a browser that keeps nothing says so');
same(places.placeKeys({ left: 0, top: 10, right: 1000, bottom: 430 }, KEYS, { w: 1000, h: 660 }, 180, false), { x: 0, y: 432 }, 'hardly room under a window: the keys give up their gap, and lie over nothing of it');
const room = places.placePage({ left: 287, top: 41, right: 952, bottom: 476 }, { w: 1366, h: 768 }, 98, 41);
same([room.x >= 952, room.y, room.w >= 320], [true, 41, true], 'beside the picture of a room, under its window\'s keys');
console.log(`video notes: ${passed} checks passed`);
