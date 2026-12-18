// Where does the lit reach pull back? Per frame: the floor (most common colour), the farthest non-floor cell and where it is, the count of lit cells
// within 3 cells of the frame edge. node Temp/api-lane/bounce-r5/dips.cjs <dir of compiled lib> [wallMs] [fromS] [toS]
const harness = require('./motion-harness.cjs');
const dir = process.argv[2];
const WALL = Number(process.argv[3] || 100);
const from = Number(process.argv[4] || 6), to = Number(process.argv[5] || 12);
const [W, H] = [480, 270];
const h = harness(dir, 1169, [W, H]);
let f = h.at(0);
const n = Math.round(to * 1000 / WALL);
let prev = null;
for (let i = 1; i <= n; i += 1) {
  f = h.frame(WALL);
  const t = (i * WALL) / 1000;
  if (t < from) continue;
  const cnt = new Map();
  for (let k = 0; k < W * H; k += 7) { const c = f[k * 3] * 65536 + f[k * 3 + 1] * 256 + f[k * 3 + 2]; cnt.set(c, (cnt.get(c) || 0) + 1); }
  let floor = 0, best = 0; for (const [c, v] of cnt) if (v > best) { best = v; floor = c; }
  let far = 0, fx = 0, fy = 0, lit = 0;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const k = (y * W + x) * 3; const c = f[k] * 65536 + f[k + 1] * 256 + f[k + 2];
    if (c === floor) continue; lit += 1;
    const d = Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2); if (d > far) { far = d; fx = x; fy = y; }
  }
  const flag = prev !== null && far < prev - 1 ? '  <-- pulled back ' + (prev - far).toFixed(1) : '';
  console.log(t.toFixed(2), 'reach', far.toFixed(1), 'at', fx, fy, 'lit', lit, flag);
  prev = far;
}
