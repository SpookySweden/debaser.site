// UV1a's frame cost at the sizes visitors see (coordinator-1218): the web at the busiest knot found over twelve moments, at zoom 24, 32
// and 40, stamps on against BASE (5c687ab9's sim.ts and stamps.ts, before the hook), medians of 40 frames, the two copies taken in turn.
// Sizes in cells: GRID 4 (the default) makes a 1280-wide window 320x180 and a 1920-wide one 480x270; GRID 2 (the finest) 640x360 and
// 960x540. Run alone: heavy-step CYCLICAL --alone -- node Temp/cyclical/uv1a/cost-uv1a.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..', '..');
const TMP = path.join(ROOT, 'Temp', 'uv1a-cost-tmp');
const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const compile = (lib, out) => {
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(lib, 'backdrops', 'cyclical', f));
  spawnSync(process.execPath, [tsc, ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
  if (!fs.existsSync(path.join(out, 'backdrops', 'cyclical', 'sim.js'))) throw new Error(`the compile of ${lib} made nothing`);
};
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const baseLib = path.join(TMP, 'base-lib');
fs.cpSync(path.join(ROOT, 'app', 'lib'), baseLib, { recursive: true });
for (const f of ['sim.ts', 'stamps.ts']) fs.writeFileSync(path.join(baseLib, 'backdrops', 'cyclical', f), execFileSync('git', ['show', `5c687ab9:app/lib/backdrops/cyclical/${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }));
const baseOut = path.join(TMP, 'base-out');
const mineOut = path.join(TMP, 'mine-out');
compile(baseLib, baseOut);
compile(path.join(ROOT, 'app', 'lib'), mineOut);
const harness = require(path.join(ROOT, 'Temp', 'api-lane', 'bounce-r5', 'motion-harness.cjs'));
const rel = (o) => path.relative(ROOT, o);

// The busiest knot: over twelve moments, the cell of a 24 by 12 grid over the universe with the most galaxies.
const finder = harness(rel(mineOut), 1169, [320, 180]);
let best = { count: -1 };
for (let q = 0; q < 12; q += 1) {
  const f = 0.08 + q * 0.075;
  finder.at(f);
  const { rails, cycle } = finder.state.cosmos;
  const grid = new Float64Array(24 * 12);
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    grid[Math.min(11, Math.max(0, Math.floor(rails.matterY[i] * 24))) * 24 + Math.min(23, Math.max(0, Math.floor(rails.matterX[i] * 24)))] += 1;
  }
  for (let g = 0; g < grid.length; g += 1) if (grid[g] > best.count) best = { f, x: ((g % 24) + 0.5) / 24, y: (Math.floor(g / 24) + 0.5) / 24, count: grid[g] };
}
console.log(`busiest knot: ${best.count} galaxies at moment ${best.f.toFixed(3)} (${best.x.toFixed(3)}, ${best.y.toFixed(3)})`);

const median = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
const p95 = (a) => [...a].sort((p, q) => p - q)[Math.floor(a.length * 0.95)];
for (const size of [[320, 180], [480, 270], [640, 360], [960, 540]]) {
  const hB = harness(rel(baseOut), 1169, size);
  const hM = harness(rel(mineOut), 1169, size);
  const line = [];
  for (const z of [24, 32, 40]) {
    for (const hh of [hB, hM]) {
      hh.at(best.f);
      const root = hh.state.cosmos.root;
      const to = { ...root.cam, x: best.x, y: best.y, z };
      Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
      for (let k = 0; k < 5; k += 1) hh.frame(16);
    }
    const tb = [];
    const tm = [];
    for (let k = 0; k < 40; k += 1) {
      for (const [hh, out] of [[hB, tb], [hM, tm]]) {
        const t0 = process.hrtime.bigint();
        hh.frame(0);
        out.push(Number(process.hrtime.bigint() - t0) / 1e6);
      }
    }
    const stamped = hM.state.cosmos.crowd.stamped;
    line.push(`z${z}: base ${median(tb).toFixed(2)} / stamps ${median(tm).toFixed(2)} ms (+${(median(tm) - median(tb)).toFixed(2)}; 95th ${p95(tb).toFixed(2)} / ${p95(tm).toFixed(2)}; ${stamped} stamped)`);
  }
  console.log(`${size[0]}x${size[1]}: ${line.join('  ')}`);
}
fs.rmSync(TMP, { recursive: true, force: true });
