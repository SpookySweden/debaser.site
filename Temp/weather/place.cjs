/*
 * A place in OMEGA with a storm to ride, chosen with the sky's own code and no browser: a galaxy (its seed), a sun and a planet
 * where a storm named within ten seconds is still blowing a minute on (on a rocky world, whose storms are shorter: twenty seconds). Nothing in it is chance: a saved scene
 * (`scene-load|`, `cyclical/scene-live.ts`) starts the galaxy's clock at nought, so the same place has the same storms by the same
 * step on every machine and at any hour (the cosmos round it stands a third into its cycle: from minute 51 of its hour nobody is inside a
 * galaxy, `cyclical/way-out.ts`, and a scene of one opens on the web). For drive-storms.cjs (which hands the scene to the page's sky) and check-cyclical-storms.cjs.
 *
 *   const { stormyPlace } = require('./weather/place.cjs'); stormyPlace(OUT)   (OUT: a compiled copy's `backdrops` folder)
 */
const path = require('node:path');

/** Luke's own setup: DETAIL HIGH over 2400 x 1290. */
const LUKES = { detail: 'high', minutes: 60 };
const ENV = { w: 600, h: 323, pointer: null, solids: [], random: () => 0.5 };

/** OMEGA's clock, a third into a cycle as it is first asked for, and going on from there. */
const pinned = new Set();
function pinHour(OUT) {
  if (pinned.has(OUT)) return;
  pinned.add(OUT);
  const { CYCLICAL_CLOCK } = require(path.join(OUT, 'cyclical/sim.js'));
  const { CYCLE_EPOCH } = require(path.join(OUT, 'cyclical/cycle.js'));
  const began = Date.now();
  CYCLICAL_CLOCK.now = () => CYCLE_EPOCH + 24 * 3_600_000 + 20 * 60_000 + (Date.now() - began);
}

function sky(OUT, changes = {}) {
  pinHour(OUT);
  const { omegaEngine: engine } = require(path.join(OUT, 'cyclical/dive.js'));
  const K = require(path.join(OUT, 'knobs.js'));
  const def = require(path.join(OUT, 'cyclical/def.js'));
  const DEF = Object.values(def).find((one) => one?.id === 'cyclical' && one.defaults !== undefined);
  return { engine, values: K.parseValues(DEF, { ...DEF.defaults, ...LUKES, ...changes }), env: ENV };
}

/** A scene following planet `planet` of sun `system` in the galaxy `seed`, its suns lit (an unlit galaxy has no weather to see). */
const sceneAt = (seed, system, planet) => ({
  galaxy: seed,
  bodies: [],
  sky: { web: null, galaxy: { t: 100, along: 0, dot: -1, place: { stage: 'burning', age: 0.4, years: 5e9 }, visit: { system, planet, yaw: 0, pitch: 0, zoom: 1 }, hold: null, systems: [], moving: [], layout: 2 } },
});
const loadOf = (scene) => `scene-load|${JSON.stringify(scene)}`;

/**
 * The first place looked at whose storm lasts; `rocky`: a world with ground (TERRAIN's camera), else one of gas.
 * Answers { scene, seed, system, planet, name }; throws when there is none, saying where it looked.
 */
function stormyPlace(OUT, rocky = false) {
  const { engine, values, env } = sky(OUT);
  const L = require(path.join(OUT, 'starfieldplus/layers.js'));
  const state = engine.init(env, values);
  let looked = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    for (let system = 0; system < 3; system += 1) {
      for (let planet = 0; planet < 6; planet += 1) {
        const scene = sceneAt(seed, system, planet);
        engine.action(state, loadOf(scene), values, env);
        const galaxy = state.galaxy;
        if (galaxy.visit === null) break;
        const body = L.bodiesOf(galaxy.systems)[system]?.bodies.find((one) => one.planet === planet && one.moon === -1);
        if (body === undefined || body.air <= 0 || (body.kind === 'gas') === rocky) continue;
        looked += 1;
        const run = (steps) => {
          for (let n = 0; n < steps; n += 1) engine.step(state, values, env);
        };
        run(600);
        const strong = galaxy.storms.list.filter((one) => !one.over && one.light >= 1 && one.top > (rocky ? 0.2 : 0.3));
        if (strong.length === 0) continue;
        run(rocky ? 1200 : 3000);
        const lasts = strong.filter((one) => !one.over && one.top > (rocky ? 0.12 : 0.2) && galaxy.storms.list.includes(one)).sort((a, b) => b.top - a.top)[0];
        if (lasts !== undefined) return { scene, seed, system, planet, name: lasts.name };
      }
    }
  }
  throw new Error(`no ${rocky ? 'rocky' : 'gas'} world with a storm that lasts among ${looked} looked at`);
}

/** The heading (`visit.yaw`) from which that place's storm is seen the most from in front, ten seconds in: for a picture. */
function facing(OUT, place) {
  const { engine, values, env } = sky(OUT);
  const state = engine.init(env, values);
  engine.action(state, loadOf(place.scene), values, env);
  for (let n = 0; n < 600; n += 1) engine.step(state, values, env);
  const [pixels, palette] = [new Uint32Array(env.w * env.h), Object.fromEntries(require(path.join(OUT, 'engine.js')).DYES.map((name) => [name, 0xff808080]))];
  let best = { yaw: 0, r: 0 };
  for (let n = 0; n < 24; n += 1) {
    const yaw = (n * Math.PI) / 12;
    state.galaxy.visit.yaw = yaw;
    engine.step(state, values, env);
    engine.render(state, values, pixels, palette, env);
    for (const ring of state.galaxy.storms.rings) if (ring.storm.name === place.name && ring.r > best.r) best = { yaw, r: ring.r };
  }
  // (It turns by itself meanwhile: back to where it stood at the start.)
  return best.yaw - (600 / 60) * 0.05;
}

module.exports = { facing, ENV, LUKES, loadOf, sceneAt, sky, stormyPlace };
