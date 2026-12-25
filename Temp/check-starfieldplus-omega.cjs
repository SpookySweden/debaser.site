/*
 * GETTING ABOUT IN OMEGA (CYCLICAL OMEGA's galaxies, `features.omega`; 2026-12-11, what the whole-journey drive found): the
 * wheel stays with the planet followed all the way down; STARFIELDPLUS, frozen, is as it was.
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-omega-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 * Alone (`node Temp/check-starfieldplus-omega.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder.
 */
const path = require('node:path');

const OUT = path.join(path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-omega-out')), 'backdrops');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const D = require(path.join(OUT, 'starfieldplus/def.js'));
const E = require(path.join(OUT, 'engine.js'));
const K = require(path.join(OUT, 'knobs.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const C = require(path.join(OUT, 'starfieldplus/closeup.js'));
const WH = require(path.join(OUT, 'starfieldplus/whereabouts.js'));
const S = require(path.join(OUT, 'starfieldplus/suns.js'));
const GR = require(path.join(OUT, 'starfieldplus/grand.js'));
const CD = require(path.join(OUT, 'cyclical/def.js'));
const SR = require(path.join(OUT, 'starfieldplus/stretch.js'));
// G1 (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more) (gear on as shipped): a roll is a fifth nearer, so the true gulf (STARS times as far) is this many notches more to come in from.
// (TRUE BODIES, 2026-12-19: the camera's ruler is STARS x the true SUN width (`starsOf`), so the gulf to roll through is that many times as far.)
const GULF_NOTCHES = SR.RATIOS.STARS * SR.RATIOS.SUN > 1 ? Math.ceil(Math.log(SR.RATIOS.STARS * SR.RATIOS.SUN) / Math.log(1.25)) : 0;
/** Every lit dot's distance from the middle of a picture. */
function* tonesIn2(px, w, h) {
  for (let i = 0; i < px.length; i += 1) if (px[i] !== E.pixel(0, 0, 0)) yield [Math.hypot((i % w) + 0.5 - w / 2, Math.floor(i / w) + 0.5 - h / 2)];
}

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};

const [W, H] = [320, 180];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
// LOOK AROUND as the site starts (-40): the day side is kept with it on.
const V = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, spin: K.parseValues(D.STARFIELD_PLUS_DEF, {}).spin, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 160, detail: 'low' });
const engine = ST.starfieldplusEngine;
const pixels = new Uint32Array(W * H);
const envAt = (x, y) => ({ w: W, h: H, pointer: x === null ? null : { x, y, down: false }, solids: [], random: () => 0.5 });
const run = (state, env, n, values = V) => {
  for (let i = 0; i < n; i += 1) {
    engine.step(state, values, env, 1 / 60);
    if (i === n - 1) engine.render(state, values, pixels, palette, env);
  }
};
/** The flight to what is followed, flown to its end, and a moment more. */
const arrive = (state, env, values = V) => {
  for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) engine.step(state, values, env, 1 / 60);
  run(state, env, 20, values);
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
      if (k % 3 === 2) run(state, env, 4);
      else arrive(state, env);
      for (let n = 0; n < 40 + GULF_NOTCHES; n += 1) {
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
  let near = 0;
  for (let k = 0; k < V.systems && (seen < 3 || suns < 3 || near < 1); k += 1) {
    if (state.systems[k].planets.length < 3) continue;
    ST.goTo(state, k, V, 0);
    arrive(state, envAt(null));
    const kept0 = state.visit.first;
    // (Arrived, the world is in the middle and its sun behind you: ROLL JUMP, 2026-12-24. Until then the view was still swinging back to it, up to 99 degrees off, and
    // so had the sun in it by chance: 14 of 14 at 20 pictures, none from 40 on. Now it is turned to them, as a hand would.)
    for (let turn = 1; turn < 24 && !(Number.isFinite(state.pickX[1]) && Number.isFinite(state.lastX[k])); turn += 1) {
      state.visit.yaw += Math.PI / 12;
      state.visit.pitch = 0.1;
      run(state, envAt(null), 2);
    }
    const own = (x, y) => Math.hypot(x - state.pickX[0], y - state.pickY[0]) < state.pickR[0] + 4;
    const at = [state.pickX[1], state.pickY[1]];
    const sun = [state.lastX[k], state.lastY[k]];
    if (Number.isFinite(sun[0]) && !own(...sun) && Math.hypot(sun[0] - at[0], sun[1] - at[1]) > state.pickR[1] + 4 && state.visit !== null) {
      engine.action(state, 'wheel-in', V, envAt(...sun));
      suns += 1;
      ok(state.visit.planet >= 0, `rolled in over the sun of ${k}, it stays at a planet`);
      state.visit.zoom = state.visit.first ?? 1;
      state.visit.planet = 0;
    }
    if (Number.isFinite(at[0]) && !own(...at) && Math.hypot(sun[0] - at[0], sun[1] - at[1]) > state.sunR + 2) {
      for (const [what, change] of [['once rolled in', { zoom: (state.visit.first ?? 1) * 0.9 }], ['on the way there', { arrive: 0.5 }]]) {
        const kept = { ...state.visit };
        Object.assign(state.visit, change);
        engine.action(state, 'wheel-in', V, envAt(...at));
        ok(state.visit.planet === 0, `${what}, rolled in over another planet of ${k}, it stays (${state.visit.planet})`);
        state.visit = kept;
      }
      engine.action(state, 'wheel-in', V, envAt(...at));
      seen += 1;
      // (A planet met from nearer than usual counts as just arrived, too.)
      if ((kept0 ?? 1) < 0.95) near += 1;
      ok(state.visit.planet === 1, `rolled in over another planet of ${k}, just arrived, it goes there (${state.visit.planet})`);
    }
  }
  ok(seen >= 2 && suns >= 2 && near >= 1, `enough to point at (${seen} planets, ${near} of them from near by, ${suns} suns)`);
}

/** Where a system's sun is in space, as it is followed. */
const sunAt = (state, k) => {
  const system = state.systems[k];
  const off = state.sb.off;
  return [system.x + off[k * 3] + state.visit.ox, system.y + off[k * 3 + 1] + state.visit.oy, system.z + off[k * 3 + 2] + state.visit.oz];
};
/** The angle between the way the camera looks and a place, in degrees. */
const angleTo = (state, [x, y, z]) => {
  const c = state.camera;
  const [dx, dy, dz] = [x - c.x, y - c.y, z - c.z];
  const cos = Math.cos(c.pitch);
  const along = (dx * Math.sin(c.yaw) * cos + dy * Math.sin(c.pitch) + dz * Math.cos(c.yaw) * cos) / Math.hypot(dx, dy, dz);
  return (Math.acos(Math.max(-1, Math.min(1, along))) * 180) / Math.PI;
};
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const bearing = (state, k, n) => {
  const o = U.placeOnOrbit(state.systems[k].planets[n], ST.simTime(state), { x: 0, y: 0, z: 0 });
  return { yaw: Math.atan2(o.x, o.z), out: Math.hypot(o.x, o.y, o.z) };
};
const size = 0.5 + 0.5 * V.size;
/** SCALE-STRETCH 24: where a world is DRAWN (its orbit widened by its system's gear), in the ruler the camera is in; not where its orbit alone puts it. */
const drawnAt = (state, k, n) => {
  const { x, y, z } = ST.planetPlace(state, k, n, { x: 0, y: 0, z: 0 });
  return [x, y, z];
};
/** The true sun and moons off while `work` runs (SIZE counts again, as it did): for a rule that only shows with bodies that big. */
const grown = (work) => {
  SR.trueSun(false);
  SR.trueMoons(false);
  try {
    work();
  } finally {
    SR.trueSun(true);
    SR.trueMoons(true);
  }
};

