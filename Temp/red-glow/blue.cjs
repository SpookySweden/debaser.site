/** RED GLOW: how many blue ones are alight at once, over the hour. */
const { load } = require('./kit.cjs');
const K = load(undefined, 'now');
const B = require(require('node:path').join(K.OUT, 'cyclical', 'last-blue.js'));
for (const n of [420, 423, 2520]) {
  const c = K.R.makeCycle(0, n, { detail: 'high' });
  const b = B.makeLastBlue(c, K.G.meetingsOf(c));
  console.log(n, [16, 20, 24, 28, 32, 36, 38, 40, 42, 44, 46, 48, 50].map((m) => { let k = 0; for (let i = 0; i < c.matter.n; i += 1) if (c.swallow[i] > m / 60 && B.blueAt(b, i, m / 60) > 0.25) k += 1; return `${m}:${k}`; }).join(' '));
}
