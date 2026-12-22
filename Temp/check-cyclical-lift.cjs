/**
 * CYCLICAL OMEGA's web in depth (DIVE part 3, `app/lib/backdrops/cyclical/lift.ts`). Held:
 *   1. at zoom 2 and under the web is the flat map: every galaxy where it was, at its own size and light;
 *   2. a galaxy above the one aimed at is gone before the zoom reaches 1 / (their lifts' difference), one below never grows past it;
 *   3. at zoom 24 those above move across the screen 1.5 times as fast as those below;
 *   4. 20 rolls in and 20 out: every galaxy is back within a cell, the one aimed at within a cell of the pointer all the way, at
 *      any place on the screen and over the cosmos's edges;
 *   5. aiming at another galaxy, at any zoom, moves nothing on the screen; nothing jumps as the depth opens;
 *   6. at zoom 160 galaxies are on the screen behind most: 25 behind one in a void, 6 behind one in a thread (the design hoped for
 *      8 and 40: a thread has only its own deeper galaxies beneath it, a void has everything);
 *   7. knots lie deep and voids high; neighbours stand near one height; the same at every DETAIL; some of the web stands between;
 *   8. one going by is not picked, one aimed at is; a whole placing takes under 3 ms.
 * LIFT_SRC: only for the plants (Temp/cyclical/mutate-lift.cjs), never set by `npm run checks`.
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const made = new Map();
function load(file) {
  if (made.has(file)) return made.get(file).exports;
  const from = path.basename(file) === 'lift.ts' && process.env.LIFT_SRC ? process.env.LIFT_SRC : file;
  const js = ts.transpileModule(fs.readFileSync(from, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  made.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => load(path.resolve(path.dirname(file), `${spec}.ts`)));
  return mod.exports;
}
const R = load(path.join(DIR, 'rails.ts'));
const P = load(path.join(DIR, 'places.ts'));
const L = load(path.join(DIR, 'lift.ts'));
const say = (...words) => process.env.DEBUG && console.log(...words);
let held = 0;
const ok = (cond, words) => {
  assert.ok(cond, words);
  held += 1;
  say(`ok - ${words}`);
};

const [w, h] = [640, 360];
const base = L.baseOf(w, h);
const random = (() => {
  let a = 77;
  return () => ((a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 4294967296;
})();
const cycle = R.makeCycle(0, 211, { detail: 'high' });
const rails = R.stateAt(cycle, 0.42);
const places = P.placesOf(cycle);
const lifts = L.liftsOf(cycle);
const free = [];
for (let i = 0; i < cycle.matter.n; i += 1) if (rails.matterIn[i] !== 1) free.push(i);
const placeOf = (i) => places.place[P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])];
const any = (list) => list[Math.floor(random() * list.length)];
const out = L.newLifted();
/** A view at zoom z of dot i, drawn at a cell. */
const onDot = (i, z, px = w / 2, py = h / 2) => ({ w, h, x: rails.matterX[i] - (px - w / 2) / base / z, y: rails.matterY[i] - (py - h / 2) / base / z, height: L.heightOf(z, lifts.lift[i]), seen: z });

/* 1. The map, flat. */
{
  const fold = (v, span) => v - span * Math.floor(v / span);
  for (const z of [1.25, 1.6, 2]) {
    const view = { w, h, x: 0.31, y: 0.2, height: L.heightOf(z, 0.07), seen: z };
    L.placeDots(out, cycle, rails, view, 0);
    ok(out.n > 1000, `zoom ${z} shows the web: ${out.n}`);
    const s = base * z;
    for (let n = 0; n < out.n; n += 1) {
      const i = out.dot[n];
      // As sim.ts has always worked it out.
      const x = fold(rails.matterX[i] * s - fold(view.x * s - w / 2, s), s);
      const y = fold(rails.matterY[i] * s - fold(view.y * s - h / 2, s / 2), s / 2);
      const [ex, ey] = [Math.abs(out.x[n] - x), Math.abs(out.y[n] - y)];
      assert.ok(Math.min(ex, Math.abs(ex - s)) < 0.02 && Math.min(ey, Math.abs(ey - s / 2)) < 0.02, `zoom ${z}: dot ${i} where it was`);
      assert.ok(out.light[n] === 1 && Math.abs(out.zoom[n] - z) < 1e-5, `zoom ${z}: dot ${i} as it was`);
    }
  }
  ok(L.openAt(1 / 8) === 1 && L.openAt(-0.1) === 1 && L.openAt(0.5) === 0 && L.openAt(0.25) > 0.2 && L.openAt(0.25) < 0.8, 'the depth opens between 2 and 8');
}