/* ---- 2. A PLANET IS ARRIVED AT ON ITS DAY SIDE */
{
  const visits = (make) => {
    const state = make();
    let worst = 180;
    let least = 9;
    let most = 0;
    let wide = 0;
    let into = 9;
    let long = 0;
    let n = 0;
    for (let k = 0; k < V.systems && n < 40; k += 4) {
      const system = state.systems[k];
      for (let p = 0; p < Math.min(system.planets.length, Math.round(V.planets)) && n < 40; p += 1) {
        const inner = system.planets[p].a * (1 - system.planets[p].e);
        if (inner < system.radius * size * 1.4) continue;
        n += 1;
        ST.goTo(state, k, V, -1);
        run(state, envAt(null), 10);
        // From wherever the last turn left the view: this side of the sun or that.
        state.visit.yaw += n * 1.3;
        arrive(state, envAt(null));
        const faced = state.visit.yaw;
        ST.goTo(state, k, V, p);
        if (make === omega && Math.abs(turn(faced, state.visit.yaw)) > Math.abs(turn(faced, state.visit.yaw - 2 * state.visit.aside)) + 1e-6) long += 1;
        const begun = state.camera;
        const start = Math.hypot(...sunAt(state, k).map((v, i) => v - [begun.x, begun.y, begun.z][i]));
        let near = 9e9;
        while (state.visit.arrive < 1) {
          run(state, envAt(null), 1);
          const c = state.camera;
          near = Math.min(near, Math.hypot(...sunAt(state, k).map((v, i) => v - [c.x, c.y, c.z][i])));
        }
        void start;
        into = Math.min(into, near / (system.radius * size));
        worst = Math.min(worst, angleTo(state, sunAt(state, k)));
        const { yaw, out } = bearing(state, k, p);
        const lit = Math.abs(turn(yaw, state.visit.yaw));
        most = Math.max(most, lit);
        least = Math.min(least, lit);
        const c = state.camera;
        // (TRUE BODIES, 2026-12-19: the camera stands by the world where it is DRAWN, which the true width moves from its orbit's place: `planetPlace`; read from the undrawn place it was 217 off.)
        const drawn = ST.planetPlace(state, k, p, { x: 0, y: 0, z: 0 });
        const away = Math.hypot(c.x - drawn.x, c.y - drawn.y, c.z - drawn.z);
        wide = Math.max(wide, away / Math.max(out * 0.6, system.planets[p].radius * size * 3.2));
      }
    }
    return { n, worst, least, most, wide, into, long };
  };
  const o = visits(omega);
  ok(o.n >= 30, `enough planets arrived at (${o.n})`);
  ok(o.worst > 35, `OMEGA: arriving at a planet, its sun is behind you or well off to one side (${o.worst.toFixed(0)} degrees at the least)`);
  ok(o.most < 1.5, `... and you are on its day side (${o.most.toFixed(2)} of a radian round from under the sun at the most)`);
  ok(o.least > 0.5, `... with the sun off to one side, not flat behind you (${o.least.toFixed(2)})`);
  ok(o.long === 0, '... whichever side is the shorter way round');
  ok(o.wide < 1.05, `... nearer than the sun is (${o.wide.toFixed(2)} of the way allowed)`);
  ok(o.into > 1.05, `the flight never goes through its sun (${o.into.toFixed(2)} sun's radii at the nearest)`);
  const s = visits(frozen);
  ok(s.worst < 20, `STARFIELDPLUS, frozen, still arrives from wherever it was (${s.worst.toFixed(0)} degrees)`);

  // It keeps to the day side, gently; turned by hand it is let be; wheeled in, it goes on.
  // Planets that go round fast: the view cannot keep up, and does not try to.
  const state = omega();
  const fast = state.systems.map((system, i) => i).filter((i) => i < V.systems && state.systems[i].planets.length > 1 && state.systems[i].planets[0].n > 0.6).slice(0, 8);
  ok(fast.length === 8, 'fast planets to stay at');
  let most = 0;
  for (const k of fast) {
    ST.goTo(state, k, V, 0);
    arrive(state, envAt(null));
    run(state, envAt(null), 60);
    const before = state.visit.yaw;
    run(state, envAt(null), 60);
    most = Math.max(most, Math.abs(turn(before, state.visit.yaw)));
  }
  ok(most <= 0.451, `it goes round with the planet no faster than 0.45 radians a second (${most.toFixed(3)})`);
  // FOLLOW, the suns and planets as big as OMEGA draws them: wherever it takes you with room for it, it goes on being day.
  {
    const big = { ...V, size: 5 };
    const step = (there, n) => {
      for (let i = 0; i < n; i += 1) engine.step(there, big, envAt(null), 1 / 60);
    };
    const there = omega();
    let [seen, dark, worst, skim, none, tight] = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 120; i += 4) {
      const system = there.systems[i];
      ST.goTo(there, i, big, -1);
      arrive(there, envAt(null), big);
      engine.action(there, 'follow', big, envAt(null));
      const least = (p) => (p.a * (1 - p.e)) / (system.radius * 3);
      const roomy = system.planets.slice(0, Math.round(big.planets)).some((p) => least(p) >= 1.6);
      const p = there.visit.planet;
      const some = system.planets.slice(0, Math.round(big.planets)).some((q) => least(q) >= 1.1);
      if (some && !roomy) tight += 1;
      if (some && p < 0) none += 1;
      if (roomy && p >= 0 && least(system.planets[p]) < 1.6) skim += 1;
      if (!roomy || p < 0) continue;
      seen += 1;
      arrive(there, envAt(null), big);
      for (let n = 0; n < 6; n += 1) {
        step(there, 200);
        // How far round from the lit side the camera sees it: the way it looks against the way the light goes.
        // (Moved, section 24: the world is looked at where it is drawn, up to 52 times as far from its sun as its orbit alone puts it.)
        const c = there.camera;
        const [at, its] = [sunAt(there, i), drawnAt(there, i, p)];
        const o = { x: its[0] - at[0], y: its[1] - at[1], z: its[2] - at[2] };
        const look = [its[0] - c.x, its[1] - c.y, its[2] - c.z];
        const lit = Math.acos((look[0] * o.x + look[1] * o.y + look[2] * o.z) / Math.hypot(...look) / Math.hypot(o.x, o.y, o.z));
        worst = Math.max(worst, lit);
        if (lit > 1.6) dark += 1;
      }
    }
    ok(seen >= 12, `enough followed (${seen})`);
    ok(dark <= seen * 6 * 0.04, `followed, for twenty seconds on it goes on being day there (${dark} of ${seen * 6} looks were at its night side; ${worst.toFixed(2)} round at the most)`);
    ok(tight > 0, 'systems whose planets all skim their sun');
    ok(skim === 0 && none === 0, `FOLLOW keeps off a planet skimming its sun where there are others (${skim} skimming, ${none} none)`);
  }
  const slow = omega();
  const far = slow.systems.findIndex((system, i) => i < V.systems && system.planets.length > 3 && system.planets[3].n < 0.1 && system.planets[3].a > system.radius * size * 2);
  ok(far >= 0, 'a slow planet to stay at');
  ST.goTo(slow, far, V, 3);
  run(slow, envAt(null), 60 * 25);
  ok(Math.abs(turn(bearing(slow, far, 3).yaw, slow.visit.yaw) - slow.visit.aside) < 0.1, 'twenty-five seconds on, an outer planet is still seen by day');
  engine.action(slow, 'up', V, envAt(null));
  const tipped = slow.visit.pitch;
  run(slow, envAt(null), 60);
  ok(Math.abs(slow.visit.pitch - tipped) < 1e-9, 'tipped by hand, it is let be');
  engine.action(slow, 'right', V, envAt(null));
  const held = slow.visit.yaw;
  run(slow, envAt(null), 60);
  ok(Math.abs(turn(held, slow.visit.yaw) - (0.05 + (V.spin / 100) * 0.3)) < 0.002, `turned by hand, it is let be: the old slow turn (${turn(held, slow.visit.yaw).toFixed(3)})`);
  ST.goTo(slow, far, V, -1);
  arrive(slow, envAt(null));
  ST.goTo(slow, far, V, 3);
  arrive(slow, envAt(null));
  for (let n = 0; n < 12; n += 1) engine.action(slow, 'zoom-in', V, envAt(null));
  run(slow, envAt(null), 60 * 25);
  // (TRUE BODIES, 2026-12-19: rolled in on a ringed giant RINGSIDE's pose takes over (aside 0.62 to 1.0-1.2, the look 1.10 rad from noon): still day, so the claim is the day side itself, within 1.5 rad of noon as `... you are on its day side` has it, not an `aside` it kept.)
ok(slow.visit.zoom < (slow.visit.first ?? 1) * 0.5 && Math.abs(turn(bearing(slow, far, 3).yaw, slow.visit.yaw)) < 1.5, 'wheeled well in, it goes on being day');
}

/* ---- 3. TO THE HEART */
{
  const seed = omega();
  // GRAND (grand.ts; Luke, 2026-12-11): the hole takes over the screen. How it is drawn: check-starfieldplus-grand.
  for (const r of [6, 10, 30]) {
    const state = ST.newStars(W, H, { atlas: null, systems: seed.systems, holes: [{ x: 0, y: 0, z: 0, r, mass: 50, giant: true }], span: 1 });
    const disc = () => {
      const c = state.camera;
      const hole = state.holes.find((one) => one.giant === true);
      return (GR.grandRadius(hole.r) * c.focal) / Math.hypot(c.x - hole.x, c.y - hole.y, c.z - hole.z) / (W / 2);
    };
    run(state, envAt(null), 30);
    ST.goToHeart(state, 3, V);
    ok(state.visit !== null && state.visit.heart === state.holes.find((one) => one.giant === true), `r ${r}: TO THE HEART goes to the heart`);
    const start = disc();
    const came = Math.hypot(state.camera.x, state.camera.y, state.camera.z) / (GR.grandRadius(r) / (Math.sqrt(27) / 2));
    // (A tenth of the flight, as it was: the flight is twice as long.)
    run(state, envAt(null), 36);
    // (From nearer than it is come to from afar, it goes only a fifth of the way in: not far in a tenth of the time.)
    ok(disc() > start * 1.02, `r ${r}: it is off within 0.6 s (${(disc() / start).toFixed(2)} times as big by then)`);
    let was = disc();
    let back = 0;
    let jump = 0;
    const steps = [];
    for (let n = 0; n < 420; n += 1) {
      run(state, envAt(null), 1);
      const now = disc();
      if (now < was * 0.999) back += 1;
      if (state.visit.arrive < 1) steps.push(now / was);
      jump = Math.max(jump, now / was);
      was = now;
    }
    ok(back === 0, `r ${r}: it only ever comes nearer (${back} steps back)`);
    ok(jump < 1.12, `r ${r}: no rush: never more than an eighth bigger in one frame (${jump.toFixed(3)})`);
    // As far off as it is come to: fourteen of its own radii, or on in from where it was if that was nearer.
    const share = ((Math.sqrt(27) / 2) * state.camera.focal) / Math.min(14, came * 0.8) / (W / 2);
    ok(Math.abs(disc() - share) < 0.006, `r ${r}: its black disc is ${share.toFixed(3)} of the width (${disc().toFixed(3)})`);
    // (One this near is already looked at a little above its middle, so that its top edge stays on the screen: `sunk`.)
    const low = GR.sunk(GR.grandRadius(r), Math.hypot(state.camera.x, state.camera.y, state.camera.z), state.camera.focal, H);
    const tipped = (Math.atan(low / state.camera.focal) * 180) / Math.PI;
    ok(Math.abs(angleTo(state, [0, 0, 0]) - tipped) < 3, `r ${r}: in the middle of the screen, or as far under it as it is meant to be (${angleTo(state, [0, 0, 0]).toFixed(1)} for ${tipped.toFixed(1)} degrees)`);
    // However near it is come to, its top edge is on the screen, over the middle.
    const far = Math.hypot(state.camera.x, state.camera.y, state.camera.z) / (GR.grandRadius(r) / (Math.sqrt(27) / 2));
    const edge = Math.asin(Math.min(1, (Math.sqrt(27) / 2 / far) * Math.sqrt(1 - 1 / far)));
    const top = Math.tan(edge - (tipped * Math.PI) / 180) * state.camera.focal;
    ok(top > 0 && top < H * 0.4, `r ${r}: the top of the dark is on the screen, over the middle (${top.toFixed(0)} cells up of ${(H / 2).toFixed(0)}, from ${far.toFixed(1)} radii)`);
    // The wheel over a sun in the picture is still the heart's.
    const beside = [...state.systems.keys()].find((k) => state.lastX[k] > 5 && state.lastX[k] < W - 5 && state.lastY[k] > 5 && state.lastY[k] < H - 5 && Math.hypot(state.lastX[k] - W / 2, state.lastY[k] - H / 2) > 60);
    ok(beside !== undefined, `r ${r}: a sun beside it to point at`);
    engine.action(state, 'wheel-in', V, envAt(state.lastX[beside], state.lastY[beside]));
    ok(state.visit.heart !== undefined, `r ${r}: rolled in over a sun in the picture, it stays at the heart`);
    // On screen, as drawn: the black disc as wide as that.
    pixels.fill(1);
    engine.render(state, V, pixels, palette, envAt(null));
    for (let n = 0; n < 40; n += 1) {
      engine.action(state, 'wheel-in', V, envAt(W / 2, H / 2));
      run(state, envAt(W / 2, H / 2), 4);
    }
    run(state, envAt(null), 60);
    ok(state.visit !== null && state.visit.heart !== undefined, `r ${r}: rolled in, it stays at the heart`);
    let black = 0;
    engine.render(state, { ...V, dust: 0 }, pixels, palette, envAt(null));
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (pixels[y * W + x] === E.pixel(0, 0, 0)) black += 1;
    ok(black > W * H * 0.35 && black < W * H * 0.99, `r ${r}: rolled all the way in, it is dark past the foot of the screen, and not all of it (${(black / (W * H)).toFixed(2)} of the screen)`);
    for (let n = 0; n < 60; n += 1) {
      engine.action(state, 'wheel-out', V, envAt(W / 2, H / 2));
      run(state, envAt(W / 2, H / 2), 3);
    }
    ok(state.visit !== null && state.visit.zoom >= 5.9, `r ${r}: rolled out, it goes back out`);
    engine.action(state, 'follow', V, envAt(null));
    ok(state.visit !== null && state.visit.heart === undefined && state.visit.system === 3, `r ${r}: FOLLOW goes on to the system beside it`);
  }
  const none = omega();
  none.holes = none.holes.filter((hole) => hole.giant !== true);
  ST.goToHeart(none, 3, V);
  ok(none.visit === null, 'a galaxy with no heart: nothing happens');
}

