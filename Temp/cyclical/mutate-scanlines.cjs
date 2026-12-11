// Luke's scan lines (R1206-17, 2026-12-06: "cyclical has these kind of scan lines when viewing ... from top to bottom, as the
// pixels update"), shown red and as a frame strip. The old draw (each band of the goo painted straight onto the shown picture,
// from the counts as they are that frame, since push 2's 82e0a8a7) is planted back into a copy of the compile, and
// Temp/check-cyclical.cjs must fail on it; then the strip of shown frames (frame:first-last changed row) before and after.
// Light: Node only, a minute or two. node Temp/cyclical/mutate-scanlines.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, '..', 'cyclical-out');
const MUT = path.join(__dirname, '..', 'cyclical-mut');
const CHECK = path.join(__dirname, '..', 'check-cyclical.cjs');
const files = ['rails', 'cycle', 'sim', 'def', 'readout'].map((f) => `app/lib/backdrops/cyclical/${f}.ts`);
const tsc = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), ...files, '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'inherit' });
if (tsc.status !== 0) process.exit(2);
const strip = (run) => /goo strip[^\n]*/.exec(run.stdout)?.[0]?.trim() ?? '(no strip)';
const frame = (run) => /frame at HIGH[^\n]*/.exec(run.stdout)?.[0]?.trim() ?? '(no frame line)';
const why = (run) => /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
const env = (out) => ({ ...process.env, CYCLICAL_OUT: out, CYCLICAL_GOO_STRIP: '1' });

const clean = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: env(OUT) });
console.log(`AFTER (drawn behind, swapped in whole): ${clean.status === 0 ? 'green' : `RED: ${why(clean).slice(0, 200)}`}`);
console.log(`  ${strip(clean)}\n  ${frame(clean)}`);

fs.rmSync(MUT, { recursive: true, force: true });
fs.cpSync(OUT, MUT, { recursive: true });
const file = path.join(MUT, 'cyclical', 'sim.js');
const original = fs.readFileSync(file, 'utf8');
const planted = original.replace('state.gooFrozen, state.gooBack, view.bx, view.by);', 'state.density, state.gooLayer, view.bx, view.by);').replace(/state\.gooLayer = state\.gooBack;/, '');
if (planted === original || planted.includes('state.gooLayer = state.gooBack;')) {
  console.log('MISSING: the back picture is not in the compile');
  process.exit(1);
}
fs.writeFileSync(file, planted);
const old = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: env(MUT) });
console.log(`BEFORE (the old draw planted back): ${old.status === 0 ? 'STILL GREEN' : `red: ${why(old).slice(0, 260)}`}`);
console.log(`  ${strip(old)}\n  ${frame(old)}`);
fs.rmSync(MUT, { recursive: true, force: true });
const ok = clean.status === 0 && old.status !== 0;
console.log(ok ? 'mutate-scanlines: green as it is, red with the old draw' : 'mutate-scanlines: FAILED');
process.exit(ok ? 0 : 1);
