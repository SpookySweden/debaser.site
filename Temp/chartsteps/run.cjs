// M4d: the base (the twigs branch, 96bbfdf4, taken from git) and this tree, compiled, snapshotted and compared. One heavy step:
//   node Temp/chartsteps/run.cjs            (base and now, then compare)
//   node Temp/chartsteps/run.cjs base       (the base snapshot only)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const HERE = __dirname;
const ROOT = path.resolve(HERE, '..', '..');
const BASE = '96bbfdf4';
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' && cmd === 'npx', ...opts });
  if (opts.quiet !== true && r.stdout) process.stdout.write(r.stdout);
  if (r.status !== 0) {
    process.stdout.write(`${r.stdout ?? ''}${r.stderr ?? ''}`);
    throw new Error(`failed: ${cmd} ${args.join(' ')}`);
  }
  return r;
};
const compile = (from, out) => {
  const src = path.join(from, 'cyclical');
  // tsc reports type errors it can't judge without the whole project; the JS is still emitted, which is all the snapshot needs.
  spawnSync('npx', ['tsc', path.join(src, 'structure.ts'), path.join(src, 'chart.ts'), path.join(src, 'skeleton.ts'), '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32', stdio: 'ignore' });
  if (!fs.existsSync(path.join(out, 'cyclical', 'structure.js'))) throw new Error(`no compile in ${out}`);
};
const baseTree = path.join(HERE, 'base');
fs.rmSync(baseTree, { recursive: true, force: true });
fs.mkdirSync(baseTree, { recursive: true });
const tar = path.join(HERE, 'base.tar');
run('git', ['archive', BASE, '-o', 'Temp/chartsteps/base.tar', 'app/lib/backdrops']);
run('tar', ['-xf', 'Temp/chartsteps/base.tar', '-C', 'Temp/chartsteps/base']);
fs.rmSync(tar, { force: true });
compile(path.join(baseTree, 'app', 'lib', 'backdrops'), path.join(HERE, 'base-out'));
run(process.execPath, [path.join(HERE, 'snap.cjs'), path.join(HERE, 'base-out'), path.join(HERE, 'base-snap.json')]);
if (process.argv[2] !== 'base') {
  compile(path.join(ROOT, 'app', 'lib', 'backdrops'), path.join(HERE, 'now-out'));
  run(process.execPath, [path.join(HERE, 'snap.cjs'), path.join(HERE, 'now-out'), path.join(HERE, 'now-snap.json')]);
  const r = spawnSync(process.execPath, [path.join(HERE, 'compare.cjs'), path.join(HERE, 'base-snap.json'), path.join(HERE, 'now-snap.json')], { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(r.stdout);
  process.exit(r.status ?? 1);
}