/* ---- 4. A SUN CLOSE UP: A SOLID MARBLE BALL (2026-12-11; what each is like: `check-omega-suns.cjs`) */
{
  const black = E.pixel(0, 0, 0);
  const [w, h] = [400, 400];
  const at = [200, 200];
  const sun = (fn, colour, core, r, clock) => {
    const px = new Uint32Array(w * h).fill(black);
    fn(px, w, h, at[0], at[1], r, 0.55, colour, core, clock, 16, 0.4, 1, false);
    return px;
  };
  const tonesIn = (px, from, to) => {
    const seen = new Map();
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const d = Math.hypot(x + 0.5 - at[0], y + 0.5 - at[1]);
      if (d >= from && d < to) seen.set(px[y * w + x], (seen.get(px[y * w + x]) ?? 0) + 1);
    }
    return seen;
  };
  const shine = (p) => (p & 255) * 0.3 + ((p >>> 8) & 255) * 0.59 + ((p >>> 16) & 255) * 0.11;
  const white = E.pixel(255, 255, 255);
  for (const [name, colour, core] of [
    ['white', white, white],
    ['yellow', E.pixel(255, 240, 0), E.pixel(255, 246, 150)],
    ['blue', E.pixel(120, 160, 255), E.pixel(200, 215, 255)],
    ['one colour', E.pixel(225, 255, 0), E.pixel(225, 255, 0)],
  ]) {
    const r = 90;
    const px = sun(S.sunBurn, colour, core, r, 7);
    const disc = tonesIn(px, 0, r * 0.74);
    const total = [...disc.values()].reduce((a, b) => a + b, 0);
    ok(disc.size >= 3 && disc.size <= 24, `${name}: the ball is in flat tones (${disc.size})`);
    ok(!disc.has(black) && !disc.has(0), `${name}: no hole in it`);
    const mean = (seen) => [...seen].reduce((sum, [p, n]) => sum + shine(p) * n, 0) / [...seen.values()].reduce((a, b) => a + b, 0);
    ok(mean(tonesIn(px, 0, r * 0.3)) > mean(tonesIn(px, r * 0.7, r * 0.76)) * 1.04, `${name}: brighter in the middle than at the edge`);
    let alone = 0;
    for (let y = 130; y < 270; y += 1) for (let x = 130; x < 270; x += 1) {
      if (Math.hypot(x - 200, y - 200) > r * 0.74) continue;
      const i = y * w + x;
      if (px[i - 1] !== px[i] && px[i + 1] !== px[i] && px[i - w] !== px[i] && px[i + w] !== px[i]) alone += 1;
    }
    ok(alone < total * 0.004, `${name}: flat pieces, no grain (${alone} dots alone)`);
    ok(tonesIn(px, r * 1.5, 200).size === 1, `${name}: no flames and no sparks: past its rings, only its light (the bloom's)`);
    const soon = sun(S.sunBurn, colour, core, r, 7.1);
    let changed = 0;
    for (let i = 0; i < px.length; i += 1) if (px[i] !== soon[i]) changed += 1;
    ok(changed < total * 0.03, `${name}: it turns slowly (${(changed / total).toFixed(3)} of it in a tenth of a second)`);
  }
  // Half off the screen, over the edge, and tiny: nothing outside the picture is touched and nothing thrown.
  for (const [x, y, r] of [[-50, 10, 90], [420, 390, 60], [200, 200, 700], [-400, -400, 200], [10, 10, 1]]) S.sunBurn(new Uint32Array(w * h), w, h, x, y, r, 0.55, white, white, 3, 2, 0.4, 1, false);
  const bare = new Uint32Array(w * h).fill(black);
  S.sunBurn(bare, w, h, 200, 200, 50, 0, white, white, 3, 2, 0.4, 1, false);
  ok([...tonesIn2(bare, w, h)].every(([d]) => d < 50 * 1.47), 'GLOW at nothing: the ball and its ring only');

  // And in the sky: OMEGA draws it, STARFIELDPLUS draws the old one, dot for dot.
  const calls = { burn: 0, close: 0 };
  const [oldBurn, oldClose] = [S.sunBurn, C.sunClose];
  Object.defineProperty(S, 'sunBurn', { value: (...a) => { calls.burn += 1; return oldBurn(...a); }, configurable: true, writable: true });
  Object.defineProperty(C, 'sunClose', { value: (...a) => { calls.close += 1; return oldClose(...a); }, configurable: true, writable: true });
  for (const make of [omega, frozen]) {
    const state = make();
    ST.goTo(state, 2, { ...V, glow: 60 }, -1);
    arrive(state, envAt(null));
    for (let n = 0; n < 20; n += 1) engine.action(state, 'zoom-in', V, envAt(null));
    run(state, envAt(null), 120);
    if (make === omega) ok(calls.burn > 0 && calls.close === 0, `OMEGA's close suns are its own (${calls.burn})`);
    else ok(calls.close > 0, 'STARFIELDPLUS, frozen, keeps its own');
    if (make === omega) calls.close = calls.burn = 0;
  }
  ok(calls.burn === 0, "... and never draws one of OMEGA's");
}

/* ---- 5. NEXT PREFERS SUNS WITH PLANETS; FOLLOW, PLANETS OUTSIDE THEIR SUN */
{
  const tour = (make, bare, values = V, times = 12) => {
    const state = make();
    state.systems = [...state.systems];
    for (const k of bare) state.systems[k] = { ...state.systems[k], planets: [] };
    const went = [];
    for (let n = 0; n < times; n += 1) {
      engine.action(state, 'next', values, envAt(null));
      went.push(state.visit === null ? -1 : state.visit.system);
      run(state, envAt(null), 20);
    }
    return { state, went, planets: went.map((k) => state.systems[k].planets.length) };
  };
  const half = Array.from({ length: 160 }, (_, k) => k).filter((k) => k % 2 === 0);
  const o = tour(omega, half);
  ok(o.planets.every((n) => n > 0), `OMEGA: NEXT goes to suns with planets (${o.planets.join(' ')})`);
  ok(new Set(o.went).size === 12, '... a new one each time');
  const s = tour(frozen, half);
  ok(s.planets.some((n) => n === 0), 'STARFIELDPLUS, frozen, goes to the nearest, planets or none');
  const all = Array.from({ length: omega().systems.length }, (_, k) => k);
  const none = tour(omega, all);
  ok(none.went.every((k) => k >= 0) && new Set(none.went).size > 6, 'with no planets anywhere, NEXT still goes on');
  // Every one seen, the tour starts again and goes round them all, not to and fro between two.
  for (const make of [omega, frozen]) {
    const round = tour(make, [], { ...V, systems: 8 }, 24);
    ok(round.went.every((k, n) => k >= 0 && (n === 0 || k !== round.went[n - 1])) && new Set(round.went.slice(8, 16)).size > 5, `every sun seen, NEXT starts again (${round.went.join(' ')})`);
  }
  const few = tour(omega, all.filter((k) => ![5, 9, 14].includes(k)));
  ok(few.went.every((k) => [5, 9, 14].includes(k)) && few.went.every((k, n) => n === 0 || k !== few.went[n - 1]), `three with planets: round and round those (${few.went.join(' ')})`);

  const state = omega();
  const k = state.systems.findIndex((system) => system.planets.length >= 3);
  const planets = state.systems[k].planets.map((planet, n) => (n === 1 ? { ...planet, a: state.systems[k].radius, e: 0 } : { ...planet, a: 60 + n, e: 0 }));
  state.systems = [...state.systems];
  state.systems[k] = { ...state.systems[k], planets };
  ST.goTo(state, k, V, 0);
  engine.action(state, 'follow', V, envAt(null));
  ok(state.visit.planet === 2, `FOLLOW passes over a planet inside its sun (${state.visit.planet})`);
}

