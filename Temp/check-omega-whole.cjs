/*
 * THE WHOLE (`cyclical/whole-journey.ts`, only with `?whole=1`), in plain node, on a body of matter made here (a small one: no file is needed):
 *  off:    without the switch the door is OMEGA's own, picture for picture, and it asks for nothing of the whole;
 *  sheet:  the way out begins at the map: its own picture as dots on its sheet, from the map's place, is the same picture, cell for cell;
 *  way:    rolled out from the whole map one comes to the shape; turned there by the hand it is another picture; rolled in there one goes on into the web and never back to the flat map; W, or a roll
 *          back before the slice has opened, is home, and the picture is OMEGA's own, cell for cell;
 *  law:    it comes only from the whole map; in the web's own hours only where there is a body of that universe, in the others always;
 *  fog:    from outside the fog is a ball that wears the map's own picture, gone when it has cleared, and one stands outside through the turn of a cycle;
 *  same:   the kernel lays what the plain sums lay, in whole numbers, and from the same numbers it makes the same picture, cell for cell;
 *  laws:   the tables of `whole-ink.ts` are the scale they are made from, and light is the same in whatever order the points come;
 *  road:   the place one goes to stays under the pointer, out again is the way one came, and what the pointer is on is found at its depth;
 *  box:    the whole closes on itself: looked at across the box's seam there is as much to see as if the seam lay elsewhere, and who has gone once round sees what one saw;
 *  near:   about any place of the whole a map of its own can be made (`whole-near.ts`): the same galaxies from whatever side, each where its piece of cloth has it; and into one of them one goes as into any other, and out again;
 *  into:   at the road's near end one goes on into a map of the place, and out of it back onto the road where one was; the universe is its own again, and W takes one from in there to the map;
 *  one:    the law of the one dark (`one-dark.ts`): it only grows, what it says it has taken is what lies within its reach, its edge comes to a place at the minute it says, and nothing falls over the edge;
 *  dark:   the dark inside it holds the share it was told, hides what is behind it, and the kernel has it as the plain sums do;
 *  file:   a file that is none is refused, and one that is reads back what was written.
 *   --only <part>    --plant <name>: a fault put in on purpose; it ends well only if its claim goes red: shift, stays, late, bare, kernel, inks, through, slides, strays, deep, flat, back, over, seam, gap, side, keeps
 */
'use strict';
const assert = require('node:assert/strict');
const { block, random: dice, sky } = require('./BLOCK/run.cjs');
const opt = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const PLANTS = {
  shift: ['whole-view.ts', 'at: [chart.x * left + off', 'at: [chart.x * left + 0.002 + off', 'sheet'],
  stays: ['whole-journey.ts', "  Object.assign(out, { road: null, open: 0, lean: 0,", "  Object.assign(out, { open: 0, lean: 0,", 'way'],
  late: ['whole-journey.ts', '!(out.bodies.failed && out.bodies.asked === state.cosmos.n)', 'true', 'law'],
  bare: ['whole-fog.ts', 'if (share <= 0) return;', 'if (share <= 2) return;', 'fog'],
  kernel: ['whole-paint.ts', '1 / UNIT, eye.at[0] -', '1.003 / UNIT, eye.at[0] -', 'same'],
  through: ['whole-paint.ts', 'if (pc < pp && pc > 0 &&', 'if (false && pc < pp && pc > 0 &&', 'dark'],
  slides: ['whole-road.ts', 'anchor[c] + (road.at[c] - anchor[c]) * s', 'anchor[c] * 1.01 + (road.at[c] - anchor[c]) * s', 'road'],
  strays: ['whole-road.ts', 'const left = 1 - Math.min(1, wide / full);', 'const left = 1 - Math.min(1, wide / full) ** 2;', 'road'],
  deep: ['whole-road.ts', 'if (sum > best) [best, at0] = [sum, n];', 'if (sum > 0) [best, at0] = [sum, n];', 'road'],
  flat: ['whole-journey.ts', 'const least = onRoad ? Math.min(all, Math.log(leastOf(state, env, out))) : map;', 'const least = map;', 'way'],
  back: ['one-dark.ts', 'return d - ONE.box * Math.round(d / ONE.box);', 'return d;', 'one'],
  over: ['one-dark.ts', 'return off - gap * ONE.pull * t * t;', 'return off - gap * 3 * ONE.pull * t * t;', 'one'],
  keeps: ['whole-journey.ts', 'Object.assign(cosmos, { cycle: visit.first.cycle, rails: visit.first.rails,', 'Object.assign(cosmos, { rails: visit.first.rails,', 'into'],
  bald: ['whole-journey.ts', 'light: shines * threads, sheet: facing', 'light: 0, sheet: facing', 'into'],
  passed: ['whole-grains.ts', 'if (away < LAW.passed * far) continue;', 'if (away < 0.12) continue;', 'into'],
  undark: ['whole-journey.ts', '2 ** -out.iris, dark: swallowed, light: shines', '2 ** -out.iris, light: shines', 'into'],
  stares: ['whole-journey.ts', 'out.iris = Math.min(PACE.closed,', 'out.iris = 0 * Math.min(PACE.closed,', 'into'],
  stale: ['whole-matter.ts', 'const thick = Math.max(0,', 'const thick = Math.max(1,', 'keep'],
  side: ['whole-near.ts', 'seen[2] = Z * cp + y * sp;', 'seen[2] = Z * cp - y * sp;', 'near'],
  seam: ['whole-grains.ts', 'return from - BOX * Math.round(from / BOX) + (one', 'return from + (one', 'box'],
  gap: ['whole-grains.ts', 'if (here <= 5) continue;', 'if (here <= 5 || X === side - 1) continue;', 'box'],
  inks: ['whole-paint.ts', 'WARM.heat, WARM.cold, ...ground', 'WARM.heat, 2 * WARM.cold, ...ground', 'same'],
};
const planted = opt('--plant');
const plant = planted === null ? null : PLANTS[planted];
const only = opt('--only') ?? (plant === null ? null : plant[3]);
const e = block(plant === null ? null : (file, source) => {
  if (!file.replaceAll('\\', '/').endsWith(`/cyclical/${plant[0]}`)) return source;
  const text = source.replace(/\r\n/g, '\n');
  assert.equal(text.split(plant[1]).length, 2, `the plant ${planted} has no place in ${plant[0]}`);
  return text.replace(plant[1], () => plant[2]);
});
const J = e.lib('cyclical/whole-journey.ts'), D = e.lib('cyclical/whole-door.ts'), B = e.lib('cyclical/block-door.ts'), P = e.lib('cyclical/whole-points.ts'), X = e.lib('cyclical/whole-paint.ts'), L = e.lib('cyclical/whole-ink.ts'), V = e.lib('cyclical/whole-view.ts');
const count_ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) n += a[i] !== b[i] ? 1 : 0; return n; };
const claims = {};
const claim = (name, act) => { if (only === null || only === name) claims[name] = act; };
const count = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) n += a[i] !== b[i] ? 1 : 0; return n; };

