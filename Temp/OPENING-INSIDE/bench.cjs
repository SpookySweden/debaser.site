/*
 * OPENING FROM INSIDE's bench: OMEGA's own engine in plain node (Temp/SOUP-2/load.cjs), the switch on, one stay lived through: into a galaxy, its
 * end, the map, the turn, and on. `plant`: [file, from, to] (or a list), a fault put into the code as it is loaded.
 *   node Temp/OPENING-INSIDE/bench.cjs --at 0,0.0005,0.002 --out <folder> [--soup] [--theme] [--touch] [--map] [--size 480x270]
 */
'use strict';
const path = require('node:path');
const { engine, png, random } = require('../SOUP-2/load.cjs');

function bench({ plant = null, soup = true, on = true, w = 480, h = 270, N = 40, theme = true, still = false, over = {}, minutes = 10, coast = true } = {}) {
  const plants = plant === null ? [] : Array.isArray(plant[0]) ? plant : [plant];
  const put = new Set();
  const e = engine(plants.length === 0 ? null : (file, source) => {
    for (const one of plants) if (file.replace(/\\/g, '/').endsWith(one[0])) {
      if (!source.includes(one[1])) throw new Error(`the plant found no place in ${one[0]}`);
      source = source.replace(one[1], () => one[2]);
      put.add(one);
    }
    return source;
  });
  if (put.size !== plants.length) throw new Error('a plant was never loaded');
  const { O, S, D, clock, palette } = e;
  const I = e.lib('cyclical/opening-inside.ts');
  const Soup = e.lib('cyclical/soup.ts');
  const Grid = e.lib('cyclical/soup-grid.ts');
  const Rails = e.lib('cyclical/rails.ts');
  const Places = e.lib('cyclical/places.ts');
  I.OPENING_INSIDE.on = on;
  Soup.SOUP.on = soup;
  D.COAST.on = coast;
  e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
  const ground = theme ? e.lib('theme.ts').themeGround('signal', true) : 0;
  const values = { ...e.values({ minutes }), ...over };
  const env = { w, h, pointer: null, solids: [], random: random(7), ground, still };
  const moment = (n, f) => e.moment(n, f, minutes);
  const E = O.omegaEngine;
  const step = (state, n = 1, dt = 1000 / 60) => { for (let k = 0; k < n; k += 1) { clock.now += dt; E.step(state, values, env); } };
  const draw = (state) => { const px = new Uint32Array(w * h); E.render(state, values, px, palette, env); return px; };
  /** A galaxy its hole takes at about `at`, gone into a little before. */
  const inside = (from = 0.8, to = 0.835, n = N) => {
    clock.now = moment(n, from - 0.003);
    const state = E.init(env, values);
    E.step(state, values, env);
    const { cycle } = state.cosmos;
    let dot = -1;
    for (let i = 0; i < cycle.matter.n && dot < 0; i += 1) if (cycle.ignite[i] < 0.6 && cycle.swallow[i] > from && cycle.swallow[i] < to) dot = i;
    if (dot < 0) throw new Error('no such galaxy');
    O.dive(state, dot, values, env);
    step(state, 30);
    if (state.rung !== 'galaxy') throw new Error('never got in');
    return state;
  };
  /** On with it to share `f` of cycle `n`, in steps of `dt` ms (the dark is counted in steps, so it is given its own). */
  const go = (state, n, f, dt = 200) => {
    const to = moment(n, f);
    while (clock.now < to - 1e-6) { const by = Math.min(dt, to - clock.now); step(state, 1, by); }
  };
  const held = { by: -1, edge: false, at: null };
  /** Lived through to just before the turn, untouched. */
  const stay = (n = N, to = 0.9995) => {
    const state = inside(0.8, 0.835, n);
    held.by = state.phase.life.hole;
    held.edge = Boolean(state.phase.life.edge);
    go(state, n, 0.84);
    step(state, 400);
    // (THE DRAWING IN, from cycle 456: gone by the edge of the dark, not by a hole. Its place is where the map put you.)
    held.at = held.edge ? { x: state.cosmos.root.cam.x, y: state.cosmos.root.cam.y } : null;
    go(state, n, to);
    // (On the page the crunch's own pictures make it, a little each.)
    D.pourOf(state.cosmos.next.cycle, Infinity);
    return state;
  };
  /** The soup made (on the page it is made a part a picture, from 1:12 of the hour on): so many pictures at 2:56. */
  const makeSoup = (state) => {
    const was = clock.now;
    clock.now = moment(state.cosmos.n, 0.049);
    for (let k = 0; k < 170; k += 1) draw(state);
    clock.now = was;
  };
  /** Rolled in from the map onto that dot at share `f`. */
  const rolled = (dot, n, f) => {
    clock.now = moment(n, f) - 40 * 1000 / 60;
    const state = E.init(env, values);
    D.pourOf(state.cosmos.cycle, Infinity);
    E.step(state, values, env);
    O.dive(state, dot, values, env);
    step(state, 40);
    if (state.rung !== 'galaxy') throw new Error('never rolled in');
    clock.now = moment(n, f);
    return state;
  };
  return { ...e, I, Soup, Grid, Rails, Places, values, env, moment, E, step, draw, get heldBy() { return held.by; }, get heldAt() { return held.at; }, inside, go, stay, rolled, makeSoup, w, h, N, ground };
}
module.exports = { bench, png };

if (require.main === module) {
  const opt = (name, or = null) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
  const [w, h] = opt('size', '480x270').split('x').map(Number);
  const b = bench({ soup: process.argv.includes('--soup'), w, h, on: !process.argv.includes('--map') });
  const out = opt('out', path.join(__dirname, 'out'));
  const state = b.stay();
  const last = b.draw(state);
  png(path.join(out, 'last.png'), last, w, h, 2, b.ground);
  const t0 = performance.now();
  let soupy = process.argv.includes('--soup');
  for (const f of opt('at', '0.00005,0.0005,0.001,0.002,0.003,0.0039,0.0045,0.01,0.02,0.03,0.045,0.0499,0.0505').split(',').map(Number)) {
    b.go(state, b.N + 1, f, 100);
    if (soupy && f > 0.049) { b.makeSoup(state); soupy = false; }
    const t = performance.now();
    const px = b.draw(state);
    png(path.join(out, `${String(f)}.png`), px, w, h, 2, b.ground);
    console.log(f, state.rung, state.dot, state.cosmos.rails.f.toFixed(4), (performance.now() - t).toFixed(1) + ' ms', JSON.stringify(b.I.OPENING_WORK));
  }
  console.log('all', (performance.now() - t0).toFixed(0));
}
