/*
 * ROLL JUMP: what is in the picture as one arrives at a world, as check-starfieldplus-omega's first part flies: 20 pictures after, and 200.
 *   node Temp/ROLL-JUMP/arrives.cjs [a folder holding app/lib, or this one]
 */
const path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const L = loader(path.resolve(process.argv[2] ?? path.join(__dirname, '..', '..')));
const [ST, D, E, K, WH] = ['starfieldplus/sim.ts', 'starfieldplus/def.ts', 'engine.ts', 'knobs.ts', 'starfieldplus/whereabouts.ts'].map((f) => L.of(f));
const [W, H] = [320, 180];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const V = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, spin: K.parseValues(D.STARFIELD_PLUS_DEF, {}).spin, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 160, detail: 'low' });
const engine = ST.starfieldplusEngine;
const px = new Uint32Array(W * H);
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const state = ST.newStars(W, H, { atlas: null });
const inPicture = (x, y) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x < W && y >= 0 && y < H;
let sum = {};
for (let k = 0, done = 0; k < V.systems && done < 24; k += 1) {
  if (state.systems[k].planets.length < 3) continue;
  done += 1;
  ST.goTo(state, k, V, 0);
  let n = 0;
  for (; n < 2000 && state.visit.arrive < 1; n += 1) engine.step(state, V, env, 1 / 60);
  const said = [`${k}: ${n} pictures`];
  for (const after of [20, 180]) {
    for (let m = 0; m < after; m += 1) engine.step(state, V, env, 1 / 60);
    engine.render(state, V, px, palette, env);
    const c = state.camera;
    const T = WH.visitTarget(state, state.visit, { x: 0, y: 0, z: 0 });
    const s = state.systems[k];
    const off = state.sb.off;
    const S = { x: s.x + off[k * 3] + state.visit.ox, y: s.y + off[k * 3 + 1] + state.visit.oy, z: s.z + off[k * 3 + 2] + state.visit.oz };
    const angle = (p) => { const d = [p.x - c.x, p.y - c.y, p.z - c.z]; return Math.acos(Math.max(-1, Math.min(1, (d[0] * c.fx + d[1] * c.fy + d[2] * c.fz) / Math.hypot(...d)))) * 57.3; };
    const others = [...s.planets.keys()].slice(1).filter((p) => inPicture(state.pickX[p], state.pickY[p])).length;
    const sun = inPicture(state.lastX[k], state.lastY[k]);
    said.push(`+${after}: world ${angle(T).toFixed(0)} deg off the middle, its sun ${angle(S).toFixed(0)}${sun ? ' (in the picture)' : ''}, ${others} other worlds, one: ${Number(state.pickX[1]).toFixed(0)},${Number(state.pickY[1]).toFixed(0)}`);
    const t = (sum[after] ??= { sun: 0, others: 0, one: 0 });
    t.sun += sun ? 1 : 0; t.others += others > 0 ? 1 : 0; t.one += inPicture(state.pickX[1], state.pickY[1]) ? 1 : 0;
  }
  console.log(`PROBE ${said.join(' | ')}`);
}
console.log(`PROBE of 24: ${JSON.stringify(sum)}`);
