/*
 * R1204-04: the side panel's windows open beside the panel, not over the key that opened them.
 * (run from the root):
 *   npx tsc app/lib/ui/beside-panel.ts --outDir Temp/beside-panel-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --strict --lib es2020,dom,dom.iterable --rootDir app
 *   node Temp/check-beside-panel.cjs
 *
 * `besidePanelRect` asked where each window goes from the corner the layout store first gives it (`defaultRect`), at a
 * laptop screen and a wide one with the panel where the site draws it: it ends just left of the panel, as wide as it was,
 * at the same height; with less room it narrows, never below its smallest; with no room even for that it goes to the left
 * edge. The browser drive for the real windows is scripts/drive-shelf-windows.cjs.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'beside-panel-out');
const { besidePanelRect } = require(path.join(OUT, 'lib', 'ui', 'beside-panel.js'));
const { defaultRect } = require(path.join(OUT, 'lib', 'ui', 'window-layout.js'));

const WINDOWS = {
  music: { size: { w: 576, h: 700 }, min: { w: 380, h: 260 } },
  queue: { size: { w: 736, h: 600 }, min: { w: 420, h: 260 } },
  history: { size: { w: 736, h: 600 }, min: { w: 420, h: 260 } },
};
// Measured by the drive on the mock server, 2026-12-04: the panel's left edge at each screen.
const SCREENS = [
  { name: '1366x768', viewport: { w: 1366, h: 768 }, panelLeft: 1033 },
  { name: '1920x1080', viewport: { w: 1920, h: 1080 }, panelLeft: 1310 },
];

let passed = 0;
for (const { name, viewport, panelLeft } of SCREENS) {
  for (const [id, spec] of Object.entries(WINDOWS)) {
    const corner = defaultRect({ ...spec, dock: 'top' }, viewport, 0);
    assert.ok(corner.x + corner.w > panelLeft, `${name} ${id}: the corner it starts in reaches over the panel (the bug)`);
    const rect = besidePanelRect(corner, panelLeft, spec.min.w);
    assert.equal(rect.x + rect.w, panelLeft - 8, `${name} ${id}: it ends 8px left of the panel`);
    assert.equal(rect.w, corner.w, `${name} ${id}: as wide as it opened`);
    assert.equal(rect.y, corner.y, `${name} ${id}: at the same height`);
    assert.equal(rect.h, corner.h, `${name} ${id}: as tall`);
    passed += 1;
  }
}

// Little room left of the panel: it narrows to fit, no narrower than its smallest.
const tight = besidePanelRect({ x: 600, y: 64, w: 736, h: 600 }, 600, 420);
assert.deepEqual(tight, { x: 8, y: 64, w: 584, h: 600 }, 'it narrows to the room left of the panel');
passed += 1;
// No room even at its smallest: as wide as it was, from the left edge.
const none = besidePanelRect({ x: 0, y: 64, w: 736, h: 600 }, 300, 420);
assert.deepEqual(none, { x: 0, y: 64, w: 736, h: 600 }, 'with no room it keeps its width from the left edge');
passed += 1;

// PANEL-1: the panel can stand anywhere, and the windows go to the side of it that has the room.
const { besidePanelBox } = require(path.join(OUT, 'lib', 'ui', 'beside-panel.js'));
const rightOf = besidePanelBox({ x: 1000, y: 64, w: 576, h: 700 }, { left: 1900, right: 2188 }, 2400, 380);
assert.equal(rightOf.x + rightOf.w, 1900 - 8, 'a panel on the right edge: the window ends 8px left of it');
passed += 1;
const leftOf = besidePanelBox({ x: 0, y: 64, w: 576, h: 700 }, { left: 100, right: 388 }, 2400, 380);
assert.equal(leftOf.x, 388 + 8, 'a panel on the left: the window starts 8px right of it');
assert.equal(leftOf.w, 576, 'as wide as it was');
assert.equal(leftOf.y, 64, 'at the same height');
passed += 1;
const leftTight = besidePanelBox({ x: 0, y: 64, w: 900, h: 700 }, { left: 0, right: 288 }, 1000, 380);
assert.deepEqual(leftTight, { x: 296, y: 64, w: 696, h: 700 }, 'it narrows to the room right of the panel');
passed += 1;
const noRoomLeft = besidePanelBox({ x: 0, y: 64, w: 900, h: 700 }, { left: 0, right: 288 }, 1100, 380);
assert.equal(noRoomLeft.x + noRoomLeft.w <= 1100, true, 'with no room it still ends on the screen');
passed += 1;

console.log(`check-beside-panel: ${passed} passed`);
