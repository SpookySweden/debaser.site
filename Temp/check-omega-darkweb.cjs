/**
 * OMEGA's DARK LAYER, its first sign: the far galaxies bent round the web (`darkweb.ts`; Luke, 2026-12-22: "render an unseen
 * visual layer that is akin to the dark matter web ... and then show its affect in the form of bent starlight"; "yes and keep
 * working on it, remember my inspirations regarding the jwst and roman"; and of today's web: "i like dark matters current
 * portrayel it is similar to fillaments"), run with no browser on the engine the page's thread runs.
 *
 * Held here:
 *   1. not a cell of today's picture changes: the far galaxies are laid only where nothing is lit, and what is drawn before
 *      them is the same with them as without, at rest, dragged and rolled;
 *   2. the opening, the dark ages, the taking's end and POINT B are the same with them as without, the whole frame;
 *   3. light is moved and not added: bent, an even sky is as bright as it was;
 *   4. they bend round the layer and nothing else: turned most where the web is thick, away from it as a lens turns it, and
 *      with no layer not at all;
 *   5. dragged, the picture is the one you get standing still there;
 *      and one step drawn twice is the same picture twice;
 *   6. two people at one moment see the same, whenever each came and however fast their pictures come;
 *   7. standing still it is still: hardly a cell changes a picture;
 *   8. gone where a galaxy's own sky takes over, and at DETAIL LOW; rolling back out they come up a little a picture;
 *   9. scrubbed along the cycle, or in very fast time, no picture stops to make a whole layer, and once let go it has the right one;
 *   10. the one switch (`SIGNS.bent`) turns all of it off.
 * Its cost isn't held here (a shared computer is no witness): `Temp/dark-web/turns.cjs`, on the laptop.
 * Its plants: `node Temp/dark-web/plants.cjs`.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sim.ts --outDir Temp/omega-darkweb-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// DARKWEB_OUT: only for the plants, never set by `npm run checks`.
const OUT = require('./cyclical/out-dir.cjs').outDir(process.env.DARKWEB_OUT || path.join(__dirname, 'omega-darkweb-out'));
const load = (f) => require(path.join(OUT, f));
const [S, C, R, E, D, L] = ['cyclical/sim.js', 'cyclical/cycle.js', 'cyclical/rails.js', 'engine.js', 'cyclical/darkmatter.js', 'cyclical/darkweb.js'].map(load);
const { spreadAt } = load('cyclical/cosmology.js');
S.AUTO.on = false;
D.OPENING.late = Infinity;
// As it ships the map has none of it (Luke, 2026-12-22: "too messy visually"); everything below is about the layer switched on.
assert.equal(L.SIGNS.bent, false, 'the map is drawn without the far galaxies');
L.SIGNS.bent = true;

const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
const ground = palette['signal-ground'];
const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const [w, h] = [480, 270];
const LENGTH = 600_000; // CYCLE 10, Luke's own
const FROM = C.CYCLE_EPOCH + 2522 * LENGTH;
const wide = (f) => ({ x: 0.5, y: 0.25, z: 1 / spreadAt(f) });

// The picture just before the far galaxies and just after them (before the black holes bend what is behind them).
const drew = { before: null, after: null, lit: 0, view: null };
const real = L.drawBent;
L.drawBent = (pixels, ...rest) => {
  drew.before = pixels.slice();
  drew.lit = real(pixels, ...rest);
  drew.after = pixels.slice();
  drew.view = rest[2];
  return drew.lit;
};

/** A universe at point `f`, seen through `cam`; `look` and `move` (ms) and `draw` again. */
function sky(f, cam, detail = 'high') {
  const values = { minutes: LENGTH / 60_000, detail, cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
  let now = FROM + f * LENGTH;
  S.CYCLICAL_CLOCK.now = () => now;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  const s = {
    state,
    values,
    env,
    pixels,
    look(c) { Object.assign(state.root.cam, c); Object.assign(state.root.camTo, c); return s; },
    move(ms) { now += ms; return s; },
    to(g) { now = FROM + g * LENGTH; return s; },
    draw(bent = true) {
      L.SIGNS.bent = bent;
      S.CYCLICAL_CLOCK.now = () => now;
      S.cyclicalEngine.step(state, values, env);
      pixels.fill(0);
      S.cyclicalEngine.render(state, values, pixels, palette, env);
      return s;
    },
  };
  return s.look(cam);
}
const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
const say = (words) => { if (!process.env.DARKWEB_OUT) console.log(`  ${words}`); };

// 1 and 10. Today's picture, every cell of it.
for (const [name, f, cam, goes] of [
  ['the widest view', 0.45, wide(0.45), () => ({})],
  ['the widest view, old', 0.6, wide(0.6), () => ({})],
  ['as it opens, dragged', 0.5, { x: 0.5, y: 0.25, z: 1 }, (i) => ({ x: 0.5 + i / 300 })],
  ['nearer, rolled', 0.42, { x: 0.57, y: 0.13, z: 1.8 }, (i) => ({ z: 1.8 * 1.065 ** i })],
]) {
  const [mine, without] = [sky(f, cam), sky(f, cam)];
  let [lit, added] = [0, 0];
  for (let i = 0; i < 14; i += 1) {
    mine.look({ ...cam, ...goes(i) }).move(17).draw(true);
    const { before, after } = drew;
    added += drew.lit;
    without.look({ ...cam, ...goes(i) }).move(17).draw(false);
    assert.equal(drew.lit, 0, `${name}: switched off, none are drawn`);
    assert.equal(differ(drew.before, drew.after), 0, `${name}: switched off, nothing is touched`);
    assert.equal(differ(before, drew.before), 0, `${name}: what is drawn before the far galaxies is as it is without them`);
    for (let k = 0; k < before.length; k += 1) {
      if (before[k] === 0) continue;
      lit += 1;
      assert.ok(after[k] === before[k], `${name}: a lit cell of today's keeps its ink (cell ${k}, picture ${i})`);
    }
  }
  assert.ok(added / 14 > w * h * 0.015, `${name}: there are far galaxies (${(added / 14).toFixed(0)} cells a picture)`);
  say(`${name}: ${lit} lit cells of today's, none changed; ${Math.round(added / 14)} cells of far galaxies a picture`);
}

// 2. The start, the dark ages and the end, the whole frame.
for (const f of [0.002, 0.02, 0.06, 0.15, 0.235, 0.73, 0.79, 0.88, 0.95, 0.99]) {
  const frames = [true, false].map((bent) => sky(f, wide(f)).draw(bent).move(17).draw(bent).pixels);
  assert.equal(differ(frames[0], frames[1]), 0, `at ${f} the frame is as it is without the far galaxies`);
}

// 3. Light is moved and not added.
{
  const ratios = [];
  for (const f of [0.35, 0.45, 0.55]) {
    const s = sky(f, wide(f)).draw();
    const layer = L.layerOf(s.state.cycle, s.state.rails);
    for (const [x, y, z] of [[0.5, 0.25, 0.36], [0.2, 0.1, 1], [0.7, 0.4, 1], [0.314, 0.256, 3], [0.55, 0.12, 6]]) {
      const view = { s: w * 2.8 * z, z, cx: x, cy: y, k: 2.8 };
      const sum = (bends) => { const p = new Uint32Array(w * h); L.lookBent(p, w, h, view, layer, palette, ground, 1, bends); let t = 0; for (const c of p) if (c !== 0) t += luma(c) - luma(ground); return t; };
      ratios.push(sum(1) / sum(0));
    }
  }
  const mean = ratios.reduce((a, b) => a + b) / ratios.length;
  say(`light bent against not bent: ${ratios.map((r) => r.toFixed(2)).join(' ')}, ${mean.toFixed(3)} on average`);
  assert.ok(Math.abs(mean - 1) < 0.025, `bent, the far sky is as bright as it was (${mean.toFixed(3)})`);
  // (One small view holds few far galaxies, and which of them are turned into it is chance: so a little more room at any one.)
  assert.ok(ratios.every((r) => Math.abs(r - 1) < 0.15), 'at every place');
}

// 4. Round the layer, as a lens turns it.
{
  const s = sky(0.45, wide(0.45)).draw();
  const layer = L.layerOf(s.state.cycle, s.state.rails);
  const { thick, tx, ty } = layer.now;
  const [GW, GH] = [R.GW, R.GH];
  // How fast the turn spreads from a place is twice how thick the web is there (smoothed as each bit's halo is).
  let [ab, aa, bb, a1, b1, n] = [0, 0, 0, 0, 0, 0];
  for (let y = 0; y < GH; y += 1) {
    for (let x = 0; x < GW; x += 1) {
      const at = (dx, dy) => ((y + dy + GH) % GH) * GW + ((x + dx + GW) % GW);
      const spreads = tx[at(1, 0)] - tx[at(-1, 0)] + ty[at(0, 1)] - ty[at(0, -1)];
      let t = 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) t += thick[at(dx, dy)] / 5;
      [ab, aa, bb, a1, b1, n] = [ab + spreads * t, aa + spreads * spreads, bb + t * t, a1 + spreads, b1 + t, n + 1];
    }
  }
  const goes = (ab / n - (a1 * b1) / (n * n)) / Math.sqrt((aa / n - (a1 / n) ** 2) * (bb / n - (b1 / n) ** 2));
  say(`the turn against how thick the web is: ${goes.toFixed(2)} (1: all of it)`);
  assert.ok(goes > 0.85, `light is turned by the web's own thickness (${goes.toFixed(2)})`);
  // The thickness is the dark matter's own dots, counted straight from the rails.
  const { gooX, gooY, gooIn } = R.stateAt(s.state.cycle, layer.now.notch / 400);
  const count = new Float32Array(GW * GH);
  for (let i = 0; i < gooX.length; i += 1) if (gooIn[i] === 0) count[Math.min(GH - 1, (gooY[i] / R.H) * GH | 0) * GW + Math.min(GW - 1, (gooX[i] / R.W) * GW | 0)] += (GW * GH) / gooX.length;
  let [top, low, tops, lows] = [0, 0, 0, 0];
  for (let i = 0; i < count.length; i += 1) if (count[i] > 4) { top += thick[i] + 1; tops += 1; } else if (count[i] < 0.2) { low += thick[i] + 1; lows += 1; }
  assert.ok(top / tops > 2.5 && low / lows < 0.5, `thick where the dots are (${(top / tops).toFixed(1)}) and thin where they aren't (${(low / lows).toFixed(2)})`);
  // With the web taken away nothing is turned.
  const view = drew.view;
  const flat = { now: { ...layer.now, tx: new Float32Array(GW * GH), ty: new Float32Array(GW * GH) }, was: null, over: 1 };
  const seen = (of, bends) => { const p = new Uint32Array(w * h); L.lookBent(p, w, h, view, of, palette, ground, 1, bends); return p; };
  assert.equal(differ(seen(flat, 1), seen(layer, 0)), 0, 'with no web there is no bending');
  assert.ok(differ(seen(layer, 1), seen(layer, 0)) > w * h * 0.03, 'and with it there is');
}