/* 2. Those above go by, those below never reach him. */
for (let n = 0; n < 400; n += 1) {
  const aimed = any(free);
  const other = any(free);
  const lift = lifts.lift[aimed];
  const apart = lifts.lift[other] - lift;
  if (Math.abs(apart) < 0.01) continue;
  const z = Math.max(1 / Math.abs(apart), 1 / Math.min(0.125, 0.125 - lift));
  const zoom = L.zoomOf(L.heightOf(z, lift), lifts.lift[other]);
  if (apart > 0) assert.equal(zoom, 0, `a galaxy ${apart} above is gone by zoom ${z}`);
  else for (const far of [z, z * 2, 1000]) assert.ok(L.zoomOf(L.heightOf(far, lift), lifts.lift[other]) < 1 / -apart, `a galaxy ${apart} below stays far`);
}
held += 1;

/* 3. The near ones stream past. */
{
  const rates = { above: [], below: [] };
  for (let n = 0; n < 60; n += 1) {
    const aimed = any(free);
    const view = onDot(aimed, 24);
    L.placeDots(out, cycle, rails, view, 0);
    const then = new Map();
    for (let k = 0; k < out.n; k += 1) then.set(out.dot[k], out.x[k]);
    L.placeDots(out, cycle, rails, { ...view, x: view.x + 10 / base / 24 }, 0);
    for (let k = 0; k < out.n; k += 1) {
      const x = then.get(out.dot[k]);
      if (x !== undefined && Math.abs(out.x[k] - x) < 200) rates[lifts.lift[out.dot[k]] > lifts.lift[aimed] ? 'above' : 'below'].push((x - out.x[k]) / 10);
    }
  }
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  say('above', mean(rates.above), rates.above.length, 'below', mean(rates.below), rates.below.length);
  ok(rates.above.length > 100 && rates.below.length > 100 && mean(rates.above) > 1.5 * mean(rates.below), 'at zoom 24 those above move 1.5 times as fast as those below');
}

/* 4. Twenty rolls in and out, the galaxy under the pointer all the way. */
{
  const edge = free.filter((i) => rails.matterX[i] < 0.004 || rails.matterY[i] > 0.498);
  for (const [aimed, px, py] of [[any(free), 448, 108], [any(free), 90, 300], [any(edge), 320, 180], [any(edge), 600, 40], [any(free), 448, 108]]) {
    let z = 1.2;
    L.placeDots(out, cycle, rails, onDot(aimed, z, px, py), 0);
    const was = new Map();
    for (let k = 0; k < out.n; k += 1) was.set(out.dot[k], [out.x[k], out.y[k]]);
    let want = z;
    for (let roll = 0; roll < 40; roll += 1) {
      want *= roll < 20 ? 1.25 : 1 / 1.25;
      for (let step = 0; step < (roll === 39 ? 60 : 4); step += 1) {
        z *= (want / z) ** 0.3;
        const view = onDot(aimed, z, px, py);
        view.x -= Math.floor(view.x);
        view.y -= Math.floor(view.y * 2) / 2;
        L.placeDots(out, cycle, rails, view, 0);
        let seen = -1;
        for (let k = 0; k < out.n; k += 1) if (out.dot[k] === aimed) seen = k;
        assert.ok(seen >= 0 && Math.hypot(out.x[seen] - px, out.y[seen] - py) < 1, `the galaxy aimed at stays under the pointer (roll ${roll})`);
      }
    }
    let back = 0;
    for (let k = 0; k < out.n; k += 1) {
      const at = was.get(out.dot[k]);
      if (at === undefined) continue;
      assert.ok(Math.hypot(out.x[k] - at[0], out.y[k] - at[1]) < 1, `galaxy ${out.dot[k]} is back where it was`);
      back += 1;
    }
    ok(back > 0.98 * was.size, 'twenty rolls in and out: every galaxy is back');
  }
}

