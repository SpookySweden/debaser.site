/*
 * GAS GIANTS' kit: OMEGA's HOME galaxy as OMEGA makes it (`galaxyOf`), its giants listed, one followed and rolled down to.
 * Shared by look.cjs (the pictures) and Temp/check-omega-gas-giants.cjs (the proof).
 */
const kit = require('../omega-crowd/portrait-kit.cjs');
const D = kit.of('cyclical', 'dive.ts');
const G = kit.of('cyclical', 'galaxies.ts');
const L = kit.of('starfieldplus', 'layers.ts');
const ST = kit.ST;
const engine = ST.starfieldplusEngine;

function open(w, h, changes = {}) {
  const env = kit.env(w, h);
  const values = kit.VALUES({ detail: 'high', twinkle: 0, ...changes });
  const seed = changes.seed ?? G.HOME_SEED ?? require('node:module') === null;
  return { w, h, env, values, seed, make: () => D.galaxyOf(seed, env) };
}

/** Every gas giant and odd world of the galaxy, nearest the middle of its list first. */
function giants(world) {
  const { systems } = (world.one ??= world.make());
  const out = [];
  for (const entry of L.bodiesOf(systems)) {
    for (const body of entry.bodies) {
      if (body.moon !== -1 || (body.kind !== 'gas' && body.kind !== 'anomaly')) continue;
      out.push({ k: entry.system, p: body.planet, name: entry.name, kind: body.kind, radius: systems[entry.system].planets[body.planet].radius, ring: systems[entry.system].planets[body.planet].ring, pattern: body.pattern });
    }
  }
  return out;
}

const run = (world, state, frames) => {
  for (let n = 0; n < frames; n += 1) engine.step(state, world.values, world.env);
};

/** A world followed as a click on it does, arrived at. */
function follow(world, k, p) {
  const state = world.make();
  run(world, state, 2);
  ST.goTo(state, k, world.values, p);
  for (let n = 0; n < 1200 && (state.visit === null || state.visit.arrive < 1); n += 1) run(world, state, 1);
  run(world, state, 120);
  if (state.visit === null || state.visit.system !== k || state.visit.planet !== p) throw new Error(`not at system ${k} planet ${p}`);
  return state;
}

/** One zoom-in key; false once it goes no nearer. */
function notch(world, state) {
  const was = state.visit.zoom;
  engine.action(state, 'zoom-in', world.values, world.env);
  run(world, state, 20);
  return state.visit.zoom < was * 0.999;
}

/** How far the camera is from the middle of the world followed, in its drawn radii. */
function away(state) {
  const { system, planet } = state.visit;
  return Math.sqrt(1 + (state.camera.focal / state.pickR[planet]) ** 2) || NaN;
}

function picture(world, state) {
  const pixels = new Uint32Array(world.w * world.h);
  // A few frames drawn, as on the page, so ripples and the eye have settled.
  for (let n = 0; n < 3; n += 1) {
    run(world, state, 1);
    pixels.fill(0);
    engine.render(state, world.values, pixels, kit.palette, world.env);
  }
  return pixels;
}

function time(world, state, frames = 240) {
  const pixels = new Uint32Array(world.w * world.h);
  const took = [];
  for (let n = 0; n < frames; n += 1) {
    const t = performance.now();
    engine.step(state, world.values, world.env);
    pixels.fill(0);
    engine.render(state, world.values, pixels, kit.palette, world.env);
    took.push(performance.now() - t);
  }
  took.sort((a, b) => a - b);
  return `${frames} frames, middle ${took[frames >> 1].toFixed(2)} ms, 95% within ${took[Math.floor(frames * 0.95)].toFixed(2)} ms`;
}

module.exports = { kit, ST, L, engine, open, giants, run, follow, notch, away, picture, time };
