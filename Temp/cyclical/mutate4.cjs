// Push 4's check, shown red (R1205-12): each mutation breaks one thing push 4 promises in a copy of the compile, and the check
// must fail on it. Light: Node only, under a minute a mutation (the check stops at its first failure). Compile first (the
// check's own tsc line, or `npm run checks -- --only check-cyclical`). node Temp/cyclical/mutate4.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 15 * 60_000).unref();
const OUT = path.join(__dirname, '..', 'cyclical-out');
const MUT = path.join(__dirname, '..', 'cyclical-mut');
// The check's own compile first, so it mutates this tree's code (on whichever machine runs it).
const ROOT = path.join(__dirname, '..', '..');
const files = ['rails', 'cycle', 'sim', 'def', 'readout'].map((f) => `app/lib/backdrops/cyclical/${f}.ts`);
const tsc = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), ...files, '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'inherit' });
if (tsc.status !== 0) process.exit(2);
// The unmutated check must pass first, or a red proves nothing.
const clean = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical.cjs')], { encoding: 'utf8' });
if (clean.status !== 0) {
  console.log(`the check is red before any mutation: ${clean.stderr.split('\n').find((l) => l.includes('Error')) ?? ''}`);
  process.exit(2);
}
console.log('unmutated: green');
const MUTATIONS = [
  { name: 'SPREAD ignored: every pane at the main moment', file: 'cyclical/sim.js', from: "offset: values.spread === 'step' ? 0 : i / k,", to: 'offset: 0,' },
  { name: 'every pane the main timeline, not its siblings', file: 'cyclical/sim.js', from: 'u: i,', to: 'u: 0,' },
  { name: 'no shared budget: every pane all the dots', file: 'cyclical/sim.js', from: 'share: 1 / k,', to: 'share: 1,' },
  { name: 'the pulse at POINT B too', file: 'cyclical/sim.js', from: '? pulse * PULSE : 0;', to: '? pulse * PULSE : pulse * PULSE;' },
  { name: 'each pane pulses on its own frame', file: 'cyclical/sim.js', from: 'renderPane(pane, buf, palette, { ...env, w: bw, h: bh }, pulse);', to: 'renderPane(pane, buf, palette, { ...env, w: bw, h: bh }, i === 0 ? pulse : 0);' },
  { name: 'PBH SPREAD knob not passed on', file: 'cyclical/sim.js', from: "return values.pbh === 'narrow' ? 0 : values.pbh === 'wide' ? 1 : 0.5;", to: 'return 0.5;' },
  { name: 'the readout\'s pane lines all at the main moment', file: 'cyclical/readout.js', from: 'inStep ? 0 : i / panes', to: '0' },
  { name: 'a tall pane drawn upright', file: 'cyclical/sim.js', from: 'const turned = k > 1 &&', to: 'const turned = false &&' },
  { name: 'the pulse ignores reduced motion', file: 'cyclical/sim.js', from: 'env.still === true ? 0 :', to: 'false ? 0 :' },
  { name: 'no divider', file: 'cyclical/sim.js', from: 'for (let y = 0; y < h; y += 2)\n            pixels[y * w + x] = ink;', to: 'for (let y = 0; y < h; y += 2)\n            ;' },
];
let bad = 0;
// MUTATE_ONLY=<words>: only the mutations whose name holds them (to show one new plant red without the whole run).
const only = process.env.MUTATE_ONLY;
for (const m of MUTATIONS.filter((x) => only === undefined || x.name.includes(only))) {
  fs.rmSync(MUT, { recursive: true, force: true });
  fs.cpSync(OUT, MUT, { recursive: true });
  const file = path.join(MUT, m.file);
  const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (!src.includes(m.from)) {
    console.log(`MISSING ${m.name}: "${m.from}" not in ${m.file}`);
    bad += 1;
    continue;
  }
  fs.writeFileSync(file, src.replace(m.from, m.to));
  const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical.cjs')], { env: { ...process.env, CYCLICAL_OUT: MUT }, encoding: 'utf8' });
  const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
  if (run.status === 0) bad += 1;
  console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${m.name}: ${why.slice(0, 160)}`);
}
fs.rmSync(MUT, { recursive: true, force: true });
console.log(bad === 0 ? 'mutate4: every mutation turned the check red' : `mutate4: ${bad} mutation(s) not caught`);
process.exit(bad === 0 ? 0 : 1);
