// TERRAIN T1 scratch: how long one snoise call takes (after the print script's compile).
const path = require('node:path');
const N = require(path.join(__dirname, '..', 'starfield-terrain-print-out', 'backdrops', 'starfieldplus', 'terrain', 'noise.js'));
const n = N.makeNoise(7);
for (const g of [false, true]) {
  let s = 0;
  for (let i = 0; i < 2e6; i++) s += N.snoise(n, i * 0.013, i * 0.0071, i * 0.0033, g);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 5e6; i++) s += N.snoise(n, i * 0.013, i * 0.0071, i * 0.0033, g);
  console.log(g ? 'grad' : 'plain', (Number(process.hrtime.bigint() - t0) / 5e6).toFixed(1), 'ns', s > 1e99);
}