/* ---- 6. TIME RUNS SLOW NEAR A PLANET'S GROUND, AND YOU LAND BY DAY */
{
  const still = envAt(null);
  const mid = envAt(W / 2, H / 2);
  const landing = (k, system) => system.planets.findIndex((q, i) => i < V.planets && q.radius <= 0.36 && q.a * (1 - q.e) > system.radius * 4);
  const there = (make, k, p, values = V) => {
    const state = make();
    ST.goTo(state, k, values, p);
    arrive(state, mid, values);
    return state;
  };
  const living = () => ST.newStars(W, H, { atlas: null, features: { terrain: true } });
  const onGround = (state) => (ST.terrainAway(state) ?? 9) < 1.0035;
  /** Rolled down to the ground (or back up), a notch every few frames; `look` at each frame. */
  const roll = (state, way, every, done, look) => {
    for (let n = 0; n < 1500 && !done(state); n += 1) {
      if (n % every === 0) engine.action(state, way, V, mid);
      run(state, mid, 1);
      look?.(state);
    }
    return done(state);
  };
  /** Where the sun is from the planet, and the camera from it, in the sky; how high the sun stands over the spot under the camera. */
  const o = { x: 0, y: 0, z: 0 };
  const day = (state, k, p) => {
    // (Moved, section 24: how high the sun stands is read from the ground where the world is drawn.)
    const [sun, its] = [sunAt(state, k), drawnAt(state, k, p)];
    Object.assign(o, { x: its[0] - sun[0], y: its[1] - sun[1], z: its[2] - sun[2] });
    const c = state.camera;
    const v = [c.x - its[0], c.y - its[1], c.z - its[2]];
    return -(v[0] * o.x + v[1] * o.y + v[2] * o.z) / Math.hypot(...v) / Math.hypot(o.x, o.y, o.z);
  };
  /** How far the sky has turned round the ground (radians) over some frames with nothing touched: the planet's own turning. */
  const spun = (state, frames) => {
    run(state, still, 1);
    const { fx, fy, fz } = state.visit.terrain.sky;
    run(state, still, frames);
    const now = state.visit.terrain.sky;
    return Math.hypot(now.fx - fx, now.fy - fy, now.fz - fz);
  };

  /** Minutes the sun takes round the sky from the ground (ten minutes of it, averaged), and the stars. */
  const skyRound = (state, k, p) => {
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const unit = (a) => a.map((one) => one / Math.hypot(...a));
    const local = (b, v) => [b.rx * v[0] + b.ry * v[1] + b.rz * v[2], b.dx * v[0] + b.dy * v[1] + b.dz * v[2], b.fx * v[0] + b.fy * v[1] + b.fz * v[2]];
    const sky = () => state.visit.terrain.sky;
    const was = { ...sky() };
    run(state, still, 1200);
    const sum = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0))).reduce((all, v) => cross(local(was, v), local(sky(), v)).map((one, i) => one + all[i]), [0, 0, 0]);
    const starry = (Math.PI * 2) / (Math.asin(Math.min(1, Math.hypot(...sum) / 2)) / 20) / 60;
    const axis = unit(sum);
    const east = unit(cross(axis, Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const north = cross(axis, east);
    const way = () => {
      U.placeOnOrbit(state.systems[k].planets[p], ST.simTime(state), o);
      const sun = local(sky(), [-o.x, -o.y, -o.z]);
      return Math.atan2(dot(sun, north), dot(sun, east));
    };
    let at = way();
    let round = 0;
    for (let s = 0; s < 600; s += 1) {
      for (let n = 0; n < 60; n += 1) engine.step(state, V, still, 1 / 60);
      const now = way();
      round += Math.atan2(Math.sin(now - at), Math.cos(now - at));
      at = now;
    }
    return [(10 * Math.PI * 2) / Math.abs(round), starry];
  };

  let seen = 0;
  for (let k = 0; k < V.systems && seen < 6; k += 6) {
    const p = landing(k, omega().systems[k]);
    if (p < 0) continue;
    const state = there(living, k, p);
    ok(state.ease === 1 || ST.terrainAway(state) < 2.4, `${k}: till its ground takes over, time runs as ever (${state.ease})`);
    seen += 1;
    const slow = seen % 2 === 0;
    let was = state.ease;
    let jump = 0;
    let back = 0;
    const down = roll(state, 'wheel-in', slow ? 25 : 8, onGround, () => {
      jump = Math.max(jump, Math.abs(state.ease - was));
      if (state.ease > was + 1e-6) back += 1;
      was = state.ease;
    });
    ok(down, `${k}: rolled down to its ground (${ST.terrainAway(state)})`);
    if (!down) continue;
    ok(jump < 0.08, `${k}: on the way down time slows with no step (${jump.toFixed(3)} of it in a frame at the most)`);
    ok(back === 0, `${k}: ... and only slows (${back})`);
    ok(day(state, k, p) > 0.1, `${k}: you land by day (the sun ${Math.round((Math.asin(day(state, k, p)) * 180) / Math.PI)} degrees up)`);
    // On the ground: a second of the sky's.
    const [sim, real, clock] = [ST.simTime(state), state.t + state.heldT, state.clock];
    const turned = spun(state, 119);
    const went = (ST.simTime(state) - sim) / 2;
    ok(went >= 1 / 74 && went <= 1 / 7.4, `${k}: on the ground a second of the planets' is ${(1 / went).toFixed(0)} of yours`);
    ok(turned > 0 && turned < 0.025, `${k}: ... and the ground turns as slowly (${turned.toFixed(4)} of a radian in two seconds)`);
    ok(Math.abs(state.t + state.heldT - real - 2) < 1e-6 && Math.abs(state.clock - clock - 2) < 1e-6, `${k}: ... but what twinkles does not slow`);
    run(state, still, 60 * 10);
    ok(day(state, k, p) > 0.05, `${k}: ... so ten seconds on it is day still`);
    const [minutes, starry] = skyRound(state, k, p);
    // (TURNS T6, 2026-12-11: the world's own day, ten minutes for the middle day of its kind, from half that to 2.5 times.)
    // The stars' round is its turning alone: the sun's day with its year taken off or added (a year in minutes at the ground's
    // pace): the rates (rounds a minute) within a tenth of the sun's (the stars are measured over 20 s; with a year near the day
    // the stars' round is long and a small error in it large).
    const yearMinutes = (Math.PI * 2) / state.systems[k].planets[p].n / went / 60;
    const starsAt = [1 / minutes + 1 / yearMinutes, Math.abs(1 / minutes - 1 / yearMinutes)].map((rate) => 1 / rate);
    ok(minutes > 4.5 && minutes < 27 && starsAt.some((one) => Math.abs(1 / starry - 1 / one) < 0.1 / minutes), `${k}: ... and sunrise to sunrise is its own day, 5 to 25 minutes (${minutes.toFixed(1)}; the stars go round in ${starry.toFixed(1)}, its day with its year of ${yearMinutes.toFixed(1)} off or on: ${starsAt.map((one) => one.toFixed(1)).join(' or ')})`);
    // Back up: as fast as ever, by day, and kept so.
    ok(roll(state, 'wheel-out', 8, (one) => ST.terrainAway(one) === null), `${k}: and back up`);
    run(state, still, 2);
    ok(state.ease === 1, `${k}: ... where time runs as ever again (${state.ease})`);
    run(state, still, 120);
    ok(state.visit.aside !== undefined && state.visit.heading === state.visit.yaw, `${k}: ... and the day side is kept again`);
  }
  ok(seen === 6, `enough landed on (${seen})`);

  // M1 (SCALE-STRETCH, every camera move turns at most 2.4 degrees a frame): flown off from the ground, the first frame turns
  // from where the ground's camera looked, not from where the orbit last did before it landed (a snap of tens of degrees).
  {
    let k = 0;
    while (landing(k, omega().systems[k]) < 0) k += 1;
    const state = there(living, k, landing(k, omega().systems[k]));
    ok(roll(state, 'wheel-in', 8, onGround), `M1: down to ${k}'s ground to fly off from`);
    run(state, still, 30);
    const c = state.camera;
    const f0 = [c.fx, c.fy, c.fz];
    ST.goTo(state, (k + 1) % V.systems, V);
    run(state, mid, 1);
    const cos = (f0[0] * c.fx + f0[1] * c.fy + f0[2] * c.fz) / (Math.hypot(...f0) * Math.hypot(c.fx, c.fy, c.fz));
    const deg = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    ok(deg < 3, `M1: flown off from the ground, the first frame turns ${deg.toFixed(1)} degrees (2.4 a frame at the most)`);
  }

  // A planet that goes round faster than the view turns is soon over its night: landed on by day too.
  // (Moved, section 24: at the true width no sun is near enough to push the view round to a world's edge (`aside` over 0.7), so the worlds met by night are the fast ones.)
  {
    let met = 0;
    let dark = 0;
    for (let k = 0; k < 40 && dark < 4; k += 1) {
      const system = omega().systems[k];
      const p = system.planets.findIndex((q, i) => i < V.planets && q.radius <= 0.36 && q.n > 0.45 && q.a * (1 - q.e) > system.radius * 1.3);
      if (p < 0) continue;
      const state = living();
      ST.goTo(state, k, V, p); // Straight from roaming, nothing followed before it.
      arrive(state, mid);
      met += 1;
      ok((ST.terrainAway(state) ?? 9) > 2.4, `${k}: flown straight to, a planet close by its sun is met from orbit, not in its air`);
      run(state, mid, 560);
      if (day(state, k, p) > 0.35) continue;
      dark += 1;
      ok(roll(state, 'wheel-in', 8, onGround), `${k}: rolled down to it`);
      ok(day(state, k, p) > 0.3, `${k}: met by night, it is landed on by day (the sun ${Math.round((Math.asin(day(state, k, p)) * 180) / Math.PI)} degrees up)`);
    }
    ok(met > 5 && dark === 4, `enough of them, and met by night (${met}, ${dark})`);
  }

  // Near the ground the camera stays over its spot: only high up does it go round with the sun. A hand on it ends that.
  {
    const k = Array.from({ length: 160 }, (_, i) => i).find((i) => landing(i, omega().systems[i]) >= 0);
    const p = landing(k, omega().systems[k]);
    const state = there(living, k, p);
    const spot = () => [...state.visit.terrain.c.g];
    const gone = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    ok(roll(state, 'wheel-in', 8, (one) => (ST.terrainAway(one) ?? 9) < 1.035), 'down to near the ground');
    run(state, still, 60);
    const low = spot();
    run(state, still, 60);
    ok(ST.terrainAway(state) < 1.04 && gone(low, spot()) < 1e-3, `near the ground the spot under you stays there (${gone(low, spot())})`);
    roll(state, 'wheel-out', 8, (one) => ST.terrainAway(one) > 1.6);
    run(state, still, 60);
    const high = spot();
    run(state, still, 60);
    ok(gone(high, spot()) > 0.02, `high up the camera goes round with the sun (${gone(high, spot()).toFixed(3)})`);
    ST.pressSky(state, W / 2, H / 2, V, mid);
    for (let n = 0; n < 12; n += 1) engine.step(state, V, { ...envAt(W / 2 + n, H / 2), pointer: { x: W / 2 + n, y: H / 2, down: true } }, 1 / 60);
    run(state, still, 90);
    const after = spot();
    run(state, still, 60);
    ok(gone(after, spot()) < 1e-3, `dragged by hand, it is let be (${gone(after, spot())})`);
    roll(state, 'wheel-out', 8, (one) => ST.terrainAway(one) === null);
    run(state, still, 2);
    ok(state.visit.heading !== state.visit.yaw, '... in orbit again, too');
    const keyed = there(living, k, p);
    roll(keyed, 'wheel-in', 8, (one) => (ST.terrainAway(one) ?? 9) < 1.6);
    run(keyed, mid, 30);
    engine.action(keyed, 'left', V, mid);
    run(keyed, still, 90);
    const left = [...keyed.visit.terrain.c.g];
    run(keyed, still, 60);
    ok(gone(left, keyed.visit.terrain.c.g) < 1e-3, 'panned with the arrows, too');
  }

  // STARFIELDPLUS, frozen, with the ground on: time never slows.
  {
    const open = () => ST.newStars(W, H, { features: { terrain: true } });
    const one = open();
    ok(one.features.omega === false && one.features.terrain === true, 'STARFIELDPLUS with the ground on');
    const k = Array.from({ length: 160 }, (_, i) => i).find((i) => landing(i, one.systems[i]) >= 0);
    const p = landing(k, one.systems[k]);
    const state = there(open, k, p);
    if (ST.terrainAway(state) === null) roll(state, 'wheel-in', 8, (it) => ST.terrainAway(it) !== null);
    ok(roll(state, 'wheel-in', 8, onGround), 'STARFIELDPLUS, rolled down to the ground');
    const sim = ST.simTime(state);
    const turned = spun(state, 59);
    ok(state.ease === 1 && state.heldT === 0 && state.heldClock === 0 && Math.abs(ST.simTime(state) - sim - 1) < 1e-6, 'STARFIELDPLUS, frozen: time never slows');
    ok(turned > 0.015, `... nor the ground's turning (${turned.toFixed(3)})`);
  }
}

