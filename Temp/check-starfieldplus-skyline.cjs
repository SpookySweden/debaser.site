/*
 * R1201-40 push 3: SKYLINE and ATMOSPHERES (SPEC-backgrounds.md; Luke, 2026-12-01: "make it so planets have atmospheres and you
 * can zoom up real close", and 2026-12-02: "Skyline (Recommended)", "Thin, thicker on giants (Recommended)"). Called from
 * Temp/check-starfieldplus.cjs (5k) with its helpers. Alone (`node Temp/check-starfieldplus-skyline.cjs`, the mutation proofs) it
 * makes the same helpers from the same compiled copy. Run by run-checks it compiles that copy itself first, as the stages do:
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/starfieldplus/powers.ts app/lib/backdrops/starfieldplus/galaxy.ts app/lib/backdrops/starfieldplus/moments.ts app/lib/backdrops/starfieldplus/closeup.ts app/lib/backdrops/starfieldplus/atlas.ts app/lib/backdrops/starfieldplus/music.ts app/lib/backdrops/starfieldplus/photo.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const path = require('node:path');

// SKYLINE is held as it was made, with INTO THE AIR (STARFIELD DESCENT push 4, which takes the wheel on down past it) and
// CLIMATE AND WEATHER (push 5, clouds over a planet close up) and THE GROUND (push 7a: the night side's texture) off: those pushes are held by Temp/check-starfieldplus-descent.cjs.
module.exports = (helpers) => {
  const A = require(path.join(helpers.OUT, 'starfieldplus/air.js'));
  const CL = require(path.join(helpers.OUT, 'starfieldplus/climate.js'));
  const GR = require(path.join(helpers.OUT, 'starfieldplus/ground.js'));
  A.AIR.on = false;
  CL.WEATHER.on = false;
  GR.GROUND.on = false;
  try {
    held(helpers);
  } finally {
    A.AIR.on = true;
    CL.WEATHER.on = true;
    GR.GROUND.on = true;
  }
};
const held = ({ assert, ST, U, engine, palette, envOf, fresh, vals, OUT }) => {
  const C = require(path.join(OUT, 'starfieldplus/closeup.js'));
  const E = require(path.join(OUT, 'engine.js'));
  const [CW, CH] = [640, 360];
  const env = envOf(CW, CH);
  const values = vals({ moments: 0, afterglow: 0 });
  const size = 0.5 + 0.5 * values.size;
  const draw = (s, e = env) => {
    const px = new Uint32Array(e.w * e.h);
    ST.renderStars(s, values, px, palette);
    return px;
  };
  // Follows the first planet `pick` likes, found by NEAREST then NEXT, and lets the flight arrive.
  const follow = (pick, e = env) => {
    const s = fresh(values, 30, e);
    for (let n = 0; n < 250; n += 1) {
      engine.action(s, n === 0 ? 'nearest' : 'next', values, e);
      const p = s.systems[s.visit.system].planets.findIndex((pl, i) => pick(pl) && i < Math.round(values.planets));
      if (p < 0) continue;
      for (let m = 0; m < 300; m += 1) engine.step(s, values, e);
      for (let m = 0; m <= p; m += 1) engine.action(s, 'follow', values, e);
      for (let m = 0; m < 200; m += 1) engine.step(s, values, e);
      if (s.visit.planet === p) return { s, p, planet: s.systems[s.visit.system].planets[p] };
    }
    return null;
  };
  // How far the camera is from the middle of the planet followed, in its radii.
  const at = { x: 0, y: 0, z: 0 };
  const away = (s, planet) => {
    const k = s.visit.system;
    const sys = s.systems[k];
    U.placeOnOrbit(planet, s.t, at);
    const x = sys.x + s.sb.off[k * 3] + s.visit.ox + at.x;
    const y = sys.y + s.sb.off[k * 3 + 1] + s.visit.oy + at.y;
    const z = sys.z + s.sb.off[k * 3 + 2] + s.visit.oz + at.z;
    return Math.hypot(x - s.camera.x, y - s.camera.y, z - s.camera.z) / (planet.radius * size);
  };
  // At SKYLINE, how high its sun stands over the true ground on the skyline above the middle of the screen (worked out here from
  // where things are: the horizon seen from D radii lies acos(1/D) from the ground under the camera, toward the screen's top), and
  // how much air is drawn in the three rows over the middle of its edge, where the rim lands.
  const skyline = (s, p, planet, px) => {
    const D = away(s, planet);
    const k = s.visit.system;
    const sys = s.systems[k];
    const q = [sys.x + s.sb.off[k * 3] + s.visit.ox + at.x, sys.y + s.sb.off[k * 3 + 1] + s.visit.oy + at.y, sys.z + s.sb.off[k * 3 + 2] + s.visit.oz + at.z];
    const c = s.camera;
    const fl = Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z);
    const [fx, fy, fz] = [(q[0] - c.x) / fl, (q[1] - c.y) / fl, (q[2] - c.z) / fl];
    const uf = c.ux * fx + c.uy * fy + c.uz * fz;
    const tl = Math.hypot(at.x, at.y, at.z);
    const [ux, uy, uz] = [c.ux - fx * uf, c.uy - fy * uf, c.uz - fz * uf];
    const ul = Math.hypot(ux, uy, uz);
    const up = -(at.x * ux + at.y * uy + at.z * uz) / (tl * ul);
    const below = (at.x * fx + at.y * fy + at.z * fz) / tl;
    const horizon = Math.acos(1 / D);
    const sun = Math.sin(horizon) * up + Math.cos(horizon) * below;
    const edge = Math.floor(s.pickY[p] - s.pickR[p]);
    let air = 0;
    for (let y = Math.max(0, edge - 3); y < edge; y += 1) for (let x = Math.floor(CW / 3); x < Math.floor((2 * CW) / 3); x += 1) if (px[y * CW + x] !== 0) air += 1;
    // The ground at the foot of the screen, toward the ground under the camera: the share of the bottom row lit (its night side is
    // a fifth of its colour, under 60 in every channel with these test inks; the lit side over half, well above).
    let lit = 0;
    for (let x = 0; x < CW; x += 1) {
      const c = px[(CH - 2) * CW + x];
      if (Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) > 70) lit += 1;
    }
    return { up: sun, air, below, ground: lit / CW };
  };
  const allIn = (s, e = env) => {
    for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', values, e);
    for (let n = 0; n < 120; n += 1) engine.step(s, values, e);
  };

  // A big planet rolled in as far as it goes: past the old nearest zoom, SKYLINE radii from its middle, its edge across the
  // top third and the planet past the screen's edges below.
  const big = follow((pl) => pl.radius > 0.55);
  assert.ok(big !== null, 'found a big planet to follow');
  {
    const { s, p, planet } = big;
    allIn(s);
    const px = draw(s);
    const D = away(s, planet);
    assert.ok(s.visit.zoom < 0.2, `the wheel goes nearer than the old nearest zoom (0.2): ${s.visit.zoom.toFixed(3)}`);
    assert.ok(D > ST.SKYLINE - 0.005 && D < ST.SKYLINE + 0.02, `it stops ${ST.SKYLINE} radii from the planet's middle (${D.toFixed(3)})`);
    const r = s.pickR[p];
    assert.ok(r > 1.1 * CW, `the planet reaches past the screen's edges (drawn ${r.toFixed(0)} cells across its radius, the screen ${CW})`);
    const edge = s.pickY[p] - r;
    const third = CH / 2 - CH / 2 / 3;
    assert.ok(Math.abs(edge - third) < 4, `its edge lies a third of the way down (row ${edge.toFixed(1)}, the third at ${third})`);
    const row = (y) => Array.from(px.subarray(y * CW, (y + 1) * CW)).filter((c) => c !== 0).length;
    assert.equal(row(CH - 20), CW, 'below the edge it fills the screen');
    assert.ok(row(10) < CW * 0.4, `above it is space (${row(10)} of ${CW} cells lit on the top row)`);
    // Zoomed back out it is the planet as before: the camera goes back where it was.
    for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-out', values, env);
    for (let n = 0; n < 60; n += 1) engine.action(s, 'zoom-in', values, env);
    assert.ok(s.visit.planet === p, 'still following it after zooming back and forth');
  }

  // The air along the skyline glows when its sun is up over it and is dark when it is down: lit as the cap of the ball truly
  // seen, straight on, not as half of it nor in the camera's frame tipped up for SKYLINE. Ten big planets, each where it is clear.
  {
    const seen = new Set();
    const looks = [];
    for (let n = 0; n < 10; n += 1) {
      const f = follow((pl) => pl.radius > 0.55 && !seen.has(pl));
      if (f === null) break;
      seen.add(f.planet);
      allIn(f.s);
      looks.push(skyline(f.s, f.p, f.planet, draw(f.s)));
    }
    const up = looks.filter((l) => l.up > 0.15);
    const down = looks.filter((l) => l.up < -0.3);
    const list = looks.map((l) => `${l.up.toFixed(2)}:${l.air}:${l.below.toFixed(2)}:${l.ground.toFixed(2)}`).join(' ');
    assert.ok(up.length > 0 && down.length > 0, `among ${looks.length} big planets one with its sun up and one with it down (${list})`);
    assert.ok(up.every((l) => l.air > CW / 6), `its sun up, its air glows along the skyline (skyline:rim:under:ground ${list})`);
    assert.ok(down.every((l) => l.air < CW / 12), `its sun down, the skyline is dark (skyline:rim:under:ground ${list})`);
    // And the ground: lit where it is day under the camera, dark where it is night there and over the skyline too.
    const day = looks.filter((l) => l.below > 0.3);
    const dark = looks.filter((l) => l.below < -0.15 && l.up < 0);
    assert.ok(day.length > 0 && dark.length > 0, `among them one with day under the camera and one with night (${list})`);
    assert.ok(day.every((l) => l.ground > 0.9), `day under the camera, the ground at the foot of the screen is lit (skyline:rim:under:ground ${list})`);
    assert.ok(dark.every((l) => l.ground < 0.1), `night under the camera, the ground is dark (skyline:rim:under:ground ${list})`);
    console.log(`skyline: skyline:rim:under:ground ${list}`);
  }

  // A sun's nearest zoom is still 0.2.
  {
    const s = fresh(values, 30, env);
    engine.action(s, 'nearest', values, env);
    for (let n = 0; n < 300; n += 1) engine.step(s, values, env);
    for (let n = 0; n < 60; n += 1) engine.action(s, 'zoom-in', values, env);
    assert.ok(Math.abs(s.visit.zoom - 0.2) < 1e-9 && s.visit.planet < 0, `a sun stops at 0.2 as before (${s.visit.zoom})`);
  }

  // A window closing (more bare desk, so the camera would come in) never takes the camera inside the planet.
  {
    const boxed = { ...env, solids: [{ x0: 0, y0: 0, x1: CW * 0.55, y1: CH }] };
    const f = follow((pl) => pl.radius > 0.55, boxed);
    assert.ok(f !== null, 'found a big planet with a window open');
    allIn(f.s, boxed);
    for (let n = 0; n < 400; n += 1) engine.step(f.s, values, env);
    const D = away(f.s, f.planet);
    assert.ok(D >= ST.SKYLINE - 1e-6, `with the window gone the camera stays outside the planet (${D.toFixed(3)} radii)`);
  }

  // A small planet close up is still drawn (before, the smallest vanished at the nearest zoom, nearer than the near plane).
  {
    const f = follow((pl) => pl.radius < 0.2);
    assert.ok(f !== null, 'found a small planet to follow');
    allIn(f.s);
    const px = draw(f.s);
    const lit = px.reduce((n, c) => n + (c !== 0 ? 1 : 0), 0);
    assert.ok(Number.isFinite(f.s.pickR[f.p]) && f.s.pickR[f.p] > CW, `a small planet SKYLINE close is drawn (${f.s.pickR[f.p].toFixed(0)} cells)`);
    assert.ok(lit > CW * CH * 0.5, `and fills the lower screen (${lit} of ${CW * CH} cells)`);
  }

  // ATMOSPHERES: how thick, by size.
  {
    const tones = Array.from({ length: 100 }, (_, n) => n / 100);
    const giant = C.airOf(0.8, 0.3);
    const middling = C.airOf(0.42, 0.3);
    assert.ok(giant > middling && middling > 0, `a giant's air is thicker than a middling planet's (${giant.toFixed(3)}, ${middling.toFixed(3)})`);
    assert.ok(C.airOf(0.89, 0.3) > C.airOf(0.55, 0.3), 'the bigger the giant, the thicker');
    const small = tones.map((t) => C.airOf(0.2, t));
    const none = small.filter((a) => a === 0).length;
    assert.ok(none > 30 && none < 60, `about half the small rocky ones have no air (${none} of 100)`);
    assert.ok(Math.max(...small) < middling, 'the rest a hairline, thinner than a middling one');
  }

  // ATMOSPHERES as drawn: lit from the right.
  {
    const black = E.pixel(0, 0, 0);
    const disc = (r, air) => {
      const px = new Uint32Array(400 * 400);
      C.bandedDisc(px, 400, 400, 200, 200, r, 0.6, 0, -0.8, palette.mint, E.pixel(10, 20, 10), 5, 0.3, 0, 3, palette.white, air);
      return px;
    };
    const outside = (px, r, side) => {
      let n = 0;
      for (let y = 0; y < 400; y += 1)
        for (let x = 0; x < 400; x += 1) {
          const [nx, ny] = [(x + 0.5 - 200) / r, (y + 0.5 - 200) / r];
          if (Math.hypot(nx, ny) > 1 && px[y * 400 + x] !== 0 && (side === 0 || Math.sign(nx) === side) && (side === 0 || Math.abs(nx) > 0.5)) n += 1;
        }
      return n;
    };
    const plain = disc(150, 0);
    const g = disc(150, C.airOf(0.8, 0.3));
    const m = disc(150, C.airOf(0.42, 0.3));
    assert.equal(outside(plain, 150, 0), 0, 'no air: nothing outside the edge');
    assert.ok(outside(g, 150, 0) > outside(m, 150, 0) && outside(m, 150, 0) > 0, `a rim against space, a giant's thicker (${outside(g, 150, 0)} against ${outside(m, 150, 0)} cells)`);
    assert.ok(outside(g, 150, 1) > 200 && outside(g, 150, -1) === 0, `on the sunny side only (${outside(g, 150, 1)} cells right, ${outside(g, 150, -1)} left)`);
    const rim = new Set();
    for (let y = 0; y < 400; y += 1) for (let x = 0; x < 400; x += 1) if (Math.hypot(x + 0.5 - 200, y + 0.5 - 200) > 150 && g[y * 400 + x] !== 0) rim.add(g[y * 400 + x]);
    assert.equal(rim.size, 3, `the rim in three stepped shades (${rim.size})`);
    const haze = E.mix(palette.mint, palette.white, 0.5);
    assert.ok(g[200 * 400 + 200 + 148] === haze && plain[200 * 400 + 200 + 148] !== haze, 'inside the sunny edge a lit haze');
    const dusk = E.mix(E.pixel(10, 20, 10), haze, 0.25);
    assert.ok(g.filter((c) => c === dusk).length > 100 && plain.filter((c) => c === dusk).length === 0, 'a twilight band where day turns to night');
    assert.ok(g.every((c, i) => c === 0 || c !== black || plain[i] === black), 'nothing black is added');
    // Too thin to see on the screen: the planet just past CLOSE looks as it did.
    assert.deepEqual(Array.from(disc(12, C.airOf(0.6, 0.3))), Array.from(disc(12, 0)), 'air thinner than a cell is not drawn (a planet just past CLOSE as before)');
    // Stars behind the rim show through: it only lands on empty cells.
    const starry = new Uint32Array(400 * 400).fill(palette.white);
    C.bandedDisc(starry, 400, 400, 200, 200, 150, 0.6, 0, -0.8, palette.mint, E.pixel(10, 20, 10), 5, 0.3, 0, 3, palette.white, C.airOf(0.8, 0.3));
    assert.equal(outside(starry, 150, 0), 400 * 400 - starry.filter((c, i) => Math.hypot((i % 400) + 0.5 - 200, Math.floor(i / 400) + 0.5 - 200) <= 150).length, 'the rim never covers what is behind it');
  }
};
if (require.main === module) {
  const assert = require('node:assert/strict');
  const OUT = path.join(__dirname, 'starfieldplus-out', 'backdrops');
  if (!require('node:fs').existsSync(path.join(OUT, 'starfieldplus/sim.js')))
    throw new Error('Temp/starfieldplus-out is not compiled: run the npx tsc line in this header first');
  const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
  const U = require(path.join(OUT, 'starfieldplus/universe.js'));
  const K = require(path.join(OUT, 'knobs.js'));
  const E = require(path.join(OUT, 'engine.js'));
  const { STARFIELD_PLUS_DEF, STARFIELD_PLUS_OLD_DEFAULTS } = require(path.join(OUT, 'starfieldplus/def.js'));
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const envOf = (w = 320, h = 180) => ({ w, h, pointer: null, solids: [], random: Math.random });
  const vals = (changes = {}) => K.parseValues(STARFIELD_PLUS_DEF, { ...STARFIELD_PLUS_OLD_DEFAULTS, twinkle: 0, ...changes });
  const engine = ST.starfieldplusEngine;
  const fresh = (values = vals(), steps = 1, env = envOf()) => {
    const state = engine.init(env, values);
    for (let n = 0; n < steps; n += 1) engine.step(state, values, env);
    return state;
  };
  module.exports({ assert, ST, U, engine, palette, envOf, fresh, vals, OUT });
  console.log('skyline: ok');
}
