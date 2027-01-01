/**
 * Snapping, resizable docked windows (SPEC-windows.md), held where they can fail.
 *
 *   npx tsc app/lib/ui/window-layout.ts --outDir Temp/window-layout-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   npx tsc app/components/WindowLayoutHost.tsx app/components/DockWindow.tsx app/components/PopoutWindow.tsx --outDir Temp/window-layout-host-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * Drives the real store the windows read, with pointer positions, the way `DockWindow` does:
 *   1. snapping two windows makes a group, and dragging one moves both;
 *   2. a shake while dragging detaches one (and the key detach does too);
 *   3. resizing a shared edge pushes the neighbour, keeping the group flush;
 *   4. layouts are saved per screen-shape bucket, and a bucket switch swaps layouts;
 *   5. a title bar cannot be dragged off-screen or under the top bar; maximise and back rejoins;
 *   6. phone width is untouched - DockWindow keeps the bottom-sheet classes and never asks the store.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const L = require('./window-layout-out/window-layout.js');

const SPEC = { min: { w: 300, h: 200 }, size: { w: 400, h: 500 }, dock: 'top' };
let saves = [];

function fresh(viewport = { w: 1440, h: 900 }) {
  L.resetLayoutStore();
  L.setViewport(viewport, 0);
  saves = [];
  L.setLayoutSaver((layouts) => saves.push(JSON.parse(JSON.stringify(layouts))));
  L.adoptLayouts(null);
  for (const id of ['a', 'b', 'c']) L.registerWindow(id, SPEC);
}

const rect = (id) => L.liveWindow(id).rect;
function place(id, x, y) {
  // Drag the window from wherever it is to (x, y), by its top-left corner.
  const r = rect(id);
  L.beginMove(id, r.x + 10, r.y + 5);
  L.moveTo(x + 10, y + 5);
  L.endMove();
}

/* 1. Snap, group, drag together. */
fresh();
L.windowOpened('a');
L.windowOpened('b');
place('a', 100, 100);
place('b', 700, 100);
assert.equal(L.liveWindow('a').grouped, false, 'apart, nobody is grouped');

// Drop b 6px short of a's right edge (a spans 100..500): it must snap flush to 500.
place('b', 506, 104);
assert.equal(rect('b').x, 500, 'b snapped flush against a`s right edge');
assert.equal(rect('b').y, 100, 'and its top lined up with a`s');
assert.ok(L.liveWindow('a').grouped && L.liveWindow('b').grouped, 'flush windows form a group');
assert.equal(L.liveWindow('a').group, L.liveWindow('b').group, 'one group id on both');

// Dragging a moves b with it.
L.beginMove('a', 110, 105);
L.moveTo(110, 205, 0);
L.endMove();
assert.equal(rect('a').y, 200, 'a moved down');
assert.equal(rect('b').y, 200, 'and b came with it');
assert.equal(rect('b').x, 500, 'still flush');

// Clicking one brings the whole group to the front.
L.windowOpened('c');
place('c', 1000, 600);
assert.ok(L.liveWindow('c').z > L.liveWindow('a').z, 'c, just opened, is in front');
L.bringToFront('b');
assert.ok(L.liveWindow('a').z > L.liveWindow('c').z && L.liveWindow('b').z > L.liveWindow('c').z, 'raising b raises a too');

/* 2. Shake detaches. A straight fast drag does not. */
L.beginMove('b', 600, 205);
for (let i = 0, t = 0; i < 40; i++, t += 8) L.moveTo(600 + i * 15, 300, t);
L.endMove();
assert.ok(L.liveWindow('b').grouped, 'a long straight drag never counts as a shake');

// A slow side-to-side adjustment - one turn every quarter of a second - is not a shake either.
L.beginMove('b', 600, 300);
for (let i = 0, slow = 5000; i < 8; i++) L.moveTo(i % 2 === 0 ? 630 : 600, 300, (slow += 250));
L.endMove();
assert.ok(L.liveWindow('b').grouped, 'a slow wiggle stays grouped');

L.beginMove('b', 600, 300);
let t = 1000;
const xs = [600, 630, 600, 630, 600, 630, 600, 640, 700];
for (const x of xs) L.moveTo(x, 300, (t += 40));
// ...and carried well clear before the drop, so it does not snap straight back.
L.moveTo(640, 820, (t += 40));
L.endMove();
assert.equal(L.liveWindow('b').group, null, 'shaking side to side breaks b off');
assert.ok(L.liveWindow('b').flash > 0, 'with the cue');
assert.equal(L.liveWindow('a').grouped, false, 'and a, alone now, is not grouped');
assert.equal(L.areFlush(rect('a'), rect('b')), false, 'b ended away from a');

// The key does the same.
place('b', rect('a').x + rect('a').w + 4, rect('a').y);
assert.ok(L.liveWindow('b').grouped, 'regrouped');
L.detachWindow('b');
assert.equal(L.liveWindow('b').group, null, 'the ⇲ key detaches without a shake');

// A click on the title bar after ⇲ must not put it straight back (review finding 2).
L.beginMove('b', rect('b').x + 10, rect('b').y + 5);
L.endMove();
assert.equal(L.liveWindow('b').group, null, 'a click with no move does not regroup a detached window');

