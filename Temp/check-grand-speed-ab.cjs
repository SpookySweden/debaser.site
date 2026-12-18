/*
 * GRAND SPEED, today against new, on one machine (run it through heavy-step --alone on the PC):
 * compiles grand.ts as it stood (Temp/check-grand-speed-before.ts.txt: origin/main a6aaaaf4's) and as it is, then times section 7's frame
 * (check-grand-speed-bench.cjs, time) in turns, before / after / before / after..., one fresh process each, and prints per stage
 * the median of medians and 95th percentiles of the frame and what grand.ts itself took.
 *   node Temp/check-grand-speed-ab.cjs [rounds, 3] [frames per stage, 60]
 * Both compiles go to the temp folder (the repo is not touched). Needs typescript in node_modules (the heavy-step install).
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const rounds = Number(process.argv[2] ?? 3);
const frames = process.argv[3] ?? '60';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'grand-ab-'));
const tsc = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const FILES = ['starfieldplus/sim.ts', 'starfieldplus/def.ts', 'starfieldplus/grand.ts', 'cyclical/structure.ts', 'cyclical/places.ts', 'cyclical/road.ts', 'engine.ts', 'knobs.ts'].map((f) => path.join('app', 'lib', 'backdrops', f));
const compile = (outDir, grandSource) => {
  // (The whole of app/lib, so a copy's own grand.ts sits where the rest expects it.)
  let rootDir = path.join(root, 'app', 'lib');
  let files = FILES;
  let cwd = root;
  if (grandSource !== null) {
    const copy = path.join(tmp, 'before-src');
    fs.cpSync(path.join(root, 'app', 'lib'), path.join(copy, 'app', 'lib'), { recursive: true });
    fs.writeFileSync(path.join(copy, 'app', 'lib', 'backdrops', 'starfieldplus', 'grand.ts'), fs.readFileSync(grandSource, 'utf8'));
    // (Its modules are looked for from the repo's node_modules.)
    if (!fs.existsSync(path.join(copy, 'node_modules'))) fs.symlinkSync(path.join(root, 'node_modules'), path.join(copy, 'node_modules'), 'junction');
    for (const f of ['tsconfig.json']) if (fs.existsSync(path.join(root, f))) fs.copyFileSync(path.join(root, f), path.join(copy, f));
    rootDir = path.join(copy, 'app', 'lib');
    cwd = copy;
  }
  const r = spawnSync(process.execPath, [tsc, ...files, '--outDir', outDir, '--rootDir', rootDir, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd, encoding: 'utf8' });
  if (!fs.existsSync(path.join(outDir, 'backdrops', 'starfieldplus', 'grand.js'))) {
    console.log(r.stdout, r.stderr);
    throw new Error('no compile');
  }
};
const dirs = { before: path.join(tmp, 'before'), after: path.join(tmp, 'after') };
compile(dirs.before, path.join(__dirname, 'check-grand-speed-before.ts.txt'));
compile(dirs.after, null);
if (process.argv.includes('prof')) {
  // A CPU profile of the frame, of the old grand.ts and the new: the top functions, and grand.js's lines.
  for (const which of ['before', 'after']) {
    const dir = path.join(tmp, 'prof-' + which);
    spawnSync(process.execPath, ['--cpu-prof', '--cpu-prof-dir=' + dir, path.join(__dirname, 'check-grand-speed-bench.cjs'), dirs[which], 'prof-' + which, 'time', frames], { encoding: 'utf8' });
    console.log('=== PROFILE ' + which);
    console.log(spawnSync(process.execPath, [path.join(__dirname, 'check-grand-speed-prof.cjs'), dir, '22'], { encoding: 'utf8' }).stdout);
    console.log(spawnSync(process.execPath, [path.join(__dirname, 'check-grand-speed-lines.cjs'), dir], { encoding: 'utf8' }).stdout);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}
const rows = { before: [], after: [] };
for (let round = 0; round < rounds; round += 1) {
  for (const which of ['before', 'after']) {
    const tag = `ab-${which}-${round}`;
    const r = spawnSync(process.execPath, [path.join(__dirname, 'check-grand-speed-bench.cjs'), dirs[which], tag, 'time', frames], { encoding: 'utf8' });
    if (r.status !== 0) {
      console.log(r.stdout, r.stderr);
      throw new Error('bench failed');
    }
    rows[which].push(JSON.parse(fs.readFileSync(path.join(__dirname, `gs-${tag}.json`), 'utf8')).stages);
  }
}
const med = (v) => v.slice().sort((a, b) => a - b)[v.length >> 1];
console.log(`GRAND-AB on ${os.hostname()} (${os.cpus()[0].model.trim()}), ${rounds} rounds of ${frames} frames per stage, medians of rounds:`);
console.log('stage | frame median before -> after | frame p95 before -> after | grand.ts itself before -> after (drawing, sky) | care share');
for (let stage = 0; stage < 5; stage += 1) {
  const f = (which, key) => med(rows[which].map((r) => r[stage][key]));
  console.log(`  ${stage}   | ${f('before', 'median').toFixed(2)} -> ${f('after', 'median').toFixed(2)} | ${f('before', 'p95').toFixed(2)} -> ${f('after', 'p95').toFixed(2)} | ${f('before', 'grandMedian').toFixed(2)} -> ${f('after', 'grandMedian').toFixed(2)} (draw ${f('before', 'drawMedian').toFixed(2)} -> ${f('after', 'drawMedian').toFixed(2)}, sky ${f('before', 'skyMedian').toFixed(2)} -> ${f('after', 'skyMedian').toFixed(2)}) | ${f('after', 'careShare')}`);
}
console.log(`worst stage, median: ${Math.max(...[0, 1, 2, 3, 4].map((s) => med(rows.before.map((r) => r[s].median)))).toFixed(2)} -> ${Math.max(...[0, 1, 2, 3, 4].map((s) => med(rows.after.map((r) => r[s].median)))).toFixed(2)} ms; worst p95: ${Math.max(...[0, 1, 2, 3, 4].map((s) => med(rows.before.map((r) => r[s].p95)))).toFixed(2)} -> ${Math.max(...[0, 1, 2, 3, 4].map((s) => med(rows.after.map((r) => r[s].p95)))).toFixed(2)} ms`);
fs.rmSync(tmp, { recursive: true, force: true });
