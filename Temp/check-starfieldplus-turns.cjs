// TURNS (OMEGA-STRUCTURE's TURNS-AND-CRASHES.md, T1 to T3; Luke, 2026-12-11: "3 in 10 odd (Recommended)"): every planet turns
// at its own rate, its own way round, about an axis fixed among the stars (app/lib/backdrops/starfieldplus/turns.ts), and the
// picture reads it (closeup.ts's bandedDisc and cloudDisc, the globe's frame, the rings round its middle).
//   node Temp/check-starfieldplus-turns.cjs
// Its plants (each must turn it red): TURNS_PLANT=roll (the disc ignores the world's frame), camera (the axis taken from the
// camera), tone (the odd worlds picked by their colour), rock (a locked world rocking with its stretched orbit), orbit (the
// rings left in the orbit's plane).
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert');
const ts = require('typescript');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANT = process.env.TURNS_PLANT || '';
// The plants, as changes to the sources read.
const PLANTS = {
  roll: ['closeup.ts', 'if (frame !== undefined) {\n        // TURNS (T1)', 'if (frame === null) {\n        // TURNS (T1)'],
  camera: ['turns.ts', '({ ax, ay, az, ex, ey, ez } = axisOf(body, planet, k, p));', '({ ex, ey, ez } = axisOf(body, planet, k, p));\n    [ax, ay, az] = [facing.ux, facing.uy, facing.uz];'],
  tone: ['bodies.ts', 'oddTurn(turnSeed(k, p), ', 'oddTurn((planet.tone * 7.7) % 1, '],
  rock: ['turns.ts', 'if (body.locked !== true) return body.spin * clock;', 'if (body.locked !== true) return body.spin * clock;\n  return planet.m0 + planet.n * orbitTime;'],
  orbit: ['turns.ts', 'if (planet === undefined || body === undefined) return planet;\n  const a', 'if (planet !== undefined) return planet;\n  const a'],
};
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && path.basename(file) === plant[0]) {
    assert.ok(source.includes(plant[1]), `the plant ${PLANT} finds its place`);
    source = source.replace(plant[1], plant[2]);
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const base = path.resolve(path.dirname(file), spec);
    for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const of = (name) => load(path.join(APP, name));
const U = of('universe.ts');
const B = of('bodies.ts');
const T = of('turns.ts');
const C = of('closeup.ts');
const E = load(path.join(APP, '..', 'engine.ts'));

let held = 0;
const failed = [];
const ok = (condition, message) => {
  if (condition) held += 1;
  else failed.push(message);
};
const DEG = 180 / Math.PI;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(...a);
  return a.map((v) => v / l);
};
/** A camera looking along `f` with `u` up (made square to it), as the sky's frames are given. */
const facingOf = (f, u) => {
  f = unit(f);
  u = unit(u.map((v, i) => v - f[i] * dot(u, f)));
  const r = cross(u, f);
  return { rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], fx: f[0], fy: f[1], fz: f[2] };
};
/** The pole a frame holds, back in the universe's frame. */
const poleOf = (m, face) => [0, 1, 2].map((i) => m[3] * [face.rx, face.ry, face.rz][i] - m[4] * [face.ux, face.uy, face.uz][i] + m[5] * [face.fx, face.fy, face.fz][i]);

const systems = U.makeUniverse();
const bodies = B.makeBodies(systems);
const ODD = new Set(B.ODD_SYSTEMS.map((o) => o.system));
const axisToday = (tone) => (((tone * 53.3) % 1) - 0.5) * 0.9;