/* 3. Resizing pushes the neighbour. */
place('b', rect('a').x + rect('a').w + 3, rect('a').y);
const before = { a: rect('a'), b: rect('b') };
assert.equal(before.a.x + before.a.w, before.b.x, 'flush before the resize');
const edgeX = before.a.x + before.a.w;
L.beginResize('a', { right: true }, edgeX, before.a.y + 50);
L.resizeTo(edgeX + 60, before.a.y + 50);
L.endResize();
assert.equal(rect('a').w, before.a.w + 60, 'a widened by the drag');
assert.equal(rect('b').x, rect('a').x + rect('a').w, 'b`s left edge moved with it: still flush, no overlap');
assert.equal(rect('b').x + rect('b').w, before.b.x + before.b.w, 'b shrank rather than sliding off');

// It stops at b's minimum.
L.beginResize('a', { right: true }, rect('a').x + rect('a').w, before.a.y + 50);
L.resizeTo(rect('a').x + rect('a').w + 1000, before.a.y + 50);
L.endResize();
assert.equal(rect('b').w, SPEC.min.w, 'b is held at its minimum width');
assert.equal(rect('b').x, rect('a').x + rect('a').w, 'and the pair is still flush');

// Shrinking a pulls b's edge back: no gap opens.
L.beginResize('a', { right: true }, rect('a').x + rect('a').w, before.a.y + 50);
L.resizeTo(rect('a').x + rect('a').w - 40, before.a.y + 50);
L.endResize();
assert.equal(rect('b').x, rect('a').x + rect('a').w, 'shrinking leaves no gap');

// A lone window cannot go below its own minimum.
L.beginResize('c', { left: true, top: true }, rect('c').x, rect('c').y);
L.resizeTo(rect('c').x + 5000, rect('c').y + 5000);
L.endResize();
assert.equal(rect('c').w, SPEC.min.w, 'min width');
assert.equal(rect('c').h, SPEC.min.h, 'min height');

/* 5. Off-screen and the top bar. */
L.setViewport({ w: 1440, h: 900 }, 40);
L.beginMove('c', rect('c').x + 5, rect('c').y + 5);
L.moveTo(-5000, -5000);
L.endMove();
assert.equal(rect('c').x, 0, 'cannot leave the left edge');
assert.equal(rect('c').y, 40, 'cannot go under the top bar');

// Maximise, then back into the group.
const grouped = { a: rect('a'), b: rect('b') };
L.toggleMaximise('b');
assert.deepEqual(rect('b'), { x: 0, y: 40, w: 1440, h: 860 }, 'maximised fills the area below the top bar');
assert.equal(L.liveWindow('a').grouped, false, 'out of its group while maximised');
// A wobble between the two clicks of a double-click must not wipe the way back (review finding 1).
L.beginMove('b', 300, 50);
L.moveTo(310, 60);
L.moveTo(300, 52);
L.endMove();
L.toggleMaximise('b');
assert.deepEqual(rect('b'), grouped.b, 'and back where it was');
assert.ok(L.liveWindow('b').grouped && L.liveWindow('a').grouped, 'back in its group');

/* Closing one leaves the rest; reopening rejoins only if still flush. */
L.windowClosed('b');
assert.equal(L.liveWindow('a').grouped, false, 'a alone while b is shut');
L.windowOpened('b');
assert.ok(L.liveWindow('b').grouped, 'b reopens in its spot and rejoins a');
L.windowClosed('b');
place('a', 900, 100);
L.windowOpened('b');
assert.equal(L.liveWindow('b').group, null, 'a moved away, so b does not rejoin');