// 5. Dragged, the picture is the one you get standing still there.
{
  const f = 0.5;
  const s = sky(f, { x: 0.5, y: 0.25, z: 1 });
  for (let i = 0; i < 12; i += 1) s.look({ x: 0.5 + i / 200, y: 0.25 + i / 700, z: 1 }).draw();
  const moving = drew.after;
  s.look({ x: 0.5 + 11 / 200, y: 0.25 + 11 / 700, z: 1 }).draw();
  const first = drew.after;
  for (let i = 0; i < 11; i += 1) s.draw();
  const kept = drew.after;
  const mine = (a) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== drew.before[i]) n += 1; return n; };
  const lit = mine(kept);
  assert.ok(lit > 2000, `there are far galaxies to look at (${lit})`);
  assert.ok(differ(moving, first) < lit * 0.01 && differ(first, kept) < lit * 0.01, `dragged, the first still one and kept, one picture (${differ(moving, first)} and ${differ(first, kept)} cells of ${lit} differ)`);
}

// 5b. One step drawn twice is the same picture twice, standing still and on the move.
{
  // Rolled out from inside a galaxy (while the layer is still being made and its light comes up), left there, then dragged and sent along the cycle meanwhile (a layer of the new moment comes).
  const s = sky(0.45, { x: 0.42, y: 0.24, z: 47 }).draw();
  for (let i = 0; i < 230; i += 1) {
    if (i < 60) s.look({ z: 47 / 1.065 ** i });
    if (i > 95) s.look({ x: 0.5 + i / 200 });
    if (i === 110) s.to(0.55);
    if (i === 170) s.to(0.5).draw(); // (Once by itself, so that the new layer is whole in the other of the two drawings.)
    s.move(17).draw();
    const { before, after } = drew;
    S.cyclicalEngine.render(s.state, s.values, s.pixels.fill(0), palette, s.env);
    // (Coming in, what lies before them may itself differ by a cell or two, without them too: those cells aren't theirs.)
    let off = 0;
    for (let k = 0; k < after.length; k += 1) if (after[k] !== drew.after[k] && before[k] === drew.before[k]) off += 1;
    assert.equal(off, 0, `one step drawn twice is one picture (picture ${i}, ${off} cells)`);
  }
}

