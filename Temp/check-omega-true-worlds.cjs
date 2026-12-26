/**
 * TRUE WORLDS (docs/lanes/true-worlds/BRIEF.md): a world as big against its sun as it is, and where each has been. Each claim by the real engine; each has a planted fault that must turn it red.
 *   node Temp/check-omega-true-worlds.cjs [--only 2,3]     node Temp/check-omega-true-worlds.cjs --plants
 * Claim 1's "before" is this same tree with every call of it taken out as text (TAKEN_OUT): by nothing in git's history, so it holds however this came in and whatever the near ways have become since.
 */
const { spawn } = require('node:child_process');
const args = process.argv.slice(2), opt = (name) => { const at = args.indexOf(name); return at < 0 ? null : args[at + 1]; };
const SP = 'starfieldplus/';
/** By claim: what it says; the plant, lines broken on purpose. */
const CLAIMS = {
  1: ['off: every picture as the near ways have it, cell for cell; and on without the near ways it does nothing', [`${SP}true-worlds.ts`, 'NEAR_WAYS.on && TRUE_WORLDS.on &&', '']],
  2: ['ten worlds\' radii over their suns\', measured from the picture, are within a tenth of the true ones', [`${SP}true-bodies.ts`, '12.5 / 109.2', '14.2 / 109.2']],
  3: ['at a world, down to its ground, the world is the picture it was, not one cell in five hundred of it another, and its moons stand where they stood', [`${SP}whereabouts.ts`, 'STRETCH_RATIOS.WORLD = worldShare(state);', '']],
  4: ['by a click no picture brings the world more than 1.1 times nearer, nor does the flight pass by its sun', [`${SP}world-way.ts`, 'visit.seconds = Math.max(visit.seconds, ', 'visit.seconds = 0.4 * Math.max(visit.seconds, ']],
  5: ['in and out by the same rolls: the same pictures of it, from as far, and the same sun at the same zoom', [`${SP}long-roll.ts`, 'if (mid * by(mid) > zoom) hi = mid;', 'if (mid * by(mid) > zoom * 1.02) hi = mid;']],
  6: ['a trail lies where the world truly was, brightest at the world', [`${SP}trails.ts`, 'const x = a * (cos - e) * by;', 'const x = a * cos * by;']],
  7: ['no roll loses the world: it is lit at every one, its light never shorter than at the roll before till its disc takes over', [`${SP}draw-worlds.ts`, 'const long = worldRays(light, shines, toward, w) * left', 'const long = (rad > 0.05 && rad < 0.4 ? 0 : 1) * worldRays(light, shines, toward, w) * left']],
  8: ['its light is its sun\'s: a quarter of it twice as far from that sun or twice as far from the eye, none from its night side', [`${SP}true-bodies.ts`, '/ Math.max(1e-6, au * au)', '/ Math.max(1e-6, au)', 'daySeen(toward) / CRESCENT', '1']],
  9: ['every world of twelve systems is taken up by the wheel once it stands clear of its sun, and come to', [`${SP}world-way.ts`, 'export const CLEAR_OF_SUN = 12;', 'export const CLEAR_OF_SUN = 1200;']],
  10: ['a trail is dots, never a line: close in as from afar two of it stand a dot and more apart, and none is missing', [`${SP}trails.ts`, 'const FINEST = 2 ** 26;', 'const FINEST = 2 ** 9;']],
  12: ['into a gas world (`GAS_WAY` on), from its ball to its deep: its picture is the one it was, to half a cell of the camera\'s aim', [`${SP}framing.ts`, 'radius * sizeOf(state, values) * worldShare(state);', 'radius * sizeOf(state, values);']],
  13: ['a moon\'s way: none while its world is a point, coming in evenly as that opens into a disc; a third of a round at the most, and fainter than the faintest of a world\'s own', [`${SP}trails.ts`, 'soft(MOONS_WAY.from, MOONS_WAY.whole, disc);', '1;', '=> MOONS_WAY.light * Math.max(0, 1 - behind / MOONS_WAY.reach);', '=> trailLight(behind, false);']],
  11: ['the way to a world, four places of it together, is dearer than the near ways\' by no more than a twentieth (told by time, so run after the rest, with nothing beside it)', [`${SP}trails.ts`, 'layAll(on, n, round);', 'for (let again = 0; again < 60; again += 1) layAll(on, n, round);']],
};
/**
 * Every place that asks TRUE WORLDS anything (`true-worlds.ts`, `true-bodies.ts`, `trails.ts`), and what stands there without it: [file, from, to, from, to...]. A `from` of two is the whole piece from the first up to the second, which stays.
 * Each must be there exactly once, or the claim stops with its name (`SPARKLE/kit.cjs`, `lay`); and one not listed here stops it too (`noneOfIt`).
 */