const lookingAt = (eye, z) => ({ ...eye, at: [eye.at[0], eye.at[1], z] });
/** A body: points about a few threads. */
function bodyOf(n, many = 60_003) {
  const at = new Int16Array(many * 3 * P.MOMENTS), thick = new Uint8Array(many * P.MOMENTS), share = new Uint8Array(many), hot = new Uint8Array(many), random = dice(11);
  for (let i = 0; i < many; i += 1) {
    const [a, r, u] = [random() * 6.283, random(), random() * 2 - 1];
    share[i] = 40 + random() * 200;
    hot[i] = random() * 240;
    for (let k = 0; k < P.MOMENTS; k += 1) {
      const o = (k * many + i) * 3, near = 0.8 - 0.1 * k;
      at[o] = Math.cos(a) * r * near * P.UNIT;
      at[o + 1] = u * 0.7 * near * P.UNIT;
      at[o + 2] = Math.sin(a) * r * near * P.UNIT;
      thick[k * many + i] = 40 + random() * 150;
    }
  }
  return { off: [0.1, -0.05], n, count: many, grow: Float32Array.from([0.05, 0.1, 0.2, 0.4]), at, thick, share, hot };
}
/** At the whole map, the body at hand. */
function atMap(f = 0.45) {
  const s = sky(e, { engine: J.wholeEngine, f, ground: 0xff1e1a17 });
  s.step(3);
  s.act('survey');
  s.step(120);
  const out = J.outOf(s.state);
  Object.assign(out.bodies, { here: bodyOf(s.state.cosmos.n), asked: s.state.cosmos.n });
  return { ...s, out };
}
/** How far out of the map one is: the logarithm of how many times its width (0: at it). */
const outBy = (s) => (s.out.road === null ? 0 : Math.log((s.out.road.wide * J.chartOf(s.state, s.env).per) / s.env.w));
const roll = (s, name, times) => { for (let i = 0; i < times; i += 1) { s.act(name); s.step(15); } s.step(150); };
/** The map looked at for a while: what it eases from picture to picture (its holes at the seam) has come to rest, as it has for whoever looks. */
const settled = (s) => { for (let i = 0; i < 40; i += 1) { s.step(1); s.draw(); } return s.draw(); };
/** OMEGA's own picture of the same moment, without what the whole keeps. */
const own = (s) => { s.pixels.fill(0); B.omegaDoor.render(s.state, s.values, s.pixels, e.palette, s.env); return s.pixels.slice(); };

