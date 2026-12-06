/*
 * TERRAIN T1 timing (R1206-09): how long one `sample` takes, at the footprints the stages ask for. Run alone, through
 * heavy-step --alone --worker-only; compiles its own copy first (into Temp/terrain/speed-out), so it runs on any machine.
 *   node Temp/terrain/sample-speed.cjs
 */
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..', '..');
const out = path.join(__dirname, 'speed-out');
execFileSync(process.execPath, [path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
  'app/lib/backdrops/starfieldplus/terrain/index.ts', 'app/lib/backdrops/starfieldplus/bodies.ts', 'app/lib/backdrops/starfieldplus/universe.ts',
  '--outDir', out, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
  { cwd: root, stdio: 'inherit' });
const dir = path.join(out, 'backdrops', 'starfieldplus');
const T = require(path.join(dir, 'terrain', 'index.js'));
const B = require(path.join(dir, 'bodies.js'));
const U = require(path.join(dir, 'universe.js'));
const all = B.makeBodies(U.makeUniverse());
const pick = (kind) => { for (const e of all) for (const b of e.bodies) { const w = T.makeWorld(b, e.suns[0]); if (w.kind === kind) return w; } };
const points = T.fibonacci(20000);
const STAGES = [['ORBIT (full globe, 456 cells)', 2 / 250], ['ATMOSPHERE', 3e-4], ['SKY', 3e-5], ['TERRAIN', 3e-6], ['SURFACE', 2e-7]];
console.log(`machine: ${os.hostname()} (${os.cpus()[0].model})`);
for (const kind of ['temperate', 'airless']) {
  const w = pick(kind);
  for (const [name, fp] of STAGES) {
    for (const slope of [false, true]) {
      let sink = 0;
      for (let n = 0; n < 20000; n += 1) sink += T.sample(w, points[n * 3], points[n * 3 + 1], points[n * 3 + 2], fp, slope);
      const runs = 5;
      const t0 = process.hrtime.bigint();
      for (let r = 0; r < runs; r += 1) for (let n = 0; n < 20000; n += 1) sink += T.sample(w, points[n * 3], points[n * 3 + 1], points[n * 3 + 2], fp, slope);
      const us = Number(process.hrtime.bigint() - t0) / 1000 / (runs * 20000);
      console.log(`${kind.padEnd(10)} ${name.padEnd(30)} ${slope ? 'with slope' : 'height   '}  ${us.toFixed(2)} us${sink === 42 ? '!' : ''}`);
    }
  }
}