/* 5. Aiming at another moves nothing. */
{
  let moved = 0;
  let others = 0;
  for (let n = 0; n < 300; n += 1) {
    const [from, to] = [any(free), any(free)];
    const z = 1.2 * 45 ** random();
    const view = onDot(from, z);
    const other = L.refocus(z, lifts.lift[from], lifts.lift[to]);
    if (other === null) continue;
    others += Math.abs(other / z - 1) > 0.1 ? 1 : 0;
    moved = Math.max(moved, Math.abs(L.heightOf(other, lifts.lift[to]) - view.height) / view.height);
    const back = L.refocus(other, lifts.lift[to], lifts.lift[from]);
    assert.ok(back !== null && Math.abs(back / z - 1) < 1e-5, 'aimed back, the zoom is what it was');
  }
  ok(others > 40 && moved < 1e-5, `aiming at another moves nothing (${others} read another zoom): ${moved}`);
  // Coming down, the height comes down, and every galaxy's own zoom goes up, never by more than the roll asks twice over.
  for (let n = 0; n < 40; n += 1) {
    const aimed = any(free);
    let was = null;
    for (let z = 1.5; z < 48; z *= 1.02) {
      const height = L.heightOf(z, lifts.lift[aimed]);
      if (was !== null) {
        assert.ok(height < was, `the view comes down as it is rolled in (zoom ${z})`);
        for (const lift of [-0.12, -0.05, 0]) if (lift <= lifts.lift[aimed]) {
          const grown = L.zoomOf(height, lift) / L.zoomOf(was, lift);
          assert.ok(grown > 1 && grown < 1.06, `nothing jumps (zoom ${z}): ${grown}`);
        }
      }
      was = height;
    }
  }
  held += 1;
}

/* 6. What stays behind. */
for (const [place, least] of [[1, 6], [0, 25]]) {
  const list = free.filter((i) => placeOf(i) === place);
  const behind = [];
  for (let n = 0; n < 200; n += 1) {
    const aimed = any(list);
    L.placeDots(out, cycle, rails, onDot(aimed, 160), 0);
    let here = 0;
    for (let k = 0; k < out.n; k += 1) if (lifts.lift[out.dot[k]] < lifts.lift[aimed]) here += 1;
    behind.push(here);
  }
  behind.sort((a, b) => a - b);
  say(P.PLACE_IDS[place], behind.filter((_, n) => n % 10 === 0).join(' '));
  ok(behind[100] >= least, `behind a galaxy in a ${P.PLACE_IDS[place]} at 160: ${behind[100]}`);
}