/* 7. A window kept above the bar along the foot (the stream room; SPEC-rooms-your-room.md, part 2). It is drawn no lower
 *    than the bar whatever its box says. It used to be dragged by that box: pulled up, it only grew until its saved
 *    height fitted, so it felt glued to the bar. Picked up now, it is the box it is drawn in: it moves as one piece,
 *    stays where it is put, and its foot stops at the bar. */
{
  fresh({ w: 1440, h: 900 });
  const ROOM = { min: { w: 560, h: 420 }, size: { w: 2560, h: 1440 }, dock: 'top', fill: true, aboveBar: true };
  L.registerWindow('room', ROOM);
  L.windowOpened('room');
  // The bar reaches 76px up the screen, and the window is drawn a quarter-rem clear of it.
  const FLOOR = 900 - 76 - 4;
  const filled = rect('room');
  assert.ok(filled.y + filled.h > FLOOR, 'filling the screen, its box reaches under the bar: it is only drawn above it');

  // A press on its title line with no move changes nothing.
  L.beginMove('room', filled.x + 10, filled.y + 5, FLOOR);
  L.endMove();
  assert.deepEqual(rect('room'), filled, 'a click leaves its box as it was');

  // Its foot is pulled up by the grip where the foot is drawn: the first pixel of the pull already shows.
  L.beginResize('room', { bottom: true }, 700, FLOOR, FLOOR);
  L.resizeTo(700, FLOOR - 200);
  L.endResize();
  assert.equal(rect('room').y + rect('room').h, FLOOR - 200, 'resized from where its foot is drawn, not from under the bar');
  const short = rect('room');

  // Down: one piece, the same height.
  L.beginMove('room', short.x + 10, short.y + 5, FLOOR);
  L.moveTo(short.x + 10, short.y + 5 + 60);
  L.endMove();
  assert.deepEqual(rect('room'), { ...short, y: short.y + 60 }, 'it moves down as one piece');

  // Further than the bar allows: its foot stops there, and it is not squashed.
  L.beginMove('room', rect('room').x + 10, rect('room').y + 5, FLOOR);
  L.moveTo(rect('room').x + 10, 5000);
  L.endMove();
  assert.equal(rect('room').y + rect('room').h, FLOOR, 'it cannot go under the bar');
  assert.equal(rect('room').h, short.h, 'and keeps its height there');

  // Up off the bar: the whole window lifts, and stays where it is put.
  const onBar = rect('room');
  L.beginMove('room', onBar.x + 10, onBar.y + 5, FLOOR);
  L.moveTo(onBar.x + 10, onBar.y + 5 - 150);
  L.endMove();
  assert.deepEqual(rect('room'), { ...onBar, y: onBar.y - 150 }, 'dragged up, it lifts off the bar as one piece');

  // Updated on purpose 2026-11-16 (Luke's ROOMFIX list, item 5: "dragging the room window against the panel at the bottom
  // must not shrink it"). A foot under the bar used to be cut off there, so the window was drawn, and then picked up,
  // shorter. Now it is lifted to the bar whole: the window moves up and keeps its height. The bar growing under a window
  // resting on it (a stream's strip arriving on the music bar) is the everyday case.
  L.beginMove('room', rect('room').x + 10, rect('room').y + 5, FLOOR);
  L.moveTo(rect('room').x + 10, 5000);
  L.endMove();
  const resting = rect('room');
  assert.equal(resting.y + resting.h, FLOOR, 'resting on the bar');
  const GROWN = FLOOR - 40;
  L.beginMove('room', resting.x + 10, resting.y + 5, GROWN);
  L.moveTo(resting.x + 10, resting.y + 5 - 10);
  L.endMove();
  assert.equal(rect('room').h, resting.h, 'the bar grew under it: picked up, it has kept its height');
  assert.equal(rect('room').y, resting.y - 40 - 10, 'it was lifted by what the bar grew, then moved by the drag');
  L.beginMove('room', rect('room').x + 10, rect('room').y + 5, GROWN);
  L.moveTo(rect('room').x + 10, 5000);
  L.endMove();
  assert.equal(rect('room').y + rect('room').h, GROWN, 'dragged down against the grown bar, its foot stops there');
  assert.equal(rect('room').h, resting.h, 'and it is still not squashed');

  // A box taller than all the room above the bar (saved that way): drawn, and picked up, from the top down to the bar.
  L.beginResize('room', { top: true }, 700, rect('room').y);
  L.resizeTo(700, -500);
  L.endResize();
  L.beginResize('room', { bottom: true }, 700, rect('room').y + rect('room').h);
  L.resizeTo(700, 5000);
  L.endResize();
  const tall = rect('room');
  assert.ok(tall.h > FLOOR, 'a box taller than the room above the bar');
  L.beginMove('room', tall.x + 10, tall.y + 5, FLOOR);
  L.moveTo(tall.x + 10, tall.y + 5 + 30);
  L.endMove();
  assert.equal(rect('room').y, 0, 'picked up, its top is at the top: it was lifted as far as it goes');
  assert.equal(rect('room').h, FLOOR, 'only then shortened, to the room there is');
  assert.equal(rect('room').y + rect('room').h, FLOOR, 'its foot on the bar, where it was drawn');

  // The same floor means nothing to a window that is not kept above the bar.
  L.windowOpened('a');
  place('a', 100, 100);
  const plain = rect('a');
  L.beginMove('a', plain.x + 10, plain.y + 5, FLOOR);
  L.moveTo(plain.x + 10, 5000);
  L.endMove();
  assert.equal(rect('a').y, 900 - L.TITLE_BAR, 'an ordinary window still goes down to its title line');
  assert.equal(rect('a').h, plain.h);

  // The sums by themselves.
  // Updated on purpose 2026-11-16 (item 5): lifted whole before anything is cut off.
  assert.deepEqual(L.rectAboveBar({ x: 0, y: 300, w: 800, h: 600 }, 820, ROOM.min), { x: 0, y: 220, w: 800, h: 600 }, 'a foot under the bar is lifted to it, the height kept');
  assert.deepEqual(L.rectAboveBar({ x: 0, y: 100, w: 800, h: 900 }, 820, ROOM.min), { x: 0, y: 0, w: 800, h: 820 }, 'taller than the room: from the top down to the bar');
  assert.deepEqual(L.rectAboveBar({ x: 0, y: 100, w: 800, h: 900 }, 820, ROOM.min, 60), { x: 0, y: 60, w: 800, h: 760 }, 'never above the top it is given');
  assert.deepEqual(L.rectAboveBar({ x: 0, y: 100, w: 800, h: 500 }, 820, ROOM.min), { x: 0, y: 100, w: 800, h: 500 }, 'one that fits is left alone');
  assert.equal(L.rectAboveBar({ x: 0, y: 0, w: 800, h: 600 }, 400, ROOM.min).h, 420, 'never under its own least height');
  assert.match(fs.readFileSync('app/components/DockWindow.tsx', 'utf8'), /top: aboveBottomBar \? `max\(\$\{highest\}px, min\(\$\{live\.rect\.y \+ drop\}px, \$\{foot\} - \$\{live\.rect\.h - drop\}px\)\)\)`/, 'the window is drawn by the same sum: moved up to the bar before it is shortened');
  assert.deepEqual(L.clampOffset([{ x: 0, y: 100, w: 800, h: 500 }], 0, 999, { w: 1440, h: 900 }, 0, [820]), { dx: 0, dy: 220 }, 'the foot stops at the floor');
  assert.match(fs.readFileSync('app/components/DockWindow.tsx', 'utf8'), /aboveBar: aboveBottomBar/, 'the window frame tells the store which windows these are');
}

