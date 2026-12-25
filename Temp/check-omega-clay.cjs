/**
 * OMEGA's web AS CLAY in the dark ages (`darkweb-draw.ts`; Luke, 2026-12-22: "A: dull solid body", only in the dark ages, "too messy
 * visually" of finer things laid on the map; and of today's web: "i like dark matters current portrayel"), run with no browser on the
 * engine the page's thread runs.
 *
 * SWITCHED OFF as it ships (Luke, 2026-12-22, on seeing its pictures: "i think the clay should be kept as a visual layer that is
 * switched off"): claim 10 holds that, and all the others hold the layer itself, switched on, so that it is whole when it is wanted.
 *
 * Held here:
 *   1. outside its own minutes (`CLAY`) not a cell of the picture is other than without it: the opening, the filaments, the taking,
 *      the crunch, at rest, dragged and rolled; nor for one who has watched it go;
 *   2. in them it is one quiet body: no lone cells, no speckle, its shades running smoothly into each other;
 *   3. the dark between stays empty: it adds nothing but itself, and whatever shines keeps its ink;
 *   4. it is the dark matter: it lies where its dots are;
 *   5. two people at one moment see the same clay, one dragging, one who came this instant; and one step drawn twice is one picture;
 *   6. it comes from nothing and goes to nothing a little a picture, and stands still when nothing moves;
 *   7. none deep in, none in GASES or HEAT, none with its switch off (`SIGNS.clay`);
 *   8. after a jump no picture stops to make a whole layer, and the clay comes up;
 *   9. set to begin earlier, under the opening's colours, it leaves every one of their cells alone.
 *   10. switched off, as it ships, every picture of the hour is the one drawn with no call to it at all, and nothing of it is worked
 *      out: no layer asked for, none made; and switched on in the middle of the dark ages it stops no picture.
 * Its cost isn't held here: `Temp/dark-web/cost.cjs`, on the laptop. Its plants: `node Temp/dark-web/clay-plants.cjs --make`.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sim.ts --outDir Temp/omega-clay-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// CLAY_OUT: only for the plants, never set by `npm run checks`.
const OUT = require('./cyclical/out-dir.cjs').outDir(process.env.CLAY_OUT || path.join(__dirname, 'omega-clay-out'));
const load = (f) => require(path.join(OUT, f));
const [S, C, R, E, D, L, G, V] = ['cyclical/sim.js', 'cyclical/cycle.js', 'cyclical/rails.js', 'engine.js', 'cyclical/darkmatter.js', 'cyclical/darkweb.js', 'cyclical/darkweb-draw.js', 'seeing/layers.js'].map(load);
const { spreadAt } = load('cyclical/cosmology.js');
S.AUTO.on = false;
D.OPENING.late = Infinity;
const { CLAY, SIGNS } = L;
assert.deepEqual([SIGNS.clay, CLAY.from, CLAY.gone], [false, D.OPENING.gone, 0.32], 'it ships switched off; its minutes are from the last of the opening (4:48 of an hour) to the first suns (19:12)');

const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
const ground = palette['signal-ground'];
const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const [w, h] = [480, 270];
const LENGTH = 600_000; // CYCLE 10, Luke's own
const FROM = C.CYCLE_EPOCH + 2522 * LENGTH;
const wide = (f) => ({ x: 0.5, y: 0.25, z: 1 / spreadAt(f) });
const coat = luma(E.mix(E.pixel(0, 0, 0), palette['light-blue'], 0.75));

// Which cells the clay was laid in, the last time it was asked, and what lay there before.
const drew = { asked: 0, lit: 0, before: null, clay: new Uint32Array(w * h) };
const real = G.drawClay;
const wrapped = (pixels, ...rest) => {
  drew.before = pixels.slice();
  drew.asked += 1;
  drew.lit = real(pixels, ...rest);
  drew.clay.fill(0);
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== drew.before[i]) drew.clay[i] = pixels[i];
  return drew.lit;
};
G.drawClay = wrapped;

/** A universe at point `f`, seen through `cam`. */
function sky(f, cam) {
  const values = { minutes: LENGTH / 60_000, detail: 'high', cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
  let now = FROM + f * LENGTH;
  S.CYCLICAL_CLOCK.now = () => now;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  const s = {
    state,
    pixels,
    look(c) { Object.assign(state.root.cam, c); Object.assign(state.root.camTo, c); return s; },
    move(ms) { now += ms; return s; },
    to(g) { now = FROM + g * LENGTH; return s; },
    render() { S.cyclicalEngine.render(state, values, pixels.fill(0), palette, env); return s; },
    draw(clay = true) {
      if (clay !== null) G.showClay(clay); // (null: as it was left)
      drew.lit = 0;
      drew.clay.fill(0);
      S.CYCLICAL_CLOCK.now = () => now;
      S.cyclicalEngine.step(state, values, env);
      return s.render();
    },
  };
  return s.look(cam);
}
const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
/** CLAY_ONLY=3,5: only those (the plants, and a quick look). */
const wants = (n) => !process.env.CLAY_ONLY || process.env.CLAY_ONLY.split(',').includes(String(n));
const say = (words) => { if (!process.env.CLAY_OUT) console.log(`  ${words}`); };

// 1. Outside its own minutes, the whole frame.
if (wants(1)) for (const f of [0.002, 0.02, 0.055, 0.07, 0.0798, 0.321, 0.38, 0.45, 0.6, 0.7783, 0.88, 0.95, 0.99]) {
  const frames = [true, false].map((clay) => sky(f, wide(f)).draw(clay).move(17).draw(clay).pixels);
  assert.equal(differ(frames[0], frames[1]), 0, `at ${f} the frame is as it is without the clay`);
}
if (wants(1)) for (const [name, f, cam, goes] of [['dragged', 0.5, { x: 0.5, y: 0.25, z: 1 }, (i) => ({ x: 0.5 + i / 300 })], ['rolled', 0.42, { x: 0.57, y: 0.13, z: 1.8 }, (i) => ({ z: 1.8 * 1.065 ** i })]]) {
  const [mine, without] = [sky(f, cam), sky(f, cam)];
  for (let i = 0; i < 12; i += 1) {
    const [a, b] = [[mine, true], [without, false]].map(([s, clay]) => s.look(goes(i)).move(17).draw(clay).pixels);
    assert.equal(differ(a, b), 0, `${name}, the filaments are as they are without the clay (picture ${i})`);
  }
}
if (wants(1)) {
  // One who has watched it go: the same filaments as one who never saw any.
  const [mine, without] = [sky(0.312, wide(0.312)), sky(0.312, wide(0.312))];
  let after = 0;
  let seen = 0;
  for (let f = 0.312; f < 0.324; f += 0.00012) {
    const a = mine.to(f).draw(true).pixels;
    seen += drew.lit;
    const b = without.to(f).draw(false).pixels;
    if (f < CLAY.gone) continue;
    after += 1;
    assert.equal(differ(a, b), 0, `once it has gone the filaments are those of one who never saw it (at ${f.toFixed(4)})`);
  }
  assert.ok(after > 20, `${after} pictures after it`);
}

// 2, 3 and 4. What it is, at four moments and three depths.
if (wants(2)) for (const [f, cam] of [[0.12, wide(0.12)], [0.2, wide(0.2)], [0.2, { x: 0.4, y: 0.2, z: 1 }], [0.15, { x: 0.33, y: 0.27, z: 3 }], [0.27, wide(0.27)]]) {
  const s = sky(f, cam).draw().draw();
  const clay = drew.clay.slice();
  const under = drew.before.slice();
  const name = `at ${f}, zoom ${cam.z.toFixed(2)}`;
  let [lit, lone, specks] = [0, 0, 0];
  const shades = new Set();
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      if (clay[i] === 0) continue;
      lit += 1;
      shades.add(clay[i]);
      let [beside, over, less] = [0, 0, 0];
      for (const j of [i - 1, i + 1, i - w, i + w]) {
        // (A sun lying on it is not a hole in it.)
        if (clay[j] !== 0 || luma(under[j]) > coat) beside += 1;
        if (clay[j] === 0) continue;
        const by = luma(clay[i]) - luma(clay[j]);
        if (by > 4) over += 1;
        if (by < -4) less += 1;
      }
      if (beside < 2) lone += 1;
      // A dot on it: brighter, or darker, than every cell of it about it.
      if (over === 4 || less === 4) specks += 1;
    }
  }
  say(`${name}: ${((lit / (w * h)) * 100).toFixed(1)}% of the screen is clay in ${shades.size} shades; ${lone} cells of it stand alone, ${specks} dots on it`);
  assert.ok(lit > w * h * (f > 0.25 ? 0.01 : 0.03) && lit < w * h * 0.6, `${name}: there is clay, and dark between it (${lit} cells)`);
  assert.ok(lone < lit * 0.004, `${name}: one body, no speckle (${lone} cells of ${lit} alone)`);
  assert.ok(specks < lit * 0.001, `${name}: smooth, no dots on it (${specks} of ${lit})`);
  assert.ok(shades.size > 60, `${name}: round, in many shades (${shades.size})`);
  assert.ok(Math.max(...[...shades].map(luma)) < 190, `${name}: dull`);
  for (let i = 0; i < clay.length; i += 1) assert.ok(clay[i] === 0 || luma(under[i]) <= coat, `${name}: what shines keeps its ink (cell ${i})`);
  // Against the same moment without it, before the holes bend it: nothing new but the clay. (The filaments give way beside it.)
  const real2 = D.drawUnseen;
  const shot = (on) => { let left = null; D.drawUnseen = (p, ...rest) => { real2(p, ...rest); left = p.slice(); }; sky(f, cam).draw(on).draw(on); D.drawUnseen = real2; return left; };
  const [a, b] = [shot(true), shot(false)];
  let more = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== 0 && a[i] !== b[i] && clay[i] === 0) more += 1;
  assert.ok(more < lit * 0.002, `${name}: nothing new but the clay itself (${more} cells of something else)`);
  // It lies where the dots are.
  const { gooX, gooY, gooIn } = R.stateAt(s.state.cycle, s.state.rails.f);
  const view = { s: 0, cx: cam.x, cy: cam.y };
  G.drawClay = (pixels, ...rest) => { view.s = rest[2].s; return 0; };
  s.render();
  G.drawClay = wrapped;
  let [inside, outside, cells] = [0, 0, 0];
  for (let i = 0; i < clay.length; i += 1) if (clay[i] !== 0) cells += 1;
  for (let i = 0; i < gooX.length; i += 1) {
    if (gooIn[i] !== 0) continue;
    const dx = gooX[i] - view.cx - Math.round(gooX[i] - view.cx);
    const dy = gooY[i] - view.cy - R.H * Math.round((gooY[i] - view.cy) / R.H);
    const [X, Y] = [Math.floor(dx * view.s + w / 2), Math.floor(dy * view.s + h / 2)];
    if (X < 0 || Y < 0 || X >= w || Y >= h || luma(under[Y * w + X]) > coat) continue;
    if (clay[Y * w + X] !== 0) inside += 1; else outside += 1;
  }
  const more2 = inside / cells / (outside / (w * h - cells));
  say(`   ${more2.toFixed(1)} times as many of the dark matter's dots a cell in it as out of it`);
  assert.ok(more2 > 2.5, `${name}: it lies where the dark matter is (${more2.toFixed(1)} times as many dots a cell)`);
}