const TAKEN_OUT = [
  [`${SP}whereabouts.ts`, 'moonsOf(planet.radius, moonsIn(state))) * worldShare(state);', 'moonsOf(planet.radius, moonsIn(state)));', 'a.share = worldShare(state);', '', 'STRETCH_RATIOS.WORLD = worldShare(state);', '', '(planet.radius * size * worldShare(state))', '(planet.radius * size)'],
  [`${SP}stretch.ts`, 'if (k.WORLD !== undefined) m *= k.WORLD;', ''],
  [`${SP}spheres.ts`, '(dx * (a.share ?? 1))', 'dx', '(dy * (a.share ?? 1))', 'dy', '(dz * (a.share ?? 1))', 'dz'],
  [`${SP}framing.ts`, '/ knob) * worldShare(state) * state', '/ knob) * state', 'sizeOf(state, values) * worldShare(state);', 'sizeOf(state, values);'],
  [`${SP}flights.ts`, 'const share = worldShare(state);', '', 'share * Math.min(usual / share, ', 'Math.min(usual, '],
  [`${SP}draw-open.ts`, 'setNear(state);', '', "if (truly('trails')) pointAt(state, env?.pointer ?? null);", '', '.radius * size * worldShare(state);', '.radius * size;'],
  [`${SP}draw-worlds.ts`, 'const share = worldShare(state);', 'const share = 1;', ['if (share !== 1 && k === visiting', 'if (share === 1 && k === visiting'], ''],
  [`${SP}draw-orbits.ts`, ["if (truly('trails') && readable) {", 'if (orbitsShown > 0 && orbitOnScreen > 3'], '', 'planet.radius * size * worldShare(state) * focal) / Math.max(NEAR_LEAST, off);', 'planet.radius * size * focal) / Math.max(NEAR_LEAST, off);'],
  [`${SP}draw-moons.ts`, 'const share = worldShare(state);', 'const share = 1;', ["if (moons && truly('trails') && readable) {", 'if (moons) {'], '', 'moon.radius * size * worldShare(state) * focal', 'moon.radius * size * focal'],
  [`${SP}draw-bodies.ts`, 'moon.radius * size * worldShare(state),', 'moon.radius * size,', 'other.radius * size * worldShare(state),', 'other.radius * size,', 'planet.radius * size * worldShare(state) * (close', 'planet.radius * size * (close', 'size: size * worldShare(state) }', 'size }'],
  [`${SP}draw-added.ts`, ['function freeTrail(', '/** What was added, and the holes'], '', '(b.kind === PLANET ? worldShare(state) : 1) * ', '', ["if (truly('trails') && f.readable", 's.kind[drawn] = 1;'], ''],
  ['cyclical/edit-live.ts', '(r * 3.5 + 0.3) * worldShare(galaxy) *', '(r * 3.5 + 0.3) *', '(f.r * 3.5 + 0.3) * worldShare(galaxy) :', 'f.r * 3.5 + 0.3 :'],
  ['cyclical/dive.ts', ['function toGround(', '/**'], '', 'toGround(galaxy) ?? ', '', 'planet.radius * worldShare(galaxy) * galaxy.camera.focal', 'planet.radius * galaxy.camera.focal'],
  ['cyclical/fated-live.ts', ['function sinks(', '/** A sinking body'], '', 'sinks(live, b, moon, size);', '', 'sinks(live, b, planet, size);', ''],
];
const which = opt('--claim');
if (which !== null) one(which, args.includes('--plant'));
else {
  const plants = args.includes('--plants'), only = opt('--only')?.split(',') ?? Object.keys(CLAIMS);
  const queue = [...only]; let bad = 0;
  const next = () => new Promise((done) => {
    const c = queue.shift(); if (c === undefined) return done();
    const p = spawn(process.execPath, [__filename, '--claim', c, ...(plants ? ['--plant'] : [])]); let said = ''; const from = Date.now();
    p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d));
    p.on('close', (code) => {
      const good = plants ? code === 1 && !/\n\s+at .+:\d+:\d+/.test(said) : code === 0; if (!good) bad += 1; // (A crash is no fault caught.)
      console.log(`${good ? 'ok ' : 'RED'} ${c}. ${CLAIMS[c][0]}${plants ? (good ? ' (its planted fault is caught)' : ' (ITS PLANTED FAULT IS NOT CAUGHT)') : ''} [${((Date.now() - from) / 1000).toFixed(0)} s]\n      ${said.trim().split('\n').slice(-4).join('\n      ')}`);
      next().then(done);
    });
  });
  const alone = queue.includes('11'); if (alone) queue.splice(queue.indexOf('11'), 1);
  Promise.all([next(), next(), next(), next()]).then(() => { if (alone) { queue.push('11'); return next(); } }).then(() => { console.log(bad === 0 ? 'true worlds: all as they should be' : `true worlds: ${bad} RED`); process.exit(bad === 0 ? 0 : 1); });
}
function one(c, planted) {
  const { stand } = require('./near-ways/kit.cjs');
  const plant = !planted ? null : CLAIMS[c][1], TRUE = 12.5 / 109.2;
  const small = { w: 300, h: 162, plant, worlds: true };
  const say = (good, words) => { console.log(words); if (!good) process.exitCode = 1; };
  const most = (q) => Math.max(q & 255, (q >>> 8) & 255, (q >>> 16) & 255);
  const shining = (T, k) => { const { g } = T, V = T.K.at('starfieldplus/state'); return V.sunOn(g, k, Number(T.gv().systems)) && g.sb.how[k] === 0 && (T.K.at('starfieldplus/sun-now').sunHere(g, k)?.state ?? 'shining') === 'shining'; };
  /** Put at a body, there at once. */
  const at = (T, k, p) => { T.St.goTo(T.g, k, T.gv(), p); T.g.visit.arrive = 1; T.g.visit.behind = false; T.go(12, 6); };
  /** From where its world is taken up: the pointer on it. */
  const takeUp = (T, k, m) => { const { g } = T; T.point(null); T.atSun(k); for (let n = 0; n < 60 && g.visit.zoom < 6; n += 1) { const p = T.spot(k, m), s = T.spot(k, -1); const wide = p !== null && p.x > 4 && p.x < T.w - 4 && p.y > 4 && p.y < T.h - 4; if (wide && Math.hypot(p.x - s.x, p.y - s.y) > 13 + g.sunR) { T.point(p); return true; } T.point(wide || p === null ? s : null); T.act(p === null || !wide ? 'wheel-out' : 'wheel-in'); T.go(20, 10); if (g.visit.system !== k) return false; } return false; };
  if (c === '1') {
    const hash = (px) => { let h = 2166136261; for (let i = 0; i < px.length; i += 1) h = Math.imul(h ^ px[i], 16777619); return h >>> 0; };
    const ride = (opts) => { const T = stand('middle', { w: 300, h: 162, fixed: true, ...opts }), { who, g } = T, list = []; if (opts.lay) noneOfIt(T); const see = () => list.push(hash(T.pixels)); if (opts.near === false && T.W) T.W.on = true; T.atSun(who.sun); see(); for (let n = 0; n < 3; n += 1) { T.act('wheel-out'); T.go(12, 6); see(); } for (let n = 0; n < 4; n += 1) { T.point(null); T.act('wheel-in'); T.go(12, 6); see(); } at(T, who.sun, who.planet); see(); for (let n = 0; n < 5; n += 1) { T.act('wheel-in'); T.go(16, 8); see(); } for (let n = 0; n < 9; n += 1) { T.act('wheel-out'); T.go(20, 10); see(); } return list; };
    const lay = takenOut(), told = []; let other = 0;
    for (const near of [true, false]) { const a = ride({ near, lay }), b = ride({ near, plant }), n = a.filter((v, i) => v !== b[i]).length; other += n; told.push(`the near ways ${near ? 'on' : 'off (this on)'}: ${n} of ${a.length} pictures other (${new Set(a).size} different ones among them)`); }
    say(other === 0, told.join('; '));
  }
  if (c === '2') {
    // Stood before each so near that it is some twenty cells across its radius, against black; how far its cells reach from its middle, on the side the light falls on.
    const T = stand('middle', small), { g } = T; T.N.band = T.N.dust = T.N.pass = T.N.light = false; T.W.trails = false; T.env.still = true; const told = []; let worst = 0;
    const reach = (k, p, sun) => {
      for (let n = 0; n < 12 && Math.abs((T.spot(k, p)?.r ?? 1) / 24 - 1) > 0.02; n += 1) { const by = (T.spot(k, p)?.r ?? 1) / 24; g.visit.zoom = g.visit.shown = g.visit.zoom * Math.max(0.05, Math.min(20, by)); T.go(2, 2); }
      if (!sun) { const u = T.K.at('starfieldplus/universe').placeOnOrbit(g.systems[k].planets[p], T.K.at('starfieldplus/state').simTime(g), { x: 0, y: 0, z: 0 }); delete g.visit.aside; delete g.visit.way; g.visit.yaw = Math.atan2(u.x, u.z) + 0.3; g.visit.pitch = 0; }
      T.go(2, 2); const q = T.spot(k, p), d = T.away(k, p).d, rays = [];
      // (A sun's edge: where its light falls under half its middle's; between its rays. A world's: the last lit cell.)
      const mid = [0, 1, 2].map((s) => Math.max(1, (T.pixels[Math.floor(q.y) * T.w + Math.floor(q.x)] >>> (s * 8)) & 255));
      for (let a = 0; a < 48; a += 1) { const t = ((a + 0.5) / 48) * Math.PI * 2; if (sun && Math.min(Math.abs(Math.sin(2 * t)), 1) < 0.4) continue; let r = 1; for (; r < 60; r += 0.25) { const c3 = T.pixels[Math.floor(q.y + Math.sin(t) * r) * T.w + Math.floor(q.x + Math.cos(t) * r)]; if (sun ? ((c3 >>> 8) & 255) < mid[1] * 0.5 : most(c3) < 40) break; } rays.push(r); }
      rays.sort((x, y) => x - y); return (rays[Math.floor(rays.length * 0.75)] * d) / g.camera.focal;
    };
    for (let k = 3; k < g.systems.length && told.length < 10; k += 7) {
      if (!shining(T, k)) continue; T.atSun(k); if (!shining(T, k)) continue; const s = g.systems[k], p = told.length % s.planets.length, q = s.planets[p]; if (q === undefined || q.gone || q.lost) continue;
      const sun = reach(k, -1, true); at(T, k, p); const world = reach(k, p, false);
      const true_ = (q.radius * TRUE) / s.radius, off = world / sun / true_; worst = Math.max(worst, Math.abs(Math.log(off))); told.push(`${(world / sun).toFixed(4)} (${true_.toFixed(4)})`);
    }
    say(told.length === 10 && worst < Math.log(1.1), `measured (true): ${told.join(', ')}; the worst ${((Math.exp(worst) - 1) * 100).toFixed(0)} of 100 off`);
  }
  if (c === '3') {
    // Two stands, one with worlds as they were: at three worlds of two cases, on arrival, nearer, and down in the air. (Its trail and its neighbours are smaller, and are not it.)
    const told = []; let bad = 0, moons = 0, astray = 0;
    const moonsOf = (T, k, m) => { const l = T.K.at('starfieldplus/draw-lists').moonPick, list = []; for (let n = 0; n < l.n; n += 1) if (l.at[n * 6] === k && l.at[n * 6 + 1] === m) list.push([l.at[n * 6 + 3], l.at[n * 6 + 4]]); return list; };
    const row = (which, worlds) => { const T = stand(which, { w: 300, h: 162, plant: worlds ? plant : null, worlds, fixed: true }), { g, who } = T, list = []; T.W.trails = false; T.N.band = T.N.dust = T.N.pass = false; T.atSun(who.sun); g.systems[who.sun].planets.slice(0, 3).forEach((p, m) => { if (p.gone || p.lost) return; at(T, who.sun, m); T.go(150, 5); for (const z of [3, 1, 0.45, 0.2]) { g.visit.zoom = g.visit.shown = g.visit.first * z; T.go(90, 6); const q = T.spot(who.sun, m); list.push({ name: `${which} ${m} at ${z}`, q, d: T.Wh.followedRadii(g, g.drawnSize), moons: moonsOf(T, who.sun, m), px: T.pixels.slice() }); } }); return list; };
    for (const which of ['middle', 'old']) { const a = row(which, false), b = row(which, true); a.forEach((x, n) => { const y = b[n]; let all = 0, other = 0; for (let i = 0; i < x.px.length; i += 1) if (Math.hypot((i % 300) + 0.5 - x.q.x, Math.floor(i / 300) + 0.5 - x.q.y) <= x.q.r) { all += 1; if (x.px[i] !== y.px[i]) other += 1; } x.moons.forEach(([mx, my], i) => { moons += 1; const to = y.moons[i]; if (to === undefined || Math.hypot(to[0] - mx, to[1] - my) > 0.6) astray += 1; }); if (other / all > 0.002 || Math.abs(y.q.r / x.q.r - 1) > 0.001) bad += 1; told.push(`${x.name}: ${other} of ${all}`); }); }
    say(bad === 0 && told.length >= 12 && moons > 0 && astray === 0, `${astray} of ${moons} moons elsewhere; other cells on the world: ${told.join(', ')}`);
  }
  if (c === '4') {
    const told = []; let worst = 0, sun = Infinity, n = 0;
    for (const which of ['middle', 'old']) { const T = stand(which, small), { g, who } = T; T.N.dust = T.N.band = false; T.D.omegaEngine; g.systems[who.sun].planets.forEach((p, m) => { if (p.gone || p.lost || m > 2) return; T.atSun(who.sun); T.St.goTo(g, who.sun, T.gv(), m); let last = T.away(who.sun, m).d, here = 0, t = 0; for (; t < 1200 && g.visit.arrive < 1; t += 2) { T.go(2, 1e9); const d = T.away(who.sun, m).d; here = Math.max(here, last / d); last = d; sun = Math.min(sun, T.away(who.sun, -1).d / g.systems[who.sun].radius); } if (g.visit.arrive < 1) here = 9; worst = Math.max(worst, here); n += 1; told.push(`${which} ${m}: ${(t / 60).toFixed(1)} s, ${here.toFixed(3)}`); }); }
    say(n >= 4 && worst < 1.1 && sun > 6, `nearer in a picture (a thirtieth of a second) at the most: ${told.join('; ')}; off its sun ${sun.toFixed(0)} of its radii at the nearest`);
  }
  if (c === '5') {
    // TIME stands (one's worlds go on meanwhile): every roll's picture on the way in beside the one on the way out.
    const T = stand('middle', { ...small, fixed: true }), { g, who } = T; T.N.band = T.N.pass = false; takeUp(T, who.sun, who.planet); const zoom = g.visit.zoom, there = [], back = []; const shot = () => ({ d: T.away(who.sun, who.planet).d, r: T.spot(who.sun, who.planet)?.r ?? 0, zoom: g.visit.zoom, on: g.visit.planet });
    T.act('wheel-in'); T.go(40, 20); if (g.visit.planet !== who.planet) return say(false, 'the world was not taken up');
    there.push(shot()); for (let n = 0; n < 24; n += 1) { T.act('wheel-in'); T.go(40, 20); there.push(shot()); }
    back.push(there[24]); for (let n = 0; n < 24; n += 1) { T.act('wheel-out'); T.go(40, 20); back.push(shot()); }
    let worst = 0; there.forEach((x, n) => { const y = back[24 - n]; worst = Math.max(worst, Math.abs(Math.log(x.r / y.r))); if (y.on !== who.planet) worst = 9; });
    T.act('wheel-out'); T.go(60, 20);
    say(worst < 0.005 && g.visit.planet === -1 && Math.abs(g.visit.zoom / zoom - 1) < 1e-3, `25 rolls in and out: the world as large at each to ${(100 * worst).toFixed(3)} of 100; its sun's zoom ${zoom.toFixed(5)} > ${g.visit.zoom.toFixed(5)}`);
  }
  if (c === '6') {
    // The world is followed for most of a round, and where it stood is kept; then its trail alone is laid and every kept place must have a dot of it within a cell and a half, and every dot such a place.
    const T = stand('middle', { w: 600, h: 323, plant, worlds: true }), { g, who } = T, U = T.K.at('starfieldplus/universe'), Tr = T.K.at('starfieldplus/trails'), system = g.systems[who.sun]; T.atSun(who.sun); T.go(4, 1);
    const planet = system.planets[who.planet], now = T.K.at('starfieldplus/state').simTime(g), px = new Uint32Array(600 * 323), cam = g.camera, off = g.sb.off, s = [system.x + off[who.sun * 3], system.y + off[who.sun * 3 + 1], system.z + off[who.sun * 3 + 2]], round = (Math.PI * 2) / Math.abs(planet.n);
    const wide = T.Wh.gearOfSystem(g, who.sun, T.Wh.sunIn(g)); Tr.railTrail({ pixels: px, w: 600, h: 323, camera: cam, black: 0xff000000, ink: 0xffffffff, light: 1, picked: false, bentX: 0, bentY: 0, farthest: Infinity }, planet, planet.m0 + planet.n * now, ...s, wide, 0, (planet.a * wide * cam.focal) / T.away(who.sun, -1).d);
    const was = []; for (let k = 0; k < 720; k += 1) { const p = U.placeOnOrbit(planet, now - (k / 720) * round, { x: 0, y: 0, z: 0 }), q = U.project(cam, s[0] + p.x * wide, s[1] + p.y * wide, s[2] + p.z * wide, 600, 323, { sx: 0, sy: 0, depth: 0 }); was.push([q.sx, q.sy]); }
    let dots = 0, far = 0; const by = { head: [], tail: [] }; for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) { dots += 1; const x = (i % 600) + 0.5, y = Math.floor(i / 600) + 0.5; let [least, k] = [Infinity, 0]; was.forEach(([a, b], n) => { const d = Math.hypot(a - x, b - y); if (d < least) [least, k] = [d, n]; }); far = Math.max(far, least); if (k < 60) by.head.push(px[i] & 255); if (k > 500) by.tail.push(px[i] & 255); }
    let missed = 0; for (const [x, y] of was) { if (x < 6 || y < 6 || x > 594 || y > 317) continue; let some = false; for (let b = -5; b <= 5 && !some; b += 1) for (let a = -5; a <= 5; a += 1) if (px[Math.floor(y + b) * 600 + Math.floor(x + a)] !== 0) { some = true; break; } if (!some) missed += 1; }
    const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
    say(dots > 40 && far < 1.6 && missed === 0 && mean(by.head) > 1.5 * mean(by.tail), `${dots} dots, none farther than ${far.toFixed(2)} cells from where it was; ${missed} places without one; ${mean(by.head).toFixed(0)} bright at the world, ${mean(by.tail).toFixed(0)} a round behind`);
  }
  if (c === '7') {
    const told = []; let good = true;
    for (const which of ['middle', 'old']) {
      const T = stand(which, { ...small, w: 600, h: 323 }), { g, who } = T; T.N.band = T.N.dust = T.N.pass = false; T.W.trails = false; takeUp(T, who.sun, who.planet); const row = [];
      for (let n = 0; n < 34 && !(g.visit.planet === who.planet && g.visit.zoom < 1.02 * (g.visit.first ?? 1)); n += 1) {
        T.act('wheel-in'); T.go(24, 2); const q = T.spot(who.sun, who.planet); if (q === null) { row.push(0); continue; }
        // (How many cells across and down its light is, over its middle, whatever it is by: its rays or its disc.)
        const run = (dx, dy) => { let n2 = 0; while (n2 < 40 && most(T.pixels[(Math.floor(q.y) + dy * (n2 + 1)) * T.w + Math.floor(q.x) + dx * (n2 + 1)] ?? 0) > 12) n2 += 1; return n2; };
        row.push(Math.max(run(1, 0), run(-1, 0)) + Math.max(run(0, 1), run(0, -1)) + 1);
      }
      const drop = row.map((v, i) => (i === 0 ? 0 : row[i - 1] - v)); const bad = Math.max(...drop); if (row.length < 15 || Math.min(...row) < 1 || bad > 3 || row[row.length - 1] < row[0]) good = false;
      told.push(`${which}: ${row.join(' ')}`);
    }
    say(good, `cells of it across, roll by roll: ${told.join('; ')}`);
  }
  if (c === '8') {
    const T = stand('middle', { ...small, w: 600, h: 323 }), B = T.K.at('starfieldplus/true-bodies'), a = B.lightOff(1e-4, 2, 1, 0.5), near = (x, y) => Math.abs(x / y - 1) < 1e-6;
    // (And in the picture: the same world looked at from its day and from its night.)
    const { g, who } = T; T.N.band = T.N.dust = T.N.pass = T.N.light = false; T.W.trails = false; T.env.still = true; at(T, who.sun, who.planet); const cells = {};
    for (const side of ['day', 'night']) { delete g.visit.way; delete g.visit.aside; const u = T.K.at('starfieldplus/universe').placeOnOrbit(g.systems[who.sun].planets[who.planet], T.K.at('starfieldplus/state').simTime(g), { x: 0, y: 0, z: 0 }); g.visit.zoom = g.visit.shown = g.visit.first * 60; g.visit.yaw = Math.atan2(u.x, u.z) + (side === 'day' ? 0.15 : Math.PI - 0.04); g.visit.pitch = 0; T.go(1, 1); const q = T.spot(who.sun, who.planet), it = g.systems[who.sun].planets[who.planet]; T.draw(); const seen = T.pixels.slice(); it.lost = true; T.draw(); delete it.lost; let n = 0; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let r = 2; r <= 6; r += 1) { const i = (Math.floor(q.y) + ay * r) * T.w + Math.floor(q.x) + ax * r; if (most(seen[i]) > most(T.pixels[i]) + 12) n += 1; } cells[side] = n; }
    say(near(B.lightOff(1e-4, 4, 1, 0.5) * 4, a) && near(B.lightOff(0.5e-4, 2, 1, 0.5) * 4, a) && B.lightOff(1e-4, 2, 1, -1) < a * 1e-9 && B.lightOff(1e-4, 2, 1, 1) > a && cells.day >= 4 && cells.night <= 1, `lit cells of its cross: ${cells.day} from its day, ${cells.night} from its night`);
  }
  if (c === '9') {
    // (Twelve systems by four of these side by side, three each.)
    const PARTS = 4, part = Number(opt('--part') ?? -1);
    if (part < 0) { const shared = Array.from({ length: PARTS }, (_, n) => new Promise((done) => { const p = spawn(process.execPath, [__filename, '--claim', '9', '--part', String(n), ...(planted ? ['--plant'] : [])]); let t = ''; p.stdout.on('data', (d) => (t += d)); p.stderr.on('data', (d) => (t += d)); p.on('close', (code) => done([code, t.trim()])); })); Promise.all(shared).then((all) => say(all.every(([code]) => code === 0), all.map(([, t]) => t).join('; '))); return; }
    const T = stand('middle', { ...small, w: 240, h: 130 }), { g } = T; T.N.dust = T.N.band = T.N.pass = T.N.colour = false; let systems = 0, worlds = 0, came = 0; const missed = []; let rolls = 0; const seen = [];
    for (let k = 3; k < g.systems.length && systems < 12; k += 5) {
      if (!shining(T, k) || g.systems[k].planets.length < 2) continue; T.atSun(k); if (!shining(T, k)) continue; systems += 1; seen.push(`${k}(${g.systems[k].planets.length})`); if (part >= 0 && systems % PARTS !== part) continue;
      for (let m = 0; m < g.systems[k].planets.length; m += 1) {
        const p = g.systems[k].planets[m]; if (p.gone || p.lost) continue; worlds += 1;
        if (!takeUp(T, k, m)) { missed.push(`${k}/${m} never clear of its sun`); continue; }
        let n = 0; for (; n < 40 && !(g.visit.planet === m && g.visit.zoom < 1.05 * (g.visit.first ?? 1)); n += 1) { T.act('wheel-in'); T.go(10, 10); if (g.visit.system !== k || (g.visit.planet >= 0 && g.visit.planet !== m)) break; }
        if (g.visit.planet === m && g.visit.zoom < 1.05 * (g.visit.first ?? 1)) { came += 1; rolls = Math.max(rolls, n); } else missed.push(`${k}/${m} on ${g.visit.system}/${g.visit.planet}, zoom ${g.visit.zoom.toFixed(3)}`);
      }
    }
    say(systems === 12 && worlds > 0 && came === worlds, `${came} of ${worlds} worlds of three of the systems ${seen.join(" ")} come to, by ${rolls} rolls at the most${missed.length > 0 ? `; not: ${missed.join(', ')}` : ''}`);
  }
  if (c === '12') {
    let skin = null; const two = [];
    for (const worlds of [false, true]) {
      const T = stand('middle', { w: 240, h: 130, plant: worlds ? plant : null, worlds, fixed: true }), { g, St } = T, at2 = (f) => T.K.at(`starfieldplus/gas/${f}`), Li = at2('live'), H = at2('helper'), D = at2('draw'), list = [];
      T.W.trails = false; T.N.band = T.N.dust = T.N.pass = false; at2('way').GAS_WAY.on = true; at2('helper').gasThread.start = null;
      let k = 0, m = -1; for (k = 3; k < 240; k += 1) if (shining(T, k)) { m = g.systems[k].planets.findIndex((p, n) => Li.gasKnown(g.systems, k, n) !== null); if (m >= 0) break; }
      const one = Li.gasKnown(g.systems, k, m);
      if (skin === null) skin = require('./gas-way/kit.cjs').skinOf(one.seed, one.turn);
      H.keep(one.key, skin); let view = null; const draw = D.drawGas; D.drawGas = (...a) => { if (a[1] === 240) view = a[3]; return draw(...a); };
      St.goTo(g, k, T.gv(), m); g.visit.arrive = 1; g.visit.behind = false; T.go(260, 2);
      for (const z of [1, 0.45, 0.2, 0.05]) { g.visit.zoom = g.visit.shown = g.visit.first * z; T.go(150, 2); list.push({ z, name: `${k}/${m} at ${z}`, view, q: T.spot(k, m), px: T.pixels.slice() }); }
      two.push(list);
    }
    let bad = 0; const told = [], most2 = (a, b) => Math.max(Math.abs((a & 255) - (b & 255)), Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)), Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)));
    two[0].forEach((x, n) => { const y = two[1][n]; if (x.view === null || y.view === null) { bad += 1; told.push(`${x.name}: not drawn by it`); return; } let all = 0, other = 0; for (let i = 0; i < x.px.length; i += 1) if (Math.hypot((i % 240) + 0.5 - x.view.cx, Math.floor(i / 240) + 0.5 - x.view.cy) <= x.view.r) { all += 1; other += most2(x.px[i], y.px[i]); } const slid = Math.hypot(x.view.cx - y.view.cx, x.view.cy - y.view.cy); if (slid > 0.5 || other / Math.max(1, all) > (slid > 0.05 ? 8 : 1)) bad += 1; /* (The camera's own aim is content within half a cell: where it stops there, a fine dither is another.) */ told.push(`${x.name} (${x.view.height.toFixed(3)} over it): ${(other / all).toFixed(2)} of 255 other, ${slid.toFixed(2)} cells aside`); });
    say(bad === 0 && told.length === 4, told.join('; '));
  }
  if (c === '11') {
    // (A machine's own unrest is some hundredths: a case over the bar is timed a second time, and must be over it again.)
    const { spawnSync } = require('node:child_process'), told = []; let bad = 0;
    for (const which of ['middle', 'old']) for (let go = 0; go < 2; go += 1) { const r = spawnSync(process.execPath, [require('node:path').join(__dirname, 'true-worlds', 'bar.cjs'), which], { encoding: 'utf8', env: { ...process.env, BAR: '1', ...(planted ? { PLANT: JSON.stringify(plant) } : {}) } }); if (r.status === 0) { told.push(r.stdout.trim()); break; } if (go === 1) { bad += 1; told.push(r.stdout.trim() + r.stderr.slice(0, 300)); } }
    say(bad === 0, told.join('\n').split('\n').map((l) => l.replace(/ +/g, ' ')).join('; '));
  }
  if (c === '13') {
    // The giant with ten moons, from where it is a point to where it is a disc: how bright the ways of its moons are told to be. Then one way by itself, looked straight down on: how much of its round has a dot, and how bright beside a world's.
    const T = stand('young', { ...small, w: 600, h: 323 }), { g, who } = T, Tr = T.K.at('starfieldplus/trails'), U = T.K.at('starfieldplus/universe'); T.N.band = T.N.dust = T.N.pass = false;
    let now = 0, on = false; const was = Tr.railTrail; Tr.railTrail = (o, ...a) => { if (on && o.world !== undefined) now = Math.max(now, o.light); return was(o, ...a); };
    at(T, who.sun, who.planet); T.go(30, 10); const lights = [], sizes = [1, 2, 3, 4, 5, 6, 7, 8, 10, 14];
    for (const r of sizes) { for (let n = 0; n < 14 && Math.abs((T.spot(who.sun, who.planet)?.r ?? 1) / r - 1) > 0.01; n += 1) { g.visit.zoom = g.visit.shown = g.visit.zoom * Math.max(0.2, Math.min(5, (T.spot(who.sun, who.planet)?.r ?? 1) / r)); T.go(2, 2); } now = 0; on = true; T.draw(); on = false; lights.push(now); }
    const leap = Math.max(...lights.map((v, i) => (i === 0 ? 0 : v - lights[i - 1])));
    const moon = g.systems[who.sun].planets[who.planet].moons[3], n = [moon.py * moon.qz - moon.pz * moon.qy, moon.pz * moon.qx - moon.px * moon.qz, moon.px * moon.qy - moon.py * moon.qx], cam = U.newCamera(), d = moon.a * 3; cam.focal = 330; [cam.x, cam.y, cam.z] = n.map((v) => v * d); cam.yaw = Math.atan2(-n[0], -n[2]); cam.pitch = Math.asin(-n[1] / Math.hypot(...n)); U.aimCamera(cam);
    // (`depth` 0: none of it goes in among the bodies, all on this picture.)
    const lay = (more) => { const px = new Uint32Array(600 * 323), turns = new Set(); let top = 0, least = 255; was({ pixels: px, w: 600, h: 323, camera: cam, black: 0xff000000, ink: 0xffffffff, light: 1, picked: false, bentX: 0, bentY: 0, farthest: Infinity, ...more }, moon, 1, 0, 0, 0, 1, 0, 110); px.forEach((q, i) => { const l = q & 255; if (l < 8) return; top = Math.max(top, l); least = Math.min(least, l); turns.add(Math.floor(((Math.atan2(Math.floor(i / 600) + 0.5 - 161.5, (i % 600) + 0.5 - 300) + Math.PI) / (Math.PI * 2)) * 72)); }); return { top, least, round: turns.size / 72 }; };
    const its = lay({ world: { depth: 0, x: 0, y: 0, z: 0 } }), own = lay({}), faint = 255 * Tr.trailLight(1, false);
    say(lights[0] < 0.02 && lights[1] < 0.02 && lights[lights.length - 1] > 0.5 && leap < 0.35 && its.round > 0.1 && its.round <= 0.35 && own.round > 0.9 && its.top <= faint, `by its world's radius in cells: ${sizes.map((r, i) => `${r}: ${lights[i].toFixed(2)}`).join(', ')}; of a round ${its.round.toFixed(2)} (a world's own ${own.round.toFixed(2)}), its brightest ${its.top} of 255 (a world's from ${own.top} to ${faint.toFixed(0)})`);
  }
  if (c === '10') {
    // One rail from ever nearer, its trail passing before the eye: the gap from each dot to the nearest other.
    const T = stand('middle', small), U = T.K.at('starfieldplus/universe'), Tr = T.K.at('starfieldplus/trails'), planet = { ...T.g.systems[T.who.sun].planets[T.who.planet], sunk: undefined }; const told = []; let good = true;
    for (const off of [2, 0.3, 0.03, 0.003, 0.0003]) {
      U.setNearPlane(0.4 * TRUE); const cam = U.newCamera(), px = new Uint32Array(600 * 323), wide = 52, a = planet.a * wide, now = 3; const p = U.placeOnOrbit(planet, now - 0.0 / Math.abs(planet.n), { x: 0, y: 0, z: 0 }), n = [planet.py * planet.qz - planet.pz * planet.qy, planet.pz * planet.qx - planet.px * planet.qz, planet.px * planet.qy - planet.py * planet.qx];
      cam.focal = 330; [cam.x, cam.y, cam.z] = [p.x * wide + n[0] * a * off, p.y * wide + n[1] * a * off, p.z * wide + n[2] * a * off]; const d = [-n[0], -n[1], -n[2]]; cam.yaw = Math.atan2(d[0], d[2]); cam.pitch = Math.max(-1.5, Math.min(1.5, Math.asin(d[1] / Math.hypot(...d)))); U.aimCamera(cam);
      Tr.railTrail({ pixels: px, w: 600, h: 323, camera: cam, black: 0xff000000, ink: 0xffffffff, light: 1, picked: false, bentX: 0, bentY: 0, farthest: Infinity }, planet, planet.m0 + planet.n * now, 0, 0, 0, wide, 0, (planet.a * wide * 330) / (a * off));
      const l = []; for (let i = 0; i < px.length; i += 1) if ((px[i] & 255) > 60) l.push([i % 600, Math.floor(i / 600)]);
      const gaps = l.map(([x, y], i) => Math.min(...l.map(([u, v], j) => (i === j ? Infinity : Math.hypot(x - u, y - v))))).sort((x, y) => x - y), mid = gaps[Math.floor(gaps.length / 2)] ?? 99, long = gaps[Math.floor(gaps.length * 0.95)] ?? 99;
      if (l.length < 30 || mid < 1.9 || mid > 6 || long > 9) good = false; told.push(`${off}: ${l.length} dots, ${mid.toFixed(1)} apart (${long.toFixed(1)})`);
    }
    say(good, `from so many of its orbit's radii off: ${told.join('; ')}`);
  }
}
/** TAKEN_OUT with its pieces written out, as the kit lays it over. */
function takenOut() {
  const fs = require('node:fs'), path = require('node:path');
  return TAKEN_OUT.map(([file, ...edits]) => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'backdrops', file), 'utf8').replace(/\r\n/g, '\n');
    return [file, ...edits.map((e) => { if (!Array.isArray(e)) return e; const from = text.indexOf(e[0]), to = text.indexOf(e[1], from + e[0].length); if (from < 0 || to < 0) throw new Error(`${file}: no piece from "${e[0]}" to "${e[1]}"`); return text.slice(from, to); })];
  });
}
/** That "before" is without it altogether: a file still asked by anything is loaded (an import nothing uses is not), so a call not in TAKEN_OUT shows here. */
function noneOfIt(T) {
  for (const f of ['true-worlds', 'true-bodies', 'trails']) { let there = true; try { T.K.at(`starfieldplus/${f}`); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; there = false; } if (there) throw new Error(`something still asks ${f}.ts: take that call out too (TAKEN_OUT)`); }
}
