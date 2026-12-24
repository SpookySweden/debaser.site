// REEFS AND RINGS' times, for Luke's laptop: 600 x 323, everything drawn.  node Temp/reefs/laptop.cjs [384x216]
//   A sea world on and off: from orbit, a fall of three seconds onto a string, a slow drag along it low down, and one along a warm coast. Then one tile's bake.
// Each case in a process of its own, one after another (nothing beside them), so none is timed with another's code warm. Run it on a quiet machine.
const { spawnSync } = require('node:child_process');
const D = require('./lib.cjs');
const WAYS = { orbit: { path: 'orbit', away: 2.2, frames: 120 }, 'fall 3 s': { path: 'down', away: 1.006, frames: 180 }, 'drag string': { path: 'drag', away: 1.012, frames: 180, skip: 40 }, 'drag coast': { path: 'drag', away: 1.012, frames: 180, skip: 40, coast: true } };
const size = process.argv.find((a) => /^\d+x\d+$/.test(a)) ?? '600x323', [side, way] = process.argv.slice(2).filter((a) => a !== size), id = 's18p1';
const mid = (l, q = 0.5) => l.sort((a, b) => a - b)[Math.floor(l.length * q)];
if (side === undefined) {
  const table = {};
  for (const s of ['on', 'off']) { table[s] = {}; for (const w of [...Object.keys(WAYS), 'tile', 'world']) { const r = spawnSync(process.execPath, [__filename, s, w, size], { encoding: 'utf8' }); table[s][w] = r.stdout.trim() || r.stderr.slice(-300); } }
  console.log(`${size}, milliseconds: the middle picture (the slowest of twenty); a tile: from orbit, 1.05, low; a world made`);
  console.table(table);
} else {
  D.switchOn(true);
  const { load, fly, worldOf } = require('../terrain-readable/lib.cjs'), { overString, overCoast } = require('./look.cjs');
  const N = load(), on = worldOf(N, null, 0, id).w, over = WAYS[way]?.coast ? overCoast(N, on) : overString(N, on, 0, 1);
  D.switchOn(side === 'on');
  const L = load(), { w, body, sun } = worldOf(L, null, 0, id);
  // (The evening sky waits for Luke: as the site has it today.)
  if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = false;
  if (way === 'world') {
    const times = [];
    for (let k = 0; k < 12; k += 1) { const t0 = performance.now(); L.T.makeWorld(body, sun); times.push(performance.now() - t0); }
    console.log(mid(times).toFixed(1));
  } else if (way === 'tile') {
    const said = [];
    for (const level of [2, 6, 9]) {
      const times = [], m = 1 << level;
      for (let turn = 0; turn < 160; turn += 1) {
        const p = over.g.map((v, i) => v + ((((turn * 7919 + i * 104729) % 1000) / 1000) - 0.5) * (level === 2 ? 1 : 16 / m)), l = Math.hypot(...p);
        L.TL.faceOf(p[0] / l, p[1] / l, p[2] / l);
        const [f, a, b] = L.TL.FA, t = L.TL.makeTile(f, level, Math.min(m - 1, Math.floor(((a + 1) / 2) * m)), Math.min(m - 1, Math.floor(((b + 1) / 2) * m)), null, true), t0 = performance.now();
        L.TL.bakeTile(w, t, 0);
        if (turn >= 60) times.push(performance.now() - t0);
      }
      said.push(mid(times).toFixed(2));
    }
    console.log(said.join(' / '));
  } else {
    const times = [], G = L.T.terrainDraw, [W, H] = size.split('x').map(Number);
    let t = 0;
    Object.defineProperty(L, 'T', { value: { ...L.T, terrainDraw: (...a) => { const t0 = performance.now(); const r = G(...a); t = performance.now() - t0; return r; } } });
    fly(L, { id, kind: w.kind, W, H, over, ...WAYS[way] }, (f) => { if (f.n > 20) times.push(t); });
    console.log(`${mid(times).toFixed(1)} (${mid(times, 0.95).toFixed(1)})`);
  }
}
