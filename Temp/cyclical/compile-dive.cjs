// The dive's own compile into Temp/cyclical/dive-plant-out (as mutate-dive.cjs does), alone: for the picture scripts.
//   node Temp/cyclical/compile-dive.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.CYCLICAL_DIVE_OUT ?? path.join(__dirname, 'dive-plant-out');
const tsc = spawnSync(
  'npx',
  [
    'tsc',
    'app/lib/backdrops/cyclical/dive.ts',
    'app/lib/backdrops/cyclical/def.ts',
    'app/lib/backdrops/starfieldplus/def.ts',
    'app/lib/backdrops/backdrop.worker.ts',
    'app/lib/backdrops/knobs.ts',
    'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict',
  ],
  { cwd: ROOT, encoding: 'utf8', shell: true },
);
console.log(tsc.status === 0 ? 'compile-dive: ok' : `compile-dive: failed\n${tsc.stdout}${tsc.stderr}`);
process.exit(tsc.status === 0 ? 0 : 2);