// 6. Two people at one moment.
{
  const [long, late] = [sky(0.4, wide(0.4)), sky(0.4185, wide(0.4))];
  for (let g = 0.4; g < 0.425; g += 0.00007) long.to(g).draw();
  for (let g = 0.4185; g < 0.425; g += 0.00005) late.to(g).draw();
  const at = 0.42512;
  const [a, b] = [long, late].map((s) => { s.to(at).draw(); return L.layerOf(s.state.cycle, s.state.rails); });
  {
    // One who opens the page this instant, half way between two notches, too.
    const fresh = sky(at, wide(0.4)).draw();
    const c = L.layerOf(fresh.state.cycle, fresh.state.rails);
    assert.deepEqual([c.was?.notch, c.now.notch, c.over, differ(c.now.tx, a.now.tx), differ(c.was.ty, a.was.ty)], [a.was.notch, a.now.notch, a.over, 0, 0], 'and one who comes this instant');
  }
  assert.notEqual(long.state.cycle, late.state.cycle, 'two readers, each with a universe of their own');
  assert.ok(a.was !== null && b.was !== null && a.now.notch === b.now.notch && a.was.notch === b.was.notch, `the same two layers (${a.was?.notch} to ${a.now.notch}, ${b.was?.notch} to ${b.now.notch})`);
  assert.equal(a.now.notch, Math.floor(at * 400) + 1, 'the one ahead');
  assert.equal(a.over, b.over, 'as far from one to the next');
  for (const of of ['now', 'was']) for (const field of ['thick', 'tx', 'ty']) assert.equal(differ(a[of][field], b[of][field]), 0, `${of} ${field}: to the last digit`);
}

