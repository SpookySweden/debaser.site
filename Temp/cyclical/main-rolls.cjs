// check-omega-rolls on origin/main's code (for comparison with this branch): main's app/lib exported to a temp folder, compiled
// as the check's header says, the check run against it (OMEGA_ROLLS_OUT). Log Temp/cyclical/rolls-main.log.
//   node Temp/cyclical/main-rolls.cjs [ref]
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ref = process.argv[2] || 'origin/main';
const tag = ref.replace(/[^a-zA-Z0-9]/g, '-');
const dir = path.resolve(`Temp/cyclical/main-src-${tag}`);
const out = path.resolve(`Temp/cyclical/main-rolls-out-${tag}`);
fs.rmSync(dir, { recursive: true, force: true });
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const tar = path.join(dir, 'lib.tar');
execFileSync('git', ['archive', '--output', tar, ref, 'app/lib']);
execFileSync('tar', ['-xf', 'lib.tar'], { cwd: dir });
const lib = path.join(dir, 'app/lib/backdrops');
const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'starfieldplus/def.ts', 'knobs.ts', 'wheel.ts', 'engine.ts'].map((f) => path.join(lib, f));
const tsc = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', out, '--rootDir', path.join(dir, 'app/lib'), '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { encoding: 'utf8' });
if (tsc.status !== 0) console.log(`tsc: ${(tsc.stdout + tsc.stderr).slice(0, 600)}`);
const run = spawnSync(process.execPath, ['Temp/check-omega-rolls.cjs'], { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, OMEGA_ROLLS_OUT: out } });
fs.writeFileSync(`Temp/cyclical/rolls-${tag}.log`, `${ref} ${execFileSync('git', ['rev-parse', '--short', ref], { encoding: 'utf8' }).trim()}\n${run.stdout}${run.stderr}`);
console.log(`exit ${run.status}`);
console.log((run.stdout + run.stderr).trim().split('\n').slice(-6).join('\n').slice(0, 1500));
