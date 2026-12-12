const { FIELD, LAYOUT } = require('./wisps-load.cjs');
let line = [], lumps = [], starsLine = [];
for (let seed = 1; seed <= 30; seed += 1) {
  const arms = LAYOUT.armsOf('spiral', seed);
  const f = FIELD.fieldFor('spiral', seed, 2200, 'young');
  for (let k = 0; k < arms.arms; k += 1) for (let r = 500; r < 2000; r += 50) {
    const a = LAYOUT.armAngle(arms, k, r, 1);
    const at = f.at(r * Math.cos(a), 0, r * Math.sin(a));
    line.push(at.gas); starsLine.push(at.stars); lumps.push(f.lump(k, r));
  }
}
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))].toFixed(2); };
console.log('gas on arm line quantiles 10/50/90', q(line, .1), q(line, .5), q(line, .9), 'stars', q(starsLine, .1), q(starsLine, .5), q(starsLine, .9), 'lump', q(lumps, .1), q(lumps, .5), q(lumps, .9));
