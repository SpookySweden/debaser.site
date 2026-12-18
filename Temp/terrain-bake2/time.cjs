// BAKE2's looks-complete time: a fresh world (new World object: cold caches), the view at range 1.01 over the range spot, frames
// at 60 per second as a page draws them (terrainDraw with the page's own BAKE_MS), until nothing is wanted, stale or baking and
// the rivers are in: the wall clock from the first frame, the page thread's share (what bakeSome itself costs it each frame),
// and the single thread's against two helpers (started cold in each run, then warm). Medians of RUNS.
// Run through heavy-step --alone (SERVER) or --worker-only (the PC): node Temp/terrain-bake2/time.cjs [runs] [away] [spot]
const os = require('node:os');
const { makeShim, stats } = require('./shim.cjs');
const D = require('./drive.cjs');

const RUNS = Number(process.argv[2] ?? 5);
const AWAY = Number(process.argv[3] ?? 1.01);
const SPOT = process.argv[4] ?? 'range';
const FRAME = 1000 / 60;
const Shim = makeShim();

// Where the page's bake work is timed: bakeSome as terrainDraw calls it.
const real = D.TL.bakeSome;
let bakeMs = 0;
let worst = 0;
D.TL.bakeSome = (...a) => {
  const t = performance.now();
  const n = real(...a);
  const d = performance.now() - t;
  bakeMs += d;
  if (d > worst) worst = d;
  return n;
};

async function once(pool) {
  const [w] = D.worldsOf(['temperate'], 1);
  D.TL.bakeHand.start = pool === null ? null : () => pool;
  const { v, ts, px } = D.freshView(w, SPOT, AWAY);
  bakeMs = 0;
  worst = 0;
  const t0 = performance.now();
  let frames = 0;
  let quiet = 0;
  let doneAt = 0;
  let riversAt = -1;
  let staleAt = 0;
  const jobs0 = stats.jobs;
  for (; frames < 2000; frames += 1) {
    const f0 = performance.now();
    const s = D.T.terrainDraw(ts, w, px, D.W, D.H, v(D.T.BAKE_MS));
    const wt = [...ts.seen.values()][0].tiles;
    if (riversAt < 0 && wt.rivers.baked) {
      riversAt = performance.now() - t0;
      staleAt = wt.stale.length;
    }
    const busy = s.wanted > 0 || s.baked > 0 || wt.stale.length > 0 || !wt.rivers.baked;
    if (busy) {
      quiet = 0;
      doneAt = performance.now() - t0;
    } else if (++quiet >= 3) break;
    const spent = performance.now() - f0;
    await D.sleep(Math.max(0, FRAME - spent));
  }
  return { ms: doneAt, bake: bakeMs, worst, frames, rivers: riversAt, stale: staleAt, jobs: stats.jobs - jobs0 };
}

const median = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];

(async () => {
  console.log(`${os.hostname()} ${os.cpus().length} cpus ${os.cpus()[0].model.trim()} node ${process.version}; ${SPOT} at ${AWAY}, ${RUNS} runs, BAKE_MS ${D.T.BAKE_MS}`);
  await once(null); // warm the engine's code
  const rows = { single: [], cold: [], warm: [] };
  for (let n = 0; n < RUNS; n += 1) rows.single.push(await once(null));
  for (let n = 0; n < RUNS; n += 1) {
    const pool = D.B.createBakePool(() => new Shim());
    rows.cold.push(await once(pool));
    pool.end();
  }
  const pool = D.B.createBakePool(() => new Shim(), { idleMs: 60_000 });
  await once(pool);
  for (let n = 0; n < RUNS; n += 1) rows.warm.push(await once(pool));
  pool.end();
  for (const [name, list] of Object.entries(rows)) {
    const f = (k) => median(list.map((r) => r[k]));
    console.log(`${name.padEnd(7)} looks complete ${f('ms').toFixed(0)} ms (runs ${list.map((r) => r.ms.toFixed(0)).join(' ')}); the page thread's bake ${f('bake').toFixed(0)} ms in all, worst frame ${f('worst').toFixed(1)} ms; ${f('frames')} frames; rivers in at ${f('rivers').toFixed(0)} ms, ${f('stale')} tiles waiting to be re-baked then, ${f('jobs')} sent to helpers`);
  }
  process.exit(0);
})().catch((e) => {
  console.error(e.stack || e);
  process.exit(1);
});