// 5. Two people, one moment; and one step drawn twice.
if (wants(5)) {
  const f = 0.15;
  const at = { x: 0.52, y: 0.26, z: 1 };
  const long = sky(f - 0.004, { x: 0.3, y: 0.2, z: 1.4 });
  for (let i = 40; i > 0; i -= 1) long.to(f - i * 0.0001).look({ x: 0.52 - i / 180, y: 0.26 - i / 700, z: 1 + i / 100 }).draw();
  long.to(f).look(at).draw();
  const a = drew.clay.slice();
  sky(f, at).draw();
  const b = drew.clay.slice();
  assert.ok(differ(b, new Uint32Array(w * h)) > 3000, 'there is clay to look at');
  // (Where a dot of gas not in the same step yet lies on it, it may differ: a cell here and there.)
  assert.ok(differ(a, b) <= 3, `dragged there or just come, the same clay (${differ(a, b)} cells differ)`);
  const s = sky(0.6, { x: 0.5, y: 0.25, z: 1 }).draw().to(0.15);
  for (let i = 0; i < 150; i += 1) {
    if (i === 90) s.to(0.21);
    s.look({ x: 0.5 + i / 500 }).move(17).draw();
    const once = drew.clay.slice();
    s.render();
    assert.equal(differ(once, drew.clay), 0, `one step drawn twice is one picture (picture ${i})`);
  }
}

