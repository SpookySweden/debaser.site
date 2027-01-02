/* LIFE over the whole map, as pictures of OMEGA's own engine: node Temp/LIFE/map-stills.cjs --out <folder> [--n 60] [--size 800x430] */
const path = require('node:path');
const { story, png } = require('../THE-DEVICE/bench.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [w, h] = opt('size', '800x430').split('x').map(Number), N = Number(opt('n', '60')), out = opt('out', 'Temp/shots');
const s = story({ w, h, N }), [SW, C, S] = ['cyclical/life-switch', 'cyclical/cosmology', 'cyclical/sim'].map((name) => s.lib(`${name}.ts`));
const shot = (name, f, marks, cam, what) => {
  const state = s.begin(f);
  if (cam !== null) Object.assign(state.cosmos.root, { cam: { ...state.cosmos.root.cam, ...cam }, camTo: { ...state.cosmos.root.cam, ...cam }, aim: null, glide: null, roamed: true });
  s.E.action(state, marks ? SW.LIFE_SAYS.marked : SW.LIFE_SAYS.plain, s.values, s.env);
  let px = null;
  for (let k = 0; k < 30; k += 1) { s.step(state, 1, 0.001); px = s.draw(state); }
  png(path.join(out, `${name}.png`), px, w, h, 2, s.ground);
  console.log(`PICTURE ${name}: universe ${N}, minute ${(f * 10).toFixed(3)} of 10 (${(C.yearsAt(f) / 1e6).toFixed(0)} million years), ${what}, zoom ${state.cosmos.root.cam.z.toFixed(2)}. ${SW.lifeWords(s.E.meters(state, s.values, s.env))}`);
};
const f = (years) => C.fOfYears(years);
for (const [name, at] of [['a-150-million', f(1.5e8)], ['b-400-million', f(4e8)], ['c-1-billion', f(1e9)], ['d-3-billion', f(3e9)], ['e-minute-4', 0.4], ['f-minute-6', 0.6], ['g-minute-8', 0.8]]) shot(`map-${name}`, at, true, null, 'the whole map');
shot('map-e-minute-4-plain', 0.4, false, null, 'the whole map, marks away');
shot('map-b-400-million-plain', f(4e8), false, null, 'the whole map, marks away');
for (const [name, z] of [['h-nearer', 8], ['i-near', 40], ['j-close', 120]]) { shot(`map-${name}`, f(3e9), true, { z }, 'nearer in'); shot(`map-${name}-plain`, f(3e9), false, { z }, 'the same, marks away'); }
