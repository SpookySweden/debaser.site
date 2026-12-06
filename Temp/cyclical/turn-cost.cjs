// The turn's one-off cost (R1205-12 push 4): each pane makes its next cycle once, at its own POINT B, exactly as sim.ts's
// makeNext does (makeCycle, then stateAt at 0). Timed for one whole universe (PARALLEL OFF) and for a pane's share at 2, 3
// and 4, over several cycles. A speed step: run it ALONE through heavy-step (--worker-only --alone). Its own limit: 3 minutes.
// node Temp/cyclical/turn-cost.cjs [--detail high|medium|low]
const path = require('node:path');
const { execFileSync } = require('node:child_process');
setTimeout(() => {
  console.error('turn-cost: stopped at its 3-minute limit');
  process.exit(3);
}, 3 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'cyclical-out');
const files = ['rails', 'cycle', 'sim', 'def', 'readout'].map((f) => `app/lib/backdrops/cyclical/${f}.ts`);
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), ...files, '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'inherit' });
const R = require(path.join(OUT, 'cyclical', 'rails.js'));
const at = process.argv.indexOf('--detail');
const detail = at >= 0 ? process.argv[at + 1] : 'high';
console.log(`CYCLICAL OMEGA turn cost at ${detail.toUpperCase()}, on ${require('node:os').cpus()[0].model.trim()}`);
const CYCLES = [4, 17, 24, 30, 38, 39];
for (const k of [1, 2, 3, 4]) {
  const times = [];
  for (const n of CYCLES) {
    for (let u = 0; u < k; u += 1) {
      const t0 = performance.now();
      const cycle = R.makeCycle(u, n + 1, { detail, share: 1 / k, spread: 0.5 });
      R.stateAt(cycle, 0, R.newState(cycle));
      times.push(performance.now() - t0);
    }
  }
  const warm = times.slice(1).sort((a, b) => a - b);
  const median = warm[Math.floor(warm.length / 2)];
  const most = warm[warm.length - 1];
  const per = k === 1 ? 'once a cycle' : `${k} times a cycle, one pane at a time`;
  console.log(`  ${k === 1 ? 'PARALLEL OFF' : `PARALLEL ${k}  `}  one turn: first ${times[0].toFixed(0)} ms, then median ${median.toFixed(0)} ms, most ${most.toFixed(0)} ms (${per})`);
}
