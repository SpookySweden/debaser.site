/**
 * THE PICKER (docs/lanes/picker/REPORT.md; `app/lib/backdrops/starfieldplus/picker.ts`), part 1, THE LINES: OMEGA itself in plain node, and the law alone.
 *   1 gaps    50 suns, six distances from the whole family to low over a world: two neighbouring dots of an orbit never stand more than 2 cells apart, full ones in 99 of 100 cases at most 4; the unbroken line 0.7 and 1.4
 *   2 slow    on a slow way in (a hundredth nearer a picture) no dot's light steps by more than a fifth
 *   3 seen    in the engine's own picture beside a world: along its orbit, asked of the orbit itself, no run of cells without its line; and with the picker off there are such runs
 *   4 pick    a world picked, another, and none: no picture brings a line over by more than a tenth of its way; with less motion asked for, at once
 *   5 air     under the air there is none: the picture on the ground is the one with ORBITS at 0
 *   6 off     switched off (as shipped) the pictures of a way from a sun to its world are those of the commit this began from, cell for cell
 * node Temp/check-omega-picker.cjs [--only gaps,slow]        node Temp/check-omega-picker.cjs --plants        each planted fault must be seen by its claim
 */
'use strict';
const assert = require('node:assert/strict'), { spawn } = require('node:child_process');
const { open, find, ROOT } = require('./picker/kit.cjs'), { loader } = require('./no-hitch/kit.cjs');
const BASE = '7788e6d21', argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const LAW = 'starfieldplus/orbit-dots.ts', DRAW = 'starfieldplus/draw-orbits.ts', SWITCH = 'starfieldplus/picker.ts';
const PLANTS = {
  fewer: [LAW, 'const DEEPEST = 31;', 'const DEEPEST = 4;', 'gaps'],
  cut: [LAW, 'const bulge = (reach * turn * turn) / 8;', 'const bulge = 0;', 'gaps'],
  pops: [LAW, 'Math.min(1, (gap - least) / (most - least))', '1', 'slow'],
  broken: [DRAW, '      if (linesIn(state)) {', '      if (linesIn(state) && k < 0) {', 'seen'],
  jumps: [DRAW, 'const by = still ? 1 :', 'const by = still || !still ? 1 :', 'pick'],
  waits: [DRAW, 'const by = still ? 1 :', 'const by = still && !still ? 1 :', 'pick'],
  ground: [DRAW, 'fade) : 1) * airy;', 'fade) : 1);', 'air'],
  shipped: [SWITCH, 'lines: false as boolean', 'lines: true as boolean', 'off'],
};
const plant = opt('--plant'), plants = plant === null ? [] : [PLANTS[plant].slice(0, 3)];
const say = (s) => console.log(s), TURN = Math.PI * 2;

