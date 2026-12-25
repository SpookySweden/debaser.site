// THE DRIED SEA's times, for Luke's laptop: 600 x 323 (DOT SIZE 5... of his screen), everything drawn.  node Temp/dried-sea/laptop.cjs
//   A picture from orbit, at 1.05, dragged slowly low over the mud, and falling for three seconds: with the dried sea, with bare SALT, and main's desert. Then one tile's bake.
// Each case in a process of its own, one after another (nothing beside them), so none is timed with another's code warm. Run it on a quiet machine.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const SIDES = { 'dried sea': 'NEW_KINDS.salt,READ.on,GROWN.dry', 'bare salt': 'NEW_KINDS.salt,READ.on', desert: 'READ.on' };
const WAYS = { orbit: { path: 'orbit', away: 2.2, frames: 120 }, 'at 1.05': { path: 'still', away: 1.05, frames: 120 }, 'drag low': { path: 'drag', away: 1.006, frames: 180, skip: 40 }, 'fall 3 s': { path: 'down', away: 1.006, frames: 180 } };
const [side, way] = process.argv.slice(2);
const mid = (l, q = 0.5) => l.sort((a, b) => a - b)[Math.floor(l.length * q)];
if (side === undefined) {
  const table = {};
  for (const s of Object.keys(SIDES)) { table[s] = {}; for (const w of [...Object.keys(WAYS), 'tile']) { const r = spawnSync(process.execPath, [__filename, s, w], { encoding: 'utf8' }); table[s][w] = r.stdout.trim() || r.stderr.slice(-300); } }
  console.log('milliseconds: the middle picture (the slowest of twenty); a tile: orbit, 1.05, low');
  console.table(table);
} else {
  process.env.SWITCH_ON = 'NEW_KINDS.salt,READ.on,GROWN.dry';
  const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
  const { placeBy } = require('./look.cjs');
  const N = load(), id = 's203p0', over = placeBy(N, worldOf(N, null, 0, id).w, 0.17, 0);
  process.env.SWITCH_ON = SIDES[side];
  const L = side === 'dried sea' ? N : load();
  const { w } = worldOf(L, null, 0, id);
  if (way === 'tile') {
    const said = [];
    for (const level of [2, 6, 9]) {
      const times = [], m = 1 << level;
      for (let turn = 0; turn < 160; turn += 1) {
        // (A tile near the place each time, by a walk of its own; the ground's kept corners and plates warm as on a real way down.)
        const p = over.g.map((v, i) => v + ((((turn * 7919 + i * 104729) % 1000) / 1000) - 0.5) * (level === 2 ? 1 : 16 / m));
        const l = Math.hypot(...p);
        L.TL.faceOf(p[0] / l, p[1] / l, p[2] / l);
        const [f, a, b] = L.TL.FA, t = L.TL.makeTile(f, level, Math.min(m - 1, Math.floor(((a + 1) / 2) * m)), Math.min(m - 1, Math.floor(((b + 1) / 2) * m)), null, true);
        const t0 = performance.now();
        L.TL.bakeTile(w, t, 0);
        if (turn >= 60) times.push(performance.now() - t0);
      }
      said.push(mid(times).toFixed(2));
    }
    console.log(said.join(' / '));
  } else {
    const times = [], G = L.T.terrainDraw;
    let t = 0;
    L.T.terrainDraw = undefined;
    Object.defineProperty(L, 'T', { value: { ...L.T, terrainDraw: (...a) => { const t0 = performance.now(); const r = G(...a); t = performance.now() - t0; return r; } } });
    fly(L, { id, kind: w.kind, W: 600, H: 323, over, ...WAYS[way] }, (f) => { if (f.n > 20) times.push(t); });
    console.log(`${mid(times).toFixed(1)} (${mid(times, 0.95).toFixed(1)})`);
  }
}
