// The fast fall: a fresh world seen from FAR (away 8) for DWELL ms, then the camera is at the ground (range 1.01) and the wall clock
// to "looks complete" runs from that moment (D9's about a second). DWELL 0 is a jump straight to the ground; the longer dwells are
// the sky approach that warms the helpers and rivers. Cold (helpers started in the run) and warm (up). Medians of RUNS.
// node Temp/terrain-bake2/fall.cjs [runs] [dwells ms, comma] (through heavy-step --alone)
const { makeShim } = require('./shim.cjs');
const D = require('./drive.cjs');
const RUNS = Number(process.argv[2] ?? 5);
const DWELLS = (process.argv[3] ?? '0,300,1000,3000').split(',').map(Number);
const FRAME = 1000 / 60;
const Shim = makeShim();
const median = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];

async function once(pool, dwell) {
  const [w] = D.worldsOf(['temperate'], 1);
  D.TL.bakeHand.start = () => pool;
  const far = D.freshView(w, 'range', 8);
  const near = D.freshView(w, 'range', 1.01);
  const { ts, px } = far;
  const t0 = performance.now();
  let tJump = -1;
  let quiet = 0;
  let doneAt = 0;
  for (let f = 0; f < 3000; f += 1) {
    const f0 = performance.now();
    const jumped = performance.now() - t0 >= dwell;
    if (jumped && tJump < 0) tJump = performance.now();
    const v = (jumped ? near : far).v(D.T.BAKE_MS);
    const s = D.T.terrainDraw(ts, w, px, D.W, D.H, v);
    const wt = [...ts.seen.values()][0].tiles;
    if (jumped) {
      const busy = s.wanted > 0 || s.baked > 0 || wt.stale.length > 0 || !wt.rivers.baked;
      if (busy) {
        quiet = 0;
        doneAt = performance.now() - tJump;
      } else if (++quiet >= 3) break;
    }
    await D.sleep(Math.max(0, FRAME - (performance.now() - f0)));
  }
  return doneAt;
}

(async () => {
  await once(null, 0);
  for (const dwell of DWELLS) {
    const cold = [];
    for (let n = 0; n < RUNS; n += 1) {
      const pool = D.B.createBakePool(() => new Shim(), { idleMs: 60_000 });
      cold.push(await once(pool, dwell));
      pool.end();
    }
    const pool = D.B.createBakePool(() => new Shim(), { idleMs: 60_000 });
    await once(pool, 0);
    const warm = [];
    for (let n = 0; n < RUNS; n += 1) warm.push(await once(pool, dwell));
    pool.end();
    console.log(`DWELL ${String(dwell).padStart(5)} ms at away 8, then the ground: complete after the jump  cold ${median(cold).toFixed(0)} ms (${cold.map((x) => x.toFixed(0)).join(' ')})   warm ${median(warm).toFixed(0)} ms (${warm.map((x) => x.toFixed(0)).join(' ')})`);
  }
  process.exit(0);
})().catch((e) => {
  console.error(e.stack || e);
  process.exit(1);
});
