// Frame cost in the flight: TODAY (8300559c) vs the BOUNCE (5b4621f0) vs the POLISH (this tree), harness ms a frame at 640x360, 3 runs each.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawnSync } = require('node:child_process');
const MAIN = process.env.DEB_MAIN || 'C:/DRIVES/G/debaser.site/node_modules';
const harness = require('./motion-harness.cjs');
const TMP = path.join('Temp', 'api-lane', 'cost-tmp');
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
function compile(lib, out) {
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(lib, 'backdrops', 'cyclical', f));
  spawnSync(process.execPath, [MAIN + '/typescript/bin/tsc', ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
}
function version(name, sha) {
  const lib = path.join(TMP, name + '-lib');
  fs.cpSync(path.join('app', 'lib'), lib, { recursive: true });
  if (sha) fs.writeFileSync(path.join(lib, 'backdrops', 'cyclical', 'darkmatter.ts'), spawnSync('git', ['show', `${sha}:app/lib/backdrops/cyclical/darkmatter.ts`], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout);
  compile(lib, path.join(TMP, name + '-out'));
  return path.join(TMP, name + '-out');
}
const dirs = { today: version('today', '8300559c'), bounce: version('bounce', '5b4621f0'), polish: version('polish', null) };
function run(dir, skip = 20) {
  const h = harness(dir, 1169, [640, 360]);
  h.at(0);
  for (let i = 0; i < skip; i += 1) h.frame(100);
  const t0 = process.hrtime.bigint();
  const N = 120;
  for (let i = 0; i < N; i += 1) h.frame(100);
  return Number(process.hrtime.bigint() - t0) / 1e6 / N;
}
const res = { today: [], bounce: [], polish: [], 'today-infant(20-32s)': [] };
for (let r = 0; r < 3; r += 1) for (const k of Object.keys(res)) res[k].push(k.startsWith('today-infant') ? run(dirs.today, 200) : run(dirs[k]));
console.log(os.cpus()[0].model, os.hostname());
for (const k of Object.keys(res)) console.log(k.padEnd(7), 'ms a frame over flight seconds 2-14 (640x360, 3 runs):', res[k].map((v) => v.toFixed(2)).join(' '));