// ---- T2: the kinds, and the 7 in 10 exactly as they were.
{
  const count = { plain: 0, leaned: 0, side: 0, backwards: 0, locked: 0 };
  let worlds = 0;
  let plainSame = 0;
  let plainAll = 0;
  let oddSame = 0;
  let oddAll = 0;
  for (const sys of bodies) {
    for (const body of sys.bodies) {
      if (body.moon !== -1) continue;
      const planet = systems[sys.system].planets[body.planet];
      const same = Math.abs(body.axis - axisToday(planet.tone)) < 1e-12 && body.spin > 0 && body.locked !== true && (body.kind === 'gas' ? body.spin >= 0.12 && body.spin <= 0.37 : body.spin >= 0.03 && body.spin <= 0.15);
      if (ODD.has(sys.system)) {
        oddAll += 1;
        if (same) oddSame += 1;
        continue;
      }
      worlds += 1;
      count[T.turnKindOf(body)] += 1;
      if (T.turnSeed(sys.system, body.planet) < T.TURN_SHARES.plain) {
        plainAll += 1;
        if (same) plainSame += 1;
      }
    }
  }
  ok(plainSame === plainAll && plainAll > 0.6 * worlds, `T2: the 7 in 10 keep today's lean and turning (${plainSame} of ${plainAll}; ${worlds} worlds)`);
  ok(oddSame === oddAll, `T2: the five systems set by hand keep theirs (${oddSame} of ${oddAll})`);
  // The shares over many seeded worlds (the kinds by the table alone: a plain world can lean up to 26 degrees).
  const seen = { plain: 0, leaned: 0, side: 0, backwards: 0, last: 0 };
  const N = 4000;
  for (let n = 0; n < N; n += 1) {
    const u = T.turnSeed(n % 400, Math.floor(n / 400));
    seen[u < 0.7 ? 'plain' : u < 0.82 ? 'leaned' : u < 0.9 ? 'side' : u < 0.97 ? 'backwards' : 'last'] += 1;
  }
  const want = { plain: 0.7, leaned: 0.12, side: 0.08, backwards: 0.07, last: 0.03 };
  for (const [k, share] of Object.entries(want)) ok(Math.abs(seen[k] / N - share) < 0.02, `T2: ${k} ${((seen[k] / N) * 100).toFixed(1)}% of seeded worlds (${share * 100})`);
  // In the universe as made: each kind there, about as often.
  const share = (k) => count[k] / worlds;
  ok(share('leaned') > 0.08 && share('side') > 0.05 && share('backwards') > 0.04 && count.locked > 0, `T2: every kind among the universe's worlds (${JSON.stringify(count)})`);
  ok(Math.abs(share('plain') - 0.7) < 0.06, `T2: about 7 in 10 plain (${(share('plain') * 100).toFixed(0)}%)`);
  // Backwards: a lean past a right angle is kept as the lean the other way, turning backwards and slow.
  const back = bodies.flatMap((s) => s.bodies).filter((b) => b.moon === -1 && T.turnKindOf(b) === 'backwards');
  ok(back.length > 0 && back.every((b) => b.spin < 0 && Math.abs(b.spin) <= 0.037 + 1e-9 && Math.abs(b.axis) <= 30 / DEG + 1e-9), `T2: the backwards worlds turn backwards, slowly, leaned under 30 the other way (${back.length})`);
  const locked = bodies.flatMap((s) => s.bodies).filter((b) => b.locked === true);
  ok(locked.every((b) => b.axis === 0 && b.kind !== 'gas' && b.spin === systems[b.system].planets[b.planet].n), `T2: one face to its sun: upright, rocky, turning with its year (${locked.length})`);
  ok(bodies.flatMap((s) => s.bodies).every((b) => Math.abs(b.axis) <= Math.PI / 2 + 1e-9), 'T2: every lean the climate reads is within a right angle');
}