/* ---- 7. NOTHING BEHIND A BLACK HOLE IS NAMED */
{
  const lone = omega().systems[0];
  const DISC = 12;
  const values = { ...V, systems: 1, holes: 100 };
  // A hole 12 cells across its radius in the middle of the screen, and a sun behind it (or in front) so many cells aside.
  const look = (make, giant, aside, nearer) => {
    const state = make();
    run(state, envAt(null), 2);
    const c = state.camera;
    const ahead = (d, right) => ({ x: c.x + c.fx * d + (c.rx * right * d) / c.focal, y: c.y + c.fy * d + (c.ry * right * d) / c.focal, z: c.z + c.fz * d + (c.rz * right * d) / c.focal });
    const d = nearer ? 45 : 15;
    state.systems = [{ ...lone, ...ahead(30, aside), planets: [] }];
    state.holes = [{ ...ahead(d, 0), r: (DISC * d) / c.focal / (giant ? 1 : size), mass: 1, giant }];
    engine.render(state, values, pixels, palette, envAt(null));
    const spots = [];
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (ST.bodyUnder(state, x + 0.5, y + 0.5) !== null) spots.push(Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2));
    return spots;
  };
  for (const giant of [false, true]) {
    const what = giant ? 'the heart' : 'a black hole';
    // (Behind the heart, GRAND, and behind any hole, one is seen round its edge, where its light is bent to: never in the dark.)
    for (const aside of [0, 5, 10]) {
      const named = look(omega, giant, aside, false);
      const dark = giant ? Math.max(W, H) * 0.55 * Math.tan(GR.grand.edge) - 6 : DISC + 6;
      ok(named.every((spot) => spot > dark), `OMEGA: a sun behind ${what} (${aside} cells from its middle) is not named in the dark (${Math.min(...named).toFixed(0)} from its middle)`);
    }
    const edge = look(omega, giant, 15, false);
    ok(edge.length > 0 && Math.min(...edge) >= DISC - 0.01, `... one half showing is, and not through the disc (${edge.length})`);
    ok(look(omega, giant, 40, false).length > 0, '... and a sun beside it');
    ok(look(omega, giant, 0, true).length > 0, '... and one in front of it');
    ok(look(frozen, giant, 0, false).length > 0, 'STARFIELDPLUS, frozen, names what it named');
    // ... and a far star's system, its star behind the disc (a star too far off to be a body, read by where it was drawn).
    const far = (make) => {
      const state = make();
      const sky = { ...V, systems: 320, holes: 100 };
      // Followed, and rolled out till the far ones show as stars.
      ST.goTo(state, 0, sky, -1);
      arrive(state, envAt(null), sky);
      // (Twenty notches at a time till they show: with G1 (SCALE-STRETCH 17.3: the pull-back is 24 rolls longer in the visit's own zoom)'s gear on the pull-back is STARS longer, so 40 notches is still in the gulf.)
      for (let tries = 0; tries < 10 && (tries === 0 || ST.farStarsDrawn().length === 0); tries += 1) {
        for (let n = 0; n < (tries === 0 ? 40 : 20); n += 1) engine.action(state, 'zoom-out', sky, envAt(null));
        run(state, envAt(null), 300, sky);
        state.holes = [];
        engine.render(state, sky, pixels, palette, envAt(null));
      }
      const star = ST.farStarsDrawn() /* (not the followed sun, itself a far star when rolled out that far) */.find(([k, x, y]) => k !== 0 && x > 30 && x < W - 30 && y > 30 && y < H - 30 && ST.bodyUnder(state, x, y)?.[0] === k);
      const c = ST.galaxyCameraOf(state); // (a hole is in the galaxy's numbers; with G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves)'s gear on a visit's camera is in its ruler's)
      const [right, down, d] = [(star[1] - W / 2) / c.focal, (star[2] - H / 2) / c.focal, 15];
      state.holes = [{ x: c.x + d * (c.fx + c.rx * right - c.ux * down), y: c.y + d * (c.fy + c.ry * right - c.uy * down), z: c.z + d * (c.fz + c.rz * right - c.uz * down), r: (DISC * d) / c.focal / (giant ? 1 : size), mass: 1, giant }];
      engine.render(state, sky, pixels, palette, envAt(null));
      const left = ST.farStarsDrawn().some(([k]) => k === star[0]);
      return [left, ST.bodyUnder(state, star[1], star[2])];
    };
    const [there, named] = far(omega);
    ok(there && named === null, `... nor a far star behind it (${there}, ${named})`);
    ok(far(frozen)[1] !== null, '... which STARFIELDPLUS, frozen, does name');
  }
}

