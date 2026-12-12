// Scratch: what moves check-cyclical-dive's "STARFIELDPLUS's pinned DRIFT, dot for dot through OMEGA" off 6354b1c3fba9d89a.
// Uses the check's compiled copy (Temp/cyclical-dive-out: run `node scripts/run-checks.cjs --only check-cyclical-dive` first; it
// compiles). Run: node Temp/LIVING-SKY/probe-dive.cjs
const crypto = require('node:crypto');
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'cyclical-dive-out', 'backdrops');
const need = (p) => require(path.join(OUT, p));
const O = need('cyclical/dive.js');
const OA = need('cyclical/omega-atlas.js');
const S = need('cyclical/sim.js');
const C = need('cyclical/cycle.js');
const { CYCLICAL_DEF } = need('cyclical/def.js');
const ST = need('starfieldplus/sim.js');
const { STARFIELD_PLUS_OLD_DEFAULTS: SD } = need('starfieldplus/def.js');
const K = need('knobs.js');
need('starfieldplus/grand.js').CARE.on = false;
const E = need('engine.js');
const N = need('starfieldplus/nebulae.js');
const GATES = {
  AIR: need('starfieldplus/air.js').AIR,
  WEATHER: need('starfieldplus/climate.js').WEATHER,
  GROUND: need('starfieldplus/ground.js').GROUND,
  LAYERS: need('starfieldplus/layers.js').LAYERS,
  SKY: need('starfieldplus/sky.js').SKY,
  STAGES: need('starfieldplus/stages.js').STAGES,
  BURN: need('starfieldplus/closeup.js').BURN,
  MOONS: need('starfieldplus/sim.js').MOONS,
  BLOOM: need('starfieldplus/bloom.js').BLOOM,
};
need('cyclical/structure.js').HOME_ISLANDS.on = false;
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
const REAL = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => REAL;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const engine = O.omegaEngine;
const hash = (px) => crypto.createHash('sha1').update(Buffer.from(px.buffer, px.byteOffset, px.byteLength)).digest('hex').slice(0, 16);
for (const g of Object.values(GATES)) g.on = false;
const [W, H] = [320, 180];
const print = (more = {}) => {
  const env = { w: W, h: H, pointer: null, solids: [{ x0: 100, y0: 20, x1: 220, y1: 160 }], random: () => 0.5 };
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, ...SD, dustlight: 0, holes: 0, flybys: 100 });
  if (more.values) Object.assign(v, more.values);
  const state = engine.init(env, v);
  state.galaxy = ST.newStars(env.w, env.h, { atlas: OA.OMEGA_ATLAS.of('home') });
  state.rung = 'galaxy';
  if (more.galaxy) more.galaxy(state.galaxy);
  let drew = 0;
  const real = N.drawClouds;
  N.drawClouds = (...a) => { drew += 1; if (!more.noClouds) real(...a); };
  const realW = N.drawWisps;
  N.drawWisps = (...a) => { if (!more.noWisps) realW(...a); };
  try {
    for (let n = 0; n < 900; n += 1) engine.step(state, v, env);
    const px = new Uint32Array(W * H);
    engine.render(state, v, px, palette, env);
    return `${hash(px)} (clouds drawn ${drew} times; portrait ${state.galaxy.portrait ? 'yes, clouds ' + (state.galaxy.portrait.clouds?.length ?? 'none') : 'none'}; gasShare ${v.gasShare})`;
  } finally {
    N.drawClouds = real;
    N.drawWisps = realW;
  }
};
console.log('want      6354b1c3fba9d89a');
{
  // STARFIELDPLUS's own, as check-starfieldplus prints it (no OMEGA).
  const { STARFIELD_PLUS_DEF } = need('starfieldplus/def.js');
  const env = { w: W, h: H, pointer: null, solids: [{ x0: 100, y0: 20, x1: 220, y1: 160 }], random: () => 0.5 };
  const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, dustlight: 0, holes: 0, flybys: 100 });
  const st = ST.newStars(W, H);
  for (let n = 0; n < 900; n += 1) ST.stepStars(st, v, env);
  const px = new Uint32Array(W * H);
  ST.renderStars(st, v, px, palette);
  console.log('plain SFP', hash(px));
}
{
  const { STARFIELD_PLUS_DEF } = need('starfieldplus/def.js');
  const a = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, dustlight: 0, holes: 0, flybys: 100 });
  const b = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, ...SD, dustlight: 0, holes: 0, flybys: 100 });
  console.log('values apart', Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => `${k}: ${JSON.stringify(a[k])} / ${JSON.stringify(b[k])}`).join('; '));
}
console.log('as it is ', print());
console.log('nebulae 0', print({ values: { nebulae: 0 } }));
console.log('no clouds', print({ noClouds: true }));
console.log('no wisps ', print({ noWisps: true }));
console.log('neither  ', print({ noClouds: true, noWisps: true }));
console.log('gas 0    ', print({ values: { gasShare: 0, youngShare: 0 } }));
console.log('no portrait', print({ galaxy: (g) => { g.portrait = null; } }));
