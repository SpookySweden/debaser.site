/**
 * The GRAVITY lane's speed witness for SANDBOX's live bodies (SPEC-starfield-3.md, Budget: "median 8 ms, 95% 12 ms on
 * SERVER on the CPU path with 1,000 live bodies"). Physics only (no drawing): the share of the frame `nbody.ts` takes.
 *   node Temp/gravity/bench-nbody.cjs [bodies=1000]
 * Run through heavy-step with --alone (a timing step). It compiles nbody.ts itself, then steps a sun and a disc of
 * bodies on near-round orbits (merges on) frame by frame at 60 fps and x1 (one fixed step of 1/60 s a frame), and at x10 under the default 5 ms budget, and
 * prints the median and 95th percentile frame, labelled with the machine. Its own limit: it stops itself after 120 s.
 */
const { spawnSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');

const LIMIT_MS = 120_000;
setTimeout(() => {
  console.error('bench-nbody: over its own time limit (120 s), stopped');
  process.exit(3);
}, LIMIT_MS).unref();

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'bench-out');
const SRC = path.join(ROOT, 'app', 'lib', 'backdrops');
const c = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), path.join(SRC, 'cyclical', 'nbody.ts'), '--outDir', OUT, '--rootDir', SRC, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--strictNullChecks'], { encoding: 'utf8' });
if (c.status !== 0) {
  console.error(c.stdout, c.stderr);
  process.exit(1);
}
const N = require(path.join(OUT, 'cyclical', 'nbody.js'));

const COUNT = Number(process.argv[2]) || 1000;
let seed = 1998;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const build = () => {
  const w = N.newWorld({ soft: 0.05, cap: COUNT + 4 });
  N.addBody(w, { x: 0, y: 0, z: 0, m: 1, r: 0.6 });
  for (let i = 1; i < COUNT; i += 1) {
    const r = 3 + random() * 60;
    const a = random() * Math.PI * 2;
    const v = Math.sqrt((w.g * 1) / r) * (0.95 + random() * 0.1);
    N.addBody(w, { kind: N.PLANET, x: r * Math.cos(a), y: r * Math.sin(a), z: (random() - 0.5) * 2, vx: -v * Math.sin(a), vy: v * Math.cos(a), m: 1e-5 + random() * 1e-4, r: 0.05 });
  }
  return w;
};
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
const measure = (label, frames, step) => {
  const w = build();
  for (let k = 0; k < 120; k += 1) step(w); // warm the compiler
  const times = [];
  for (let k = 0; k < frames; k += 1) {
    const t = performance.now();
    step(w);
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  const row = { label, median: pct(times, 0.5), p95: pct(times, 0.95), worst: times[times.length - 1], bodiesLeft: w.n };
  console.log(`${label.padEnd(34)} median ${row.median.toFixed(2)} ms  95% ${row.p95.toFixed(2)} ms  worst ${row.worst.toFixed(2)} ms  (${row.bodiesLeft} bodies left)`);
  return row;
};

const machine = `${os.hostname()} (${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, node ${process.version})`;
console.log(`bench-nbody: ${COUNT} live bodies, CPU all pairs, physics only; machine ${machine}`);
const x1 = measure('frame at x1 (1 step of 1/60 s)', 600, (w) => N.advance(w, 1 / 60, 1, { h: 1 / 60, most: 8, budgetMs: 0 }));
const one = measure('one step (1/60 s)', 600, (w) => N.substep(w, 1 / 60));
const most = measure('frame at x10, the 5 ms budget', 300, (w) => N.advance(w, 1 / 60, 10));
const fits = Math.floor(8 / one.median);
const ok = x1.median <= 8 && x1.p95 <= 12;
console.log(`SANDBOX budget (median 8, 95% 12 ms) at x1: ${ok ? 'WITHIN' : 'OVER'} on ${os.hostname()}; about ${fits} steps fit in 8 ms (Limits.most, budgetMs)`);
process.exit(0);
