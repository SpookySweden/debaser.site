const cp = require('node:child_process');
const path = require('node:path');
cp.spawnSync(process.execPath, [path.join(__dirname, '..', '..', 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/places.ts', '--outDir', 'Temp/omega-places-out', '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });
const OUT = path.join(__dirname, '..', 'omega-places-out', 'backdrops', 'cyclical');
const R = require(path.join(OUT, 'rails.js'));
const P = require(path.join(OUT, 'places.js'));
const C = require(path.join(OUT, 'cycle.js'));
const d1s = [];
const d2s = [];
for (let n = 100; n < 120; n += 1) {
  const c = R.makeCycle(0, n, { detail: 'low' });
  for (let r = 0; r < 95; r += 1) {
    for (let col = 0; col < 190; col += 1) {
      const m = P.patchMiddle(col, r);
      const f = R.foldsAt(c, m.x, m.y);
      d1s.push(f.d1);
      d2s.push(f.d2);
    }
  }
}
const sorted = (a) => Float64Array.from(a.map((x) => (Number.isFinite(x) ? x : 1e9))).sort();
const s1 = sorted(d1s);
const s2 = sorted(d2s);
const q = (s, p) => s[Math.floor(p * (s.length - 1))];
console.log('knot (d2) quantile at 12%:', q(s2, 0.12), 'at 10%:', q(s2, 0.1), 'at 14%', q(s2, 0.14));
// threads: not knot but d1 <= Gt: want 40% of all. Search Gt.
const Gk = q(s2, 0.12);
let lo = 0;
let hi = 100;
for (let k = 0; k < 40; k += 1) {
  const mid = (lo + hi) / 2;
  let thread = 0;
  for (let i = 0; i < d1s.length; i += 1) if (!(d2s[i] <= Gk) && d1s[i] <= mid) thread += 1;
  if (thread / d1s.length < 0.4) lo = mid;
  else hi = mid;
}
console.log('Gk', Gk, 'Gt', lo, 'thread share check');
console.log('time of Gk', C.timeOfGrowth(Gk), 'time of Gt', C.timeOfGrowth(lo), 'growth(0.6)', C.growthAt(0.6), 'growth(0.85)', C.growthAt(0.85));
