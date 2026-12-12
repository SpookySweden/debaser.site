// C6's "the build before and after, compared": 5 cycles made by a ref's rails (before) and by this tree's (after); every dot's
// swallow, ignite and owner must be the same, and which hole moved its born how much. Then the C6 check compiled and run.
//   node Temp/cyclical/c6-same.cjs [ref]
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ref = process.argv[2] || '0ee71953';
const root = path.resolve('Temp/cyclical/c6-same');
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(path.join(root, 'src'), { recursive: true });
execFileSync('git', ['archive', '--output', path.join(root, 'src', 'lib.tar'), ref, 'app/lib']);
execFileSync('tar', ['-xf', 'lib.tar'], { cwd: path.join(root, 'src') });
const tsc = (files, out, rootDir) => {
  const r = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', out, '--rootDir', rootDir, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
  if (r.status !== 0) console.log(`tsc: ${(r.stdout + r.stderr).slice(0, 800)}`);
};
tsc([path.join(root, 'src/app/lib/backdrops/cyclical/rails.ts')], path.join(root, 'before'), path.join(root, 'src/app/lib'));
tsc(['app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/cosmology.ts', 'app/lib/backdrops/cyclical/phase-layer.ts'], path.join(root, 'after'), 'app/lib');
const A = require(path.join(root, 'before/backdrops/cyclical/rails.js'));
const B = require(path.join(root, 'after/backdrops/cyclical/rails.js'));
let differ = 0;
let dots = 0;
let moved = 0;
for (const n of [2001, 2002, 2003, 2010, 2025]) {
  const a = A.makeCycle(0, n);
  const b = B.makeCycle(0, n);
  for (let i = 0; i < a.matter.n; i += 1) {
    dots += 1;
    if (a.swallow[i] !== b.swallow[i] || a.ignite[i] !== b.ignite[i] || a.owner[i] !== b.owner[i]) {
      if (differ < 5) console.log(`cycle ${n} dot ${i}: swallow ${a.swallow[i]} -> ${b.swallow[i]}, ignite ${a.ignite[i]} -> ${b.ignite[i]}, owner ${a.owner[i]} -> ${b.owner[i]}`);
      differ += 1;
    }
  }
  for (let h = 0; h < a.holes.length; h += 1) if (a.holes[h].born !== b.holes[h].born) moved += 1;
  if (a.takes.length !== b.takes.length || a.takes.some((t, h) => t.length !== b.takes[h].length || t.some((x, k) => x !== b.takes[h][k]))) console.log(`cycle ${n}: what the holes take differs`);
}
console.log(`${ref} against this tree: ${dots} dots over 5 cycles, ${differ} with a different swallow, ignite or owner; ${moved} holes born earlier`);
const run = spawnSync(process.execPath, ['Temp/check-omega-seeds.cjs'], { encoding: 'utf8', env: { ...process.env, SEEDS_OUT: path.join(root, 'after/backdrops') } });
console.log(`check-omega-seeds exit ${run.status}: ${(run.stdout + run.stderr).trim().split('\n').slice(0, 3).join(' | ').slice(0, 600)}`);
