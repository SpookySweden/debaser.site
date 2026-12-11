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
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const C = require(path.join(OUT, 'starfieldplus/closeup.js'));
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
  let near = 0;
  for (let k = 0; k < V.systems && (seen < 3 || suns < 3 || near < 1); k += 1) {
    if (state.systems[k].planets.length < 3) continue;
    ST.goTo(state, k, V, 0);
    run(state, envAt(null), 240);
    const kept0 = state.visit.first;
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
        run(state, envAt(null), 150);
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
        const o = U.placeOnOrbit(system.planets[p], ST.simTime(state), { x: 0, y: 0, z: 0 });
        const sun = sunAt(state, k);
        const away = Math.hypot(c.x - sun[0] - o.x, c.y - sun[1] - o.y, c.z - sun[2] - o.z);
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

  // It keeps to the day side, gently; turned by hand it is let be; wheeled well in, too.
  // Planets that go round fast: the view cannot keep up, and does not try to.
  const state = omega();
  const fast = state.systems.map((system, i) => i).filter((i) => i < V.systems && state.systems[i].planets.length > 1 && state.systems[i].planets[0].n > 0.6).slice(0, 8);
  ok(fast.length === 8, 'fast planets to stay at');
  let most = 0;
  for (const k of fast) {
    ST.goTo(state, k, V, 0);
    run(state, envAt(null), 300);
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
      step(there, 200);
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
      for (let n = 0; n < 6; n += 1) {
        step(there, 200);
        // How far round from the lit side the camera sees it: the way it looks against the way the light goes.
        const o = U.placeOnOrbit(system.planets[p], ST.simTime(there), { x: 0, y: 0, z: 0 });
        const c = there.camera;
        const at = sunAt(there, i);
        const look = [at[0] + o.x - c.x, at[1] + o.y - c.y, at[2] + o.z - c.z];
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
  run(slow, envAt(null), 200);
  ST.goTo(slow, far, V, 3);
  run(slow, envAt(null), 200);
  for (let n = 0; n < 12; n += 1) engine.action(slow, 'zoom-in', V, envAt(null));
  run(slow, envAt(null), 120);
  ok(slow.visit.aside === undefined, 'wheeled well in, it is let be');
}

/* ---- 3. TO THE HEART */
{
  const seed = omega();
  for (const [r, share] of [[6, 0.16], [10, 0.18], [30, 0.25]]) {
    const state = ST.newStars(W, H, { atlas: null, systems: seed.systems, holes: [{ x: 0, y: 0, z: 0, r, mass: 50, giant: true }], span: 1 });
    const disc = () => {
      const c = state.camera;
      const hole = state.holes.find((one) => one.giant === true);
      return (hole.r * c.focal) / Math.hypot(c.x - hole.x, c.y - hole.y, c.z - hole.z) / (W / 2);
    };
    run(state, envAt(null), 30);
    ST.goToHeart(state, 3, V);
    ok(state.visit !== null && state.visit.heart === state.holes.find((one) => one.giant === true), `r ${r}: TO THE HEART goes to the heart`);
    const start = disc();
    run(state, envAt(null), 18);
    ok(disc() > start * 1.1, `r ${r}: it is off within 0.3 s (${(disc() / start).toFixed(2)} times as big by then)`);
    let was = disc();
    let back = 0;
    let jump = 0;
    const steps = [];
    for (let n = 0; n < 220; n += 1) {
      run(state, envAt(null), 1);
      const now = disc();
      if (now < was * 0.999) back += 1;
      if (state.visit.arrive < 1) steps.push(now / was);
      jump = Math.max(jump, now / was);
      was = now;
    }
    ok(back === 0, `r ${r}: it only ever comes nearer (${back} steps back)`);
    ok(jump < 1.12, `r ${r}: no rush: never more than an eighth bigger in one frame (${jump.toFixed(3)})`);
    ok(Math.abs(disc() - share) < 0.004, `r ${r}: its black disc is ${share} of the width (${disc().toFixed(3)})`);
    ok(angleTo(state, [0, 0, 0]) < 3, `r ${r}: in the middle of the screen`);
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
    ok(Math.abs((disc() * W) / 2 - H * 0.44) < 1.5, `r ${r}: rolled all the way in, the disc fills the screen's height (${((disc() * W) / H).toFixed(2)} of it)`);
    let black = 0;
    engine.render(state, { ...V, dust: 0 }, pixels, palette, envAt(null));
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) < H * 0.4 && pixels[y * W + x] === E.pixel(0, 0, 0)) black += 1;
    ok(black > Math.PI * (H * 0.4) ** 2 * 0.6, `r ${r}: and it is drawn that big (${(black / (Math.PI * (H * 0.4) ** 2)).toFixed(2)} of it black)`);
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

/* ---- 4. A SUN CLOSE UP BURNS */
{
  const black = E.pixel(0, 0, 0);
  const [w, h] = [400, 400];
  const at = [200, 200];
  const sun = (fn, colour, core, warm, r, clock) => {
    const px = new Uint32Array(w * h).fill(black);
    fn(px, w, h, at[0], at[1], r, 0.55, colour, core, warm, clock, 16);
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
  for (const [name, colour, core, warm] of [
    ['white', white, white, E.pixel(255, 150, 110)],
    ['yellow', E.pixel(255, 240, 0), E.pixel(255, 246, 150), E.pixel(255, 150, 60)],
    ['blue', E.pixel(120, 160, 255), E.pixel(200, 215, 255), E.pixel(255, 150, 110)],
    ['one colour', E.pixel(225, 255, 0), E.pixel(225, 255, 0), E.pixel(225, 255, 0)],
    ['all white', white, white, white],
  ]) {
    const r = 90;
    const px = sun(C.sunBurn, colour, core, warm, r, 7);
    const disc = tonesIn(px, 0, r - 0.5);
    ok(disc.size >= 4 && disc.size <= 6, `${name}: the disc is in four to six flat tones (${disc.size})`);
    ok(!disc.has(black), `${name}: no hole in it`);
    const total = [...disc.values()].reduce((a, b) => a + b, 0);
    ok(Math.max(...disc.values()) < total * 0.7, `${name}: no one tone is most of it: mottled (${(Math.max(...disc.values()) / total).toFixed(2)})`);
    const band = [...tonesIn(px, r * 0.46, r * 0.54).values()];
    ok(Math.max(...band) < band.reduce((a, b) => a + b, 0) * 0.85, `${name}: mottled, not only ringed (${(Math.max(...band) / band.reduce((a, b) => a + b, 0)).toFixed(2)} of the way round in one tone)`);
    const mean = (seen) => [...seen].reduce((sum, [p, n]) => sum + shine(p) * n, 0) / [...seen.values()].reduce((a, b) => a + b, 0);
    ok(mean(tonesIn(px, 0, r * 0.3)) > mean(tonesIn(px, r * 0.85, r - 0.5)) * 1.04, `${name}: hotter in the middle than at the edge`);
    // Stepped, not grained (Luke's pick): hardly a dot of the disc has no neighbour of its own tone.
    let alone = 0;
    for (let y = 120; y < 280; y += 1) for (let x = 120; x < 280; x += 1) {
      if (Math.hypot(x - 200, y - 200) > r - 3) continue;
      const i = y * w + x;
      if (px[i - 1] !== px[i] && px[i + 1] !== px[i] && px[i - w] !== px[i] && px[i + w] !== px[i]) alone += 1;
    }
    ok(alone < total * 0.004, `${name}: flat clumps, no grain (${alone} dots alone)`);
    // No hard ring: going out over the edge, the disc's last tone is not darker than both what is inside it and outside it.
    const rim = mean(tonesIn(px, r - 1.5, r - 0.2));
    const outside = mean(tonesIn(px, r + 0.8, r + 2.5));
    ok(rim >= Math.min(outside, mean(tonesIn(px, r * 0.85, r - 4))) * 0.93, `${name}: no dark ring at its edge (${rim.toFixed(0)} against ${outside.toFixed(0)})`);
    // The corona: thins outward, is ragged (how far it is solid differs from one direction to the next, and never the same over a wide wedge).
    const lit = (from, to) => {
      const seen = tonesIn(px, from, to);
      const all = [...seen.values()].reduce((a, b) => a + b, 0);
      return 1 - (seen.get(black) ?? 0) / all;
    };
    const rings = [lit(r + 1, r + 8), lit(r + 12, r + 25), lit(r + 40, r + 55), lit(r + 75, r + 90)];
    ok(rings[0] > 0.97 && rings[0] > rings[1] && rings[1] > rings[2] && rings[2] > rings[3] && rings[3] < 0.2, `${name}: the corona thins outward (${rings.map((v) => v.toFixed(2)).join(' ')})`);
    let last = 0;
    for (let i = 0; i < px.length; i += 1) if (px[i] !== black) last = Math.max(last, Math.hypot((i % w) + 0.5 - at[0], Math.floor(i / w) + 0.5 - at[1]));
    ok(lit(last - 8, last) < 0.1, `${name}: and fades into the dark, no edge (${lit(last - 8, last).toFixed(2)})`);
    const reachAt = (a) => {
      for (let d = r + 1; d < 190; d += 1) if (px[Math.floor(at[1] + Math.sin(a) * d) * w + Math.floor(at[0] + Math.cos(a) * d)] === black) return d - r;
      return 99;
    };
    const reaches = Array.from({ length: 360 }, (_, n) => reachAt((n / 180) * Math.PI));
    ok(Math.max(...reaches) > Math.min(...reaches) + 10, `${name}: ragged: some flames reach further (${Math.min(...reaches)} to ${Math.max(...reaches)})`);
    let same = 0;
    let run0 = 0;
    for (let n = 1; n < 360; n += 1) {
      run0 = Math.abs(reaches[n] - reaches[n - 1]) <= 0 ? run0 + 1 : 0;
      same = Math.max(same, run0);
    }
    ok(same < 25, `${name}: no straight-edged wedges (${same} degrees the same)`);
    // It moves: the clumps and the flames, a little each tenth of a second, the way they were a moment ago.
    const soon = sun(C.sunBurn, colour, core, warm, r, 7.1);
    let changed = 0;
    for (let i = 0; i < px.length; i += 1) if (px[i] !== soon[i]) changed += 1;
    ok(changed > total * 0.01 && changed < total * 0.6, `${name}: it boils, gently (${(changed / total).toFixed(2)} of it in a tenth of a second)`);
  }
  // Half off the screen, over the edge, and tiny: nothing outside the picture is touched and nothing thrown.
  for (const [x, y, r] of [[-50, 10, 90], [420, 390, 60], [200, 200, 700], [-400, -400, 200], [10, 10, 1]]) C.sunBurn(new Uint32Array(w * h), w, h, x, y, r, 0.55, white, white, white, 3, 2);
  const bare = new Uint32Array(w * h).fill(black);
  C.sunBurn(bare, w, h, 200, 200, 50, 0, white, white, E.pixel(255, 150, 110), 3, 2);
  ok([...tonesIn2(bare, w, h)].every(([d]) => d < 50.8), 'GLOW at nothing: no corona');

  // And in the sky: OMEGA draws it, STARFIELDPLUS draws the old one, dot for dot.
  const calls = { burn: 0, close: 0 };
  const [oldBurn, oldClose] = [C.sunBurn, C.sunClose];
  Object.defineProperty(C, 'sunBurn', { value: (...a) => { calls.burn += 1; return oldBurn(...a); }, configurable: true, writable: true });
  Object.defineProperty(C, 'sunClose', { value: (...a) => { calls.close += 1; return oldClose(...a); }, configurable: true, writable: true });
  for (const make of [omega, frozen]) {
    const state = make();
    ST.goTo(state, 2, { ...V, glow: 60 }, -1);
    run(state, envAt(null), 240);
    for (let n = 0; n < 20; n += 1) engine.action(state, 'zoom-in', V, envAt(null));
    run(state, envAt(null), 120);
    if (make === omega) ok(calls.burn > 0 && calls.close === 0, `OMEGA's close suns burn (${calls.burn})`);
    else ok(calls.close > 0, 'STARFIELDPLUS, frozen, keeps its own');
    if (make === omega) calls.close = calls.burn = 0;
  }
  ok(calls.burn === 0, '... and never draws a burning one');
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

if (bad.length > 0) {
  console.error(`${bad.length} of ${count} failed:\n${bad.join('\n')}`);
  process.exit(1);
}
console.log(`getting about in OMEGA: ${count} held`);