/* ---- 8. WHAT IS BEHIND IS DRAWN BEHIND: A MOON UNDER THE HORIZON, THE SKY BEHIND A SUN'S FLAMES, A SUN BEHIND THE PLANET */
{
  const still = envAt(null);
  const mid = envAt(W / 2, H / 2);
  const clear = { ...V, afterglow: 0, twinkle: 0, size: 5 };
  const living = () => ST.newStars(W, H, { atlas: null, features: { terrain: true } });
  const landing = (system) => system.planets.findIndex((q, i) => i < V.planets && q.radius <= 0.36 && q.a * (1 - q.e) > system.radius * 4);
  const worlds = [];
  for (let k = 3, all = omega().systems; k < V.systems && worlds.length < 4; k += 9) if (landing(all[k]) >= 0) worlds.push([k, landing(all[k])]);
  // (The planets with a moon of their own: one you can land on has to be this big for that.)
  const moony = [];
  for (let k = 0, all = omega().systems; k < V.systems && moony.length < 4; k += 1) {
    const p = all[k].planets.findIndex((q, i) => i < V.planets && q.radius <= 0.36 && q.moons.length > 0 && q.a * (1 - q.e) > all[k].radius * 4);
    if (p >= 0) moony.push([k, p]);
  }
  ok(moony.length === 4, `enough planets to land on with a moon (${moony.length})`);
  const low = (state, to) => {
    for (let n = 0; n < 900 && (ST.terrainAway(state) ?? 9) > to; n += 1) {
      if (n % 6 === 0) engine.action(state, 'wheel-in', clear, mid);
      run(state, mid, 1, clear);
    }
    run(state, still, 30, clear);
  };
  const shot = (state) => {
    engine.render(state, clear, pixels, palette, still);
    return pixels.slice();
  };

  // A MOON: put all round the planet, at its nearest rail and farther; none of it over the ground it is behind.
  let hidden = 0;
  let over = 0;
  let shown = 0;
  let most = 0;
  for (const [k, p] of moony) {
    const state = living();
    state.systems = state.systems.slice();
    state.systems[k] = { ...state.systems[k], planets: state.systems[k].planets.map((q) => ({ ...q, moons: [] })) };
    ST.goTo(state, k, clear, p);
    arrive(state, mid, clear);
    const planet = state.systems[k].planets[p];
    for (const to of [1.4, 1.01]) {
      low(state, to);
      // (The ground grows finer for a while after the camera stops: what changes of itself is no moon's.)
      let bare = shot(state);
      for (let n = 0, calm = 0; n < 400 && calm < 12; n += 1) {
        const next = shot(state);
        calm = next.every((v, i) => v === bare[i]) ? calm + 1 : 0;
        bare = next;
      }
      // (Moved, section 24: the ball is where the world is drawn, and as big as it is drawn: true size, whatever SIZE says.)
      const c = state.camera;
      const its = drawnAt(state, k, p);
      const to0 = [its[0] - c.x, its[1] - c.y, its[2] - c.z];
      const far2 = to0[0] ** 2 + to0[1] ** 2 + to0[2] ** 2;
      const r = Math.sqrt(far2) / ST.terrainAway(state);
      ok(Math.abs(r / planet.radius - state.drawnSize) < 0.1, `${k}: the planet's ball as the check has it (${(r / planet.radius).toFixed(3)})`);
      const ground = (i) => {
        const x = ((i % W) + 0.5 - W / 2) / c.focal;
        const y = (H / 2 - Math.floor(i / W) - 0.5) / c.focal;
        const d = [c.fx + c.rx * x + c.ux * y, c.fy + c.ry * x + c.uy * y, c.fz + c.rz * x + c.uz * y];
        const along = (d[0] * to0[0] + d[1] * to0[1] + d[2] * to0[2]) / Math.hypot(...d);
        return along > 0 && far2 - along * along < (r * 0.97) ** 2;
      };
      for (const [px, py, pz, qx, qy, qz] of [[1, 0, 0, 0, 0, 1], [1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, 1]]) {
        for (let n = 0; n < 36; n += 1) {
          planet.moons.push({ a: planet.radius * 2.2 + 0.35, e: 0, px, py, pz, qx, qy, qz, m0: (n / 36) * Math.PI * 2, n: 0, radius: 0.12, tone: 0.3 });
          const with1 = shot(state);
          planet.moons.length = 0;
          const after = shot(state);
          let on = 0;
          let off = 0;
          for (let i = 0; i < bare.length; i += 1) if (with1[i] !== bare[i] && bare[i] === after[i]) ground(i) ? (on += 1) : (off += 1);
          // (A cell or two of the ground goes on changing; a moon is hundreds.)
          if (on > 40) over += 1;
          else hidden += 1;
          bare = after;
          if (off > 0) shown += 1;
          most = Math.max(most, off);
        }
      }
    }
  }
  // FARTHER OUT, SLOWER: a moon's pace is its rail's own times (how many times as far out it is drawn) to the power of -1.5.
  // (Moved, section 24: at true size no moon is pushed off its rail by a swollen world (`moonsOut` is 0), and from this near it is not drawn (G3: roll out to see the
  // moons), so the slower pace is asked where SIZE still swells the world.)
  grown(() => {
    const [k, p] = moony[0];
    const state = living();
    state.systems = state.systems.slice();
    state.systems[k] = { ...state.systems[k], planets: state.systems[k].planets.map((q) => ({ ...q, moons: [] })) };
    ST.goTo(state, k, clear, p);
    arrive(state, mid, clear);
    for (let n = 0; n < 200 && !((ST.terrainAway(state) ?? 9) > 2.4); n += 1) {
      engine.action(state, 'wheel-out', clear, mid);
      run(state, still, 8, clear);
    }
    const planet = state.systems[k].planets[p];
    const a = planet.radius * 2.2 + 0.35;
    const slower = Math.max(1, (planet.radius * state.drawnSize * 2.6) / a) ** -1.5;
    // (A planet just met is drawn finer over its first frames: let that settle.)
    for (let n = 0; n < 400; n += 1) engine.render(state, clear, pixels, palette, still);
    const none = shot(state);
    const at = (m0, n) => {
      planet.moons.push({ a, e: 0, px: 1, py: 0, pz: 0, qx: 0, qy: 0.5, qz: Math.sqrt(0.75), m0, n, radius: 0.12, tone: 0.3 });
      const picture = shot(state);
      planet.moons.length = 0;
      return picture;
    };
    const unlike = (x, y) => x.reduce((sum, v, i) => sum + (v === y[i] ? 0 : 1), 0);
    const t = ST.simTime(state);
    let seen = 0;
    let wrong = 0;
    let fast = 0;
    for (let n = 0; n < 12; n += 1) {
      const m0 = (n / 12) * Math.PI * 2;
      const here = at(m0 - 0.5 * t * slower, 0.5);
      if (unlike(here, none) < 30) continue;
      seen += 1;
      // (Taken again if it differs: the picture may have been drawn finer just between the two.)
      if (unlike(here, at(m0, 0)) > 4 && unlike(at(m0 - 0.5 * t * slower, 0.5), at(m0, 0)) > 4) wrong += 1;
      if (unlike(here, at(m0 + 0.5 * t * (1 - slower), 0)) > 20) fast += 1;
    }
    ok(slower < 0.6 && t > 1 && seen > 2 && wrong === 0 && fast > 0, `a moon drawn farther out goes round as slowly as one there would (${wrong} of ${seen} places wrong; ${slower.toFixed(2)} of its rail's pace)`);
  });
  ok(hidden + over >= 500 && over === 0, `through the terrain camera a moon behind the planet is never drawn over its ground (${over} of ${hidden + over} places)`);
  ok(shown > 0, `... and one in the sky is in it (${shown})`);
  ok(most < (W * H) / 10, `... a moon, and not a wall: it goes round outside the ground it was half in (${((100 * most) / (W * H)).toFixed(1)}% of the screen at the most)`);

  // A SUN: what is drawn already, however bright, is behind it and its ring.
  {
    const on = (fill, cover) => {
      const px = new Uint32Array(W * H).fill(fill);
      S.sunBurn(px, W, H, W / 2, H / 2, 40, 0.5, palette.magenta ?? E.pixel(200, 40, 90), E.pixel(255, 230, 240), 7, 3, 0.4, 1, false, cover);
      return px;
    };
    const white = E.pixel(255, 255, 255);
    const [dark, bright] = [on(0), on(white)];
    let mine = 0;
    let holes = 0;
    for (let i = 0; i < dark.length; i += 1) {
      if (dark[i] === 0) continue;
      if (bright[i] === dark[i]) mine += 1;
      else holes += 1;
    }
    ok(mine > 2500 && holes === 0, `a sun and its ring cover what is behind them (${holes} of ${mine + holes} cells show it)`);
    // Where something in front will cover it, it is not drawn; the rest of it is as it was, cell for cell.
    for (const [x0, x1] of [[60, 170], [130, 150], [150, 300], [0, 319], [5, 4]]) {
      const cover = { from: new Int32Array(H).fill(x0), to: new Int32Array(H).fill(x1) };
      const part = on(0, cover);
      let wrong = 0;
      let drawn = 0;
      for (let i = 0; i < part.length; i += 1) {
        const x = i % W;
        if (x < x0 || x > x1) wrong += part[i] === dark[i] ? 0 : 1;
        else if (part[i] !== 0) drawn += 1;
      }
      ok(wrong === 0, `a sun covered from ${x0} to ${x1}: the rest of it is as it was (${wrong} cells)`);
      ok(x1 - x0 < 100 || drawn < mine * 0.4, `... and most of the covered part is not drawn (${drawn} cells)`);
    }
  }

  // A SUN BEHIND THE PLANET: what the planet covers is not drawn, and the picture is the same, dot for dot.
  // (Moved, section 24: at the true width a world's own sun is a few cells wide at the most, so the big sun behind it is asked where SIZE still swells it; at the true width, the small one.)
  const behind = (real) => {
  let same = 0;
  let differ = 0;
  let saved = 0;
  for (const [k, p] of worlds) {
    const state = living();
    ST.goTo(state, k, clear, p);
    arrive(state, still, clear);
    for (let n = 0; n < 200 && ST.terrainAway(state) !== null; n += 1) {
      engine.action(state, 'wheel-out', clear, mid);
      run(state, still, 8, clear);
    }
    state.visit.aside = undefined;
    for (let leg = 0; leg < 26; leg += 1) {
      // Round to the planet's night side, the sun behind it or at its edge; then nearer, to its ground.
      if (leg < 14) {
        state.visit.heading = state.visit.yaw = bearing(state, k, p).yaw + Math.PI + (leg - 6.5) * 0.06;
        state.visit.lean = state.visit.pitch = (leg % 3) * 0.1;
      }
      for (const way of leg < 14 ? [] : ['wheel-in', leg % 3 === 0 ? 'left' : 'wheel-in']) engine.action(state, way, clear, mid);
      for (let n = 0; n < 12; n += 1) run(state, still, 1, clear);
      if (!(state.sunR > (real ? 0.2 : 20))) continue;
      C.BURN.cover = false;
      const whole = shot(state);
      C.BURN.cover = true;
      const part = shot(state);
      C.BURN.cover = false;
      const again = shot(state);
      C.BURN.cover = true;
      if (whole.some((v, i) => v !== again[i])) continue;
      if (part.some((v, i) => v !== whole[i])) differ += 1;
      else same += 1;
      if (state.visit.terrain) saved += 1;
    }
  }
  ok(same > (real ? 30 : 60) && differ === 0, `a sun behind the planet followed${real ? ', at the true width' : ''}: not drawing what the planet covers changes no dot (${differ} of ${same + differ} pictures)`);
  ok(saved > 15, `... through the terrain camera, too (${saved})`);
  };
  behind(true);
  grown(() => behind(false));
}