// 7. Standing still it is still, and a layer giving way to the next is no jump.
{
  const s = sky(0.5, { x: 0.5, y: 0.25, z: 1 });
  let last = null;
  let [worst, all, lit] = [0, 0, 0];
  for (let i = 0; i < 260; i += 1) {
    s.move(17).draw();
    const now = new Uint32Array(w * h);
    for (let k = 0; k < now.length; k += 1) if (drew.after[k] !== drew.before[k]) now[k] = drew.after[k];
    if (last !== null && i > 100) {
      let [off, on] = [0, 0];
      // (Where today's own light moved over it, it is today's change.)
      for (let k = 0; k < now.length; k += 1) { if (now[k] !== 0) on += 1; if (now[k] !== last.now[k] && drew.before[k] === last.before[k]) off += 1; }
      worst = Math.max(worst, off / on);
      all += off / on;
      lit = on;
    }
    last = { now, before: drew.before };
  }
  say(`standing still, ${lit} cells: ${((all / 159) * 100).toFixed(2)}% change a picture, ${(worst * 100).toFixed(1)}% in the worst`);
  assert.ok(all > 0, 'the web moves on, and the light with it');
  assert.ok(all / 159 < 0.02 && worst < 0.08, `standing still, hardly a cell changes (${((all / 159) * 100).toFixed(2)}% a picture, ${(worst * 100).toFixed(1)}% in the worst)`);
}

