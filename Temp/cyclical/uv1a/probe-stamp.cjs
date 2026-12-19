// UV1a probe (debugging only): one view of the check (F1's knot, zoom 20) on the compiled copy the check left in Temp/uv1a-tmp, with
// stamps.js's stampAt wrapped to log where each stamp goes, into which picture, and how many cells it lit.
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const OUT = path.join(ROOT, 'Temp', 'uv1a-tmp', 'mine-out');
const ST = require(path.join(OUT, 'backdrops', 'cyclical', 'stamps.js'));
const real = ST.stampAt;
const log = [];
ST.stampAt = (pixels, w, h, cx, cy, stamp, cells, ink, young, part) => {
  const lit = real(pixels, w, h, cx, cy, stamp, cells, ink, young, part);
  log.push({ w, h, cx: +cx.toFixed(1), cy: +cy.toFixed(1), cells: +cells.toFixed(1), lit, buf: pixels.length });
  return lit;
};
const harness = require(path.join(ROOT, 'Temp', 'api-lane', 'bounce-r5', 'motion-harness.cjs'));
const hM = harness(path.relative(ROOT, OUT), 1169, [320, 180]);
hM.at(0.35);
const root = hM.state.cosmos.root;
const to = { ...root.cam, x: 0.9375, y: 0.4375, z: 20 };
Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
hM.frame(16);
hM.frame(16);
log.length = 0;
hM.frame(16);
const c = hM.state.cosmos.crowd;
console.log(`stamped ${c.stamped}, crowd ${c.n}, moving ${c.moving}, stampAt calls ${log.length}`);
console.log(`bufs ${[...new Set(log.map((l) => `${l.w}x${l.h}`))]}`);
console.log(log.filter((l) => Math.abs(l.cx - 210.5) < 6 && Math.abs(l.cy - 31) < 6));
console.log(`lit total ${log.reduce((s, l) => s + l.lit, 0)}; zero-lit ${log.filter((l) => l.lit === 0).length}`);
for (let j = 0; j < c.n; j += 1) if (c.dot[j] === 11018) console.log(`entry ${j}: ${c.x[j].toFixed(1)},${c.y[j].toFixed(1)} r ${c.r[j].toFixed(2)} zoom ${c.zoom[j]}`);