/* 8. The fill key always gives the old size and spot back (Luke, 2026-12-25: "pressing the fullscreen button on it again
 *    once fulslcreened should return it to the same size too"). */
{
  const BIG = { w: 1900, h: 1000 };
  const mine = { x: 900, y: 150, w: 400, h: 500 };
  const filledBox = (size) => ({ x: 0, y: 0, w: size.w, h: size.h });
  const set = () => {
    fresh(BIG);
    L.windowOpened('a');
    place('a', mine.x, mine.y);
    L.toggleMaximise('a');
    assert.deepEqual(rect('a'), filledBox(BIG), 'filled');
  };

  // An edge of a filled window lies along the screen's edge: a slip there used to throw the old size away.
  set();
  for (const edges of [{ left: true }, { right: true }, { top: true }, { bottom: true }, { left: true, top: true }]) {
    L.beginResize('a', edges, 3, 3);
    L.resizeTo(9, 9);
    L.endResize();
  }
  assert.deepEqual(rect('a'), filledBox(BIG), 'a filled window is not sized by any edge');
  L.toggleMaximise('a');
  assert.deepEqual(rect('a'), mine, 'and its old size is still there');

  // The title line: a tremble leaves it, a pull brings the old size under the pointer.
  set();
  L.beginMove('a', 1140, 10);
  L.moveTo(1150, 20);
  L.endMove();
  assert.deepEqual(rect('a'), filledBox(BIG), 'a tremble leaves it filled');
  L.beginMove('a', 1140, 10);
  L.moveTo(1140, 210);
  L.endMove();
  assert.equal(L.liveWindow('a').restore, null, 'pulled, it gives up the fill');
  assert.deepEqual(rect('a'), { x: 1140 - 240, y: 200, w: mine.w, h: mine.h }, 'at its old size, the pointer as far along its title line (0.6) as before');

  // Brought back on a smaller screen it is wholly on it; smaller and back again it is exactly where it was.
  set();
  L.setViewport({ w: 1100, h: 620 }, 0);
  assert.deepEqual(rect('a'), filledBox({ w: 1100, h: 620 }), 'it fills the smaller screen');
  L.toggleMaximise('a');
  assert.deepEqual(rect('a'), { x: 700, y: 120, w: 400, h: 500 }, 'brought back wholly on the smaller screen, no smaller than it was');
  set();
  L.setViewport({ w: 1100, h: 620 }, 0);
  L.setViewport(BIG, 0);
  L.toggleMaximise('a');
  assert.deepEqual(rect('a'), mine, 'smaller and back: exactly the old spot');

  // A window dragged to hang off the foot of the screen goes back to hanging there.
  fresh(BIG);
  L.windowOpened('a');
  place('a', 100, 900);
  const hanging = rect('a');
  L.toggleMaximise('a');
  L.toggleMaximise('a');
  assert.deepEqual(rect('a'), hanging, 'what a hand could do is given back as it was');

  // Another shape of screen: still filled there, and filled with its old way back on the first shape.
  set();
  L.setViewport({ w: 1000, h: 900 }, 0);
  assert.equal(L.windowLayoutState().bucket, 'tall');
  assert.deepEqual(rect('a'), filledBox({ w: 1000, h: 900 }), 'still filled on the other shape');
  L.setViewport(BIG, 0);
  L.toggleMaximise('a');
  assert.deepEqual(rect('a'), mine, 'and back on the first shape the old size waits');
  set();
  L.setViewport({ w: 1000, h: 900 }, 0);
  L.toggleMaximise('a');
  assert.deepEqual(rect('a'), { x: 600, y: 150, w: 400, h: 500 }, 'brought back on a shape that never had it: the old size, on screen');

  // The sums by themselves.
  assert.deepEqual(L.boxToReturnTo(mine, { w: 320, h: 400 }, 40, BIG), { x: 0, y: 40, w: 320, h: 360 }, 'a screen too small for it: only then narrowed and shortened');
}