/* ---- 9. FAR IS FAR: HOW LONG A FLIGHT TAKES (GRAND part 7) */
{
  // Flown from `far` off a body, in frames, till it is there.
  const flight = (make, k, p, far, stay = false) => {
    const state = make();
    const system = state.systems[k];
    if (stay) {
      ST.goTo(state, k, V, -1);
      run(state, envAt(null), 600);
    }
    const body = p < 0 ? { x: 0, y: 0, z: 0 } : U.placeOnOrbit(system.planets[p], ST.simTime(state), { x: 0, y: 0, z: 0 });
    // (Moved, section 24: inside a system the flight starts `far` from where the world is drawn, not from where its orbit alone puts it.)
    if (stay && p >= 0) [body.x, body.y, body.z] = drawnAt(state, k, p).map((v, i) => v - [system.x, system.y, system.z][i]);
    Object.assign(state.camera, { x: system.x + body.x + far * 0.6, y: system.y + body.y, z: system.z + body.z - far * 0.8 });
    ST.goTo(state, k, V, p);
    let frames = 0;
    let [last, jump] = [null, 0];
    while (state.visit.arrive < 1 && frames < 2000) {
      engine.step(state, V, envAt(null), 1 / 60);
      const c = ST.galaxyCameraOf(state); // (in the galaxy's numbers: G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves)'s ruler switch rescales the camera, not the picture)
      if (last !== null) jump = Math.max(jump, Math.hypot(c.x - last[0], c.y - last[1], c.z - last[2]));
      last = [c.x, c.y, c.z];
      frames += 1;
    }
    // How far off the middle of the view what it flew to is, as it is there, in degrees.
    const [at, c] = [WH.visitTarget(state, state.visit, { x: 0, y: 0, z: 0 }), state.camera];
    const line = [at.x - c.x, at.y - c.y, at.z - c.z];
    const off = (Math.acos(Math.min(1, (line[0] * c.fx + line[1] * c.fy + line[2] * c.fz) / Math.hypot(...line))) * 180) / Math.PI;
    return { took: frames / 60, jump, off };
  };
  const k = omega().systems.findIndex((s, i) => i < V.systems && s.planets.length > 1);
  // (To a world a little longer: its last stretch, past it and round to its day side, goes no faster than the view can turn, so the world stays in the middle. ROLL JUMP,
  // 2026-12-24: as long as to a sun, the view was some 100 degrees behind as it arrived. Two seconds more is the most there can be.)
  for (const [far, want, world] of [[60, 4, 5.02], [300, 4.395, 5.4], [1200, 7.393, 8.28], [4000, 9, 9.88], [20000, 9, 9.88]]) {
    const { took, jump } = flight(omega, k, -1, far);
    ok(Math.abs(took - want) < 0.03, `OMEGA: to a sun ${far} off in ${want} s (${took.toFixed(2)})`);
    ok(jump < far * 0.012, `... gliding there (${((jump / far) * 100).toFixed(2)} in a hundred of it in a frame at most)`);
    const { took: p, off } = flight(omega, k, 1, far);
    ok(off < 3, `... and a planet is in the middle as he arrives (${off.toFixed(1)} degrees off)`);
    ok(Math.abs(p - world) < 0.03 && p >= want - 0.03 && p <= want + 2.03, `... to a planet of another system in ${world} s (${p.toFixed(2)})`);
  }
  // Within a system, quicker.
  for (const [far, want] of [[10, 2.56], [125, 3.25], [250, 4]]) {
    const { took } = flight(omega, k, 1, far, true);
    ok(Math.abs(took - want) < 0.03, `OMEGA: from its sun to a planet ${far} off in ${want} s (${took.toFixed(2)})`);
  }
  ok(Math.abs(flight(omega, k, -1, 20, true).took - 1.3) < 0.03, 'what is already followed, looked at afresh, at once');
  ok(Math.abs(flight(omega, k, -1, 1200, true).took - 7.393) < 0.03, '... but from far off it is a flight');
  for (const [far, want] of [[60, 1.83], [300, 2.754], [1200, 3.8], [4000, 3.8]]) ok(Math.abs(flight(frozen, k, -1, far).took - want) < 0.03, `STARFIELDPLUS, frozen: ${far} off in ${want} s still`);
  ok(Math.abs(flight(frozen, k, 1, 20, true).took - 1.3) < 0.03, '... and within a system 1.3');
}

/* ---- 10. A ROLL OR A DRAG ENDS A FLIGHT WHERE IT IS (a click makes one; the wheel's own ways go as they went) */
{
  const k = omega().systems.findIndex((s, i) => i < V.systems && s.planets.length > 1);
  const still = envAt(null);
  /** On the way to a body `far` off, `at` frames in. */
  const going = (make, p, far, at) => {
    const state = make();
    const system = state.systems[k];
    Object.assign(state.camera, { x: system.x + far * 0.6, y: system.y + far * 0.1, z: system.z - far * 0.8, yaw: 0.4, pitch: 0.1 });
    ST.goTo(state, k, V, p);
    run(state, still, at);
    return state;
  };
  const place = (state) => ({ ...state.camera });
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const turn = (a, b) => (Math.acos(Math.min(1, a.fx * b.fx + a.fy * b.fy + a.fz * b.fz)) * 180) / Math.PI;
  const roll = (what) => (state) => engine.action(state, what, V, envAt(4, 4));
  /** Pressed, and the hand moved `by` dots a step for some steps, then let go. */
  const drag = (by, steps = 6) => (state) => {
    engine.press(state, 100, 90, V, still);
    for (let n = 1; n <= steps; n += 1) engine.step(state, V, { ...still, pointer: { x: 100 + by * n, y: 90, down: true } }, 1 / 60);
    engine.step(state, V, { ...still, pointer: { x: 100 + by * steps, y: 90, down: false } }, 1 / 60);
  };
  let seen = 0;
  for (const p of [-1, 1]) {
    for (const [far, at] of [[60, 20], [60, 130], [800, 40], [800, 200]]) {
      for (const [what, hand] of [['rolled in', roll('wheel-in')], ['rolled out', roll('wheel-out')], ['dragged', drag(3)]]) {
        const state = going(omega, p, far, at);
        const on = going(omega, p, far, at);
        const was = place(state);
        hand(state);
        const name = `${what} ${at} frames into ${far} off to ${p < 0 ? 'a sun' : 'a planet'}`;
        // (Rolled out from a planet farther off than the wheel goes from one, it steps out to its sun, as the wheel always did.)
        const up = what === 'rolled out' && p >= 0 && state.visit !== null && state.visit.planet === -1;
        if (up) seen += 1;
        let [jump, spun, last] = [0, 0, place(state)];
        for (let n = 0; n < 120; n += 1) {
          run(state, still, 1);
          [jump, spun] = [Math.max(jump, apart(place(state), last)), Math.max(spun, turn(place(state), last))];
          last = place(state);
        }
        run(on, still, 240);
        ok(state.visit !== null && state.visit.system === k && state.visit.planet === (up ? -1 : p), `${name}: what it was going to stays what is followed`);
        ok(state.visit.arrive >= 1, `${name}: it is over`);
        const left = apart(was, { x: state.systems[k].x, y: state.systems[k].y, z: state.systems[k].z });
        const went = apart(was, place(state));
        // (A roll is a fifth nearer or a quarter farther; the drag turns it round what it looks at.)
        ok(up || went < left * 0.36 + 2, `${name}: it stays where it is (${went.toFixed(0)} on, of ${left.toFixed(0)})`);
        ok(jump < left * 0.02 + 0.3 && spun < 4, `${name}: and never jumps (${jump.toFixed(2)}, ${spun.toFixed(1)} degrees)`);
        if (far === 800) ok(apart(was, place(on)) > left * 0.45, `(left alone it goes on: ${apart(was, place(on)).toFixed(0)})`);
      }
    }
  }
  // (G1 on: every one of these is truly STARS times farther than a planet's wheel goes, so each steps out.)
  ok(SR.RATIOS.STARS > 1 ? seen === 4 : seen > 0 && seen < 4, `rolled out from a planet far off: up to its sun (${seen} of 4)`);
  // A press that does not move is a click, and a move of the pointer nothing.
  for (const [what, hand] of [['a press', drag(0.2)], ['the pointer over it', (state) => engine.step(state, V, envAt(20, 20), 1 / 60)]]) {
    const state = going(omega, -1, 800, 60);
    hand(state);
    ok(state.visit.clicked === true && state.visit.arrive > 0.1, `${what} does not end it`);
  }
  // On OMEGA's road a sun's is the road's to end; a planet's never.
  for (const p of [-1, 1]) {
    const state = going(omega, p, 800, 60);
    let asked = 0;
    state.halt = (_, visit) => {
      asked += 1;
      visit.arrive = 1;
    };
    roll('wheel-in')(state);
    ok(asked === (p < 0 ? 1 : 0), `the road ends a flight to ${p < 0 ? 'a sun' : 'a planet'} ${asked} times`);
  }
  // The wheel's own ways (out from a planet to its sun; in on one out in the open) take what they took, and go on.
  {
    const state = omega();
    ST.goTo(state, k, V, 1);
    arrive(state, still);
    // (Moved, section 24: a world's far zoom is as far as its widened system asks (`planetMost`), not ZOOM_SYSTEM: a flick, which stops there, finds it.)
    for (let n = 0; n < 60; n += 1) engine.action(state, 'wheel-out', V, still);
    state.visit.shown = state.visit.zoom;
    ok(state.visit.planet === 1 && state.visit.zoom >= ST.ZOOM_SYSTEM, `a flick out stops at the planet's far zoom (${state.visit.zoom.toFixed(1)})`);
    run(state, still, 60);
    engine.action(state, 'wheel-out', V, still);
    ok(state.visit.planet === -1 && Math.abs(state.visit.seconds - 1.3) < 1e-9, `rolled out from a planet to its sun, as quick as it was (${state.visit.seconds})`);
    run(state, still, 10);
    const { arrive: was, seconds } = state.visit;
    engine.action(state, 'wheel-out', V, still);
    run(state, still, 1);
    ok(state.visit.arrive > was && state.visit.seconds === seconds, '... and rolled on, it goes on');
  }
  // STARFIELDPLUS, frozen: a flight goes on whatever the hand does.
  for (const [what, hand] of [['rolled', roll('wheel-in')], ['dragged', drag(3)]]) {
    const state = going(frozen, 1, 800, 60);
    const { seconds } = state.visit;
    hand(state);
    ok(state.visit.seconds === seconds && state.visit.arrive > 0.2 && state.visit.clicked === undefined, `STARFIELDPLUS, frozen: ${what}, it flies on`);
  }
}

