/*
 * TRUE SIZES 2, ARRIVING (`starfieldplus/true-bodies.ts`): node Temp/check-omega-true-arriving.cjs. The switch on; a planted fault for each claim.
 *   1. a world is drawn against its sun as its numbers say (12.5 Earths a unit to one Sun of 109.2);   2. on arrival it stands as large as it always did, its moons where they were beside it;
 *   3. the click, the key and the wheel all come to it evenly: never a twelfth nearer in one picture, never farther, the world held in the middle;   4. nor does the ruler leap, on the way
 *   or rolled out again: no roll more than 1.7 times;   5. no way there goes near the sun, from any side;   6. small, its day is far brighter than its night, and its air glows round it, most toward the sun;
 *   7. down to the ground and up again by the wheel.
 */
process.env.TS_W = '240'; process.env.TS_H = '136';
const T = 'starfieldplus/true-bodies.ts', S = 'starfieldplus/small-world.ts';
require('./TRUE-SIZES/claims-kit.cjs')(__filename, {
  'a tenth too big': [T, '12.5 / 109.2', '13.8 / 109.2', 1],
  'come to no nearer than before': ['starfieldplus/flights.ts', 'const distance = share * Math.min(usual / share,', 'const distance = Math.min(usual,', 2],
  'moons left out where they were': ['starfieldplus/whereabouts.ts', 'STRETCH_RATIOS.WORLD = worldShare(state);', '', 2],
  'the old way there': ['starfieldplus/step-visit.ts', "visit.planet >= 0 && worldShare(state) !== 1) flyToWorld", "visit.planet >= 0 && worldShare(state) === 0) flyToWorld", 3],
  'the ruler by the sun': ['cyclical/dive.ts', 'const d = toGround(galaxy) ??', 'const d = null ??', 4],
  'out in one leap': ['starfieldplus/framing.ts', 'const SUNWARD = 0.6;', 'const SUNWARD = 0;', 4],
  'no bow round the sun': [T, 'if (near < clear && when > 0 && when < 1)', 'if (near < 0)', 5],
  'no night': [S, "up > 0.05 ? mix(night, colour, 0.8) : night", 'colour', 6],
  'no glow': [S, 'if (left <= 0) return;', 'return;', 6],
  'its ball not made smaller for the ground': ['starfieldplus/framing.ts', 'radius * sizeOf(state, values) * worldShare(state);', 'radius * sizeOf(state, values);', 7],
}, (tree, claim, only) => {
  const B = require('./TRUE-SIZES/bench.cjs'), { framed } = require('./TRUE-SIZES/system.cjs'), { arrive } = require('./TRUE-SIZES/world.cjs');
  const want = (n) => only === undefined || only === String(n);
  const open = (on) => B.start(tree, { on }).open(24);
  const near = (a, b, by) => Math.abs(a / b - 1) < by;
  const ruler = (p) => p.L.of('cyclical/dive.ts').omegaEngine.meters(p.st, p.v, p.env).find((m) => m.id === 'ruler-ly').value;
  if (want(1) || want(3) || want(4)) {
    const p = open(['bodies']), k = framed(p, { nth: 5, open: 0.55, zoom: 0.95 }), g = p.sky, V = p.L.of('starfieldplus/whereabouts.ts'), s = p.L.of('starfieldplus/draw-lists.ts').scratch;
    p.st.passage = undefined; p.draw();
    if (want(1)) {
      const at = (kind, which) => { for (let n = 0; n < s.kind.length; n += 1) if (s.kind[n] === kind && s.which[n] === which && s.system[n] === k) return s.rad[n] * s.depth[n]; return NaN; };
      const sun = at(0, k), of = g.systems[k], TRUE = 12.5 / 109.2;
      const off = of.planets.map((q, n) => at(1, k * 16 + n + 1) / sun / ((q.radius * TRUE) / of.radius)).filter((x) => !Number.isNaN(x));
      claim(1, 'each world against its sun is what the numbers say', off.length > 3 && off.every((x) => near(x, 1, 0.02)), off.map((x) => x.toFixed(3)).join(' '));
    }
    if (want(3) || want(4)) for (const [how, no] of [['click', 3], ['key', -1], ['wheel', 2]].slice(0, process.env.TS_PLANTED ? 1 : 3)) {
      if (how !== 'click') { p.P.goTo(g, k, p.gv(), -1); p.skip(420); p.draw(); }
      if (how === 'click') p.P.goTo(g, k, p.gv(), no);
      else if (how === 'key') p.act('follow');
      else { p.env.pointer = { x: g.pickX[no], y: g.pickY[no], down: false }; p.act('wheel-in'); }
      p.env.pointer = null;
      const it = g.visit.planet; const start = ruler(p); let [was, worst, back, leap, aside, first] = [null, 0, 0, 0, 0, 0];
      for (let f = 0; f < 560 && g.visit.arrive < 1; f += 1) {
        p.skip(1);
        const w = V.planetPlace(g, k, it, { x: 0, y: 0, z: 0 }), c = g.camera, d = Math.hypot(w.x - c.x, w.y - c.y, w.z - c.z), r = ruler(p);
        if (f === 0) first = d;
        if (was !== null) { worst = Math.max(worst, was[0] / d); back = Math.max(back, d / was[0]); leap = Math.max(leap, Math.exp(Math.abs(Math.log(r / was[1])))); }
        if (g.visit.arrive > 0.5) { p.P; const o = p.L.of('starfieldplus/whereabouts.ts').projectNear(c, w.x, w.y, w.z, p.W, p.H, { sx: 0, sy: 0, depth: 0 }); aside = Math.max(aside, Math.hypot(o.sx - p.W / 2, o.sy - p.H / 2)); }
        was = [d, r];
      }
      if (want(3)) claim(3, `by the ${how}: it comes evenly, in the middle`, it >= 0 && first / was[0] > 200 && worst < 1.125 && back < 1.01 && aside < 6, `${(first / was[0]).toFixed(0)} times nearer, ${worst.toFixed(3)} at most in a picture, ${aside.toFixed(1)} cells off the middle`);
      if (want(4)) claim(4, `by the ${how}: the ruler does not leap`, leap < 1.2 && start / was[1] > 200, `${leap.toFixed(3)} at most in a picture, ${(start / was[1]).toFixed(0)} times narrower at the end`);
    }
    if (want(4)) {
      let [r0, most, rolls] = [ruler(p), 1, 0];
      for (; rolls < 60 && (g.visit.planet >= 0 || rolls < 8); rolls += 1) { p.act('wheel-out'); p.skip(36); const r = ruler(p); most = Math.max(most, r / r0, r0 / r); r0 = r; }
      p.act('wheel-out'); p.skip(36); most = Math.max(most, ruler(p) / r0);
      claim(4, 'out to its sun again by the wheel, no roll a leap', g.visit.planet < 0 && most < 1.7, `${rolls} rolls, the most ${most.toFixed(2)} times`);
    }
  }
  if (want(2) || want(7)) {
    const [a, b] = [[], ['bodies']].map((on) => { const p = open(on), it = arrive(p); p.act('wheel-out'); p.act('wheel-out'); p.act('wheel-out'); p.act('wheel-out'); p.skip(90); for (let n = 0; n < 7; n += 1) { p.act('wheel-out'); p.skip(20); } p.draw(); const m = p.L.of('starfieldplus/draw-lists.ts').moonPick; const moons = []; for (let n = 0; n < m.n; n += 1) if (m.at[n * 6] === it.k && m.at[n * 6 + 1] === it.n) moons.push([m.at[n * 6 + 3], m.at[n * 6 + 4]]); return { p, it, r: p.sky.pickR[it.n], moons }; });
    if (want(2)) claim(2, 'as large as it always stood, its moons beside it where they were', near(b.r, a.r, 0.02) && b.moons.length === a.moons.length && a.moons.length > 0 && a.moons.every(([x, y], n) => Math.hypot(x - b.moons[n][0], y - b.moons[n][1]) < 1.5), `${a.r.toFixed(2)} then ${b.r.toFixed(2)} cells; moons ${JSON.stringify(a.moons.map((m) => m.map(Math.round)))} ${JSON.stringify(b.moons.map((m) => m.map(Math.round)))}`);
    if (want(7)) {
      const { p } = b, g = p.sky; for (let n = 0; n < 70 && !(p.P.terrainAway(g) !== null && p.P.terrainAway(g) < 1.05); n += 1) { p.act('zoom-in'); p.skip(5); }
      const low = p.P.terrainAway(g); p.draw(); const w = p.L.of('starfieldplus/whereabouts.ts'), q = w.planetPlace(g, b.it.k, b.it.n, { x: 0, y: 0, z: 0 }), c = g.camera, true_ = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) / (b.it.q.radius * (12.5 / 109.2));
      for (let n = 0; n < 60 && p.P.terrainAway(g) !== null; n += 1) { p.act('zoom-out'); p.skip(5); }
      claim(7, 'down to its ground, as near as it is said to be, and up again', low !== null && low < 1.05 && near(true_, low, 0.02) && p.P.terrainAway(g) === null && g.visit?.planet === b.it.n, `${low} radii, by the camera ${true_.toFixed(4)}`);
    }
  }
  if (want(5)) {
    const { toWorld } = p5(B, tree), cam = { x: 0, y: 0, z: 0 }, at = { x: 300, y: 0, z: 0 }, sun = { x: 0, y: 0, z: 0 }; let [least, step] = [Infinity, 0];
    for (let n = 0; n < 60; n += 1) { const a = n * 2.4, u = 1 - (2 * n + 1) / 60, q = Math.sqrt(1 - u * u), from = { x: Math.cos(a) * q * 900, y: u * 900 * (n % 3 === 0 ? 0 : 1), z: Math.sin(a) * q * 900 }; if (n === 7) Object.assign(from, { x: -900, y: 0, z: 0 });
      const f = { x: Math.cos(0.62), y: 0, z: Math.sin(0.62) }; let was = null; for (let t = 0; t <= 1.0001; t += 1 / 240) { toWorld(cam, from, at, sun, f, 0.15, Math.min(1, t)); const d = Math.hypot(cam.x, cam.y, cam.z); least = Math.min(least, d); if (was) step = Math.max(step, Math.hypot(cam.x - was.x, cam.y - was.y, cam.z - was.z) / d); was = { ...cam }; } }
    claim(5, 'from sixty sides: never within a quarter of its distance from the sun, and never a leap there', least > 0.2 * 300 && step < 0.35, `nearest ${(least / 300).toFixed(2)}, the longest step ${step.toFixed(2)} of its distance from the sun`);
  }
  if (want(6)) {
    const { L } = B.start(tree, { on: ['bodies'] }), M = L.of(S), E = L.of('engine.ts'), px = new Uint32Array(40 * 40), lum = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    let ok = true; const says = [];
    for (const r of [2, 3.5, 4.9]) {
      px.fill(0); M.airGlow(px, 40, 40, 20, 20, r, 1, 0, E.pixel(120, 170, 255), E.pixel(0, 0, 0)); let [day, dark] = [0, 0];
      for (let y = 0; y < 40; y += 1) for (let x = 0; x < 40; x += 1) { if (x >= 20) day += lum(px[y * 40 + x]); else dark += lum(px[y * 40 + x]); }
      M.smallWorld(px, 40, 40, 20, 20, r, 1, 0, 0, E.pixel(60, 90, 200), E.pixel(8, 10, 24), E.pixel(255, 255, 255));
      const [lit, night] = [lum(px[20 * 40 + 20 + Math.floor(r * 0.8)]), lum(px[20 * 40 + 19 - Math.floor(r * 0.7)])];
      says.push(`${lit}:${night} glow ${day}:${dark}`); if (!(lit > night * 4 && day > dark * 1.2 && dark > 0)) ok = false;
    }
    claim(6, 'small: a bright day, a dark night, its air alight and most toward the sun', ok, says.join(', '));
  }
});
function p5(B, tree) { return B.start(tree, { on: ['bodies'] }).L.of(T); }
