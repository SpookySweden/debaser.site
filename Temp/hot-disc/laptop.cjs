/*
 * HOT DISC, the time: the code of 24 December and the code as it stands, in turn in one run, a whole step and picture each, 384 x 216.
 *   node Temp/hot-disc/laptop.cjs [--size 384x216] [--rounds 60] [--same]      (--same: the old against itself: how steady this machine is)
 * Everything it needs is in this folder (`kit.cjs`, `grand-before.ts.txt`) and in app/lib; under a minute. A browser adds its own drawing to these times.
 * Per view: the middle of the pairs' ratios, so what the machine does meanwhile falls on both alike.
 */
const K = require('./kit.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const [w, h] = arg('--size', '384x216').split('x').map(Number);
const rounds = Number(arg('--rounds', 60));
const now = () => globalThis.performance.now();
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const src = process.env.GRAND_SRC ? K.read(process.env.GRAND_SRC) : undefined;
const VIEWS = [['close before it', 0.2], ['its disc', 0.5], ['arrived', 1], ['from its galaxy', 2.4]];
const two = [K.BEFORE, process.argv.includes('--same') ? K.BEFORE : src].map((text) => { const p = K.into(K.load(text), { dot: 11506, w, h }); p.grand.CARE.on = false; K.toHeart(p); return p; });
const all = [];
for (const [name, zoom] of VIEWS) {
  for (const p of two) { K.stand(p, zoom); for (let k = 0; k < 25; k += 1) { p.skip(1); p.draw(); } }
  const took = [[], []];
  for (let k = 0; k < rounds; k += 1) for (const n of k % 2 ? [0, 1] : [1, 0]) {
    // (Turning a little, as somebody looking about does: nothing is given back from the last picture.)
    two[n].sky.visit.yaw += 0.002;
    const a = now(); two[n].skip(1); two[n].draw(); took[n].push(now() - a);
  }
  const ratio = mid(took[0].map((a, k) => took[1][k] / a));
  all.push(ratio);
  console.log(`${name}: before ${mid(took[0]).toFixed(2)} ms, now ${mid(took[1]).toFixed(2)} ms: ${((ratio - 1) * 100).toFixed(1)}%`);
}
const mean = all.reduce((a, b) => a + b, 0) / all.length;
console.log(`all four together: ${((mean - 1) * 100).toFixed(1)}%`);
process.exitCode = process.argv.includes('--same') || mean <= 1.03 ? 0 : 1;
