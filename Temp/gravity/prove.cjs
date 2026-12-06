/**
 * The GRAVITY lane's red-first proof, in ONE call (docs/sessions.md, the heavy-step card, line 1):
 *   node Temp/gravity/prove.cjs nbody|octree|gpu
 * 1. red: the check run against an empty compile folder fails (the module is not there);
 * 2. each planted bug: a copy of the sources with one change, compiled on its own, must make the check fail on the
 *    assertion named for it;
 * 3. green: the real sources compiled to the check's own folder, and the check passes.
 * Writes only under Temp/gravity/plant/ and the check's compile folder. Exits 1 if any step goes the wrong way.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'app', 'lib', 'backdrops');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const PLANT = path.join(__dirname, 'plant');

const SUITES = {
  nbody: {
    check: 'Temp/check-cyclical-nbody.cjs',
    out: 'Temp/gravity-out',
    entry: 'cyclical/nbody.ts',
    files: ['cyclical/nbody.ts', 'starfieldplus/powers.ts', 'starfieldplus/universe.ts'],
    plants: [
      {
        name: 'euler',
        why: 'Euler instead of leapfrog',
        file: 'cyclical/nbody.ts',
        edits: [
          [
            '    vx[i] += ax[i] * half; // kick\n    vy[i] += ay[i] * half;\n    vz[i] += az[i] * half;\n    x[i] += vx[i] * h; // drift\n    y[i] += vy[i] * h;\n    z[i] += vz[i] * h;',
            '    x[i] += vx[i] * h; // drift\n    y[i] += vy[i] * h;\n    z[i] += vz[i] * h;\n    vx[i] += ax[i] * h; // kick\n    vy[i] += ay[i] * h;\n    vz[i] += az[i] * h;',
          ],
          ['    vx[i] += ax[i] * half; // kick again\n    vy[i] += ay[i] * half;\n    vz[i] += az[i] * half;', ''],
        ],
        expect: /energy stays/,
      },
      {
        name: 'merge-momentum',
        why: 'a merge adds the mass but not the momentum',
        file: 'cyclical/nbody.ts',
        edits: [['w.vx[keep] = m > 0 ? (w.vx[keep] * mk + w.vx[eat] * me) / m : w.vx[keep];', 'w.vx[keep] = w.vx[keep];']],
        expect: /momentum/,
      },
      {
        name: 'rewind-skips-merge',
        why: 'rewind leaves a merged body merged',
        file: 'cyclical/nbody.ts',
        edits: [['  w.n = s.n;\n  w.time = s.time;', '  w.n = Math.min(w.n, s.n);\n  w.time = s.time;']],
        expect: /rewinding undoes the merge/,
      },
      {
        name: 'path-wrong-start',
        why: 'the aim line drawn from the wrong start (one step ahead)',
        file: 'cyclical/nbody.ts',
        edits: [['const thrownId = addBody(s, body);', 'const thrownId = addBody(s, { ...body, x: body.x + (body.vx ?? 0) * h });']],
        expect: /predicted path/,
      },
      {
        name: 'cap-ignored',
        why: 'the substep cap ignored',
        file: 'cyclical/nbody.ts',
        edits: [['  let steps = Math.min(asked, limits.most);\n  let capped = asked > limits.most;', '  let steps = asked;\n  let capped = false;']],
        expect: /never runs more than the cap/,
      },
    ],
  },
};

function run(args, env) {
  return spawnSync(process.execPath, args, { cwd: ROOT, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function compile(srcRoot, outDir, entry) {
  const r = run([TSC, path.join(srcRoot, entry), '--outDir', outDir, '--rootDir', srcRoot, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strictNullChecks']);
  if (r.status !== 0) throw new Error(`compile failed:\n${r.stdout}\n${r.stderr}`);
}

const which = process.argv[2];
const suite = SUITES[which];
if (!suite) {
  console.error(`usage: node Temp/gravity/prove.cjs ${Object.keys(SUITES).join('|')}`);
  process.exit(2);
}
let wrong = 0;
const say = (ok, line) => {
  if (!ok) wrong += 1;
  console.log(`${ok ? 'OK  ' : 'BAD '} ${line}`);
};
const t0 = Date.now();

// 1. Red: no module.
{
  const empty = path.join(PLANT, `${which}-empty`);
  fs.rmSync(empty, { recursive: true, force: true });
  fs.mkdirSync(empty, { recursive: true });
  const r = run([suite.check], { GRAVITY_OUT: empty });
  say(r.status !== 0 && /Cannot find module/.test(r.stderr), `red: with no compiled module the check fails (exit ${r.status})`);
}

// 2. Each planted bug, caught by its own assertion.
for (const plant of suite.plants) {
  const dir = path.join(PLANT, `${which}-${plant.name}`);
  fs.rmSync(dir, { recursive: true, force: true });
  const src = path.join(dir, 'src');
  for (const file of suite.files) {
    let text = fs.readFileSync(path.join(SRC, file), 'utf8').replace(/\r\n/g, '\n');
    if (file === plant.file) {
      for (const [from, to] of plant.edits) {
        const at = text.indexOf(from);
        if (at < 0 || text.indexOf(from, at + 1) >= 0) throw new Error(`plant ${plant.name}: the text to change is not there exactly once:\n${from}`);
        text = text.slice(0, at) + to + text.slice(at + from.length);
      }
    }
    fs.mkdirSync(path.dirname(path.join(src, file)), { recursive: true });
    fs.writeFileSync(path.join(src, file), text);
  }
  compile(src, path.join(dir, 'out'), suite.entry);
  const r = run([suite.check], { GRAVITY_OUT: path.join(dir, 'out') });
  const failure = (r.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [r.stderr.split('\n').find((l) => l.trim()) || ''])[0].replace(/\s+/g, ' ').slice(0, 220);
  say(r.status !== 0 && plant.expect.test(r.stderr), `planted (${plant.why}): caught -> ${failure}`);
}

// 3. Green.
{
  compile(SRC, path.join(ROOT, suite.out), suite.entry);
  const r = run([suite.check], {});
  process.stdout.write(r.stdout.replace(/^/gm, '     '));
  if (r.status !== 0) process.stdout.write(r.stderr);
  say(r.status === 0, `green: the real ${which} passes its check`);
}

console.log(`${wrong === 0 ? 'PROVED' : 'NOT PROVED'}: ${which}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(wrong === 0 ? 0 : 1);