// 6. It comes and goes a little a picture, and stands.
if (wants(6)) {
  const runs = [['coming', 0.0795, 0.102], ['going', 0.248, 0.322]];
  for (const [name, from, to] of runs) {
    const s = sky(from, wide(0.09));
    const step = 0.0001; // three and a half pictures at CYCLE 10, one at a CYCLE of 3
    let top = 0;
    const lits = [];
    for (let f = from; f < to; f += step) {
      s.to(f).draw();
      lits.push(drew.lit);
      top = Math.max(top, drew.lit);
    }
    assert.equal(name === 'coming' ? lits[0] : lits[lits.length - 1], 0, `${name}: from nothing and to nothing`);
    assert.ok(top > w * h * 0.08, `${name}: there is all of it between (${top} cells)`);
    let jump = 0;
    for (let i = 1; i < lits.length; i += 1) jump = Math.max(jump, Math.abs(lits[i] - lits[i - 1]));
    say(`${name}: up to ${top} cells, at most ${jump} more or fewer in a picture`);
    assert.ok(jump < top * 0.035, `${name}: a little a picture (at most ${jump} of ${top})`);
  }
  const s = sky(0.16, { x: 0.5, y: 0.25, z: 1 });
  // (As space spreads the view steps a hair at a time, and a shade's border with it: a shade or two of so many is not a change anyone sees.)
  const moved = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i] && Math.abs(luma(a[i]) - luma(b[i])) > 8) n += 1; return n; };
  let [last, worst, all, n] = [null, 0, 0, 0];
  for (let i = 0; i < 200; i += 1) {
    s.move(17).draw();
    if (last !== null) { const off = moved(drew.clay, last) / drew.lit; worst = Math.max(worst, off); all += off; n += 1; }
    last = drew.clay.slice();
  }
  say(`standing still: ${((all / n) * 100).toFixed(2)}% of it changes by more than a shade a picture, ${(worst * 100).toFixed(1)}% in the worst`);
  assert.ok(all / n < 0.015 && worst < 0.12, `standing still it is still (${((all / n) * 100).toFixed(2)}% a picture, ${(worst * 100).toFixed(1)}% in the worst)`);
}