/* ---- 11. A STEADY ROLL OUT STEPS OUT (planet, sun, out into the galaxy); a flick's burst still stops at the far zoom */
{
  const still = envAt(W / 2, H / 2);
  /** Rolled out `rolls` times, `apart` frames apart, from a planet: what it went through, and the rolls that moved nothing. */
  const out = (make, apart, rolls) => {
    const state = make();
    const k = state.systems.findIndex((s, i) => i < V.systems && s.planets.length > 1);
    ST.goTo(state, k, V, 0);
    arrive(state, still);
    const went = [];
    let stuck = 0;
    for (let n = 0; n < rolls; n += 1) {
      const [was, zoom] = [state.visit, state.visit?.zoom];
      engine.action(state, 'wheel-out', V, still);
      // (Until out: at the galaxy's far end a roll moves nothing, as it should.)
      if (state.visit === was && state.visit?.zoom === zoom && went[went.length - 1] !== 'out') stuck += 1;
      run(state, still, apart);
      const v = state.visit;
      const at = v === null ? 'none' : v.system !== k ? 'elsewhere' : v.planet >= 0 ? 'planet' : v.zoom > ST.ZOOM_SYSTEM ? 'out' : 'sun';
      if (went[went.length - 1] !== at) went.push(at);
    }
    return { state, went: went.join(' > '), stuck };
  };
  // A notch every 0.12 s, as a hand turns a mouse's wheel (CYCLICAL's steady drive): the planet, its sun, out into the galaxy,
  // one notch's beat at each stop and no more.
  const steady = out(omega, 7, 80);
  ok(steady.went === 'planet > sun > out', `OMEGA: rolled out steadily, the planet, then its sun, then out (${steady.went})`);
  ok(steady.stuck === 2, `one roll's beat at each stop, the planet's and the sun's, no longer (${steady.stuck} rolls moved nothing)`);
  // A flick's burst (a roll every frame) and a fast spin (every 0.05 s) stop at the planet's far zoom, as they always did.
  for (const [apart, what] of [[1, 'a flick (a roll every frame)'], [3, 'a fast spin (a roll every 0.05 s)']]) {
    const fast = out(omega, apart, 50);
    ok(fast.went === 'planet' && fast.state.visit.zoom >= ST.ZOOM_SYSTEM * 0.999, `OMEGA: ${what} stops at the planet's far zoom (${fast.went}, zoom ${fast.state.visit.zoom.toFixed(1)})`);
  }
  // With a pause between rolls, as before.
  const paused = out(omega, 30, 80);
  ok(paused.went === 'planet > sun > out', `OMEGA: rolled out with pauses, the same (${paused.went})`);
  // STARFIELDPLUS, frozen, as it was: steady rolls wait at the planet for a pause.
  const kept = out(frozen, 7, 80);
  ok(kept.went === 'planet', `STARFIELDPLUS, frozen: steady rolls stay at the planet (${kept.went})`);
}

/* ---- 12. COLOURS MIX (OMEGA's own default; Luke, 2026-12-11: "also yes make colours mix the default"): the suns and planets as
 * SKY has them, everything else (the galaxy's band and grains, nebulae, far stars, moments, sparks) as RAINBOW */
{
  const care = GR.CARE.on;
  GR.CARE.on = false;
  // (Colours, not distances: at ratio 1, where the bodies are big enough to count; the gear back on after.)
  const gear = SR.RATIOS.STARS;
  SR.gearStars(false);
  const still = envAt(W / 2, H / 2);
  /** The same galaxy, looked at the same way, drawn in `colours` with `more` over V. */
  const drawn = (colours, more) => {
    const values = { ...V, ...more, colours };
    const state = omega();
    run(state, still, 30, values);
    return Uint32Array.from(pixels);
  };
  const same = (a, b, where = () => true) => {
    let [alike, of] = [0, 0];
    for (let i = 0; i < a.length; i += 1) if (where(i)) [alike, of] = [alike + (a[i] === b[i] ? 1 : 0), of + 1];
    return { alike, of };
  };
  // Only the suns and planets (nothing behind them): MIX is SKY's picture, dot for dot, and not RAINBOW's.
  const bare = { stars: 0, galaxy: 0, nebulae: 0, moments: 0, dust: 0 };
  const [bodySky, bodyMix, bodyRainbow] = ['sky', 'mix', 'rainbow'].map((c) => drawn(c, bare));
  // (Nothing drawn: 0, or black.)
  const empty = (p) => p === 0 || p === E.pixel(0, 0, 0);
  const lit = bodySky.filter((p) => !empty(p)).length;
  const asSky = same(bodyMix, bodySky);
  const asRainbow = same(bodyMix, bodyRainbow);
  ok(lit > 200 && asSky.alike === asSky.of, `MIX: the suns and planets as SKY has them (${asSky.of - asSky.alike} dots of ${lit} lit differ)`);
  ok(asRainbow.alike < asRainbow.of - 100, `MIX: and not as RAINBOW has them (${asRainbow.of - asRainbow.alike} dots differ)`);
  // The sky behind (band, grains, nebulae, far stars) where no sun or planet is drawn: RAINBOW's, dot for dot.
  const full = { stars: 400, galaxy: 80, nebulae: 60 };
  const [fullSky, fullMix, fullRainbow] = ['sky', 'mix', 'rainbow'].map((c) => drawn(c, full));
  const behind = (i) => empty(bodySky[i]) && empty(bodyRainbow[i]);
  const skyBehind = same(fullMix, fullRainbow, behind);
  const differ = same(fullSky, fullRainbow, behind);
  ok(differ.of - differ.alike > 500, `(SKY and RAINBOW draw the sky behind differently: ${differ.of - differ.alike} dots)`);
  ok(skyBehind.alike === skyBehind.of, `MIX: the sky behind as RAINBOW has it (${skyBehind.of - skyBehind.alike} of ${skyBehind.of} dots differ)`);
  // OMEGA comes in TRUE (NATURAL, 2026-12-22; it was MIX; CYCLICAL's knobs over STARFIELDPLUS's); STARFIELDPLUS, frozen, as it came (RAINBOW; SKY before POP).
  ok(CD.CYCLICAL_DEF.defaults.colours === 'true', `OMEGA comes in TRUE (${CD.CYCLICAL_DEF.defaults.colours})`);
  ok(D.STARFIELD_PLUS_DEF.defaults.colours === 'rainbow' && D.STARFIELD_PLUS_OLD_DEFAULTS.colours === 'sky', 'STARFIELDPLUS comes as it came');
  // MIX is OMEGA's alone: frozen STARFIELDPLUS's menu (and so its PARTY) never offers it, and a MIX handed to it is not kept.
  const menu = (def) => def.knobs.find((knob) => knob.key === 'colours').options.map((option) => option.value).join(' ');
  ok(menu(CD.CYCLICAL_DEF) === 'true sky white dyes warm rainbow mix' && menu(D.STARFIELD_PLUS_DEF) === 'sky white dyes warm rainbow', `TRUE and MIX in OMEGA's COLOURS only (${menu(CD.CYCLICAL_DEF)} | ${menu(D.STARFIELD_PLUS_DEF)})`);
  ok(K.parseValues(D.STARFIELD_PLUS_DEF, { colours: 'mix' }).colours === 'rainbow', 'STARFIELDPLUS given MIX keeps its own');
  ok(K.parseValues(CD.CYCLICAL_DEF, { colours: 'mix' }).colours === 'mix' && K.parseValues(CD.CYCLICAL_DEF, { colours: 'sky' }).colours === 'sky', 'MIX is kept when chosen, and a COLOURS chosen before stays');
  GR.CARE.on = care;
  SR.RATIOS.STARS = gear;
}

if (bad.length > 0) {
  console.error(`${bad.length} of ${count} failed:\n${bad.join('\n')}`);
  process.exit(1);
}
console.log(`getting about in OMEGA: ${count} held`);