claim('off', () => {
  const [a, b] = [B.omegaDoor, D.wholeDoor].map((engine) => { const s = sky(e, { engine }); s.step(3); s.act('survey'); s.step(100); s.act('wheel-out'); s.step(30); return s.draw(); });
  assert.equal(count(a, b), 0, 'the door without its switch draws another picture');
  assert.ok(a.some((v) => v !== 0), 'the picture is empty');
});
claim('sheet', () => {
  const s = atMap();
  const map = own(s), { w, h, ground } = s.env, chart = J.chartOf(s.state, s.env);
  const sheet = X.sheetOf(map.slice(), chart, w, h, ground);
  assert.ok(sheet.count > 2000, `only ${sheet.count} lit cells on the map`);
  const got = new Uint32Array(w * h);
  X.laidOn(X.newPicture(), got, w, h, { body: null, grown: 0.1, eye: V.eyeOf(chart, V.newPose(), h), layer: 0.03, light: 0, lit: 1, left: 0.6, maps: 1, sheet, ground: [0, 8, 16].map((k) => (ground >>> k) & 255), still: false });
  const want = map.map((v) => (v === 0 ? ground : v));
  assert.equal(count(want, got), 0, 'the map carried out is not the map, cell for cell');
});
claim('way', () => {
  const s = atMap();
  const before = settled(s);
  assert.equal(count(before, own(s)), 0, 'at the map it is not OMEGA\'s own picture');
  roll(s, 'wheel-out', 1);
  assert.ok(outBy(s) > 0.1, 'one roll out of the map did nothing');
  roll(s, 'wheel-out', 9);
  const far = V.farOf(J.chartOf(s.state, s.env).per, s.env.h);
  assert.ok(Math.abs(outBy(s) - far) < 1e-3, `rolled out, one stands at ${outBy(s)}, not ${far}`);
  const shape = s.draw(), leans = s.out.road.turn;
  assert.ok(count(shape, before) > 20_000, 'the shape is the map still');
  s.env.pointer = { x: 200, y: 100, down: true };
  s.step(1);
  for (let i = 1; i <= 12; i += 1) { s.env.pointer = { x: 200 - i * 6, y: 100, down: true }; s.step(1); }
  s.env.pointer = { x: 128, y: 100, down: false };
  s.step(60);
  assert.ok(Math.abs(s.out.road.turn - leans) > 0.5, 'the hand did not turn it');
  assert.ok(count(s.draw(), shape) > 5000, 'turned, it is the same picture');
  s.env.pointer = null;
  // In again: on into the web, as near as there are points for, and never the map.
  // (Once the turn let go of has come to rest.)
  s.step(240);
  const turned = s.out.road.turn;
  roll(s, 'wheel-in', 14);
  assert.ok(s.out.road !== null && Math.abs(s.out.road.wide - 0.5) < 1e-3, `rolled in, one stands at ${s.out.road?.wide} of a map`);
  assert.equal(s.out.road.turn, turned, 'the way in turns it');
  assert.ok(s.draw().filter((v) => (v & 255) > 60).length > 300, 'within the web there is nothing to be seen');
  s.act('survey');
  s.step(120);
  assert.equal(s.out.road, null, 'W does not bring one home');
  assert.equal(count(settled(s), own(s)), 0, 'home by W the picture is not OMEGA\'s own');
  // Out a little and back, before the slice has opened.
  roll(s, 'wheel-out', 2);
  assert.ok(outBy(s) > 0.3 && s.out.open < 1, 'it does not go out a second time');
  for (let i = 0; i < 4 && s.out.road !== null && s.out.to > Math.log(s.env.w / J.chartOf(s.state, s.env).per); i += 1) { s.act('wheel-in'); s.step(15); }
  s.step(150);
  assert.equal(s.out.road, null, 'rolled back at once, one is not home');
  assert.equal(count(settled(s), own(s)), 0, 'home again the picture is not OMEGA\'s own');
  // (The bars of the page, or a slid chart: the same place in the window.)
});
claim('law', () => {
  const near = sky(e, { engine: J.wholeEngine });
  near.step(3);
  near.act('wheel-in');
  near.step(60);
  near.act('wheel-out');
  near.step(5);
  assert.equal(J.outOf(near.state).road, null, 'it went out from where the map was not whole');
  const none = atMap();
  Object.assign(none.out.bodies, { here: null, failed: true, asked: none.state.cosmos.n });
  none.act('wheel-out');
  none.step(40);
  assert.equal(none.out.road, null, 'it went out to a universe that has no body');
});
claim('fog', () => {
  for (const [f, lit] of [[0.03, true], [0.065, true], [0.88, false]]) {
    const s = atMap(f);
    roll(s, 'wheel-out', 9);
    assert.ok(outBy(s) > 1, `at ${f} of the hour one can't go out`);
    const { w, h } = s.env, pixels = s.draw(), dark = 0xff050703;
    const at = (x, y) => pixels[Math.floor(y * h) * w + Math.floor(x * w)];
    assert.ok([at(0.03, 0.04), at(0.97, 0.04), at(0.03, 0.96)].every((v) => v === dark), `at ${f} there is something beside the ball`);
    let on = 0;
    for (let y = Math.floor(h * 0.45); y < h * 0.55; y += 1) for (let x = Math.floor(w * 0.47); x < w * 0.53; x += 1) on += pixels[y * w + x] !== dark ? 1 : 0;
    assert.equal(on > 100, lit, `at ${f} the ball is ${lit ? 'not there' : 'there'}`);
  }
  // Through the turn of a cycle.
  const s = atMap(0.95);
  roll(s, 'wheel-out', 9);
  const was = s.state.cosmos.n;
  s.at(1.02);
  s.step(30);
  assert.equal(s.state.cosmos.n, was + 1, 'the cycle did not turn');
  assert.ok(outBy(s) > 1, 'the turn of the cycle sent one home');
  assert.ok(s.draw().some((v) => (v & 255) > 120), 'the next opening is dark from outside');
});
claim('same', () => {
  const [w, h] = [300, 170], body = bodyOf(500), chart = { x: 0.1, y: -0.05, per: 300 };
  // (At the map, at the whole, and looking at a place before the sheet.)
  for (const [k, z] of [[0.15, 0], [V.farOf(chart.per, h), 0], [0.9, -0.31]]) {
    // (A moment that is no half between two: there a thickness stands on the edge between two steps, and single numbers and double ones round it each their own way.)
    const ask = { body: { ...body }, grown: 0.157, eye: lookingAt(V.eyeOf(chart, { k, turn: 0.4, tip: 0.2 }, h), z), layer: V.layerAt(k), light: 1, lit: 1, left: 0.6, maps: 0, sheet: null, ground: [3, 7, 5], still: true };
    const p = X.newPicture();
    X.laidOn(p, new Uint32Array(w * h), w, h, ask);
    assert.notEqual(p.kernel, null, 'there is no kernel');
    const plain = new Uint32Array(w * h * 4);
    X.layPlain(plain, body, 0, body.count, ask.grown, ask.eye, ask.layer, w, h);
    let [off, all, other] = [0, 0, 0];
    for (let i = 0; i < w * h; i += 1) { const [a, b] = [plain[i * 4], p.front.cells[i * 4]]; all += a; off += Math.abs(a - b); other += a > 0 !== b > 0 ? 1 : 0; }
    // (Single numbers against double ones: a point on a cell's very edge may fall beside it.)
    assert.ok(all > 0 && off / all < 0.004, `the kernel lays ${((off / all) * 100).toFixed(2)} in 100 of the light elsewhere`);
    // (And from the same whole numbers the same picture, to the last cell.)
    const inked = new Uint32Array(w * h);
    X.tonePlain(p.front.cells, inked, w, h, 1, 1, [3, 7, 5]);
    assert.ok(inked.some((v) => (v & 255) > 40), 'the picture is dark');
    assert.equal(count(inked, p.web), 0, 'the kernel makes another picture of the same numbers');
  }
});
claim('laws', () => {
  // One unit and the whole scale, as they were meant: each level says the doublings, the tone and the ink of the light in it.
  for (const units of [1, 37, 900, 4096, 70_001, 2 ** 21, 2 ** 25]) {
    const i = L.levelOf(units) * 4, lg = Math.log2(units / L.SCALE.unit + 0.02), t = Math.max(0, Math.min(1, (lg - L.SCALE.thin) / (L.SCALE.top - L.SCALE.thin)));
    assert.ok(Math.abs(L.LEVELS[i] / 1024 - 6 - lg) < 0.03, `${units} units lie at ${(L.LEVELS[i] / 1024 - 6).toFixed(3)}, not ${lg.toFixed(3)}`);
    assert.ok(Math.abs(L.LEVELS[i + 3] / 64 - 0.9 * 256 * t) < 1.5, `the ink of ${units} units`);
  }
  // Whatever order the points come in.
  const [w, h] = [300, 170], body = bodyOf(500, 20_000), eye = V.eyeOf({ x: 0, y: 0, per: 300 }, { k: V.farOf(300, h), turn: 0.4, tip: 0.2 }, h), sums = [0, 1].map(() => new Uint32Array(w * h * 4));
  X.layPlain(sums[0], body, 0, body.count, 0.157, eye, 2, w, h);
  for (let i = body.count; i > 0; i -= 1000) X.layPlain(sums[1], body, i - 1000, i, 0.157, eye, 2, w, h);
  assert.equal(count(...sums), 0, 'laid in another order it is another picture');
  assert.ok(sums[0].some((v) => v > 0), 'nothing was laid');
});
claim('road', () => {
  const R = e.lib('cyclical/whole-road.ts'), [w, h] = [600, 323], free = { mid: 150, high: 290 }, full = R.fullOf(w, free), near = (a, b, by, what) => assert.ok(Math.hypot(...a.map((v, c) => v - b[c])) < by, `${what}: ${a.map((v) => v.toFixed(4))} and not ${b.map((v) => v.toFixed(4))}`);
  const start = { at: [0, 0, 0], wide: full, turn: 0.7, tip: -0.4 }, goal = [0.21, -0.17, 0.3];
  // A place and its cell are each other's.
  const eye = R.eyeOn({ ...start, at: [0.1, 0.2, -0.1], wide: 0.4 }, w, h, free), cell = R.seenAt(goal, eye, w, h);
  near(R.placeAt(...cell, eye, w, h), goal, 1e-9, 'a place is not where its cell says');
  // In, step by step, turned or not: it stays where it was in the window.
  let road = start;
  const stands = R.seenAt(goal, R.eyeOn(road, w, h, free), w, h);
  for (const wide of [2, 1, 0.5, 0.2, 1 / 16]) {
    road = R.toward(road, goal, wide);
    near(R.seenAt(goal, R.eyeOn(road, w, h, free), w, h).slice(0, 2), stands.slice(0, 2), 1e-6, `at ${wide} of a map the place has slid`);
  }
  // Out again: at every width where one was on the way in.
  let back = road;
  for (const wide of [0.1, 0.5, 1, 2, full]) {
    back = R.outward(back, wide, full);
    near(back.at, R.toward(start, goal, wide).at, 1e-9, `out again, at ${wide}, one is elsewhere`);
  }
  // A thread before and a knot behind it under one pointer: the knot has the most light, and its depth is found.
  const side = 32, gap = 2 / side, home = [], places = [], thick = [], random = dice(5);
  const put = (x, y, z, b) => { const at = [x, y, z], own = at.map((v) => Math.max(0, Math.min(side - 1, Math.round((v + 1) / gap - 0.25)))); home.push(own[0] | (own[1] << 10) | (own[2] << 20)); places.push(at.map((v, c) => Math.round((v - ((own[c] + 0.25) * gap - 1)) * 1024))); thick.push(b); };
  for (let i = 0; i < 4000; i += 1) put(random() * 1.2 - 0.6, 0.1 + random() * 0.01, -0.35, 70);
  for (let i = 0; i < 4000; i += 1) put(0.1 + random() * 0.02, 0.1 + random() * 0.02, 0.3 + random() * 0.02, 130);
  const count = home.length, dots = new Uint32Array(count * 2 * P.MOMENTS);
  for (let k = 0; k < P.MOMENTS; k += 1) for (let i = 0; i < count; i += 1) { dots[(k * count + i) * 2] = (places[i][0] & 65535) | (places[i][1] << 16); dots[(k * count + i) * 2 + 1] = (places[i][2] & 65535) | (thick[i] << 16); }
  const matter = { n: 1, side, gap, step: 1 / 1024, grow: Float32Array.from([0.05, 0.1, 0.2, 0.4]), off: [0, 0], count, home: Uint32Array.from(home), which: new Int32Array(0), dots, pieces: new Uint32Array(0) };
  const from = R.eyeOn({ at: [0, 0, 0], wide: 1.5, turn: 0, tip: 0 }, w, h), knot = [0.11, 0.11, 0.31], [x, y] = R.seenAt(knot, from, w, h);
  near(R.pickAt(matter, 0.15, x, y, from, w, h) ?? [9, 9, 9], knot, 0.09, 'what the pointer is on');
  assert.equal(R.pickAt(matter, 0.15, 590, 310, from, w, h), null, 'there is something where nothing is');
});
/** A box of cloth with waves that close on themselves, `side` dots each way, its first dot `by` dots on. */
const boxOf = (side, by = 0, n = 500) => { const count = side ** 3, TAU = 2 * Math.PI, gone = Array.from({ length: P.MOMENTS }, (_, k) => { const g = new Int16Array(count * 3); for (let z = 0, i = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1, i += 1) { const [a, b, c] = [x + by, y, z].map((v) => (TAU * v) / side); g[i * 3] = 1024 * 0.02 * (k + 1) * Math.sin(3 * a + b); g[i * 3 + 1] = 1024 * 0.02 * (k + 1) * Math.sin(2 * b + c); g[i * 3 + 2] = 1024 * 0.02 * (k + 1) * Math.sin(4 * c + a); } return g; }); return { off: [0, 0], n, side, unit: 1024, grow: Float32Array.from([0.05, 0.1, 0.2, 0.4]), count, gone, hot: new Uint8Array(count), which: Int32Array.from({ length: count }, (_, i) => i) }; };
claim('box', () => {
  const M = e.lib('cyclical/whole-matter.ts'), G = e.lib('cyclical/whole-grains.ts'), R = e.lib('cyclical/whole-road.ts'), side = 32, [w, h] = [300, 162], table = (by) => boxOf(side, by);
  const still = (matter, x, n = 1) => G.layGrains({ ...matter, n }, { grown: 0.15, eye: R.eyeOn({ at: [x, 0.1, -0.2], wide: 0.8, turn: 0.3, tip: 0.2 }, w, h), w, h, lit: 1, left: 0.6, ground: [0, 0, 0], noDots: true }).sums;
  const [here, rolled] = [M.matterOf(table(0)), M.matterOf(table(side / 2))], half = (s, from) => { let sum = 0; for (let y = 0; y < h; y += 1) for (let x = 0; x < w / 2; x += 1) sum += s[(y * w + x + from) * 4]; return sum; };
  assert.equal(count_(still(here, 1), still(here, 3)), 0, 'gone once round, one sees something else');
  // (Threads have other numbers in the rolled one: one pair alone scatters by 3 to 5 in a hundred. So six universes together; twelve of them stood at 0.974 and 1.000, sure to 0.018 and 0.010.)
  const sums = [0, 0, 0, 0];
  for (let n = 1; n <= 6; n += 1) [still(here, 1, n), still(rolled, 0, n)].forEach((s, i) => [0, w / 2].forEach((from, j) => void (sums[i * 2 + j] += half(s, from))));
  for (const j of [0, 1]) assert.ok(Math.abs(sums[j] / sums[2 + j] - 1) < 0.06, `across the seam one half of the window has ${(sums[j] / sums[2 + j]).toFixed(3)} of its light`);
});
claim('near', () => {
  const M = e.lib('cyclical/whole-matter.ts'), N = e.lib('cyclical/whole-near.ts'), R = e.lib('cyclical/whole-road.ts'), BC = e.lib('cyclical/block-cut.ts'), SV = e.lib('cyclical/survey.ts'), DV = e.lib('cyclical/dive.ts'), RA = e.lib('cyclical/rails.ts'), LI = e.lib('cyclical/whole-lives.ts');
  const s = sky(e, { engine: J.wholeEngine, f: 0.45, ground: 0xff1e1a17 });
  s.step(3);
  s.act('survey');
  s.step(120);
  const { cosmos } = s.state, { n, u } = cosmos, { w, h } = s.env, table = boxOf(128, 0, n), matter = M.matterOf(table), at = [0.6, -0.55, 0.7], f = cosmos.rails.f, { burn } = RA.constantsOf(u, n);
  const eyes = [[0, 0], [0.9, 0.4]].map(([turn, tip]) => R.eyeOn({ at, wide: 1 / 16, turn, tip }, w, h));
  const began = performance.now(), [one, other] = eyes.map((eye) => N.sliceRound(matter, eye, f, 17_500, burn)), took = (performance.now() - began) / 2;
  assert.ok(one.galaxies.count > 9000, `only ${one.galaxies.count} galaxies about the place`);
  // From two sides: who is near the place in the one is so in the other, as far from it, and is the same galaxy.
  const off = ({ galaxies: g }, j) => Math.hypot(g.x[j] - 0.5, g.v[j], g.w[j]), by = new Map(Array.from(other.galaxies.cell, (cell, j) => [cell, j]));
  let [met, same] = [0, 0];
  for (let j = 0; j < one.galaxies.count; j += 1) { if (off(one, j) > 0.019) continue; met += 1; const k = by.get(one.galaxies.cell[j]); if (k !== undefined && Math.abs(off(one, j) - off(other, k)) < 1e-5 && one.galaxies.kind[j] === other.galaxies.kind[k] && one.galaxies.ignite[j] === other.galaxies.ignite[k]) same += 1; }
  assert.ok(met > 5 && met === same, `of ${met} galaxies near the place ${same} are the same from another side`);
  // Each stands where its own piece of cloth has it (asked of `whole-lives.ts`, one alone), at the two moments about this hour.
  const moment = P.momentOf(table.grow, 2 * RA.movesAt(n, f)), k = Math.min(P.MOMENTS - 2, Math.floor(moment)), part = moment - k, near = (d) => d - 2 * Math.round(d / 2);
  for (let j = 0; j < 200; j += 1) { const a = N.addressOf(one.galaxies.cell[j]), grain = LI.grainAt(table, { n, ...a }); const p = [0, 1, 2].map((c) => near(grain.at[k * 3 + c] + (grain.at[(k + 1) * 3 + c] - grain.at[k * 3 + c]) * part - at[c])); assert.ok(Math.hypot(p[0] - (one.galaxies.x[j] - 0.5), p[1] - one.galaxies.v[j], p[2] - one.galaxies.w[j]) < 2e-3, 'a galaxy is not where its cloth is'); }
  // Made a map, and into the one in its middle.
  const first = { cycle: cosmos.cycle, rails: cosmos.rails }, cut = BC.makeCut(first, one);
  Object.assign(cosmos, { cycle: cut.cycle, rails: cut.rails, gooCell: new Int32Array(cut.cycle.goo.n) });
  SV.webInstead(s.state, s.values, s.env, { x: 0.5, y: 0.25, z: 16 });
  s.step(3);
  assert.ok(s.draw().filter((v) => v !== 0 && v !== s.env.ground).length > 60, 'the map about the place is empty');
  let dot = -1;
  for (const [cell, i] of cut.slots) if (cosmos.rails.matterIn[i] !== 1 && Math.abs(cosmos.rails.matterX[i] - 0.5) < 0.03 && Math.abs(cosmos.rails.matterY[i] - 0.25) < 0.03 && cosmos.cycle.ignite[i] < cosmos.rails.t) { dot = i; void cell; break; }
  assert.ok(dot >= 0, 'no lit galaxy near the middle');
  DV.dive(s.state, dot, s.values, s.env);
  s.step(400);
  assert.equal(s.state.rung, 'galaxy', 'one does not get into it');
  assert.equal(s.state.seed, BC.cellSeed(u, n, cut.cells[dot]), 'it is another galaxy than its address says');
  assert.ok((s.state.sky ?? []).length > 3, `its night sky has ${s.state.sky?.length ?? 0} galaxies`);
  const within = s.draw().filter((v) => v !== 0 && v !== s.env.ground).length;
  assert.ok(within > 60, `within it there are ${within} lit cells`);
  SV.letGalaxyGo(s.state, s.values, s.env);
  assert.equal(s.state.rung, 'cosmos', 'one does not get out of it');
  Object.assign(cosmos, { cycle: first.cycle, rails: first.rails, gooCell: new Int32Array(first.cycle.goo.n) });
  SV.chartAgain(s.state, s.values, s.env, { x: 0.5, y: 0.25 });
  s.step(5);
  assert.ok(SV.charted(s.state), 'the chart does not stand again');
  console.log(`     ${one.galaxies.count} galaxies and ${one.dust.count} grains about a place, made in ${Math.round(took)} ms; ${met} within a cut's thickness of it, all the same from another side`);
});
claim('into', () => {
  const s = atMap(), { cosmos } = s.state, M = e.lib('cyclical/whole-matter.ts'), R = e.lib('cyclical/whole-road.ts'), SV = e.lib('cyclical/survey.ts'), its = cosmos.cycle;
  // (A card that draws nothing, and keeps what it was asked for last.)
  let asked = null;
  const card = { lost: false, ms: () => 0, took: [], points: 0, put() {}, size() {}, dispose() {}, draw: (ask) => { asked = ask; }, picture: () => ({ then: () => ({ catch: () => ({ finally: (then) => then() }) }) }) };
  Object.assign(s.out, { drawer: { state: 'card', why: '', card, matter: null, at: 0, of: '', sheet: null } });
  Object.assign(s.out.bodies, { here: null, cloth: M.matterOf(boxOf(128, 0, cosmos.n)), wants: 'cloth', asked: cosmos.n });
  roll(s, 'wheel-out', 9);
  assert.ok(J.standsWhole(s.state, s.env), 'all the way out one does not stand at the whole');
  s.env.pointer = { x: 150, y: 70, down: false };
  for (let i = 0; i < 22 && s.out.visit === null; i += 1) { s.act('wheel-in'); s.step(25); }
  assert.ok(s.out.visit !== null, `at ${s.out.road?.wide} of a map one goes no farther in`);
  // THE IRIS: before something that burns out it closes until it does not, and opens again.
  const { HAND } = e.lib('cyclical/whole-hand.ts');
  s.draw();
  const bright = asked.gain;
  HAND.glare = 0.5;
  s.step(40);
  s.draw();
  assert.ok(asked.gain < bright / 4, `half of it is white, and the light goes from ${bright} to ${asked.gain}`);
  HAND.glare = 0;
  s.step(120);
  s.draw();
  assert.ok(s.out.iris === 0, `and it stays ${s.out.iris} doublings closed`);
  const before = s.out.visit.base;
  assert.ok(Math.abs(before.wide - R.ROAD.least) < 0.005, `the map of the place begins at ${before.wide} of a map`);
  for (let i = 0; i < 10; i += 1) { s.step(6); s.draw(); }
  assert.ok(s.out.visit.shown === 1 && !SV.charted(s.state) && cosmos.cycle !== its, 'the web has not taken over');
  assert.ok(s.out.road.wide < before.wide, 'the roll that led there went nowhere');
  const beneath = asked.light;
  // (And its galaxies come through, drawn by the laws themselves: the eye stands so near that by another measure it has passed them.)
  const { sheet: laid } = e.lib('cyclical/whole-grains.ts').layGrains({ ...s.out.bodies.cloth, pieces: new Uint32Array(0) }, asked);
  let come = 0;
  for (let i = 3; i < laid.length; i += 4) come += laid[i] > 0 ? 1 : 0;
  assert.ok(come > asked.sheet.its.count * 0.9, `of ${asked.sheet.its.count} lit cells of the map of the place ${come} come through`);
  assert.ok(s.out.road.wide < 1 / 16 && s.out.road.wide > 1 / 24 && asked.maps === 1 && asked.sheet?.faces === true && beneath > 0.3, `at ${s.out.road.wide} of a map the threads beneath the galaxies have ${beneath} of their light`);
  for (let i = 0; i < 2; i += 1) { s.act('wheel-in'); s.step(40); s.draw(); }
  assert.ok(asked.light < beneath, 'nearer in they have as much');
  for (let i = 0; i < 2; i += 1) { s.act('wheel-out'); s.step(40); s.draw(); }
  assert.ok(s.out.visit !== null, 'two notches out it is over already');
  assert.ok(!J.standsWhole(s.state, s.env), 'from in there one is said to stand at the whole');
  for (let i = 0; i < 6 && s.out.visit !== null; i += 1) { s.act('wheel-out'); s.step(30); s.draw(); }
  s.step(60);
  assert.equal(s.out.visit, null, 'rolled out again one is still on the map of the place');
  assert.ok(cosmos.cycle === its && SV.charted(s.state), 'the universe is not its own again');
  assert.ok(s.out.road !== null && s.out.road.wide > before.wide * 0.9 && Math.hypot(...s.out.road.at.map((v, c) => v - before.at[c])) < 0.05, `out again one stands elsewhere: ${JSON.stringify(s.out.road)}`);
  // THE ONE DARK is told to the card, where the page has asked for it: one of it from outside, as large as the law says; and of its copies none that only stands before the cut.
  const O = e.lib('cyclical/one-dark.ts'), { ONE_CENTRE } = e.lib('cyclical/ending-switch.ts'), had = O.CENTRES[cosmos.n];
  assert.equal(asked.dark ?? null, null, 'there is a dark that nobody asked for');
  O.CENTRES[cosmos.n] = [0, 0, 0];
  ONE_CENTRE.on = true;
  const eyeWas = asked;
  for (let i = 0; i < 12; i += 1) s.act('wheel-out');
  s.step(200);
  s.at(45 / 60);
  s.step(3);
  s.draw();
  assert.ok(asked !== eyeWas && asked.dark?.at.length === 1 && Math.abs(asked.dark.r - O.reachBy(45)) < 0.02, `at 45:00 from outside the card is told of ${asked.dark?.at.length ?? 'no'} dark, ${asked.dark?.r} wide, and not ${O.reachBy(45)}`);
  assert.ok(asked.light > 0.99, 'and it dims all the rest besides');
  // Once it fills what is drawn of the whole, the corner says that there is still light inside, and the wheel leads to it.
  const late = () => J.wholeEngine.meters(s.state, s.values, s.env).find((m) => m.id === 'whole-late')?.value;
  assert.equal(late(), 0, 'at 45:00 it says that no light comes out');
  s.at(49 / 60);
  s.step(3);
  assert.equal(late(), 1, 'at 49:00 it does not say so');
  s.env.pointer = { x: 90, y: 60, down: false };
  s.act('wheel-in');
  s.step(2);
  assert.ok(s.out.goal !== null && Math.hypot(...s.out.goal.place.map((v) => Math.abs(v) - 1)) < 1e-6, `the wheel leads to ${s.out.goal?.place} and not to the last light`);
  s.act('wheel-out');
  s.step(60);
  ONE_CENTRE.on = false;
  O.CENTRES[cosmos.n] = had;
  s.at(0.4);
  s.step(3);
  s.env.pointer = { x: 150, y: 70, down: false };
  for (let i = 0; i < 22 && s.out.visit === null; i += 1) { s.act('wheel-in'); s.step(25); }
  // And from in there by W.
  for (let i = 0; i < 6 && s.out.visit === null; i += 1) { s.act('wheel-in'); s.step(40); }
  assert.ok(s.out.visit !== null, 'a second time it does not go in');
  s.step(50);
  s.act('survey');
  s.step(60);
  assert.ok(s.out.road === null && s.out.visit === null && cosmos.cycle === its && SV.charted(s.state), 'W does not lead to the whole map from in there');
  assert.equal(count(settled(s), own(s)), 0, 'and the map is not as it was');
});
claim('one', () => {
  const O = e.lib('cyclical/one-dark.ts'), random = dice(3), centre = [0.7, 0.5, 0.8], places = Array.from({ length: 40_000 }, () => [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1]);
  let was = -1;
  for (let m = 35; m <= 51; m += 0.05) { const r = O.reachBy(m); assert.ok(r >= was - 1e-9, `at ${m.toFixed(2)} it is smaller than before`); was = r; }
  for (const m of [44, 47, 48.5, 50, 50.5]) { const r = O.reachBy(m), held = places.filter((p) => O.wayTo(centre, p).off < r).length / places.length; assert.ok(Math.abs(held - O.takenBy(m)) < 0.012, `at ${m} it says ${O.takenBy(m).toFixed(3)} and holds ${held.toFixed(3)}`); }
  for (const p of places.slice(0, 200)) { const { off } = O.wayTo(centre, p); assert.ok(off <= Math.sqrt(3) + 1e-9, 'a place is farther off than there is room'); const m = O.minuteAt(off); if (m < 50.69 && m > 40) assert.ok(Math.abs(O.reachBy(m) - off) < 2e-3, `${off.toFixed(3)} off, it is had at ${m.toFixed(2)}, when the dark reaches ${O.reachBy(m).toFixed(3)}`); }
  const last = O.wayTo(centre, O.lastOf(centre)).off; assert.ok(Math.abs(last - Math.sqrt(3)) < 1e-9, 'the last place is not the farthest');
  let before = 0;
  for (let off = 1.0001; off < 1.2; off += 0.0005) { const now = O.fallenTo(off, 1); assert.ok(now > 1 && now <= off && now > before, `what stood ${off.toFixed(4)} off falls to ${now.toFixed(4)}`); before = now; }
});
claim('dark', () => {
  // The ball holds the share it was told, nothing is lit where it is nor behind it, and the kernel lays what the plain sums lay.
  const K = e.lib('cyclical/whole-dark.ts');
  const [w, h] = [300, 170], body = bodyOf(500), chart = { x: 0, y: 0, per: 300 }, at = { x: 0.15, y: -0.05 }, grown = 0.157;
  let was = 0;
  for (const inside of [0.03, 0.24, 0.66, 0.98]) {
    const ball = K.ballOf(body, grown, { ...at, inside });
    assert.ok(ball.r > was, 'with more in it the dark is no larger');
    was = ball.r;
    const k = Math.max(0, Math.min(2, Math.floor(P.momentOf(body.grow, grown)))), f = P.momentOf(body.grow, grown) - k;
    let [held, all] = [0, 0];
    for (let i = 0; i < body.count; i += 1) {
      const is = (q) => { const [a, b] = [body.at[(k * body.count + i) * 3 + q], body.at[((k + 1) * body.count + i) * 3 + q]]; return (a + (b - a) * f) / P.UNIT; };
      all += body.share[i];
      if (Math.hypot(is(0) + body.off[0] - at.x, is(1) + body.off[1] - at.y, is(2)) < ball.r) held += body.share[i];
    }
    assert.ok(Math.abs(held / all - inside) < 0.02, `told ${inside} of everything, it holds ${(held / all).toFixed(3)}`);
    const eye = V.eyeOf(chart, { k: V.farOf(chart.per, h), turn: 0.4, tip: 0.2 }, h, undefined, 1, body.off);
    const ask = { body: { ...body }, grown, eye, layer: 2, light: 1, lit: 1, left: 0.3, maps: 0, sheet: null, ground: [3, 7, 5], still: true, dark: ball };
    const p = X.newPicture();
    X.laidOn(p, new Uint32Array(w * h), w, h, ask);
    const plain = new Uint32Array(w * h * 4);
    X.layPlain(plain, body, 0, body.count, grown, eye, 2, w, h, ball);
    let [off, sum, behind] = [0, 0, 0];
    // (The dark's own middle as the eye has it: in the cells well within it, what is lit stands before it.)
    const [bx, by] = [ball.x - eye.at[0], ball.y - eye.at[1]];
    const [cx, cy, cz] = [bx * eye.cosTurn, by * eye.cosTip + bx * eye.sinTurn * eye.sinTip, eye.far - bx * eye.sinTurn * eye.cosTip + by * eye.sinTip];
    for (let i = 0; i < w * h; i += 1) {
      const [a, b] = [plain[i * 4], p.front.cells[i * 4]];
      sum += a;
      off += Math.abs(a - b);
      const [px, py] = [((i % w) + 0.5 - w / 2) / (eye.per * eye.far), (Math.floor(i / w) + 0.5 - h / 2) / (eye.per * eye.far)];
      const t = (px * cx + py * cy + cz) / Math.hypot(px, py, 1);
      if (a > 0 && cx * cx + cy * cy + cz * cz - t * t < (ball.r * 0.9) ** 2 && (plain[i * 4 + 2] / a) * (256 / 255) * L.SCALE.deepOver + L.SCALE.deepFrom > cz - eye.far) behind += 1;
    }
    assert.ok(sum > 0 && off / sum < 0.006, `the kernel lays ${((off / sum) * 100).toFixed(2)} in 100 of the light elsewhere`);
    assert.equal(behind, 0, 'something shows from behind the dark');
  }
  assert.equal(K.ballOf(body, grown, { ...at, inside: 0 }), null, 'nothing in it, and yet it is there');
});
claim('hour', () => {
  // (Told, not judged: how strongly it burns through the hour.)
  const s = sky(e, {});
  const said = [];
  for (const f of [0.1, 0.2, 0.25, 0.3, 0.33, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.84]) { s.at(f); s.step(2); said.push(`${Math.round(f * 60)}:00 ${s.state.cosmos.rails.frictionNow.toFixed(2)}/${s.state.cosmos.rails.potentialLeft.toFixed(2)}`); }
  console.log(`     burning / left: ${said.join(' · ')}`);
});
claim('keep', () => {
  // What is laid by in a browser is shown there for good: so whoever changes what is made of a file has to give it another number (`whole-keep.ts`).
  const { MADE } = e.lib('cyclical/whole-keep.ts'), M = e.lib('cyclical/whole-matter.ts'), sum = require('node:crypto').createHash('sha1'), cloth = M.matterOf(boxOf(24, 0, 5)), points = P.strew(boxOf(24, 0, 5));
  for (const list of [cloth.home, cloth.which, cloth.dots, cloth.pieces, points.at, points.thick, points.share, points.hot]) sum.update(Buffer.from(list.buffer, list.byteOffset, list.byteLength));
  const of = `${sum.digest('hex').slice(0, 12)} ${Object.keys(cloth).sort().join()}`;
  assert.equal(of, MADE.of, `what is made of a file is another than the one numbered ${MADE.as}: give MADE.as the next number, and MADE.of: ${of}`);
});
claim('file', () => {
  assert.equal(P.readTable(new ArrayBuffer(10)), null);
  assert.equal(P.readTable(new Uint8Array(5000).fill(60).buffer), null);
});

let red = 0;
for (const [name, act] of Object.entries(claims)) {
  const t = performance.now();
  try {
    act();
    console.log(`ok   ${name} (${Math.round(performance.now() - t)} ms)`);
  } catch (error) {
    red += 1;
    console.log(`RED  ${name}: ${error.message.split('\n')[0]}${plant === null ? `\n${error.stack.split('\n').slice(1, 5).join('\n')}` : ''}`);
  }
}
if (Object.keys(claims).length === 0) throw new Error('no claim by that name');
if (plant !== null) {
  console.log(red > 0 ? `ok: the plant ${planted} was seen` : `NOT SEEN: ${planted}`);
  process.exit(red > 0 ? 0 : 1);
}
process.exit(red > 0 ? 1 : 0);