// 7. Where it isn't.
if (wants(7)) {
  // Over its thickest knot, so that there would be some if it went on.
  const s = sky(0.15, wide(0.15)).draw();
  const { tall, top } = L.layerOf(s.state.cycle, s.state.rails).now;
  const knot = tall.indexOf(top);
  const over = { x: ((knot % R.GW) + 0.5) / R.GW, y: ((Math.floor(knot / R.GW) + 0.5) / R.GH) * R.H };
  s.look({ ...over, z: 10 }).draw();
  assert.ok(drew.lit > w * h * 0.1, `there is a knot there (${drew.lit} cells)`);
  sky(0.15, { ...over, z: 40 }).draw();
  assert.equal(drew.lit, 0, 'none deep in, where a galaxy has a sky of its own');
  sky(0.15, wide(0.15)).draw(false);
  assert.equal(drew.lit, 0, 'none with its switch off');
  for (const layer of ['gases', 'heat', 'weight']) {
    V.SEEING.layer = layer;
    drew.asked = 0;
    sky(0.15, wide(0.15)).draw();
    // (WEIGHT has its shape and not this picture, whose lit side is light: `seeing/weigh-web.ts` puts it in its own map, and `check-omega-seeing` holds it there.)
    if (layer === 'weight') assert.equal(drew.asked, 0, 'WEIGHT never draws it as a lit body: its shape is part of the map there');
    else assert.equal(drew.lit, 0, `it gives off nothing: none in ${layer.toUpperCase()}`);
    V.SEEING.layer = 'off';
  }
}

