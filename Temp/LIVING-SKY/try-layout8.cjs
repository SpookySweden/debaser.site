const { FIELD, LAYOUT } = require('./wisps-load.cjs');
let all = [], acc = [];
for (let seed = 1; seed <= 20; seed += 1) {
  const f = FIELD.fieldFor('spiral', seed, 2200, 'young'); const arms = LAYOUT.armsOf('spiral', seed);
  for (let n = 0; n < 4000; n += 1) {
    const k = Math.floor(Math.random() * arms.arms); const bar = arms.bar > 0 ? arms.bar * 2200 : 500; const out = 2200 * arms.each[k].reach;
    const r = bar + (out - bar) * Math.random() ** 1.2; const a = LAYOUT.armAngle(arms, k, r, 1);
    const gas = f.at(r * Math.cos(a), 0, r * Math.sin(a)).gas; all.push(gas);
    if (Math.random() < 0.05 + 0.95 * Math.min(1, gas / 0.8)) acc.push(gas);
  }
}
const m = (a) => a.reduce((x, y) => x + y, 0) / a.length, p = (a) => a.filter((g) => g < 0.15).length / a.length;
console.log('all', m(all).toFixed(3), p(all).toFixed(3), 'accepted', m(acc).toFixed(3), p(acc).toFixed(3), 'accept rate', (acc.length / all.length).toFixed(2));