/* 7. The shape of it. */
{
  const mean = [0, 1, 2].map((place) => {
    const list = free.filter((i) => placeOf(i) === place);
    return list.reduce((sum, i) => sum + lifts.lift[i], 0) / list.length;
  });
  say('void, thread, knot', mean);
  ok(mean[0] > mean[1] + 0.03 && mean[1] > mean[2] + 0.03, `voids high, knots deep: ${mean}`);
  let [least, most, own] = [1, -1, 0];
  for (const i of free) {
    [least, most] = [Math.min(least, lifts.lift[i]), Math.max(most, lifts.lift[i])];
    own = Math.max(own, Math.abs(lifts.lift[i] - lifts.web[i]));
  }
  ok(least >= -0.1201 && least < -0.1 && most <= 0.1201 && most > 0.1 && own > 0.029 && own <= 0.0301, `a slab so thick: ${least} to ${most}, its own ${own}`);
  // Two galaxies that started side by side stand nearly level; two anywhere do not.
  const { matter } = cycle;
  const [cols] = P.PATCHES_HIGH;
  let [beside, anywhere, pairs] = [0, 0, 0];
  for (let n = 0; n < 4000; n += 1) {
    const i = Math.floor(random() * (matter.n - cols - 1));
    beside += Math.abs(lifts.web[i] - lifts.web[i + 1]);
    anywhere += Math.abs(lifts.lift[i] - lifts.lift[any(free)]);
    pairs += 1;
  }
  say('beside', beside / pairs, 'anywhere', anywhere / pairs);
  ok(beside / pairs < 0.012 && anywhere / pairs > 0.04, 'threads are not shattered, and not all at one height');
  const alone = new Set();
  for (let n = 0; n < 2000; n += 1) alone.add(Math.round((lifts.lift[n] - lifts.web[n]) * 1e5));
  ok(alone.size > 500, 'and each galaxy a little of its own');
  const low = R.makeCycle(0, 211, { detail: 'low' });
  const lowLifts = L.liftsOf(low);
  const byPatch = new Map();
  for (let i = 0; i < matter.n; i += 1) byPatch.set(P.patchIndexOf(matter.qx[i], matter.qy[i]), lifts.lift[i]);
  let same = 0;
  for (let i = 0; i < low.matter.n; i += 1) {
    const at = byPatch.get(P.patchIndexOf(low.matter.qx[i], low.matter.qy[i]));
    if (at === undefined) continue;
    assert.equal(lowLifts.lift[i], at, `patch of LOW's dot ${i} is as high at every DETAIL`);
    same += 1;
  }
  ok(same > 1000, `one height at every DETAIL: ${same}`);
  for (let k = 0; k < cycle.holes.length; k += 1) assert.ok(Math.abs(lifts.holes[k]) <= 0.09, 'a hole has a height');
  ok(cycle.holes.length > 0 && lifts.holes.reduce((a, b) => a + b, 0) / cycle.holes.length < -0.02, `holes lie deep: ${Array.from(lifts.holes).map((v) => v.toFixed(3))}`);
  const deep = free.filter((i) => lifts.web[i] < -0.08);
  const high = free.filter((i) => lifts.web[i] > 0.08);
  const at = (list) => { let sum = 0; for (let n = 0; n < 400; n += 1) { const i = any(list); sum += L.webLiftAt(cycle, rails, rails.matterX[i], rails.matterY[i]) / 400; } return sum; };
  ok(at(deep) < -0.025 && at(high) > 0.025, `the web's own height at a place: ${at(deep)}, ${at(high)}`);
}

/* 8. Picking, and what it costs. */
{
  const aimed = any(free.filter((i) => placeOf(i) === 1));
  const view = onDot(aimed, 24, 200, 100);
  L.placeDots(out, cycle, rails, view, 40);
  assert.equal(L.pickDot(out, 200, 100, 2), aimed, 'the galaxy under the pointer is the one picked');
  let byes = 0;
  for (let n = 0; n < 500; n += 1) {
    const past = onDot(any(free), 40);
    L.placeDots(out, cycle, rails, past, 0);
    for (let k = 0; k < out.n; k += 1) {
      if (out.zoom[k] < 91) continue;
      byes += 1;
      assert.notEqual(L.pickDot(out, out.x[k], out.y[k], 0.01), out.dot[k], 'one going by is not picked');
    }
  }
  ok(byes > 10, `those going by are not picked: ${byes}`);
  L.placeDots(out, cycle, rails, onDot(any(free), 40), 0);
  const lights = out.light.slice(0, out.n);
  ok(Math.min(...lights) >= 0 && Math.max(...lights) <= 1.3, 'lights held');
  const times = [];
  for (let n = 0; n < 60; n += 1) {
    const t = process.hrtime.bigint();
    L.placeDots(out, cycle, rails, view, 40);
    times.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  times.sort((a, b) => a - b);
  say('ms', times[30]);
  ok(inTime(times[30] < 3), `a placing takes ${times[30]} ms`);
}
console.log(`check-cyclical-lift: ok (${held})`);
