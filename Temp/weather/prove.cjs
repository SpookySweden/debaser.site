// Builds copies and runs the storms checks: `node Temp/weather/prove.cjs <print|red|green>`.
//  print: compiles origin/main's code, prints the four STARFIELDPLUS picture prints (main's own).
//  red:   HEAD's code (before this run's storms.ts fix) against the storms check; and a copy where plain STARFIELDPLUS is given
//         the storms (`features.omega` -> true) against both storms and weather-time checks.
//  green: the working tree against both.
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', '..');
const work = path.join(root, 'Temp', 'weather', 'build');
const FILES = ['bodies', 'layers', 'air', 'sim', 'def'].map((f) => `app/lib/backdrops/starfieldplus/${f}.ts`).concat(['app/lib/backdrops/engine.ts', 'app/lib/backdrops/knobs.ts', 'app/lib/backdrops/starfieldplus/storms.ts']);
const run = (cmd, args, opts = {}) => cp.spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
const compile = (src, out) => {
  fs.rmSync(out, { recursive: true, force: true });
  const r = run(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), ...FILES.map((f) => path.join(src, f)), '--outDir', out, '--rootDir', path.join(src, 'app/lib'), '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop']);
  if (!fs.existsSync(path.join(out, 'backdrops/starfieldplus/sim.js'))) throw new Error('compile failed: ' + r.stdout.slice(0, 800));
};
const archive = (ref, dir) => {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tar = path.join(work, 'x.tar');
  run('git', ['archive', '-o', tar, ref, 'app/lib']);
  run('tar', ['-xf', 'x.tar', '-C', path.relative(work, dir)], { cwd: work });
};
const check = (name, out, env = {}) => {
  const r = run(process.execPath, [path.join(root, 'Temp', name), out], { env: { ...process.env, ...env } });
  console.log(`--- ${name} on ${path.basename(out)}: exit ${r.status}\n${(r.stdout + r.stderr).split('\n').slice(0, 14).join('\n')}`);
};
fs.mkdirSync(work, { recursive: true });
const mode = process.argv[2];
if (mode === 'print') {
  archive('origin/main', path.join(work, 'main-src'));
  compile(path.join(work, 'main-src'), path.join(work, 'main-out'));
  check('check-starfield-storms.cjs', path.join(work, 'main-out'), { FROZEN_PRINT: '1' });
} else if (mode === 'red') {
  archive('HEAD', path.join(work, 'head-src'));
  compile(path.join(work, 'head-src'), path.join(work, 'head-out'));
  check('check-starfield-storms.cjs', path.join(work, 'head-out'));
  compile(root, path.join(work, 'mut-out'));
  const sim = path.join(work, 'mut-out/backdrops/starfieldplus/sim.js');
  const text = fs.readFileSync(sim, 'utf8');
  console.log('mutations:', (text.match(/features\.omega/g) ?? []).length);
  fs.writeFileSync(sim, text.replace(/state\.features\.omega/g, 'true').replace(/\bfeatures\.omega\b/g, 'true'));
  check('check-starfield-storms.cjs', path.join(work, 'mut-out'));
  check('check-starfield-weather-time.cjs', path.join(work, 'mut-out'));
} else {
  compile(root, path.join(work, 'tree-out'));
  check('check-starfield-storms.cjs', path.join(work, 'tree-out'));
  check('check-starfield-weather-time.cjs', path.join(work, 'tree-out'));
}
