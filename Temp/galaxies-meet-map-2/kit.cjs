/**
 * GALAXIES MEET 2, what its tools share: somebody's sky, held still, over one meeting of any tree (`root`: this one, or a plain `main` beside it).
 * `alone`: the two as the map draws them with no grains of theirs (what everybody sees till they are made); else in their grains.
 */
const path = require('node:path');
function open(root, [w, h] = [600, 323], edit = undefined) {
  const K = require(path.join(root, 'scripts', 'omega-pair-kit.cjs'));
  const L = K.loader(edit);
  const [E, S, O, M, C, G] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/pair-map.ts', 'cyclical/cycle.ts', 'cyclical/one-light.ts'].map(L);
  const { CYCLICAL_DEF } = L('cyclical/def.ts');
  const { parseValues } = L('knobs.ts');
  const palette = K.paletteOf(E);
  S.AUTO.on = false;
  let now = 0;
  S.CYCLICAL_CLOCK.now = () => now;
  const HOUR = 3_600_000;
  function sky(hour) {
    const start = C.CYCLE_EPOCH + hour * HOUR;
    const v = parseValues(CYCLICAL_DEF, { detail: 'high', cell: 4, readout: 'off' });
    const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: palette.nigrosine, still: true };
    now = start + 0.85 * HOUR;
    const state = O.omegaEngine.init(env, v);
    const c = state.cosmos;
    O.omegaEngine.step(state, v, env);
    const px = new Uint32Array(w * h);
    const me = {
      c, env, state, v,
      list: () => M.pairsAt(c)?.list ?? [],
      at: (f) => { now = start + f * HOUR; O.omegaEngine.step(state, v, env); },
      when: (meet, f) => meet.m.start + f * meet.m.len,
      look: (dot, z, x = w / 2, y = h / 2) => { const cam = S.camForDot(c, dot, z, x, y, env); c.root.cam = { ...cam }; c.root.camTo = { ...cam }; c.root.lag = 0; },
      /** The galaxies alone, on nothing. */
      web: () => { px.fill(0); S.renderNeighbours(c, px, palette, env, c.root.cam, -1); return px.slice(); },
      full: () => { O.omegaEngine.render(state, v, px, palette, env); return px.slice(); },
      alone: (on) => { M.MEET.fastest = on ? -1 : 100; },
      ride: (meet) => { M.rideArm(c, meet); M.rideTake(c, true, env); M.RIDE.say = 0; O.omegaEngine.step(state, v, env); },
      leave: () => { M.rideEnd(c.root); O.omegaEngine.step(state, v, env); },
    };
    return me;
  }
  /** What a picture has: lit cells, their light, how far they lie from their middle, their inks. */
  const measure = (px) => {
    let [n, light, x, y] = [0, 0, 0, 0];
    const inks = new Map();
    for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) { n += 1; light += G.lightOf(px[i]); x += i % w; y += Math.floor(i / w); inks.set(px[i], (inks.get(px[i]) ?? 0) + 1); }
    let r = 0;
    for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) r += ((i % w) - x / n) ** 2 + (Math.floor(i / w) - y / n) ** 2;
    return { n, light, wide: Math.sqrt(r / n), inks };
  };
  return { K, E, S, O, M, C, L, palette, sky, measure, w, h };
}
module.exports = { open };
