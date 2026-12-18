// What a frame of the ground costs, round eight on or off (D10 re-measure): per view, a still camera and a moving one (the camera
// slid a step every frame, its tiles already baked), medians in ms. node Temp/terrain-bake2/frames.cjs <on|off> [runs]
// (through heavy-step --alone; run once per switch, in its own process)
const D = require('./drive.cjs');
const eight = process.argv[2] === 'on';
const RUNS = Number(process.argv[3] ?? 3);
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
const VIEWS = [['range', 1.01], ['range', 1.004], ['valley', 1.004], ['valley', 1.1]];
const out = {};
for (const [spot, away] of VIEWS) {
  const stills = [];
  const movings = [];
  for (let run = 0; run < RUNS; run += 1) {
    const [w] = D.worldsOf(['temperate'], 1, eight);
    const { v, ts, px } = D.freshView(w, spot, away);
    D.TL.bakeHand.start = null;
    for (let f = 0; f < 600; f += 1) {
      const s = D.T.terrainDraw(ts, w, px, D.W, D.H, v(1000));
      const wt = [...ts.seen.values()][0].tiles;
      if (s.wanted === 0 && s.baked === 0 && wt.stale.length === 0 && wt.rivers.baked) break;
    }
    let view = v(D.T.BAKE_MS);
    for (let k = 0; k < 40; k += 1) D.T.terrainDraw(ts, w, px, D.W, D.H, view);
    const still = [];
    for (let k = 0; k < 15; k += 1) {
      const t0 = performance.now();
      for (let n = 0; n < 4; n += 1) D.T.terrainDraw(ts, w, px, D.W, D.H, v(D.T.BAKE_MS));
      still.push((performance.now() - t0) / 4);
    }
    const b = v(0).camera;
    const step = (away - 1) * 0.004;
    const path60 = [];
    for (let k = 0; k < 60; k += 1) {
      const p = [b.px + b.fx * step * k, b.py + b.fy * step * k, b.pz + b.fz * step * k];
      const to = Math.hypot(b.px, b.py, b.pz) / Math.hypot(...p);
      path60.push({ ...b, px: p[0] * to, py: p[1] * to, pz: p[2] * to });
    }
    const walk = (times) => {
      for (const camera of path60) {
        const vv = { ...v(D.T.BAKE_MS), camera };
        const t0 = performance.now();
        D.T.terrainDraw(ts, w, px, D.W, D.H, vv);
        if (times) times.push(performance.now() - t0);
      }
    };
    walk(null);
    walk(null);
    const moving = [];
    walk(moving);
    walk(moving);
    stills.push(med(still));
    movings.push(med(moving));
  }
  out[`${spot} ${away}`] = [med(stills), med(movings)];
}
console.log('FRAMES ' + (eight ? 'ON ' : 'OFF') + ' ' + Object.entries(out).map(([k, [s, m]]) => `${k}: still ${s.toFixed(2)} ms, moving ${m.toFixed(2)} ms`).join(' | '));
process.exit(0);