// 8. Scrubbed. (Making a layer is two transforms: never both in one picture, but for the very first.)
if (wants(8)) {
  const F = load('cyclical/fft.js');
  const { fft2 } = F;
  let turns = 0;
  F.fft2 = (...a) => { turns += 1; return fft2(...a); };
  SIGNS.bent = true; // (Only with it on are they made; the clay's shape is made in the same slices.)
  const s = sky(0.6, { x: 0.5, y: 0.25, z: 1 });
  // (It has been in the clay's minutes, so that its layers are its own from then on, and out again.)
  s.to(0.15).draw().to(0.6).draw();
  // (Far enough on that the shapes it has can't stand for the moment's own.)
  s.to(0.24);
  let most = 0;
  const lits = [];
  for (let i = 0; i < 140; i += 1) { turns = 0; s.move(17).draw(); most = Math.max(most, turns); lits.push(drew.lit); }
  F.fft2 = fft2;
  assert.ok(most > 0, 'they were counted');
  SIGNS.bent = false;
  // One who has seen no clay yet, scrubbed there: two shapes to make, and no picture waits for them.
  const first = sky(0.6, { x: 0.5, y: 0.25, z: 1 }).draw().to(0.15);
  let waits = 0;
  while (waits < 200 && first.move(17).draw() && drew.lit === 0) waits += 1;
  assert.ok(waits >= 45 && waits < 120, `scrubbed there for the first time, no picture stops to make it (there after ${waits})`);
  assert.ok(most <= 1, `never a whole layer in one picture (${most} of its two transforms)`);
  const full = lits[lits.length - 1];
  assert.ok(full > 5000, `after a jump it comes (${full} cells)`);
  const comes = lits.findIndex((n) => n > 0);
  say(`jumped from life into the dark ages: the clay is there after ${comes} pictures`);
  assert.ok(comes >= 25, `its shape is made a slice a picture (there after ${comes})`);
  const has = L.layerOf(s.state.cycle, s.state.rails);
  assert.ok(Math.abs(has.now.notch - s.state.rails.f * 400) <= 2, 'with the shape of the moment it stands at');
}
if (wants(8)) {
  // From a moment whose layer has no shape for it: it comes up a little a picture.
  const s = sky(0.0702, wide(0.0702));
  for (let i = 0; i < 80; i += 1) s.move(1).draw();
  assert.ok(L.layerOf(s.state.cycle, s.state.rails).now.top === 0, 'no shape was made where none is needed');
  s.to(0.15);
  const lits = [];
  for (let i = 0; i < 160; i += 1) { s.move(17).draw(); lits.push(drew.lit); }
  const full = lits[lits.length - 1];
  let jump = 0;
  for (let i = 1; i < lits.length; i += 1) jump = Math.max(jump, lits[i] - lits[i - 1]);
  assert.ok(full > 5000 && lits[0] === 0 && jump < full * 0.3, `jumped in from outside it comes up (from ${lits[0]} to ${full}, at most ${jump} in a picture)`);
}