/* 4. Per-bucket saving. */
async function buckets() {
  fresh({ w: 1440, h: 900 });
  L.windowOpened('a');
  place('a', 222, 111);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  assert.ok(saves.length >= 1, 'a finished drag is saved');
  assert.equal(saves.length <= 2, true, 'and saving is throttled, not per pixel');
  const standard = saves.at(-1).standard;
  assert.deepEqual(standard.windows.a.rect.x, 222, 'saved under the standard bucket');
  assert.equal(standard.windows.a.open, true, 'with the window marked open');
  assert.equal(saves.at(-1).wide, undefined, 'nothing written for a shape never used');

  // A 21:9 screen is a different bucket: the layout swaps to the default corner there.
  L.setViewport({ w: 2560, h: 1080 }, 0);
  assert.equal(L.windowLayoutState().bucket, 'wide');
  assert.notEqual(rect('a').x, 222, 'the wide bucket has its own layout');
  place('a', 1500, 300);
  L.flushLayoutSave();
  L.setViewport({ w: 1440, h: 900 }, 0);
  assert.equal(rect('a').x, 222, 'back on 16:10 the standard layout returns');
  L.flushLayoutSave();
  const all = L.savedLayoutsForTest();
  assert.equal(all.wide.windows.a.rect.x, 1500, 'the wide layout was kept');

  // Loading a saved layout reopens what it had open.
  L.resetLayoutStore();
  L.setViewport({ w: 1440, h: 900 }, 0);
  const reopen = L.adoptLayouts(all);
  assert.deepEqual(reopen, ['a'], 'the host is told to reopen a');

  // A saved group comes back as a group, though its windows reopen one at a time.
  fresh({ w: 1440, h: 900 });
  L.windowOpened('a');
  L.windowOpened('b');
  place('a', 100, 100);
  place('b', 503, 100);
  assert.ok(L.liveWindow('b').grouped, 'grouped before saving');
  const grouped2 = L.savedLayoutsForTest();
  L.resetLayoutStore();
  L.setViewport({ w: 1440, h: 900 }, 0);
  for (const id of ['a', 'b']) L.registerWindow(id, SPEC);
  assert.deepEqual(L.adoptLayouts(grouped2).sort(), ['a', 'b'], 'both to reopen');
  L.windowOpened('a');
  L.windowOpened('b');
  assert.ok(L.liveWindow('a').grouped && L.liveWindow('b').grouped, 'and they reopen as a group');

  // A saved window nothing can reopen is not marked open; one that never draws is closed (finding 6).
  L.resetLayoutStore();
  L.setViewport({ w: 1440, h: 900 }, 0);
  for (const id of ['a', 'b']) L.registerWindow(id, SPEC);
  assert.deepEqual(L.adoptLayouts(grouped2, (id) => id === 'a'), ['a'], 'only openable windows reopen');
  assert.equal(L.liveWindow('b').open, false, 'and the other is not counted as open');
  L.closeUndrawnWindows();
  assert.equal(L.liveWindow('a').open, false, 'a window that never drew is closed again');

  // Nothing moves before the layout has arrived (finding 5).
  L.resetLayoutStore();
  L.setViewport({ w: 1440, h: 900 }, 0);
  L.registerWindow('a', SPEC);
  L.windowOpened('a');
  const early = rect('a');
  L.beginMove('a', early.x + 10, early.y + 5);
  L.moveTo(early.x + 200, early.y + 200);
  L.endMove();
  assert.deepEqual(rect('a'), early, 'a drag before the saved layout arrives does nothing');

  // A smaller screen of the same shape nudges windows on.
  L.resetLayoutStore();
  L.setViewport({ w: 1440, h: 900 }, 0);
  L.adoptLayouts(all);
  L.registerWindow('a', SPEC);
  L.windowOpened('a');
  place('a', 1000, 300);
  L.setViewport({ w: 1200, h: 750 }, 0);
  assert.ok(rect('a').x + rect('a').w <= 1200, 'nudged back on screen');

  // Reset puts it back in its corner and forgets this bucket.
  L.resetLayout();
  assert.deepEqual(rect('a'), L.defaultRect(SPEC, { w: 1200, h: 750 }, 0), 'reset = the default corner');
  assert.equal(L.savedLayoutsForTest().wide.windows.a.rect.x, 1500, 'other shapes keep theirs');

  // Narrowed to phone width: the sheets close as windows, and none of it is saved (finding 3).
  fresh({ w: 1440, h: 900 });
  L.windowOpened('a');
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const savesBefore = saves.length;
  globalThis.window = { innerWidth: 500 };
  L.windowClosed('a');
  await new Promise((resolve) => setTimeout(resolve, 1200));
  L.flushLayoutSave();
  delete globalThis.window;
  assert.equal(saves.length, savesBefore, 'nothing is saved while the screen is phone-width');

  assert.equal(L.bucketFor(1024, 768), 'tall');
  assert.equal(L.bucketFor(1440, 900), 'standard');
  assert.equal(L.bucketFor(1920, 1080), 'standard');
  assert.equal(L.bucketFor(2560, 1080), 'wide');
}

