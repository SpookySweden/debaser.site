/*
 * PANEL-1 (l2-panel-1.md): the side panel comes out of the window. The pure rules, no browser: where the panel can be, whether it fits
 * beside the window, which edge a drop sticks to, what x and a drop on its own spot do, how a floating box is pulled in, and what the
 * boot script paints before the first frame. The drive for the real thing is scripts/drive-side-panel.cjs.
 * (run from the root):
 *   npx tsc app/lib/ui/side-panel-place.ts --outDir Temp/side-panel-place-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --strict --lib es2020,dom,dom.iterable --rootDir app
 *   node Temp/check-side-panel-place.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');

const rules = require(path.join(__dirname, 'side-panel-place-out', 'lib', 'ui', 'side-panel-place.js'));
const {
  HOME_KEPT, PLACE_KEY, panelWidth, roomFor, attachTarget, settle, dropWhere, whenClosed, afterDrop, pulledIn, firstBox,
  movesTo, menuMove, keptFrom, marksFor, sidePanelBootScript, DROP_GROW,
} = rules;

let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed += 1;
};
const same = (actual, expected, what) => {
  assert.deepEqual(actual, expected, what);
  passed += 1;
};

// The panel's own width: a third of a laptop's, 288 from `lg` up (DesktopSidebar's w-60 / lg:w-72).
same([panelWidth(1920), panelWidth(1024), panelWidth(1023), panelWidth(800)], [288, 288, 240, 240], 'panel width follows lg');

// ---- Does it fit whole between the window and the screen's edge? -------------------------------------------------------------
const W = 288;
// 1920x1080 with the usual 1280 window centred: 320 each side. 1440x900: 80 each side. 2400x1350: 560 each side.
const win = (vw, w, y = 20, h = 900) => ({ x: Math.round((vw - w) / 2), y, w, h });
same(roomFor(win(1920, 1280), { w: 1920, h: 1080 }, W), { left: true, right: true }, '1920 wide: room both sides');
same(roomFor(win(2400, 1280), { w: 2400, h: 1350 }, W), { left: true, right: true }, '2400 wide: room both sides');
same(roomFor(win(1440, 1280), { w: 1440, h: 900 }, W), { left: false, right: false }, '1440 wide: no room, no edge lights');
same(roomFor(win(1280, 1216), { w: 1280, h: 800 }, W), { left: false, right: false }, '1280 wide: no room');
same(roomFor({ x: 0, y: 0, w: 1920, h: 1080 }, { w: 1920, h: 1080 }, W), { left: false, right: false }, 'FILL WINDOW: no room');
same(roomFor({ x: 100, y: 0, w: 1500, h: 900 }, { w: 1920, h: 1080 }, W), { left: false, right: true }, 'a window nearer one edge: only that side');
same(roomFor({ x: 288, y: 0, w: 1344, h: 900 }, { w: 1920, h: 1080 }, W), { left: true, right: true }, 'exactly the panel width left is enough');
same(roomFor({ x: 287, y: 0, w: 1345, h: 900 }, { w: 1920, h: 1080 }, W), { left: false, right: true }, 'one pixel short is not');
same(roomFor({ x: 0, y: 0, w: 0, h: 0 }, { w: 1920, h: 1080 }, W), null, 'a hidden window cannot be measured');

// Where the panel would stand: flush to the window's edge, its top and its height.
const frame = { x: 320, y: 60, w: 1280, h: 880 };
same(attachTarget(frame, 'right', W), { x: 1600, y: 60, w: 288, h: 880 }, 'right edge target');
same(attachTarget(frame, 'left', W), { x: 32, y: 60, w: 288, h: 880 }, 'left edge target');

// ---- The five places, and what the kept answer means ----------------------------------------------------------------------
const bothRooms = { left: true, right: true };
same(settle(HOME_KEPT, bothRooms), { where: 'home', collapsed: false, homeFolded: false }, 'HOME is HOME');
const attachedRight = { place: 'attached', side: 'right', collapsed: false, box: null };
same(settle(attachedRight, bothRooms), { where: 'attached-right', collapsed: false, homeFolded: false }, 'ATTACHED open');
same(settle({ ...attachedRight, collapsed: true }, bothRooms), { where: 'attached-right', collapsed: true, homeFolded: false }, 'ATTACHED collapsed');
same(settle({ ...attachedRight, side: 'left' }, bothRooms).where, 'attached-left', 'the left edge');
const floating = { place: 'floating', side: 'right', collapsed: false, box: { x: 200, y: 100, w: 288, h: 600 } };
same(settle(floating, { left: false, right: false }), { where: 'floating', collapsed: false, homeFolded: false }, 'FLOATING needs no room');
// No room: HOME collapsed by itself; the kept answer is untouched, so it comes back out when there is room again.
same(settle(attachedRight, { left: true, right: false }), { where: 'home', collapsed: false, homeFolded: true }, 'no room on its side: HOME collapsed by itself');
same(settle(attachedRight, { left: true, right: true }).where, 'attached-right', 'and back out when there is room again');
same(settle(attachedRight, null).where, 'attached-right', 'not measured yet: believes what was kept');
same(settle(attachedRight, { left: false, right: false }, true), { where: 'home', collapsed: false, homeFolded: false }, 'the reader pressed the key on that strip: open at HOME for now');

// ---- Where a drop lands ---------------------------------------------------------------------------------------------------------
const slot = { x: 1312, y: 120, w: 288, h: 820 };
const drop = (x, y, room = bothRooms, over = slot) => dropWhere({ pointer: { x, y }, slot: over, frame, room, width: W });
same(drop(1400, 300), 'home', 'on its own spot');
same(drop(1700, 300), 'attached-right', 'at the right edge, outside the window');
same(drop(100, 300), 'attached-left', 'at the left edge');
same(drop(1600 + 288 + DROP_GROW - 1, 300), 'attached-right', 'just inside the edge zone');
same(drop(1600 + 288 + DROP_GROW + 20, 300), 'floating', 'past the zone it floats');
same(drop(1600 + 288 + 200, 300), 'floating', 'well away it floats');
same(drop(800, 500), 'floating', 'over the page it floats');
same(drop(1700, 300, { left: true, right: false }), 'floating', 'no room on the right: that edge does not take it');
same(drop(100, 300, { left: false, right: false }), 'floating', 'no room at all: floating anywhere');
same(drop(1700, 300, null), 'floating', 'room unknown: no edge');
same(drop(1400, 300, bothRooms, null), 'floating', 'no spot measured: floating');
same(drop(1700, 20), 'attached-right', 'above the window along the edge still counts (the zone is grown)');

// ---- x and a drop on its spot end at HOME collapsed, every time ----------------------------------------------------------------
for (const from of [attachedRight, { ...attachedRight, collapsed: true }, { ...attachedRight, side: 'left' }, floating, { ...floating, collapsed: true }]) {
  same(whenClosed(from), { kept: HOME_KEPT, homeOpen: false }, `x from ${from.place}/${from.side}/${from.collapsed ? 'collapsed' : 'open'} ends at HOME collapsed`);
  same(afterDrop(from, 'home', null), { kept: HOME_KEPT, homeOpen: false }, 'a drop on its spot ends the same');
}
same(afterDrop(HOME_KEPT, 'attached-left', null), { kept: { place: 'attached', side: 'left', collapsed: false, box: null }, homeOpen: null }, 'a drop on an edge');
same(afterDrop(floating, 'attached-right', null).kept.box, floating.box, 'the floating box is kept when it sticks, for later');
const dropped = afterDrop({ ...floating, collapsed: true }, 'floating', { x: 10, y: 20, w: 288, h: 500 });
// A folded floating panel is its title line alone: what was measured is not its height, so the unfolded height is kept.
same([dropped.kept.place, dropped.kept.collapsed, dropped.kept.box], ['floating', true, { x: 10, y: 20, w: 288, h: floating.box.h }], 'moved while shaded: stays shaded, keeps its unfolded height');
same(afterDrop(attachedRight, 'floating', { x: 10, y: 20, w: 288, h: 500 }).kept.collapsed, false, 'coming out of a tab opens it');
// A press that never travelled is not a drag, and a drag from HOME that ends on its own spot is not a move.
same(afterDrop(HOME_KEPT, 'home', null, true), { kept: HOME_KEPT, homeOpen: null }, 'from HOME onto its own spot: nothing changes');

// ---- A floating box stays on screen, pulled in as other windows are ------------------------------------------------------------
const VP = { w: 1920, h: 1080 };
same(pulledIn({ x: 100, y: 100, w: 288, h: 600 }, VP, 0, 1000), { x: 100, y: 100, w: 288, h: 600 }, 'already on screen: untouched');
same(pulledIn({ x: 1800, y: 100, w: 288, h: 600 }, VP, 0, 1000), { x: 1632, y: 100, w: 288, h: 600 }, 'past the right edge: pulled left');
same(pulledIn({ x: -50, y: 100, w: 288, h: 600 }, VP, 0, 1000), { x: 0, y: 100, w: 288, h: 600 }, 'past the left edge');
same(pulledIn({ x: 100, y: 900, w: 288, h: 600 }, VP, 0, 1000).y + 600 <= 1000 || pulledIn({ x: 100, y: 900, w: 288, h: 600 }, VP, 0, 1000).h <= 600, true, 'never under the player bars');
same(pulledIn({ x: 100, y: 900, w: 288, h: 600 }, VP, 40, 1000), { x: 100, y: 400, w: 288, h: 600 }, 'its foot above the bars: lifted whole, not shortened');
same(pulledIn({ x: 100, y: 0, w: 288, h: 600 }, VP, 40, 1000), { x: 100, y: 40, w: 288, h: 600 }, 'never under the top bar');
same(pulledIn({ x: 100, y: 100, w: 288, h: 2000 }, VP, 40, 1000), { x: 100, y: 40, w: 288, h: 960 }, 'taller than the room: only then shortened');
same(pulledIn({ x: 0, y: 40, w: 288, h: 600 }, { w: 200, h: 800 }, 0, 800).w, 200, 'wider than the screen: as wide as it');
same(firstBox({ x: 1312, y: 120, w: 288, h: 820 }, VP, 40, 1000), { x: 1312, y: 120, w: 288, h: 820 }, 'it floats out where it stood');

// ---- The MOVE key's places ------------------------------------------------------------------------------------------------------
same(movesTo(bothRooms).map((c) => [c.where, c.enabled]), [['home', true], ['attached-left', true], ['attached-right', true], ['floating', true]], 'every place with room');
same(movesTo({ left: false, right: true }).map((c) => [c.where, c.enabled]), [['home', true], ['attached-left', false], ['attached-right', true], ['floating', true]], 'a place with no room is not a choice');
same(movesTo(null).filter((c) => c.enabled).map((c) => c.where), ['home', 'floating'], 'unmeasured: only the two that always fit');
same(menuMove(attachedRight, 'home', { x: 1600, y: 60, w: 288, h: 880 }, VP, 0, 1000), { kept: HOME_KEPT, homeOpen: true }, 'MOVE to HOME opens it there, so focus is kept on a key that is still there');
same(menuMove(HOME_KEPT, 'attached-left', { x: 1312, y: 120, w: 288, h: 820 }, VP, 0, 1000).kept.side, 'left', 'MOVE to an edge');
same(menuMove(HOME_KEPT, 'floating', { x: 1312, y: 120, w: 288, h: 820 }, VP, 0, 1000).kept.box, { x: 1312, y: 120, w: 288, h: 820 }, 'MOVE to floating: it stays where it is, as a window');

// ---- What the browser kept is read tolerantly ---------------------------------------------------------------------------------------
same(keptFrom(null), HOME_KEPT, 'nothing kept: HOME');
same(keptFrom('not json'), HOME_KEPT, 'garbage: HOME');
same(keptFrom('{"place":"sideways"}'), HOME_KEPT, 'an unknown place: HOME');
same(keptFrom('{"place":"floating"}'), HOME_KEPT, 'floating with no box cannot be drawn: HOME');
same(keptFrom('{"place":"floating","box":{"x":1,"y":2,"w":"3","h":4}}'), HOME_KEPT, 'a box that is not numbers: HOME');
same(keptFrom('{"place":"attached","side":"left","collapsed":true}'), { place: 'attached', side: 'left', collapsed: true, box: null }, 'an attached answer');
same(keptFrom('{"place":"attached","side":"up"}'), HOME_KEPT, 'an unknown side: HOME');
same(keptFrom(JSON.stringify(floating)), floating, 'a floating answer round-trips');

// ---- The first frame: the boot script paints what the stylesheet reads --------------------------------------------------------------------
function boot(kept) {
  const attrs = {};
  const props = {};
  const root = { setAttribute: (n, v) => (attrs[n] = v), removeAttribute: (n) => delete attrs[n], style: { setProperty: (n, v) => (props[n] = v) } };
  const context = { document: { documentElement: root }, localStorage: { getItem: (k) => (k === PLACE_KEY && kept !== null ? JSON.stringify(kept) : null) } };
  vm.runInNewContext(sidePanelBootScript(), context);
  return { attrs, props };
}
same(boot(null), { attrs: {}, props: {} }, 'nothing kept: nothing painted');
same(boot(HOME_KEPT), { attrs: {}, props: {} }, 'HOME: nothing painted');
same(boot(attachedRight).attrs, { 'data-panel-place': 'attached-right' }, 'attached right from the first frame');
same(boot({ ...attachedRight, side: 'left', collapsed: true }).attrs, { 'data-panel-place': 'attached-left', 'data-panel-collapsed': '' }, 'attached left, collapsed');
const b = boot(floating);
same(b.attrs, { 'data-panel-place': 'floating' }, 'floating from the first frame');
same(b.props, { '--sp-x': '200px', '--sp-y': '100px', '--sp-w': '288px', '--sp-h': '600px' }, 'with its box');
for (const kept of [HOME_KEPT, attachedRight, { ...attachedRight, side: 'left', collapsed: true }, floating, { ...floating, collapsed: true }]) {
  const marks = marksFor(settle(kept, null), kept);
  const painted = boot(kept);
  same({ place: painted.attrs['data-panel-place'] ?? null, collapsed: 'data-panel-collapsed' in painted.attrs }, { place: marks.place, collapsed: marks.collapsed }, `the boot script and marksFor agree for ${kept.place}`);
}
// A kept answer that cannot be read paints nothing and does not stop the page.
{
  const root = { setAttribute() { throw new Error('no'); }, removeAttribute() {}, style: { setProperty() {} } };
  vm.runInNewContext(sidePanelBootScript(), { document: { documentElement: root }, localStorage: { getItem: () => '{"place":"attached","side":"right"}' } });
  passed += 1;
}

console.log(`check-side-panel-place: ${passed} passed`);