// 10. As it ships: off.
if (wants(10)) {
  G.showClay(false);
  const { layerOf } = L;
  let asked = 0;
  L.layerOf = (...a) => { asked += 1; return layerOf(...a); };
  const cycles = [];
  /** The same pictures with the call to it, and with none. */
  const same = (name, f, cam, goes, count, step = 17) => {
    const [mine, none] = [sky(f, cam), sky(f, cam)];
    cycles.push(mine.state.cycle);
    for (let i = 0; i < count; i += 1) {
      G.drawClay = real;
      const a = mine.look(goes(i)).move(step).draw(null).pixels;
      G.drawClay = () => 0;
      const b = none.look(goes(i)).move(step).draw(null).pixels;
      assert.equal(differ(a, b), 0, `switched off, ${name} is cell for cell the picture with no clay in the code (picture ${i})`);
    }
  };
  for (let m = 0; m < 60; m += 2.4) same(`minute ${m} of the hour`, m / 60 + 0.0004, wide(m / 60), () => ({}), 2);
  same('the dark ages, dragged', 0.15, { x: 0.5, y: 0.25, z: 1 }, (i) => ({ x: 0.5 + i / 300 }), 20);
  same('the dark ages, rolled', 0.2, { x: 0.4, y: 0.2, z: 1 }, (i) => ({ z: 1.065 ** i }), 60);
  same('the dark ages, run through', 0.075, { x: 0.5, y: 0.25, z: 1 }, () => ({}), 130, 1200);
  assert.equal(asked, 0, `switched off, nothing of it is worked out (its layer asked for ${asked} times)`);
  assert.ok(cycles.every((c) => !L.hasLayers(c)), 'and none was made');
  L.layerOf = layerOf;
  G.drawClay = wrapped;
  say(`switched off: ${cycles.length} places in the hour, every picture as with no clay in the code; its layer asked for ${asked} times`);
  // Switched on in the middle of the dark ages, by the one way in.
  const s = sky(0.15, { x: 0.5, y: 0.25, z: 1 });
  for (let i = 0; i < 5; i += 1) s.move(17).draw(null);
  assert.equal(drew.lit, 0, 'left alone it stays off');
  G.showClay(true);
  let waits = 0;
  while (waits < 200 && s.move(17).draw(null) && drew.lit === 0) waits += 1;
  assert.ok(waits >= 45 && waits < 120, `switched on, no picture stops to make it (there after ${waits})`);
  G.showClay(false);
  s.move(17).draw(null);
  assert.equal(drew.lit, 0, 'and off again at once');
}

// 9. Begun earlier, under the opening's colours (`CLAY.from`, for whoever joins the two): not a cell of theirs is touched.
if (wants(9)) {
  const was = { ...CLAY };
  Object.assign(CLAY, { from: 0.052, full: 0.085 });
  let laid = 0;
  for (const f of [0.066, 0.072, 0.078]) {
    sky(f, wide(f)).draw().move(17).draw();
    const uses = new Map();
    for (const c of drew.before) uses.set(c, (uses.get(c) ?? 0) + 1);
    const floor = [...uses].sort((x, y) => y[1] - x[1])[0][0];
    laid += drew.lit;
    for (let i = 0; i < w * h; i += 1) assert.ok(drew.clay[i] === 0 || drew.before[i] === floor || drew.before[i] === 0 || drew.before[i] === ground, `at ${f} it lies only where the opening's colours have gone (cell ${i})`);
  }
  assert.ok(laid > 1000, `and there it lies (${laid} cells)`);
  Object.assign(CLAY, was);
}
console.log('check-omega-clay: ok');