/* 6. Phones untouched. */
const dock = fs.readFileSync('app/components/DockWindow.tsx', 'utf8');
// (2026-10-23, docs/theming.md) z-[90] became z-dock: the same layer, named in app/theme/tokens.css.
assert.match(dock, /fixed inset-x-1 bottom-20 z-dock max-h-\[62vh\]/, 'the phone bottom sheet classes are the same');
assert.match(dock, /if \(!desktop\) return;\s*registerWindow/, 'a phone never registers with the layout store');
assert.match(dock, /const managed = desktop && /, 'and is never placed by it');
const host = fs.readFileSync('app/components/WindowLayoutHost.tsx', 'utf8');
assert.match(host, /if \(!window\.matchMedia\(DESKTOP\)\.matches\) return;/, 'no saved layout is read on a phone');
assert.match(fs.readFileSync('app/layout.tsx', 'utf8'), /<WindowLayoutHost \/>/, 'the shell draws the host');
// Written in place (`minSize={{ w: 320, h: 260 }}`) or through the window's own size const (`minSize={MUSIC_WINDOW.min}`, its
// `min: { w: 380, h: 260 }` in the same file: R1204-04, shared with useBesidePanel). Either way two numbers over 0.
const declaredMin = (text) => {
  const inPlace = /minSize=\{\{\s*w:\s*(\d+),\s*h:\s*(\d+)\s*\}\}/.exec(text);
  if (inPlace !== null) return [Number(inPlace[1]), Number(inPlace[2])];
  const named = /minSize=\{([A-Z][A-Z0-9_]*)\.min\}/.exec(text);
  if (named === null) return null;
  const held = new RegExp(`const ${named[1]} = \\{[^;]*?\\bmin:\\s*\\{\\s*w:\\s*(\\d+),\\s*h:\\s*(\\d+)\\s*\\}`).exec(text);
  return held === null ? null : [Number(held[1]), Number(held[2])];
};
for (const file of ['MusicWindow', 'ArcadeWindow', 'QueueWindow', 'PreferencesWindow']) {
  const min = declaredMin(fs.readFileSync(`app/components/${file}.tsx`, 'utf8'));
  assert.ok(min !== null && min[0] > 0 && min[1] > 0, `${file} declares a minimum size`);
}
// Rendered, not grepped: away from a desktop (the server, and a phone) the frame is the bottom sheet,
// with no inline box, no resize grips and the detach key hidden.
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const DockWindow = require('./window-layout-host-out/components/DockWindow.js').default;
const WindowLayoutHost = require('./window-layout-host-out/components/WindowLayoutHost.js').default;
const sheet = renderToStaticMarkup(
  React.createElement(DockWindow, { id: 'x', title: 'T', onClose() {}, defaultSize: { w: 400, h: 400 }, minSize: { w: 300, h: 200 } }, 'body'),
);
assert.match(sheet, /class="fixed inset-x-1 bottom-20 z-dock max-h-\[62vh\]/, 'a phone gets the bottom sheet');
assert.match(sheet, /style="transform:translate\(0px, 0px\)"/, 'with no box from the layout store - only the sheet`s own drag offset');
assert.doesNotMatch(sheet, /resize/, 'and no resize grips');
// (2026-10-23, SPEC-efficiency.md) The detach key is drawn only while the window is grouped (it was
// always drawn and disabled when ungrouped); an ungrouped sheet has none. Where it is drawn, it is
// still `hidden ... sm:inline-block` - held in the source, since a server render is never grouped.
assert.doesNotMatch(sheet, /aria-label="Detach T from its group"/, 'an ungrouped window draws no detach key');
assert.match(
  fs.readFileSync('app/components/DockWindow.tsx', 'utf8'),
  // Updated on purpose 2026-12-04 (THE DOCK step 2, SPEC-dock.md): the ⇲ is the detach key's pixel mark now.
  /\{grouped \? \([\s\S]*?mark="detach"[\s\S]*?className="max-sm:hidden"/,
  'and a grouped one draws it from sm up only',
);
assert.equal(typeof WindowLayoutHost, 'function', 'the host is a component');

const layoutSrc = fs.readFileSync('app/lib/ui/window-layout.ts', 'utf8');
assert.doesNotMatch(layoutSrc, /createContext|useContext/, 'the layout is a module store, not a context over the board');

/* 7. Pop-up windows remember their size and place (R1202-12 THE DOCK step 3; Luke, 2026-12-02: "windows remember how they are
 *    resized by the user"). `PopoutWindow` keeps them in this store, per screen shape, saved with the docked windows. */
async function popouts() {
  const wait = () => new Promise((resolve) => setTimeout(resolve, 1200));
  fresh({ w: 1440, h: 900 });
  assert.equal(L.popoutMemory('COMMENTS'), undefined, 'a pop-up nobody moved remembers nothing');
  L.rememberPopout('COMMENTS', { x: 40, y: -20, w: 700, h: 420 });
  assert.deepEqual(L.popoutMemory('COMMENTS'), { x: 40, y: -20, w: 700, h: 420 }, 'moved and resized: remembered as left');
  await wait();
  assert.deepEqual(saves.at(-1).standard.popouts, { COMMENTS: { x: 40, y: -20, w: 700, h: 420 } }, 'saved with the windows, under its screen shape');

  L.setViewport({ w: 2560, h: 1080 }, 0);
  assert.equal(L.popoutMemory('COMMENTS'), undefined, 'a wide screen keeps its own pop-up sizes');
  L.rememberPopout('COMMENTS', { x: 0, y: 0, w: 900, h: null });
  L.setViewport({ w: 1440, h: 900 }, 0);
  assert.equal(L.popoutMemory('COMMENTS').w, 700, 'back on 16:10 its 16:10 size returns');
  L.flushLayoutSave();
  const all = L.savedLayoutsForTest();
  assert.deepEqual(all.wide.popouts.COMMENTS, { x: 0, y: 0, w: 900, h: null }, 'and the wide one was kept');

  // The account's row and a guest's browser both come back through the reader.
  const stored = JSON.parse(JSON.stringify({ standard: { ...all.standard, popouts: { ...all.standard.popouts, BAD: { x: 'no' }, ZERO: { x: 1, y: 2, w: 0, h: -5 } } } }));
  const read = L.readSavedLayouts(stored);
  assert.deepEqual(read.standard.popouts.COMMENTS, { x: 40, y: -20, w: 700, h: 420 }, 'read back as saved');
  assert.equal(read.standard.popouts.BAD, undefined, 'a broken entry is dropped');
  assert.deepEqual(read.standard.popouts.ZERO, { x: 1, y: 2, w: null, h: null }, 'a size of nothing reads as the size it comes in');
  assert.equal(L.readSavedLayouts({ standard: { windows: {}, order: [] } }).standard.popouts, undefined, 'none remembered: no field at all');
  assert.ok(JSON.stringify(read).length < 65536, 'well inside the account row`s 64 KB (window_layouts_small)');

  L.resetLayoutStore();
  L.setViewport({ w: 1440, h: 900 }, 0);
  assert.equal(L.popoutMemory('COMMENTS'), undefined, 'forgotten when somebody else signs in');
  L.adoptLayouts({ ...read, wide: all.wide });
  assert.equal(L.popoutMemory('COMMENTS').w, 700, 'and back when the saved layouts arrive');

  // A title with a name or a count in it makes a new entry each time: the row keeps the latest only.
  L.setLayoutSaver(() => {});
  for (let i = 0; i < 50; i += 1) L.rememberPopout(`P${i}`, { x: i, y: 0, w: null, h: null });
  let kept = Object.keys(L.savedLayoutsForTest().standard.popouts);
  assert.equal(kept.length, L.POPOUT_MEMORY_MAX, `at most ${L.POPOUT_MEMORY_MAX} per screen shape`);
  assert.ok(kept.includes('P49') && !kept.includes('P0') && !kept.includes('COMMENTS'), 'the latest kept, the oldest dropped');
  L.rememberPopout('P10', { x: 1, y: 1, w: 500, h: null });
  kept = Object.keys(L.savedLayoutsForTest().standard.popouts);
  assert.equal(kept.at(-1), 'P10', 'used again, it is the latest');
  assert.equal(kept.length, L.POPOUT_MEMORY_MAX, 'and the count holds');
  const many = {};
  for (let i = 0; i < 60; i += 1) many[`Q${i}`] = { x: 0, y: 0, w: 1, h: 1 };
  assert.equal(Object.keys(L.readSavedLayouts({ standard: { windows: {}, order: [], popouts: many } }).standard.popouts).length, L.POPOUT_MEMORY_MAX, 'an overfull row reads back capped');

  // Review points (I:/DEBASER/sessions/reviews/20261204T123054Z-dock-review-e087a042...md, point 4): a name is the pop-up's
  // own, never an object's inherited key, and a runaway name is not kept.
  assert.equal(L.popoutMemory('constructor'), undefined, 'a pop-up called "constructor" finds nothing inherited');
  assert.equal(L.popoutMemory('toString'), undefined, 'nor "toString"');
  L.rememberPopout('X'.repeat(L.POPOUT_NAME_MAX + 1), { x: 0, y: 0, w: 400, h: null });
  assert.equal(L.popoutMemory('X'.repeat(L.POPOUT_NAME_MAX + 1)), undefined, `a name longer than ${L.POPOUT_NAME_MAX} is not kept`);
  const long = { ['Y'.repeat(L.POPOUT_NAME_MAX + 1)]: { x: 0, y: 0, w: 400, h: null }, OK: { x: 0, y: 0, w: 400, h: null } };
  assert.deepEqual(Object.keys(L.readSavedLayouts({ standard: { windows: {}, order: [], popouts: long } }).standard.popouts), ['OK'], 'nor read back');

  globalThis.window = { innerWidth: 500 };
  L.rememberPopout('PHONE', { x: 5, y: 5, w: 300, h: 300 });
  delete globalThis.window;
  assert.equal(L.popoutMemory('PHONE'), undefined, 'nothing is remembered from a phone-width screen');

  L.resetLayout();
  assert.equal(L.popoutMemory('P49'), undefined, 'putting the windows back forgets this shape`s pop-ups too');
  assert.equal(L.savedLayoutsForTest().wide.popouts.COMMENTS.w, 900, 'other shapes keep theirs');

  // The pop-up's own sums (`PopoutWindow.tsx`): resizing by any edge or corner, and the offset that draws the box there.
  const P = require('./window-layout-host-out/components/PopoutWindow.js');
  const start = { left: 400, top: 100, w: 600, h: 400 };
  const screen = { w: 1440, h: 900 };
  assert.deepEqual(P.resizeBox(start, { right: true, bottom: true }, 100, 50, screen), { left: 400, top: 100, w: 700, h: 450 }, 'the corner grows it right and down');
  assert.deepEqual(P.resizeBox(start, { left: true }, -100, 0, screen), { left: 300, top: 100, w: 700, h: 400 }, 'the left edge grows it left, the right edge staying');
  assert.deepEqual(P.resizeBox(start, { top: true }, 0, 1000, screen), { left: 400, top: 340, w: 600, h: P.POPOUT_MIN.h }, 'it stops at the minimum, the foot staying');
  assert.equal(P.resizeBox(start, { right: true }, 5000, 0, screen).w, 1440 - 32, 'never wider than the screen');
  assert.equal(P.resizeBox(start, { bottom: true }, 0, 5000, screen).h, 900 - 32, 'never taller');
  // Opened centred across at offset 0: its middle (700) and top (100) are where the box opens.
  assert.deepEqual(P.offsetForBox({ left: 400, top: 100, w: 700, h: 450 }, { x: 700, y: 100 }, false), { x: 50, y: 0 }, 'grown right by 100: the offset moves half that, so the left edge stays put');
  assert.deepEqual(P.offsetForBox({ left: 400, top: 100, w: 600, h: 450 }, { x: 700, y: 300 }, true), { x: 0, y: 25 }, 'a centred one grown down by 50 moves down by half, so its top stays put');
  assert.equal(P.POPOUT_GRIPS.length, 8, 'eight grips: four edges, four corners, as a docked window has');

  // Wired: read as it opens, saved as a drag or a resize ends, grips only from sm up.
  const popoutSrc = fs.readFileSync('app/components/PopoutWindow.tsx', 'utf8');
  assert.match(popoutSrc, /requestAnimationFrame\(\(\) => \{\s*const memory = window\.innerWidth < PHONE_BELOW \? undefined : popoutMemory\(name\);/, 'it opens where it was left (not on a phone)');
  assert.match(popoutSrc, /useWindowDrag\(\(moved\) => rememberPopout\(name, \{ \.\.\.moved, \.\.\.sizeRef\.current \}\)\)/, 'a finished drag is remembered');
  assert.match(popoutSrc, /rememberPopout\(name, \{ \.\.\.step\.offset, \.\.\.step\.size \}\)/, 'a finished resize is remembered');
  // Review points 1-3: a press on a grip that never moved saves nothing; a cancelled press keeps what the last move drew
  // and never reads the cancel's own position; a remembered size opens no smaller than a grip can make it.
  assert.match(popoutSrc, /const step = cancelled \|\| !moved \? r\.last : resizedAt\(event\);/, 'a click or a cancel uses only what a move drew');
  assert.match(popoutSrc, /last: null \};/, 'nothing drawn until the pointer moves');
  assert.match(popoutSrc, /onPointerCancel=\{\(event\) => endGrip\(event, true\)\}/, 'a cancel is told apart from a release');
  assert.match(popoutSrc, /Math\.max\(min, Math\.min\(n, Math\.max\(min, room - POPOUT_ROOM\)\)\)/, 'a remembered size opens between the minimum and the screen');
  assert.match(popoutSrc, /className=\{`absolute touch-none max-sm:hidden \$\{grip\.className\}`\}/, 'the grips are not drawn on a phone');
  assert.match(popoutSrc, /const name = rememberAs \?\? title;/, 'remembered under its title, or the name its caller gives');

  // A title that changes with what it shows (a person, a track, a count) would never find its memory again and would fill
  // the 40 names: every PopoutWindow whose title is not a plain string gives a fixed `rememberAs`, or is a choice of plain
  // strings (`a ? 'X' : 'Y'`, `LABELS[kind]`), each a name of its own.
  const changing = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (file.endsWith('.tsx')) {
        const text = fs.readFileSync(file, 'utf8');
        for (let at = text.indexOf('<PopoutWindow'); at >= 0; at = text.indexOf('<PopoutWindow', at + 1)) {
          const tag = text.slice(at, text.indexOf('>', text.indexOf('title=', at)) + 1);
          const title = (tag.match(/title=(\{[^\n]*?\}(?=\s|\/?>)|"[^"]*")/) ?? [])[1] ?? '';
          if (/`/.test(title) && !/rememberAs=/.test(tag)) changing.push(`${file}: ${title}`);
          if (/^\{[a-z][\w.]*\}$/.test(title) && !/rememberAs=/.test(tag)) changing.push(`${file}: ${title}`);
        }
      }
    }
  })('app');
  assert.deepEqual(changing, [], 'every pop-up whose title changes gives a fixed name to remember it by');
}

buckets()
  .then(popouts)
  .then(
  () => console.log('window layout: all checks passed'),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
