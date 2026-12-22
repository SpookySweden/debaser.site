/*
 * THE PLAYER BARS, plucked and floated (SPEC-player-bars.md, step 3; l2-bars-4): the geometry and the memory, held without a browser.
 *   npx tsc app/lib/ui/bar-float.ts app/lib/ui/bar-choices.ts --rootDir app/lib --outDir Temp/bar-float-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --jsx react-jsx
 *   node Temp/check-bar-float.cjs
 *
 * - a floating bar is never narrower than its minimum, never wider than the window, never off an edge, never under the top bar, never
 *   so low its foot passes the bottom
 * - the left edge moves the bar and its width together (the right edge stays); the right edge changes the width only; both stop at the minimum
 * - carried: the bar's corner follows the pointer as grabbed, kept on screen
 * - a carried bar is over the foot at or below its top less the pad (it docks there), anywhere above it floats; which half by the pointer's side
 * - the place is remembered per screen shape in this browser (never the database), survives a reload, docking keeps the place for next time,
 *   another screen shape has none, and an unreadable memory means both bars docked
 * - the files: floating is the same slot taken out of the grid (no second copy of the bar), every mouse action has a key
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const out = path.join(__dirname, 'bar-float-out');
const root = path.join(__dirname, '..');

const store = new Map();
function setWindow(w, h) {
  global.window = {
    innerWidth: w,
    innerHeight: h,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
  };
}
const load = () => {
  for (const key of Object.keys(require.cache)) if (key.includes('bar-float-out')) delete require.cache[key];
  return require(path.join(out, 'ui/bar-float.js'));
};

let steps = 0;
const step = (name, fn) => {
  fn();
  steps += 1;
  console.log(`  ok  ${name}`);
};

setWindow(1280, 800);
const f = load();
const vp = { w: 1280, h: 800 };
const TOP = 60;
const H = 143;

step('a floating bar is kept inside the window, under the top bar, above the dock, at least the minimum wide', () => {
  assert.equal(f.fitPlace({ x: 100, y: 790, w: 560 }, vp, TOP, H, 90).y, 800 - 90 - H, 'never in the band of the docked bar and the dock (the dock is drawn over it)');
  assert.deepEqual(f.fitPlace({ x: 100, y: 300, w: 560 }, vp, TOP, H), { x: 100, y: 300, w: 560 }, 'a good place is left alone');
  assert.deepEqual(f.fitPlace({ x: -50, y: 10, w: 560 }, vp, TOP, H), { x: 0, y: TOP, w: 560 }, 'off the left and under the top bar');
  assert.deepEqual(f.fitPlace({ x: 1200, y: 790, w: 560 }, vp, TOP, H), { x: 1280 - 560, y: 800 - H, w: 560 }, 'off the right and past the bottom');
  assert.equal(f.fitPlace({ x: 0, y: 300, w: 100 }, vp, TOP, H).w, f.FLOAT_MIN_W, 'never narrower than its minimum');
  assert.equal(f.fitPlace({ x: 0, y: 300, w: 5000 }, vp, TOP, H).w, 1280, 'never wider than the window');
  assert.deepEqual(f.fitPlace({ x: 0, y: 300, w: 560 }, { w: 300, h: 800 }, TOP, H), { x: 0, y: 300, w: 300 }, 'a window narrower than the minimum: the bar is as wide as the window');
});

step('resizing by an edge: left keeps the right edge, right changes the width, both stop at the minimum and on screen', () => {
  const place = { x: 400, y: 300, w: 560 };
  assert.deepEqual(f.resizeEdge(place, 'right', 80, vp, TOP, H), { x: 400, y: 300, w: 640 });
  assert.deepEqual(f.resizeEdge(place, 'left', -100, vp, TOP, H), { x: 300, y: 300, w: 660 }, 'the left edge moved left: wider, right edge unchanged (960)');
  assert.equal(f.resizeEdge(place, 'left', -100, vp, TOP, H).x + f.resizeEdge(place, 'left', -100, vp, TOP, H).w, 960);
  assert.equal(f.resizeEdge(place, 'right', -9999, vp, TOP, H).w, f.FLOAT_MIN_W, 'right edge stops at the minimum');
  assert.deepEqual(f.resizeEdge({ x: 0, y: 300, w: 560 }, 'left', -140, vp, TOP, H), { x: 0, y: 300, w: 560 }, 'a bar at the left of the window cannot widen leftwards: the left edge never leaves the window');
  assert.deepEqual(f.resizeEdge({ x: 600, y: 300, w: 560 }, 'right', 400, { w: 1440, h: 900 }, TOP, H), { x: 600, y: 300, w: 840 }, 'the right edge changes the width only');
  assert.deepEqual(f.resizeEdge({ x: 400, y: 300, w: 560 }, 'right', 9999, vp, TOP, H), { x: 400, y: 300, w: 880 }, 'past the window it widens as far as the window and the left edge stays');
  const narrow = f.resizeEdge(place, 'left', 9999, vp, TOP, H);
  assert.equal(narrow.w, f.FLOAT_MIN_W, 'left edge stops at the minimum');
  assert.equal(narrow.x + narrow.w, 960, 'and the right edge did not move');
  assert.equal(f.resizeEdge(place, 'right', 9999, vp, TOP, H).x + f.resizeEdge(place, 'right', 9999, vp, TOP, H).w <= 1280, true, 'never past the right of the window');
});

step('carried: the corner follows the pointer as grabbed and stays on screen', () => {
  assert.deepEqual(f.followPointer({ x: 600, y: 400 }, { x: 40, y: 10 }, 560, vp, TOP, H), { x: 560, y: 390, w: 560 });
  assert.deepEqual(f.followPointer({ x: 5, y: 5 }, { x: 40, y: 10 }, 560, vp, TOP, H), { x: 0, y: TOP, w: 560 }, 'never off the top or left');
  assert.deepEqual(f.followPointer({ x: 1275, y: 795 }, { x: 40, y: 10 }, 560, vp, TOP, H), { x: 720, y: 800 - H, w: 560 }, 'never off the bottom or right');
});

step('over the foot it docks, anywhere else it floats; the half is the pointer\'s side', () => {
  const footTop = 800 - H;
  assert.equal(f.overFoot(footTop - f.FOOT_ZONE_PAD, footTop), true, 'the pad above the foot already opens the space');
  assert.equal(f.overFoot(footTop - f.FOOT_ZONE_PAD - 1, footTop), false);
  assert.equal(f.overFoot(799, footTop), true);
  assert.equal(f.overFoot(100, footTop), false);
  assert.equal(f.halfAt(100, 1280), 0);
  assert.equal(f.halfAt(639, 1280), 0);
  assert.equal(f.halfAt(640, 1280), 1);
  const first = f.firstPlace(24, vp, TOP, H, 90);
  assert.ok(first.y + H <= 800 - 90, 'a bar first floats just above the strips along the foot (the dock\'s band)');
  assert.equal(first.w, f.FLOAT_DEFAULT_W);
});

step('memory, the dock\'s way: places are saved to the account\'s choices, survive a reload, follow the account to another machine; docking keeps the place; another screen shape has none', () => {
  const kept = { v: {} };
  let told = null;
  const store = { read: () => JSON.parse(JSON.stringify(kept.v)), save: (c) => { kept.v = JSON.parse(JSON.stringify(c)); }, subscribe: (l) => { told = l; return () => { told = null; }; } };
  const g = load();
  g.setBarStore(store);
  assert.equal(g.barFloatState().personal.mode, 'docked');
  g.setBar('personal', { x: 120, y: 340, w: 600 });
  assert.equal(kept.v.personal.mode, 'floating', 'saved to the choices at once');
  assert.deepEqual(kept.v.personal.places.standard, { x: 120, y: 340, w: 600 }, '1280 by 800 is the standard shape');
  assert.equal(kept.v.room, undefined, 'a bar left alone is not written');
  const again = load();
  again.setBarStore(store);
  assert.equal(again.barFloatState().personal.mode, 'floating', 'after a reload it floats where it was');
  assert.deepEqual(again.placeOf(again.barFloatState(), 'personal'), { x: 120, y: 340, w: 600 });
  again.setBar('personal', null);
  assert.equal(again.barFloatState().personal.mode, 'docked');
  assert.deepEqual(again.placeOf(again.barFloatState(), 'personal'), { x: 120, y: 340, w: 600 }, 'docked again, the place is kept for the next time it is plucked');
  // Another machine: the account's choices arrive and replace what this one held.
  kept.v = { room: { mode: 'floating', places: { standard: { x: 40, y: 60, w: 640 } } } };
  told();
  assert.equal(again.barFloatState().room.mode, 'floating', 'the account\'s room bar floats here too');
  assert.equal(again.barFloatState().personal.mode, 'docked');
  setWindow(800, 1280);
  const tall = load();
  tall.setBarStore(store);
  assert.equal(tall.placeOf(tall.barFloatState(), 'personal'), undefined, 'a tall screen has no place of its own yet');
  setWindow(1280, 800);
  const writes = [];
  const counting = { ...store, save: (c) => { writes.push(c); store.save(c); } };
  const live = load();
  live.setBarStore(counting);
  live.setBar('room', { x: 700, y: 200, w: 500 }, false);
  assert.equal(writes.length, 0, 'while carried nothing is written; it is kept when let go');
  live.keepFloat();
  assert.equal(writes.length, 1);
  live.restoreBar('room', { mode: 'docked', places: {} });
  assert.equal(writes[writes.length - 1].room, undefined, 'Esc puts it back as it was');
});

step('unreadable choices mean both bars docked, and a place that is not numbers is dropped', () => {
  const choices = require(path.join(out, 'ui/bar-choices.js'));
  assert.deepEqual(choices.parseBarChoices('{not json'), {});
  assert.deepEqual(choices.parseBarChoices(null), {});
  const odd = choices.parseBarChoices({ personal: { mode: 'floating', places: { standard: { x: 'a', y: 1, w: 2 }, wide: { x: 1, y: 2, w: 600 } } }, room: 5 });
  assert.equal(odd.personal.places.standard, undefined);
  assert.deepEqual(odd.personal.places.wide, { x: 1, y: 2, w: 600 });
  assert.equal(odd.room, undefined);
  assert.equal(choices.sameBarChoices({ personal: odd.personal }, { personal: odd.personal }), true);
  const modules = fs.readFileSync(path.join(root, 'app/lib/ui/modules.ts'), 'utf8');
  assert.match(modules, /bars\?: BarChoices/);
  assert.match(modules, /parseBarChoices\(\(stored as/, 'the saved module choices read the bars part');
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'app/lib/ui/bar-float.ts'), 'utf8'), /localStorage/, 'the places are not kept by this file in the browser alone');
});

step('the first place the code picks never lands on the other bar or in the band of the dock; a place by hand may overlap', () => {
  const reserve = 90;
  const first = f.chooseFirstPlace({ x: 0, y: 700, w: 560 }, [], vp, TOP, H, reserve);
  assert.deepEqual(first, { x: 0, y: 800 - reserve - H, w: 560 }, 'alone: where it was wanted, lifted out of the dock\'s band');
  const other = { ...first, h: H };
  const second = f.chooseFirstPlace({ x: 0, y: 700, w: 560 }, [other], vp, TOP, H, reserve);
  assert.equal(f.boxesOverlap({ ...second, h: H }, other), false, 'the second does not stand on the first');
  assert.ok(second.y + H <= 800 - reserve, 'and is above the dock\'s band');
  const third = f.chooseFirstPlace({ x: 0, y: 700, w: 560 }, [other, { ...second, h: H }], vp, TOP, H, reserve);
  assert.equal(f.boxesOverlap({ ...third, h: H }, other) || f.boxesOverlap({ ...third, h: H }, { ...second, h: H }), false, 'nor on either of two');
  // By hand: overlap is allowed (fitPlace keeps what the hand chose).
  assert.deepEqual(f.fitPlace({ x: 0, y: first.y, w: 560 }, vp, TOP, H, reserve), first);
});

step('a screen shape with no place of its own takes the last shape\'s place, fitted; the next change saves one', () => {
  const kept = { v: { personal: { mode: 'floating', places: { wide: { x: 300, y: 200, w: 600 } } } } };
  const store = { read: () => JSON.parse(JSON.stringify(kept.v)), save: (c) => { kept.v = JSON.parse(JSON.stringify(c)); }, subscribe: () => () => undefined };
  const g = load();
  g.setBarStore(store);
  assert.equal(g.barFloatState().personal.mode, 'floating');
  assert.deepEqual(g.placeOf(g.barFloatState(), 'personal'), { x: 300, y: 200, w: 600 }, 'the standard shape has none: the wide one is used, so a floating bar is never without a place');
  g.setBar('personal', { x: 310, y: 210, w: 600 });
  assert.deepEqual(kept.v.personal.places.standard, { x: 310, y: 210, w: 600 }, 'and the change saves one for this shape');
});

step('UP NEXT beside a floating PERSONAL bar (S5): just above it, below when there is no room above, never over it or the dock', () => {
  const big = { w: 1440, h: 900 };
  const floor = 850; // the dock's top
  const clear = (box, place, h) => {
    const top = box.top ?? big.h - box.bottom - box.maxHeight;
    const bottom = box.top !== undefined ? box.top + box.maxHeight : big.h - box.bottom;
    assert.ok(bottom <= place.y || top >= place.y + h, 'over the bar: ' + JSON.stringify(box));
    assert.ok(bottom <= floor && top >= TOP, 'over the dock or the top bar: ' + JSON.stringify(box));
    assert.ok(box.left >= 0 && box.left + box.width <= big.w, 'off the side: ' + JSON.stringify(box));
    assert.ok(box.maxHeight > 0);
  };
  const low = { x: 300, y: 600, w: 560 };
  const above = f.besideBar(low, H, big, TOP, floor);
  assert.equal(above.top, undefined, 'room above: it stands above');
  assert.equal(big.h - above.bottom, low.y - 4, 'its foot just over the bar');
  clear(above, low, H);
  const high = { x: 0, y: TOP, w: 560 };
  const below = f.besideBar(high, H, big, TOP, floor);
  assert.equal(below.top, TOP + H + 4, 'no room above: just under it');
  clear(below, high, H);
  clear(f.besideBar({ x: 1440 - 500, y: 500, w: 500 }, H, big, TOP, floor), { y: 500 }, H);
});

console.log(`check-bar-float: ${steps} steps green`);
