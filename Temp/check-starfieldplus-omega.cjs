/*
 * GETTING ABOUT IN OMEGA (CYCLICAL OMEGA's galaxies, `features.omega`; 2026-12-11, what the whole-journey drive found): the
 * wheel stays with the planet followed all the way down; STARFIELDPLUS, frozen, is as it was.
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-omega-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 * Alone (`node Temp/check-starfieldplus-omega.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder.
 */
const path = require('node:path');

const OUT = path.join(path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-omega-out')), 'backdrops');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const D = require(path.join(OUT, 'starfieldplus/def.js'));
const E = require(path.join(OUT, 'engine.js'));
const K = require(path.join(OUT, 'knobs.js'));

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};

const [W, H] = [320, 180];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const V = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 160, detail: 'low' });
const engine = ST.starfieldplusEngine;
const pixels = new Uint32Array(W * H);
const envAt = (x, y) => ({ w: W, h: H, pointer: x === null ? null : { x, y, down: false }, solids: [], random: () => 0.5 });
const run = (state, env, n) => {
  for (let i = 0; i < n; i += 1) {
    engine.step(state, V, env, 1 / 60);
    if (i === n - 1) engine.render(state, V, pixels, palette, env);
  }
};
/** A galaxy of OMEGA's (an atlas of its own, kept nowhere), or STARFIELDPLUS's own sky. */
const omega = () => ST.newStars(W, H, { atlas: null });
const frozen = () => ST.newStars(W, H);
ok(omega().features.omega === true && frozen().features.omega === false, 'OMEGA\'s galaxies have features.omega, STARFIELDPLUS has not');

/* ---- 1. THE WHEEL STAYS WITH THE PLANET */
{
  const down = (make) => {
    let left = 0;
    const said = [];
    for (let k = 0; k < 12; k += 1) {
      const state = make();
      const whole = state.systems.map((s, i) => i).filter((i) => i < V.systems && state.systems[i].planets.length > 1);
      const system = whole[(k * 37) % whole.length];
      const planet = k % Math.min(Math.round(V.planets), state.systems[system].planets.length);
      const env = envAt(W / 2, H / 2);
      ST.goTo(state, system, V, planet);
      // Every third is rolled on at from the first moment of the flight.
      run(state, env, k % 3 === 2 ? 4 : 240);
      for (let n = 0; n < 40; n += 1) {
        engine.action(state, 'wheel-in', V, env);
        run(state, env, 5);
        if (state.visit === null || state.visit.system !== system || state.visit.planet !== planet) {
          left += 1;
          said.push(`${system}/${planet} after ${n + 1}`);
          break;
        }
      }
      if (state.visit !== null && state.visit.planet === planet && make === omega) ok(state.visit.zoom <= ST.zoomLeast(state, state.visit, V) * 1.001, `rolled all the way down at ${system}/${planet} (zoom ${state.visit.zoom})`);
    }
    return { left, said };
  };
  const o = down(omega);
  ok(o.left === 0, `OMEGA: rolling in on a planet stays with it (${o.left} of 12 left: ${o.said.join(', ')})`);
  const s = down(frozen);
  ok(s.left > 0, 'STARFIELDPLUS, frozen, still goes where the pointer is (the same rolls leave a planet)');

  // Rolled in over another planet, from where it was first followed, it still goes to that one; over the sun it does not.
  const state = omega();
  let seen = 0;
  let suns = 0;
  for (let k = 0; k < V.systems && (seen < 3 || suns < 3); k += 1) {
    if (state.systems[k].planets.length < 3) continue;
    ST.goTo(state, k, V, 0);
    run(state, envAt(null), 240);
    const own = (x, y) => Math.hypot(x - state.pickX[0], y - state.pickY[0]) < state.pickR[0] + 4;
    const at = [state.pickX[1], state.pickY[1]];
    const sun = [state.lastX[k], state.lastY[k]];
    if (Number.isFinite(sun[0]) && !own(...sun) && Math.hypot(sun[0] - at[0], sun[1] - at[1]) > state.pickR[1] + 4 && state.visit !== null) {
      engine.action(state, 'wheel-in', V, envAt(...sun));
      suns += 1;
      ok(state.visit.planet >= 0, `rolled in over the sun of ${k}, it stays at a planet`);
      state.visit.zoom = 1;
      state.visit.planet = 0;
    }
    if (Number.isFinite(at[0]) && !own(...at) && Math.hypot(sun[0] - at[0], sun[1] - at[1]) > state.sunR + 2) {
      for (const [what, change] of [['once rolled in', { zoom: 0.9 }], ['on the way there', { arrive: 0.5 }]]) {
        const kept = { ...state.visit };
        Object.assign(state.visit, change);
        engine.action(state, 'wheel-in', V, envAt(...at));
        ok(state.visit.planet === 0, `${what}, rolled in over another planet of ${k}, it stays (${state.visit.planet})`);
        state.visit = kept;
      }
      engine.action(state, 'wheel-in', V, envAt(...at));
      seen += 1;
      ok(state.visit.planet === 1, `rolled in over another planet of ${k}, just arrived, it goes there (${state.visit.planet})`);
    }
  }
  ok(seen >= 2 && suns >= 2, `enough to point at (${seen} planets, ${suns} suns)`);
}

if (bad.length > 0) {
  console.error(`${bad.length} of ${count} failed:\n${bad.join('\n')}`);
  process.exit(1);
}
console.log(`getting about in OMEGA: ${count} held`);
