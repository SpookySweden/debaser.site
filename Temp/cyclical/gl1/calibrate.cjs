// GL1 calibration: counts by place through the hour, raw pulls, nearest distances, timing. Compiles surroundings.ts first.
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const OUT = path.join(ROOT, 'Temp', 'cyclical', 'gl1', 'out');
if (!process.argv.includes('--no-build')) execFileSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/backdrops/cyclical/surroundings.ts', 'app/lib/backdrops/cyclical/readout.ts',
  '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const C = path.join(OUT, 'backdrops/cyclical');
const rails = require(path.join(C, 'rails.js'));
const sur = require(path.join(C, 'surroundings.js'));
const places = require(path.join(C, 'places.js'));
for (const n of [5, 350]) {
  const cycle = rails.makeCycle(0, n, { detail: 'low' });
  const pl = places.placesOf(cycle);
  let t0 = Date.now();
  const pr = rails.patchRailsOf(cycle);
  console.log(`n=${n} patchRails ${Date.now() - t0} ms, holes ${cycle.holes.length}`);
  for (const f of [0.05, 0.3, 0.5, 0.65, 0.8]) {
    const by = { void: [], thread: [], knot: [] };
    const raws = [];
    const near = [];
    t0 = Date.now();
    for (let p = 0; p < pr.n; p += 37) {
      const s = sur.surroundingsOf(cycle, f, p);
      if (s.gone) continue;
      by[s.place].push(s.count);
      if (s.pull) raws.push(-Math.log(1 - Math.min(0.999999, s.pull.strength)));
      if (s.nearest.length) near.push(s.nearest[0].distance * 93e9);
    }
    const ms = (Date.now() - t0) / Math.ceil(pr.n / 37);
    const q = (a, k) => { const b = [...a].sort((x, y) => x - y); return b.length ? +b[Math.floor(k * (b.length - 1))].toFixed(2) : NaN; };
    const line = Object.entries(by).map(([k, a]) => `${k} n${a.length} med ${q(a, 0.5)} p10 ${q(a, 0.1)} p90 ${q(a, 0.9)}`).join(' | ');
    console.log(`  f=${f} ${line} || raw pull p10 ${q(raws, 0.1)} med ${q(raws, 0.5)} p90 ${q(raws, 0.9)} p99 ${q(raws, 0.99)} || near LY med ${q(near, 0.5).toExponential(2)} || ${ms.toFixed(2)} ms each`);
  }
}