/** The law alone, on the universe's own suns: each orbit's ring and an eye at one of six distances, `each(ring, sight)`. */
function eyes(L, each) {
  const U = L('starfieldplus/universe.ts'), V = L('cyclical/variety.ts'), S = 52, focal = 330, w = 600, h = 323;
  const suns = V.dealVariety(U.makeUniverse(), { seed: 4242, count: 320 }).systems.filter((s) => s.planets.length > 0).slice(0, 50);
  suns.forEach((s, k) => {
    const to = s.planets[k % s.planets.length], at = { x: 0, y: 0, z: 0 }, family = ((s.reach * S * 1.1 + s.radius * 2) * focal) / 161, low = to.radius * 1.2;
    U.placeOnOrbit(to, 900, at);
    for (let n = 0; n < 6; n += 1) {
      const camera = U.newCamera(), away = family * (low / family) ** (n / 5), on = n === 0 ? 0 : 1;
      Object.assign(camera, { focal, yaw: k * 0.7, pitch: k % 7 === 0 ? 0.004 : -0.32 }); U.aimCamera(camera);
      for (const q of 'xyz') camera[q] = at[q] * S * on - camera[`f${q}`] * away;
      for (const p of s.planets) {
        const b = Math.sqrt(1 - p.e * p.e), ring = { c: {}, u: {}, v: {}, bent: null };
        for (const q of 'xyz') [ring.c[q], ring.u[q], ring.v[q]] = [-p.a * S * p.e * p[`p${q}`], p.a * S * p[`p${q}`], p.a * S * b * p[`q${q}`]];
        each(ring, { camera, w, h, bentX: 0, bentY: 0 }, n, away);
      }
    }
  });
}
/** Where a place of an orbit is on the screen, worked out here and not by the law. */
function seenAt(ring, { camera: c, w, h }, E) {
  const d = {}; for (const q of 'xyz') d[q] = ring.c[q] + ring.u[q] * Math.cos(E) + ring.v[q] * Math.sin(E) - c[q];
  const z = d.x * c.fx + d.y * c.fy + d.z * c.fz, x = w / 2 + ((d.x * c.rx + d.y * c.ry + d.z * c.rz) * c.focal) / z, y = h / 2 - ((d.x * c.ux + d.y * c.uy + d.z * c.uz) * c.focal) / z;
  return { x, y, z, in: z > 1e-3 && x >= 0 && x < w && y >= 0 && y < h };
}
const test = {
  gaps() {
    const L = loader(ROOT, plants), D = L(LAW), t0 = Date.now(); let pairs = 0, orbits = 0, most = 0;
    for (const [name, gaps] of [['fine', D.FINE], ['unbroken', D.UNBROKEN]]) {
      const full = []; let worst = 0;
      eyes(L, (ring, sight) => {
        const dots = []; D.orbitDots(ring, sight, gaps, (x, y, z, E, light) => dots.push({ x, y, E, light })); dots.sort((a, b) => a.E - b.E); orbits += 1; most = Math.max(most, dots.length);
        // (Asked of the orbit itself: some of it in the picture, and no dot at all, is a line that is not there.)
        let shown = 0; for (let n = 0; n < 720; n += 1) if (seenAt(ring, sight, (n / 720) * TURN).in) shown += 1;
        assert.ok(shown < 2 || dots.length > 0, `gaps: ${shown} of 720 places of an orbit are in the picture and none is drawn`);
        const walk = (list, put) => list.forEach((a, n) => {
          const b = list[(n + 1) % list.length], to = b.E > a.E ? b.E : b.E + TURN; if (list.length < 2) return;
          // (Out of the picture between them: no neighbours.)
          for (let q = 1; q < 8; q += 1) if (!seenAt(ring, sight, a.E + ((to - a.E) * q) / 8).in) return;
          put(Math.hypot(a.x - b.x, a.y - b.y));
        });
        walk(dots, (gap) => { pairs += 1; worst = Math.max(worst, gap); });
        walk(dots.filter((q) => q.light >= 1), (gap) => full.push(gap));
      });
      full.sort((a, b) => a - b); const far = full[Math.floor(0.99 * full.length)];
      assert.ok(worst <= gaps.least + 1e-6, `gaps: two neighbouring dots of a line (${name}) stand ${worst.toFixed(2)} cells apart, not ${gaps.least}`);
      assert.ok(far <= gaps.most + 0.02, `gaps: full dots (${name}), 99 in 100: ${far.toFixed(2)} cells apart, not ${gaps.most}`);
    }
    assert.ok(pairs > 1e5, `gaps: there is something to measure (${pairs})`);
    say(`ok gaps   ${orbits} orbits, ${pairs} pairs of neighbours; at most ${most} dots on one (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  },
  slow() {
    const L = loader(ROOT, plants), D = L(LAW); let worst = 0, seen = 0;
    const lights = (ring, sight) => { const m = new Map(); D.orbitDots(ring, sight, D.FINE, (x, y, z, E, light) => { if (x > 4 && x < 596 && y > 4 && y < 319) m.set(E, light); }); return m; };
    eyes(L, (ring, sight, n, away) => {
      const c = sight.camera, all = { ...sight, w: sight.w, h: sight.h }, a = lights(ring, all), step = away * 0.01;
      const nearer = { ...all, camera: { ...c, x: c.x + c.fx * step, y: c.y + c.fy * step, z: c.z + c.fz * step } }, b = lights(ring, nearer);
      for (const [E, was] of a) { const p = seenAt(ring, nearer, E); if (!p.in || p.x < 8 || p.x > 592 || p.y < 8 || p.y > 315) continue; seen += 1; worst = Math.max(worst, Math.abs(was - (b.get(E) ?? 0))); }
      for (const [E, now] of b) { const p = seenAt(ring, all, E); if (!p.in || p.x < 8 || p.x > 592 || p.y < 8 || p.y > 315) continue; worst = Math.max(worst, Math.abs(now - (a.get(E) ?? 0))); }
    });
    assert.ok(seen > 1e4 && worst <= 0.2, `slow: a dot's light steps by ${(100 * worst).toFixed(0)} of 100 in one picture`);
    say(`ok slow   ${seen} dots a hundredth nearer: none steps by more than ${(100 * worst).toFixed(1)} of 100`);
  },
  seen() {
    const runs = {};
    for (const lines of [true, false]) {
      const me = open({ picker: { lines }, plants }), { k, p } = find(me, [4, 7], (q) => q.moons.length > 0); me.world(k, p);
      const g = me.g, X = me.L('starfieldplus/whereabouts.ts'), U = me.L('starfieldplus/universe.ts'), planet = g.systems[k].planets[p];
      // (The same sky, its orbits at 0: what differs is the lines.)
      const W = require('./picker/orbits-off.cjs'), { on, off } = W(me);
      const sun = { ...X.rulerAt(g, k) }, at = { x: 0, y: 0, z: 0 }, o = { x: 0, y: 0, z: 0 }, to = { sx: 0, sy: 0, depth: 0 }; let run = 0, most = 0, cells = 0, last = -1;
      for (let n = 0; n <= 4e6; n += 1) {
        U.pointOnEllipse(planet, (n / 4e6) * TURN, at); X.stretched(g, g.systems[k], planet, sun.x, sun.y, sun.z, at, X.NO_MOON, o); X.projectNear(g.camera, o.x, o.y, o.z, me.w, me.h, to);
        const x = Math.floor(to.sx), y = Math.floor(to.sy); if (to.depth <= 1e-3 || x < 1 || y < 1 || x >= me.w - 1 || y >= me.h - 1) { run = 0; continue; }
        const i = y * me.w + x; if (i === last) continue; last = i;
        // (Over the world's own face or anything as bright, no line is seen.)
        if (Math.hypot(to.sx - g.pickX[p], to.sy - g.pickY[p]) < g.pickR[p] + 3) { run = 0; continue; }
        cells += 1; let lit = false; for (const d of [0, 1, -1, me.w, -me.w]) if (on[i + d] !== off[i + d]) lit = true;
        run = lit ? 0 : run + 1; most = Math.max(most, run);
      }
      runs[lines] = { most, cells };
    }
    assert.ok(runs.true.cells > 100, `seen: its orbit crosses the picture (${runs.true.cells} cells)`);
    assert.ok(runs.true.most <= 6, `seen: ${runs.true.most} cells of the picked world's orbit without its line`);
    assert.ok(runs.false.most > 40, `seen: today's line is broken there (${runs.false.most})`);
    say(`ok seen   beside a world, along ${runs.true.cells} cells of its orbit: at most ${runs.true.most} without the line; today ${runs.false.most}`);
  },
  pick() {
    const L = loader(ROOT, plants), D = L(DRAW), P = L(SWITCH); P.PICKER.lines = true;
    const state = { features: { omega: true }, rushing: false, clock: 0, visit: null }, go = (still) => { state.clock += still ? 0 : 1 / 60; D.pickLines(state, still); return [0, 1, 2].map((p) => { const l = D.lineOf(state, 7, p); return [l.least, l.light]; }); };
    const B0 = P.PICKER.bright; let was = go(false), worst = 0, n = 0; const to = (visit, still, pictures) => { state.visit = visit; for (let q = 0; q < pictures; q += 1) { const now = go(still); now.forEach(([a, b], i) => { worst = Math.max(worst, Math.abs(a - was[i][0]) / 1.3, Math.abs(b - was[i][1]) / (B0 - 0.6)); }); was = now; n += 1; } return was; };
    const at = (planet) => ({ system: 7, planet });
    assert.deepEqual(to(null, false, 5), [[2, 1], [2, 1], [2, 1]], 'pick: none picked');
    // (The picked one is so much brighter than its orbit's own light.)
    const B = P.PICKER.bright; assert.ok(B > 1, 'pick: the picked line is the brighter');
    const near = (list, want, what) => list.forEach((l, i) => l.forEach((x, j) => assert.ok(Math.abs(x - want[i][j]) < 1e-6, `pick: ${what}: ${JSON.stringify(list)}`)));
    near(to(at(1), false, 40), [[2, 0.6], [0.7, B], [2, 0.6]], 'one picked'); near(to(at(2), false, 40), [[2, 0.6], [2, 0.6], [0.7, B]], 'another'); near(to({ system: 3, planet: -1 }, false, 40), [[2, 1], [2, 1], [2, 1]], 'gone from there');
    assert.ok(worst <= 0.1, `pick: a line comes over by ${(100 * worst).toFixed(0)} of 100 of its way in one picture`);
    state.visit = at(0); near(go(true), [[0.7, B], [2, 0.6], [2, 0.6]], 'less motion: at once');
    say(`ok pick   ${n} pictures: a line comes over by at most ${(100 * worst).toFixed(1)} of 100 a picture; with less motion at once`);
  },
  air() {
    const me = open({ picker: { lines: true }, plants, w: 384, h: 216 }), F = me.L('starfieldplus/flights.ts'), T = me.L('starfieldplus/step-ground.ts'), g = me.g; let k = -1, p = -1;
    for (let n = 0; n < g.systems.length && k < 0; n += 1) g.systems[n].planets.forEach((_, q) => { if (k >= 0) return; F.goTo(g, n, me.values(), q); g.visit.arrive = 1; me.rest(2); if (T.terrainCanFollow(g, g.visit) && Number.isFinite(g.pickX[q])) [k, p] = [n, q]; });
    me.world(k, p); for (let n = 0; n < 4000 && !(T.nearGround(g) === 0); n += 1) { if (n % 12 === 0) me.act('wheel-in'); me.step(); me.draw(); }
    assert.equal(T.nearGround(g), 0, 'air: come down under it'); 
    // (Where its air ends, half way down, and low over the land with the sky before one; round the world and back, so by day and by night.)
    let looks = 0;
    for (const rolls of [0, 5, 8]) { for (let q = 0; q < rolls; q += 1) { me.act('wheel-in'); me.rest(12); } for (let q = 0; q < 4; q += 1) { me.rest(120); const { on, off } = require('./picker/orbits-off.cjs')(me); let n = 0; for (let i = 0; i < on.length; i += 1) if (on[i] !== off[i]) n += 1; looks += 1; assert.equal(n, 0, `air: ${n} cells of orbit under the air`); } }
    say(`ok air    under the air, ${looks} looks from its edge down to the land: no cell of any orbit`);
  },
  off() {
    const ride = (root, list) => { const me = open({ root, plants: list, w: 300, h: 160 }), seen = [], { k, p } = find(me, [4, 7], (q) => q.moons.length > 0), hold = () => seen.push(Uint32Array.from(me.draw())); me.sun(k); hold(); me.world(k, p); hold(); for (const z of [0.4, 2, 5]) { me.near(z, 20); hold(); } me.fly(k, 0); hold(); if (![0, 1, 2, 3].some((q) => Number.isFinite(me.g.pickX[q]))) throw new Error('no world in the picture'); return seen; };
    const now = ride(ROOT, plants), was = ride(BASE, []); let n = 0; now.forEach((a, i) => a.forEach((x, j) => { if (x !== was[i][j]) n += 1; }));
    assert.equal(n, 0, `off: ${n} cells differ from ${BASE}`); say(`ok off    ${now.length} pictures between a sun and its worlds are ${BASE}'s, cell for cell`);
  },
};
const start = (args) => new Promise((done) => { let text = ''; const c = spawn(process.execPath, [__filename, ...args]); for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { text += d; }); c.on('close', (code) => done({ code, text })); });
async function spread(jobs, each) { const left = [...jobs]; await Promise.all(Array.from({ length: 4 }, async () => { while (left.length > 0) await each(left.shift()); })); }
(async () => {
  if (opt('--one') !== null) { test[opt('--one')](); return; }
  let bad = 0;
  if (argv.includes('--plants')) await spread(Object.keys(PLANTS), async (name) => { const { code, text } = await start(['--one', PLANTS[name][3], '--plant', name]), line = (/AssertionError.*?: (.*)/.exec(text) ?? [])[1] ?? ''; const seen = code !== 0 && line.startsWith(PLANTS[name][3]); if (!seen) bad += 1; say(`${seen ? 'seen' : 'NOT SEEN'}  ${name}: ${seen ? line : text.slice(-600)}`); });
  else await spread((opt('--only') ?? Object.keys(test).join(',')).split(','), async (name) => { const { code, text } = await start(['--one', name]); if (code !== 0) bad += 1; say(code === 0 ? text.trim() : `FAILED ${name}\n${text.slice(-1500)}`); });
  if (bad > 0) { say(`${bad} failed`); process.exit(1); }
  say('all passed');
})();
