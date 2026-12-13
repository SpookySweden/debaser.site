const harness = require('./motion-harness.cjs');
const { canvas } = require('./kit.cjs');
const [dir, out, ...ts] = process.argv.slice(2);
const [W, H] = [480, 270];
const h = harness(dir, 1169, [W, H]);
h.at(0);
const want = ts.map(Number); const got = {};
const end = Math.max(...want);
for (let i = 1; i * 100 <= end * 1000 + 1; i += 1) { const f = h.frame(100); const t = i / 10; if (want.some((x) => Math.abs(x - t) < 0.01)) got[t.toFixed(1)] = f; }
const keys = Object.keys(got);
const hw = W / 2, hh = H / 2;
const cv = canvas(hw * keys.length, hh + 12, [20, 16, 30]);
keys.forEach((k, c) => { cv.text(c * hw + 2, 2, k + ' S', [255, 255, 255], 1); const f = got[k]; for (let y = 0; y < hh; y += 1) for (let x = 0; x < hw; x += 1) { const i = ((y * 2) * W + x * 2) * 3; cv.put(c * hw + x, 12 + y, [f[i], f[i + 1], f[i + 2]]); } });
cv.png(out);
