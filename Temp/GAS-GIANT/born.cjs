/**
 * A GAS GIANT BORN WITH TWO SUNS, as it is on the page (second suns that come and go: off), main beside this.
 *   node Temp/GAS-GIANT/born.cjs find [how many galaxies]       where there are any, and how bright the second sun is there
 *   node Temp/GAS-GIANT/born.cjs <out.png> <old tree> <galaxy> <system> <planet> [views, by commas: whole,between,near]    old above new
 */
const path = require('node:path');
const { sky, ENV, ROOT } = require('./ride.cjs');
const P = require('../NIGHT-SKY/pictures.cjs');
const scene = (galaxy, system, planet) => JSON.stringify({ galaxy, bodies: [], sky: { web: null, galaxy: { t: 100, along: 0, dot: -1, place: { stage: 'burning', age: 0.4, years: 5e9 }, visit: { system, planet, yaw: 0, pitch: 0, zoom: 1 }, hold: null, systems: [], moving: [], layout: 2 } } });
const [mode, ...rest] = process.argv.slice(2);
if (mode === 'find') {
  const K = sky(ROOT);
  const s = K.engine.init(ENV, K.values);
  const found = [];
  for (let galaxy = 1; galaxy <= Number(rest[0] ?? 12); galaxy += 1) {
    K.engine.action(s, `scene-load|${scene(galaxy, 0, 0)}`, K.values, ENV);
    s.galaxy.systems.forEach((sys, k) => {
      const other = (sys.companions ?? []).filter((c) => c.shows === undefined);
      if (other.length === 0) return;
      sys.planets.forEach((p, n) => { if (p.radius > 0.5) found.push({ galaxy, k, n, radius: p.radius, a: p.a, roles: other.map((c) => `${c.role} heat ${c.heat.toFixed(2)} at ${c.orbit.a.toFixed(0)}`).join(', '), heat: sys.heat, wide: Math.max(...other.map((c) => c.orbit.a)) / p.a }); });
    });
  }
  console.log(found.length, 'giants with two suns');
  // (The second sun far enough off to light its other side.)
  for (const f of found.sort((a, b) => b.wide - a.wide).slice(0, 14)) console.log(`galaxy ${f.galaxy} system ${f.k} planet ${f.n} radius ${f.radius.toFixed(2)} at ${f.a.toFixed(0)}, sun's heat ${f.heat.toFixed(2)}; ${f.roles}`);
}
else {
  const [old, galaxy, system, planet, views = 'side,behind,near'] = rest;
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const shot = (tree, view) => {
    const K = sky(tree);
    const { engine, values } = K;
    const env = { ...ENV, ground: P.GROUND };
    const s = engine.init(env, values);
    engine.action(s, `scene-load|${scene(Number(galaxy), Number(system), Number(planet))}`, values, env);
    const step = (n) => { for (let k = 0; k < n; k += 1) engine.step(s, values, env); };
    step(500);
    const g = s.galaxy, U = K.at('starfieldplus/universe'), SIM = K.at('starfieldplus/sim'), C = K.at('starfieldplus/closeup');
    const sys = g.systems[Number(system)];
    /** Toward its first sun and toward the brightest of the others, from where the world is now. */
    const look = () => {
      const time = SIM.simTime(g);
      const at = U.placeOnOrbit(sys.planets[Number(planet)], time, { x: 0, y: 0, z: 0 });
      const far = sys.companions.map((c) => U.placeOnOrbit(c.orbit, time, { x: 0, y: 0, z: 0 })).sort((p, q) => Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) - Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z))[0];
      const [a, b] = [unit([-at.x, -at.y, -at.z]), unit([far.x - at.x, far.y - at.y, far.z - at.z])];
      const side = unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
      // From the side: half of it each sun's. From behind: past it, at the second sun a little off its edge.
      const way = view === 'behind' ? unit(b.map((v, i) => v * 0.85 + side[i] * 0.5)) : view === 'near' ? unit(side.map((v, i) => v + b[i] * 0.35 - a[i] * 0.1)) : side;
      g.visit.yaw = Math.atan2(way[0], way[2]);
      g.visit.pitch = Math.max(-1.2, Math.min(1.2, Math.asin(way[1])));
      return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 57.2958;
    };
    let r = 0, two = null;
    const { bandedDisc } = C;
    C.bandedDisc = (...q) => { if (q[5] > r) { r = q[5]; two = q[19] === undefined ? null : { ...q[19] }; } bandedDisc(...q); };
    const pixels = new Uint32Array(ENV.w * ENV.h);
    const draw = () => { r = 0; pixels.fill(0); engine.render(s, values, pixels, P.palette, env); };
    const want = view === 'near' ? 330 : 105;
    g.visit.aside = undefined;
    for (let k = 0; k < 90; k += 1) { look(); step(1); draw(); if (r > 0 && Math.abs(r / want - 1) > 0.04) g.visit.zoom = g.visit.shown = g.visit.zoom * Math.max(0.8, Math.min(1.25, r / want)); }
    let apart = 0;
    for (let k = 0; k < 30; k += 1) { apart = look(); step(1); draw(); }
    if (tree === ROOT) console.log(`${view}: ${sys.name}, radius ${r.toFixed(0)}, its suns ${apart.toFixed(0)} degrees apart in its sky, second's side ${two === null ? 'none' : `${two.lit2.toFixed(2)} (first's ${two.lit1.toFixed(2)})`}, suns that come and go: ${JSON.stringify(K.at('cyclical/fated').BRIEF)}`);
    return Uint32Array.from(pixels, (c) => (c === 0 ? P.GROUND : c));
  };
  const all = views.split(',');
  P.png(mode, [...all.map((v) => shot(path.resolve(old), v)), ...all.map((v) => shot(ROOT, v))], all.length, 1);
}
