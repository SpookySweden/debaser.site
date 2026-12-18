// Diagnosis (not a check): check-omega-event-momentum's picture at the pulse. Compiles app/lib (or argv[2]) and reports the
// holes there and whether the ring's light lands: the frame at the pulse's peak against the same frame with the pulse's
// ring light taken out (PULSE 0 in a copy).
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const tsc = require.resolve('typescript/bin/tsc');
const compile = (lib, out) => {
  fs.rmSync(out, { recursive: true, force: true });
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(lib, 'backdrops', 'cyclical', f));
  spawnSync(process.execPath, [tsc, ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
};
const TMP = path.join(ROOT, 'Temp', 'cyclical', 'momentum', 'probe-' + (process.argv[3] || 'now'));
fs.rmSync(TMP, { recursive: true, force: true });
const lib = path.join(TMP, 'lib');
const SRC = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'app', 'lib');
fs.cpSync(SRC, lib, { recursive: true });
const darkLib = path.join(TMP, 'dark-lib');
fs.cpSync(SRC, darkLib, { recursive: true });
const sim = path.join(darkLib, 'backdrops', 'cyclical', 'sim.ts');
fs.writeFileSync(sim, fs.readFileSync(sim, 'utf8').replace('const PULSE = 0.75;', 'const PULSE = 0;'));
compile(lib, path.join(TMP, 'out'));
compile(darkLib, path.join(TMP, 'dark-out'));
const harness = require(path.join(ROOT, 'Temp', 'api-lane', 'bounce-r5', 'motion-harness.cjs'));
const rel = (o) => path.relative(ROOT, o);
const CYCLE = 1169;
const LEN = 3_600_000;
const hA = harness(rel(path.join(TMP, 'out')), CYCLE, [320, 180]);
const hD = harness(rel(path.join(TMP, 'dark-out')), CYCLE, [320, 180]);
const { S, C } = hA.mods;
const pulseAt = C.CYCLE_EPOCH + S.realmStart(Math.floor((CYCLE * LEN + 0.56 * LEN) / 80_000) + 1);
hA.atMs(pulseAt - 600);
hD.atMs(pulseAt - 600);
let worst = 0;
let at = 0;
for (let t = pulseAt - 600 + 8 * 16; t < pulseAt + 1500; t += 16) {
  const a = hA.frame(16);
  const d = hD.frame(16);
  let e = 0;
  for (let i = 0; i < a.length; i += 1) e += Math.abs(a[i] - d[i]);
  if (e > worst) [worst, at] = [e, t + 16 - pulseAt];
}
const st = hA.state;
const cos = st.cosmos;
const rails = cos.rails;
const holes = rails.holeMass ? Array.from(rails.holeMass).filter((m) => m > 0).length : 'no holeMass';
process.stdout.write(`rung ${st.rung}; f ${rails.f?.toFixed?.(4)}; holes with mass ${holes} of ${cos.cycle.holes?.length}; glow at peak ${S.realmGlow(pulseAt + 166).toFixed(3)}\n`);
process.stdout.write(`the ring's light: largest frame difference ${worst} at ${at} ms into the pulse\n`);
process.stdout.write(`view keys: ${Object.keys(cos.root ?? {}).slice(0, 30).join(',')}\n`);
