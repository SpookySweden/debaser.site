/**
 * Scratch: where the octree's time goes (build, walk) and how many pulls it works out, against all pairs, for the
 * check's 2,000-body scene and a bigger one. Uses Temp/gravity-out (compiled by prove.cjs). node Temp/gravity/diag-octree.cjs
 */
const path = require('node:path');
const os = require('node:os');
setTimeout(() => process.exit(3), 60_000).unref();
const N = require(path.join(__dirname, '..', 'gravity-out', 'cyclical', 'nbody.js'));
const O = require(path.join(__dirname, '..', 'gravity-out', 'cyclical', 'octree.js'));
let s = 42 >>> 0;
const random = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const scene = (count) => {
  const w = N.newWorld({ soft: 0.05, cap: count + 8 });
  for (let c = 0; c < 6; c += 1) {
    const cx = (random() - 0.5) * 120;
    const cy = (random() - 0.5) * 120;
    for (let i = 0; i < count / 10; i += 1) {
      const r = 6 * Math.pow(random(), 2);
      const a = random() * Math.PI * 2;
      const b = Math.acos(2 * random() - 1);
      N.addBody(w, { x: cx + r * Math.sin(b) * Math.cos(a), y: cy + r * Math.sin(b) * Math.sin(a), z: r * Math.cos(b), m: 1e-4, r: 0.02 });
    }
  }
  for (let i = w.n; i < count; i += 1) {
    const r = 5 + random() * 70;
    const a = random() * Math.PI * 2;
    N.addBody(w, { x: r * Math.cos(a), y: r * Math.sin(a), z: (random() - 0.5) * 2, m: 1e-5, r: 0.02 });
  }
  return w;
};
const time = (fn, w, k = 7) => {
  for (let i = 0; i < 3; i += 1) fn(w);
  const t = [];
  for (let i = 0; i < k; i += 1) {
    const a = performance.now();
    fn(w);
    t.push(performance.now() - a);
  }
  return t.sort((a, b) => a - b)[k >> 1];
};
console.log(`${os.hostname()} (${os.cpus()[0].model.trim()})`);
for (const count of [2000, 4000, 8000]) {
  const w = scene(count);
  const pairs = time(N.allPairs, w, count > 4000 ? 3 : 7);
  const line = [`${count} bodies: all pairs ${pairs.toFixed(2)} ms`];
  for (const theta of [0.5, 0.7, 1.0]) line.push(`tree ${theta}: ${time(O.barnesHut(theta), w).toFixed(2)} ms`);
  console.log(line.join('  '));
}