// 8. Where they are not, and how they come back.
{
  const near = { x: 0.42, y: 0.24, z: 47 };
  const s = sky(0.45, near).draw();
  assert.equal(drew.lit, 0, 'none at zoom 47, where a galaxy has a sky of its own');
  sky(0.45, wide(0.45), 'low').draw();
  assert.equal(drew.lit, 0, 'none at DETAIL LOW');
  let last = 0;
  let most = 0;
  const lits = [];
  for (let i = 0; i < 160; i += 1) {
    s.look({ ...near, z: Math.max(1, 47 / 1.065 ** i) }).move(17).draw();
    most = Math.max(most, drew.lit - last);
    last = drew.lit;
    lits.push(last);
  }
  const full = lits[lits.length - 1];
  say(`rolled out from inside a galaxy: ${full} cells at the end, at most ${most} more in one picture`);
  assert.ok(full > 2000, `rolled out, they are back (${full})`);
  assert.ok(most < full * 0.25, `and come up a little a picture (at most ${most} of ${full} at once)`);
  // Rolled out fast and left there, their light comes up evenly and not in bands: every picture of it in one light's inks.
  const fast = sky(0.45, near).draw();
  const came = [];
  let inks = 0;
  for (let i = 0; i < 40; i += 1) {
    fast.look({ ...near, z: Math.max(4, 47 / 1.3 ** i) }).move(17).draw();
    const used = new Set();
    for (let k = 0; k < w * h; k += 1) if (drew.after[k] !== drew.before[k]) used.add(drew.after[k]);
    let light = 0;
    for (let k = 0; k < w * h; k += 1) if (drew.after[k] !== drew.before[k]) light += luma(drew.after[k]) - luma(ground);
    if (i > 10) came.push(light);
    inks = Math.max(inks, used.size);
  }
  const coming = came.filter((n) => n > 0 && n < came[came.length - 1] * 0.95).length;
  assert.ok(coming > 3, `they were seen coming up while the view stood (${coming} pictures)`);
  assert.ok(inks <= 48, `in one light at a time (${inks} inks in one picture; one light has 48)`);
}

// 9. Scrubbed and hurried. (Making a layer is two transforms: never both in one picture, but for the very first.)
{
  const F = load('cyclical/fft.js');
  const { fft2 } = F;
  let turns = 0;
  F.fft2 = (...a) => { turns += 1; return fft2(...a); };
  const s = sky(0.6, { x: 0.5, y: 0.25, z: 1 });
  turns = 0; // (The universe's own ripples are made with them too.)
  s.draw();
  assert.equal(turns, 4, 'the first two layers are made at once');
  let most = 0;
  const run = (step, n) => { for (let i = 0; i < n; i += 1) { turns = 0; step(i); s.draw(); most = Math.max(most, turns); } };
  run((i) => s.to(0.6 - i / 400), 120); // the strip dragged back a notch a picture
  run(() => s.move(17 * 100), 60); // SANDBOX at x100
  run(() => s.move(17 * 1000), 10); // and x1000
  assert.ok(most <= 1, `never a whole layer in one picture (${most} of its two transforms)`);
  s.to(0.4512);
  run(() => s.move(1), 75); // (the one under way when it let go, and then its own two: twenty pictures each, and a few over)
  F.fft2 = fft2;
  const has = L.layerOf(s.state.cycle, s.state.rails);
  // (The two on either side of it, or two made close about it as the clock went by: which, is chance.)
  assert.ok(has.was !== null && has.was.notch <= 180 && has.now.notch >= 181 && has.now.notch - has.was.notch <= L.PAIR, `let go, it soon has the layers of that moment (${has.was?.notch} and ${has.now.notch} about 180.5)`);
  // In time ten times as fast, once it has seen how fast, the layers are made far enough ahead to give way smoothly, not step.
  let steps = 0;
  for (let i = 0; i < 260; i += 1) { s.move(170).draw(); const at = L.layerOf(s.state.cycle, s.state.rails); if (i > 140 && at.over === 1) steps += 1; }
  assert.ok(steps < 12, `at x10 one layer gives way to the next (${steps} of 119 pictures stood on one)`);
}
console.log('check-omega-darkweb: ok');
