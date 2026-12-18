// Where BAKE2's looks-complete time goes: for one fresh world, the moment the helpers are ready, the rivers are in, and each level's
// first send and last answer, cold (helpers started in the run) and warm (helpers up, world new). Run through heavy-step
// (--alone / --worker-only): node Temp/terrain-bake2/chain.cjs [away] [spot]
const { makeShim } = require('./shim.cjs');
const D = require('./drive.cjs');
const AWAY = Number(process.argv[2] ?? 1.01);
const SPOT = process.argv[3] ?? 'range';
const FRAME = 1000 / 60;
const Shim = makeShim();

async function once(pool, label) {
  const [w] = D.worldsOf(['temperate'], 1);
  D.TL.bakeHand.start = () => pool;
  const { v, ts, px } = D.freshView(w, SPOT, AWAY);
  const t0 = performance.now();
  const at = () => +(performance.now() - t0).toFixed(0);
  const lv = new Map(); // level -> { first send, last land, n }
  const send0 = pool.send;
  pool.send = (wt, t, clock) => {
    const e = lv.get(t.level) ?? { first: at(), last: 0, n: 0 };
    e.n += 1;
    lv.set(t.level, e);
    t.__lvl = t.level;
    return send0.call(pool, wt, t, clock);
  };
  const land0 = pool.land;
  let readyAt = -1;
  let riversAt = -1;
  let doneAt = 0;
  let quiet = 0;
  const landed = [];
  pool.land = (wt) => {
    const n = land0.call(pool, wt);
    if (n > 0) landed.push([at(), n]);
    return n;
  };
  for (let f = 0; f < 2000; f += 1) {
    const f0 = performance.now();
    const s = D.T.terrainDraw(ts, w, px, D.W, D.H, v(D.T.BAKE_MS));
    const wt = [...ts.seen.values()][0].tiles;
    if (readyAt < 0 && pool.live() > 0 && pool.ready(wt)) readyAt = at();
    if (riversAt < 0 && wt.rivers.baked) riversAt = at();
    const busy = s.wanted > 0 || s.baked > 0 || wt.stale.length > 0 || !wt.rivers.baked;
    if (busy) {
      quiet = 0;
      doneAt = at();
    } else if (++quiet >= 3) break;
    await D.sleep(Math.max(0, FRAME - (performance.now() - f0)));
  }
  pool.send = send0;
  pool.land = land0;
  // when each level's last answer landed: landed[] holds (time, count); levels are matched by the order tiles were sent per level
  const levels = [...lv.entries()].sort((a, b) => a[0] - b[0]);
  console.log(`${label}: ready ${readyAt} ms, rivers ${riversAt} ms, complete ${doneAt} ms; levels (first send ms, tiles): ` + levels.map(([l, e]) => `L${l}@${e.first}x${e.n}`).join(' '));
  console.log(`   answers landed (ms x tiles): ` + landed.map(([t, n]) => `${t}x${n}`).join(' '));
}

(async () => {
  await once(D.B.createBakePool(() => new Shim()), 'cold (warm-up, discard)');
  for (let n = 0; n < 2; n += 1) {
    const p = D.B.createBakePool(() => new Shim());
    await once(p, 'cold');
    p.end();
  }
  const pool = D.B.createBakePool(() => new Shim(), { idleMs: 60_000 });
  await once(pool, 'warm-up');
  for (let n = 0; n < 2; n += 1) await once(pool, 'warm');
  pool.end();
  process.exit(0);
})().catch((e) => {
  console.error(e.stack || e);
  process.exit(1);
});
