// Push 5 costing (R1205-12, coordinator-1206's option A): what a hover label would cost worked out on the page from the
// seed alone. holesOf() for the black holes; makeCycle() at each detail for the knots (the whole field). Timed in Node, so
// a guide only: node Temp/cyclical/cost-hover.cjs
const R = require('../cyclical-out/cyclical/rails.js');
const time = (fn, runs) => {
  const out = [];
  for (let i = 0; i < runs; i += 1) {
    const t = process.hrtime.bigint();
    fn(i);
    out.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  out.sort((a, b) => a - b);
  return `median ${out[Math.floor(out.length / 2)].toFixed(2)} ms, worst ${out[out.length - 1].toFixed(2)} ms`;
};
console.log(`holesOf: ${time((i) => R.holesOf(R.CYCLICAL_SEED, 40 + i, 0.5), 200)} (${R.holesOf(R.CYCLICAL_SEED, 40, 0.5).length} holes)`);
for (const detail of ['low', 'medium', 'high']) console.log(`makeCycle ${detail}: ${time((i) => R.makeCycle(R.CYCLICAL_SEED, 40 + i, { detail }), 6)}`);