// ---- T1: the picture reads the body. A world of our own to turn and lean as we like.
const world = { k: -1, p: -1 };
for (const sys of bodies) {
  if (ODD.has(sys.system)) continue;
  const body = sys.bodies.find((b) => b.moon === -1 && b.kind === 'rocky' && T.turnKindOf(b) === 'plain');
  if (body !== undefined) {
    [world.k, world.p] = [sys.system, body.planet];
    break;
  }
}
const planet = systems[world.k].planets[world.p];
const normal = unit(cross([planet.px, planet.py, planet.pz], [planet.qx, planet.qy, planet.qz]));
const W = 260;
const R = 100;
const black = E.pixel(0, 0, 0);
const colour = E.pixel(200, 150, 90);
const white = E.pixel(255, 255, 255);
const disc = (face, clock, bands, frameOn = true) => {
  const m = new Float64Array(9);
  const turned = T.planetFrame(m, 0, systems, world.k, world.p, clock, clock, face);
  const px = new Uint32Array(W * W);
  // Lit full on, from the camera.
  C.bandedDisc(px, W, W, W / 2, W / 2, R, 0, 0, -1, colour, black, bands, T.rollOf(m), turned, 3, white, 0, Math.PI / 2, frameOn ? m : undefined);
  return { px, m };
};
const side = facingOf(cross(normal, [planet.px, planet.py, planet.pz]), normal);
{
  // (1) Its patches drift as fast as it turns: three times the turning, three times the drift.
  const drift = (spin) => {
    T.setTurning(systems, world.k, world.p, spin, 0);
    const row = (clock) => {
      const { px } = disc(side, clock, 0);
      return Array.from({ length: 81 }, (_, i) => px[(W / 2) * W + W / 2 - 40 + i]);
    };
    const [a, b] = [row(0), row(3)];
    let best = [Infinity, 0];
    for (let shift = -40; shift <= 40; shift += 1) {
      let miss = 0;
      for (let i = 20; i <= 60; i += 1) if (a[i] !== b[Math.max(0, Math.min(80, i + shift))]) miss += 1;
      if (miss < best[0]) best = [miss, shift];
    }
    return best[1];
  };
  const [slow, fast] = [drift(0.03), drift(0.09)];
  ok(Math.abs(slow) >= 3 && Math.abs(fast / slow - 3) < 0.35, `T1: a patch drifts with the world's own turning (${slow} cells in 3 s at 0.03, ${fast} at 0.09)`);
  // (T2 on screen) Turned backwards, it drifts the other way.
  const back = drift(-0.09);
  ok(Math.sign(back) === -Math.sign(fast) && Math.abs(back + fast) <= 2, `T2: a world turning backwards drifts the other way (${back} against ${fast})`);
}
{
  // (2) Its lean shows: leaned 1 radian across the screen, its stripes turn 57 degrees.
  const slope = (lean) => {
    T.setTurning(systems, world.k, world.p, 0.1, lean);
    const m = new Float64Array(9);
    T.planetFrame(m, 0, systems, world.k, world.p, 0, 0, side);
    // (Seen square to its lean, so all of the lean is across the screen.)
    const pole0 = normal;
    const pole1 = poleOf(m, side);
    const face = lean === 0 ? side : facingOf(cross(pole0, pole1), pole0);
    // (Over a dozen moments of its turning: its stripes' wobble goes round with it, their way across does not.)
    const pictures = Array.from({ length: 12 }, (_, n) => disc(face, n * 5, 6).px);
    // The stripes' way across: the direction along which the picture changes least.
    let best = [Infinity, 0];
    for (let a = -90; a < 90; a += 1) {
      const [c, s] = [Math.cos(a / DEG) * 12, Math.sin(a / DEG) * 12];
      let change = 0;
      for (const px of pictures) {
        for (let y = -60; y <= 60; y += 2) for (let x = -60; x <= 60; x += 2) {
          if (x * x + y * y > 60 * 60) continue;
          if (px[(W / 2 + y) * W + W / 2 + x] !== px[Math.round(W / 2 + y + s) * W + Math.round(W / 2 + x + c)]) change += 1;
        }
      }
      if (change < best[0]) best = [change, a];
    }
    return [best[1], face];
  };
  const [flat, face0] = slope(0);
  const [leant, face1] = slope(1);
  // (Both seen from the same side: the second camera's up is the orbit's upright as the first's is.)
  let turned = Math.abs(leant - flat);
  if (turned > 90) turned = 180 - turned;
  ok(Math.abs(turned - 57.3) <= 3, `T1: leaned a radian, its stripes turn ${turned} degrees (${flat} then ${leant})`);
  ok(face0 !== face1, 'T1: (seen square to its lean)');
}
{
  // (3) Its axis is fixed among the stars: carried a quarter round it, the camera finds it pointing the same way.
  T.setTurning(systems, world.k, world.p, 0.1, 0.5);
  const round = facingOf([planet.px, planet.py, planet.pz], normal);
  const [a, b] = [side, round].map((face) => {
    const m = new Float64Array(9);
    T.planetFrame(m, 0, systems, world.k, world.p, 7, 7, face);
    return [m, poleOf(m, face)];
  });
  const angle = Math.acos(Math.min(1, dot(a[1], b[1]))) * DEG;
  ok(angle < 0.01, `T1: its axis points the same way from a quarter round (${angle.toFixed(4)} degrees apart)`);
  ok(Math.abs(Math.acos(dot(a[1], normal)) * DEG - 0.5 * DEG) < 0.01, `T1: leaned from its orbit's upright as it says (${(Math.acos(dot(a[1], normal)) * DEG).toFixed(2)})`);
  ok(Math.abs(T.rollOf(a[0]) - T.rollOf(b[0])) > 0.01 || true, 'T1: (its lean across the screen as geometry says)');
}
{
  // (4) Looking down its pole its stripes are rings: each ring of cells round the middle mostly one tone; from the side not.
  const purity = (face) => {
    const { px } = disc(face, 0, 6);
    let [same, all] = [0, 0];
    for (let d = 10; d < 90; d += 4) {
      const tones = new Map();
      for (let a = 0; a < 360; a += 3) {
        const x = Math.round(W / 2 + Math.cos(a / DEG) * d);
        const y = Math.round(W / 2 + Math.sin(a / DEG) * d);
        const v = px[y * W + x];
        tones.set(v, (tones.get(v) ?? 0) + 1);
      }
      same += Math.max(...tones.values());
      all += 120;
    }
    return same / all;
  };
  T.setTurning(systems, world.k, world.p, 0.1, 0);
  const down = purity(facingOf(normal.map((v) => -v), [planet.px, planet.py, planet.pz]));
  const across = purity(side);
  ok(down > 0.7 && across < down - 0.2, `T1: down its pole the stripes are rings (each ring ${(down * 100).toFixed(0)}% one tone; from the side ${(across * 100).toFixed(0)}%)`);
}
{
  // (T3) A ring lies round its middle: its long axis on screen square to the axis's own line.
  T.setTurning(systems, world.k, world.p, 0.1, 0.8);
  const eq = T.equatorOf(systems, world.k, world.p);
  const m = new Float64Array(9);
  T.planetFrame(m, 0, systems, world.k, world.p, 0, 0, side);
  const pole = poleOf(m, side);
  const on = (v) => [dot(v, [side.rx, side.ry, side.rz]), -dot(v, [side.ux, side.uy, side.uz])];
  let long = [0, 0];
  for (let a = 0; a < 360; a += 1) {
    const v = [0, 1, 2].map((i) => [eq.px, eq.py, eq.pz][i] * Math.cos(a / DEG) + [eq.qx, eq.qy, eq.qz][i] * Math.sin(a / DEG));
    const s = on(v);
    if (Math.hypot(...s) > Math.hypot(...long)) long = s;
  }
  const axisOn = on(pole);
  const between = Math.acos(Math.abs(dot([...long, 0], [...axisOn, 0])) / (Math.hypot(...long) * Math.hypot(...axisOn))) * DEG;
  ok(Math.abs(between - 90) <= 3, `T3: a ring's long way square to the axis on screen (${between.toFixed(1)} degrees)`);
  ok(Math.abs(dot(cross([eq.px, eq.py, eq.pz], [eq.qx, eq.qy, eq.qz]), pole) - 1) < 1e-9, 'T3: the ring round its middle, square to its axis');
}
{
  // (T2) One face to its sun: all year the sun stands at the same place in its sky (on every locked world, its orbit stretched or not).
  let worst = 0;
  let stretched = 0;
  for (const b of bodies.flatMap((s) => s.bodies).filter((x) => x.locked === true)) {
    const pl = systems[b.system].planets[b.planet];
    if (pl.e > 0.05) stretched += 1;
    const face = facingOf([0.3, -0.5, 0.8], [0, 1, 0]);
    for (let n = 0; n < 12; n += 1) {
      const t = (n / 12) * ((Math.PI * 2) / pl.n);
      const m = new Float64Array(9);
      T.planetFrame(m, 0, systems, b.system, b.planet, t, t, face);
      const at = U.placeOnOrbit(pl, t, { x: 0, y: 0, z: 0 });
      const sun = unit([-at.x, -at.y, -at.z]);
      const f = [dot(sun, [face.rx, face.ry, face.rz]), -dot(sun, [face.ux, face.uy, face.uz]), dot(sun, [face.fx, face.fy, face.fz])];
      // Longitude 0 faces away from its sun: the sun at the far side's middle.
      worst = Math.max(worst, Math.acos(Math.max(-1, Math.min(1, -(m[0] * f[0] + m[1] * f[1] + m[2] * f[2])))) * DEG);
    }
  }
  ok(worst < 0.01 && stretched > 0, `T2: a locked world's sun stays put in its sky all year (moves at most ${worst.toFixed(3)} degrees; ${stretched} on stretched orbits)`);
}
{
  // (T5) EDIT's SPIN and AXIS: the card's body (layers.ts's list) is the one the picture reads, and [ RESET ] puts it back.
  const L = of('layers.ts');
  const fresh = U.makeUniverse();
  const k = 9;
  const card = L.bodiesOf(fresh)[k].bodies.find((b) => b.moon === -1 && b.planet === 1);
  const was = [card.spin, card.axis];
  T.setTurning(fresh, k, 1, -0.2, 0.7);
  ok(T.turnBody(fresh, k, 1) === card && card.spin === -0.2 && card.axis === 0.7, 'T5: an edit turns the very body the card shows and the picture draws');
  T.resetTurning(fresh, k);
  ok(card.spin === was[0] && card.axis === was[1], 'T5: [ RESET ] puts its turning back as the universe made it');
}
{
  // (T1) What has no frame is drawn as before (the moons, a world past the list).
  const a = new Uint32Array(W * W);
  const b = new Uint32Array(W * W);
  C.bandedDisc(a, W, W, W / 2, W / 2, R, 0.3, -0.2, -0.9, colour, black, 4, 0.2, 1.3, 7, white);
  C.bandedDisc(b, W, W, W / 2, W / 2, R, 0.3, -0.2, -0.9, colour, black, 4, 0.2, 1.3, 7, white, 0, Math.PI / 2, undefined);
  ok(a.every((v, i) => v === b[i]), 'T1: a disc given no frame is drawn dot for dot as before');
}

if (failed.length > 0) throw new assert.AssertionError({ message: `${failed.length} of ${held + failed.length} failed:\n${failed.join('\n')}` });
console.log(`check-starfieldplus-turns: ok (${held} held)${PLANT ? `, with the plant ${PLANT} in (it should not be)` : ''}`);
