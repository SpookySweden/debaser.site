/**
 * GALAXIES MEET (app/lib/backdrops/cyclical/pair-draw.ts, pair-make.ts; docs/lanes/galaxies-meet/BRIEF.md): two colliding galaxies in their own grains.
 *   1 the first moment is the map's two stamps, cell for cell; through the hand-over the lit cells and the light keep within bounds
 *   2 the last moment is the one stamp the map keeps, cell for cell
 *   3 no grain moves more than 0.06 of its galaxy's radius in a frame at 60 a second, the hearts' own way counted; no cell blinks
 *   4 the same picture twice: two makes, any order, whatever was worked ahead
 *   5 every lit cell holds a grain: nothing past the bodies and their tails
 *   6 the burst makes grains brighter and lights no cell more
 *   7 no slice does more than so many reads of the tide or walks of the path (counted, not timed)
 *   8 a pair let go keeps its last stamp and nothing else
 *   9 how much of a disc is left: in bounds, the right way in each of its reasons, spread over 200 pairs
 *  10 where two galaxies share a cell the nearer has the most of its colour
 *  11 every kind of pair and the short form draw, all through
 *  12 from afar: two cells that brighten and become one
 * Run: node Temp/check-omega-pair-draw.cjs            the claims
 *      node Temp/check-omega-pair-draw.cjs --plants   each planted fault, in a process of its own, must be caught
 *      node Temp/check-omega-pair-draw.cjs --time     the counts and the times for a pair 30 and 200 cells wide (alone on the machine)
 */
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const K = require('../scripts/omega-pair-kit.cjs');

const DRAW = 'cyclical/pair-draw.ts';
const MAKE = 'cyclical/pair-make.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  jump: [DRAW, 'if (grain < 1) for (const [d, g] of order.entries())', 'if (grain < 0) for (const [d, g] of order.entries())', '1 '],
  shifted: [DRAW, 'const cx = Math.floor(at.x + sx + missX * lean);', 'const cx = Math.floor(at.x + sx * 1.3 + missX * lean);', '5 '],
  flare: [DRAW, '          CELL[held] = cell;\n', '          CELL[held] = cell;\n          if (lights > 0.5 && cx + 4 < w) pixels[cell + 4] = now.fresh;\n', '5 '],
  flicker: [DRAW, 'const lot = seeds.luck[i] / 255;', 'const lot = ((seeds.luck[i] + Math.floor(f * 28800) * 37) & 255) / 255;', '3 '],
  chance: [MAKE, 'hash(stamp.seed, 0x92, i) & 255', 'Math.floor(Math.random() * 256)', '4 '],
  end: [DRAW, 'lit += drawLeft(pixels, w, h, pair.left, now.at[host], now.cells[host]', 'lit += drawLeft(pixels, w, h, pair.left, now.at[host], 0.9 * now.cells[host]', '2 '],
  swell: [DRAW, 'const cy = Math.floor(at.y + sy + missY * lean);', 'const cy = Math.floor(at.y + sy * (1 + 0.4 * burstAt(pair, f)) + missY * lean);', '5 '],
  dull: [DRAW, 'shine + LOOK.burst * lights', 'shine', '6 '],
  lump: [MAKE, 'slice: { tide: 1500, grains: 40 }', 'slice: { tide: 40_000_000, grains: 6000 }', '7 '],
  keep: [DRAW, '  delete bare.rem;\n', '', '8 '],
  painted: [DRAW, 'const deep = d === 0 ? sz : sz - oz;', 'const deep = d === 0 ? sz : -999;', '10 '],
  eaten: [DRAW, '[host] : [0, 1]) {\n    const x', '[0] : [0, 1]) {\n    const x', '12 '],
  leap: [MAKE, 'foldGrainAt(pair.tide, pair.rem, f, d, i, G);', 'foldGrainAt(pair.tide, pair.rem, f > 0.7 ? f + 0.1 : f, d, i, G);', '3 '],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, plant] of Object.entries(PLANTS)) {
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, PAIR_PLANT: name }, encoding: 'utf8' });
    const said = (/AssertionError[^:]*: (.*)/.exec(r.stderr) || [])[1] || r.stderr.slice(0, 200);
    const ok = r.status !== 0 && said.startsWith(plant[3]);
    if (!ok) bad += 1;
    console.log(`${ok ? 'red, as it must be' : 'NOT CAUGHT RIGHTLY'}: ${name}: ${said}`);
  }
  process.exit(bad ? 1 : 0);
}
const plant = PLANTS[process.env.PAIR_PLANT];
const L = K.loader((file, text) => {
  if (plant === undefined || file !== plant[0]) return text;
  assert.equal(text.split(plant[1]).length, 2, 'the plant finds its place');
  return text.replace(plant[1], () => plant[2]);
});
const E = L('engine.ts');
const T = L('cyclical/tide.ts');
// Counted: reads of the tide, walks of a path.
const count = { reads: 0, path: 0 };
const fated = T.tideFated;
T.tideFated = (...a) => { count.reads += 1; return fated(...a); };
const swing = T.swingPath;
T.swingPath = (o) => { const s = swing(o); const p = s.path; return { ...s, path: (f, out) => { count.path += 1; p(f, out); } }; };
const M = L(MAKE);
const D = L(DRAW);
const ST = L('cyclical/stamps.ts');
const px = E.pixel;
const [W, H] = [400, 300];
const GROUND = px(26, 21, 37);
const body = (kind, seed, cells, tilt, size = 1) => ({ kind, seed, cells, flat: kind === 'spiral' ? 0.35 : 1, tilt: kind === 'spiral' ? tilt : 0, size });
const stampOf = (b) => ST.makeStamp(ST.lookOf(b.kind), b.kind, b.seed, b.cells, b.flat, b.tilt);
const twelve = (r, g, b) => Uint32Array.from({ length: 12 }, (_, i) => { const s = Math.floor(i / 3); const t = [0, 0.35, 0.55][i % 3]; const c = (v) => Math.round((v + (255 - v) * t) * (1 - 0.08 * s)); return px(c(r), c(g), c(b)); });
const INKS = [twelve(200, 160, 40), twelve(70, 110, 200)];
const askOf = (a, b, o = {}) => ({ a, b, dx: 2.7 * a.cells, dy: 0.7 * a.cells, short: false, gas: 0.85, age: 0.25, ...o });
const ASK = askOf(body('spiral', 11, 30, 0.45), body('spiral', 23, 27.6, 2.5, 0.92));
const scene = (pair, f, inks = INKS) => {
  const { ask } = pair;
  const a = { x: W / 2 - ask.dx * 0.3 + 0.37, y: H / 2 - ask.dy * 0.3 + 0.61 };
  const b = { x: a.x + ask.dx, y: a.y + ask.dy };
  const cells = [ask.a.cells, ask.b.cells];
  return { f, at: D.heartsOf(pair, f, a, b, cells[pair.swapped ? 1 : 0]), cells, stamps: [stampOf(ask.a), stampOf(ask.b)], inks, young: [0.55, 0.75], fresh: px(200, 222, 255), floor: GROUND };
};
const draw = (pair, now) => { const p = new Uint32Array(W * H); const drawn = D.drawPair(p, W, H, pair, now); return { p, drawn }; };
const luma = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
const light = (p) => p.reduce((s, c) => s + (c === 0 ? 0 : luma(c)), 0);
const litOf = (p) => p.reduce((s, c) => s + (c === 0 ? 0 : 1), 0);
const differ = (p, q) => p.reduce((s, c, i) => s + (c === q[i] ? 0 : 1), 0);
const digest = (p) => createHash('sha1').update(new Uint8Array(p.buffer)).digest('hex');

if (process.argv.includes('--time')) {
  for (const long of [15, 100]) {
    const ask = askOf(body('spiral', 11, long, 0.45), body('spiral', 23, long * 0.92, 2.5, 0.92));
    const work = M.makePair(ask);
    const slices = [];
    let pair;
    for (;;) { const t = performance.now(); const r = work.next(); slices.push(performance.now() - t); if (r.done) { pair = r.value; break; } }
    slices.sort((a, b) => b - a);
    console.log(`${long * 2} cells wide: made in ${slices.length} slices, ${slices.reduce((a, b) => a + b, 0).toFixed(0)} ms in all, the slowest ${slices.slice(0, 3).map((v) => v.toFixed(1)).join(', ')} ms; ${(pair.bytes / 1048576).toFixed(2)} MB`);
    for (const f of [0.3, 0.7]) {
      const cells = [ask.a.cells, ask.b.cells];
      let most = 0; let sum = 0; let grains = 0; let ahead = 0;
      count.reads = 0;
      const frames = 300;
      // (the first frame after a jump works out two key moments at once; after it 1/15 of one a frame, made ahead)
      const first = performance.now(); draw(pair, scene(pair, f)); const seek = performance.now() - first;
      const budget = long < 50 ? 100 : 800;
      for (let i = 1; i <= frames; i += 1) {
        const now = scene(pair, f + i / 28800);
        const p = new Uint32Array(W * H);
        const t = performance.now();
        const d = D.drawPair(p, W, H, pair, now);
        ahead += D.aheadOf(pair, now.f, cells, budget);
        const ms = performance.now() - t;
        most = Math.max(most, ms); sum += ms; grains = Math.max(grains, d.grains);
      }
      console.log(`  at ${f}: ${grains} grains drawn, ${(ahead / frames).toFixed(0)} grains worked ahead a frame (even), a frame ${(sum / frames).toFixed(2)} ms, the slowest ${most.toFixed(2)} ms; a jump in time ${seek.toFixed(1)} ms once`);
    }
  }
  process.exit(0);
}

const pair = M.runPair(ASK);
const m = pair.swing.moments;

// 1. the take-over
{
  const now = scene(pair, 0);
  const map = new Uint32Array(W * H);
  for (const g of [0, 1]) ST.stampAt(map, W, H, now.at[g].x, now.at[g].y, now.stamps[g], now.cells[g], (t, s) => INKS[g][(s + 1) * 3 + t - 1], now.young[g]);
  const off = differ(draw(pair, now).p, map);
  assert.equal(off, 0, `1 the first moment is the map's two stamps (${off} of ${litOf(map)} cells differ)`);
  const [lit0, light0] = [litOf(map), light(map)];
  let [lo, hi, ll, lh, change] = [9, 0, 9, 0, 0];
  let was = null;
  for (let k = 0; k <= 60; k += 1) {
    const { p } = draw(pair, { ...scene(pair, (k / 60) * 0.19), at: now.at });
    lo = Math.min(lo, litOf(p) / lit0); hi = Math.max(hi, litOf(p) / lit0);
    ll = Math.min(ll, light(p) / light0); lh = Math.max(lh, light(p) / light0);
    if (was) change = Math.max(change, differ(p, was) / lit0);
    was = p;
  }
  assert.ok(lo > 0.85 && hi < 1.15 && ll > 0.85 && lh < 1.15, `1 the hand-over keeps the lit cells (${lo.toFixed(2)} to ${hi.toFixed(2)}) and the light (${ll.toFixed(2)} to ${lh.toFixed(2)}) of the stamps`);
  console.log(`1 take-over: 0 of ${lit0} cells differ at the first touch; through the hand-over lit cells ${lo.toFixed(2)} to ${hi.toFixed(2)}, light ${ll.toFixed(2)} to ${lh.toFixed(2)} of the stamps'`);
}
// 2. the end
{
  const now = scene(pair, M.MAKE.home);
  const map = new Uint32Array(W * H);
  const { stamp, grown } = pair.left;
  ST.stampAt(map, W, H, now.at[0].x, now.at[0].y, stamp, now.cells[0] * grown, (t, s) => INKS[0][(s + 1) * 3 + t - 1], 0);
  const off = differ(draw(pair, now).p, map);
  assert.equal(off, 0, `2 the last moment is the stamp that stays (${off} cells differ)`);
  assert.ok(Math.hypot(now.at[0].x - now.at[1].x, now.at[0].y - now.at[1].y) < 1e-6, '2 the hearts are one');
  const one = draw(pair, scene(pair, 0.8)).p;
  const ratio = litOf(map) / litOf(one);
  assert.ok(ratio > 0.4 && ratio < 1.6, `2 the stamp has the grains' own size and light (${ratio.toFixed(2)})`);
  const flat = (b) => b.flat;
  assert.ok(stamp.flat > flat(ASK.a), '2 what is left is rounder');
  console.log(`2 the end: 0 of ${litOf(map)} cells differ from the stamp that stays; its oval ${grown.toFixed(2)} times as long, ${stamp.flat.toFixed(2)} flat (was ${ASK.a.flat}); lit cells ${ratio.toFixed(2)} of the grains' as the hearts met`);
}
// 3. no jump
{
  // Every grain near the join, where the fastest are; the rest of the event by a sample. The short form is half as long.
  const quick = M.runPair({ ...ASK, short: true });
  let worst = 0; let where = ''; let drift = 0;
  const p = new Float64Array(4);
  for (const [name, one, frames] of [['long', pair, 28800], ['short', quick, 14400]]) {
    const [lo, hi] = [one.tide.fold - 0.01, one.tide.fold + 0.06].map((f) => Math.round(f * M.MAKE.keys));
    for (const d of [0, 1]) for (let i = 0; i < one.sides[d].seeds.n; i += 1) {
      const all = i % 41 === 0;
      let had = null;
      for (let k = all ? 0 : lo; k <= (all ? M.MAKE.home * M.MAKE.keys : hi); k += 1) {
        M.grainInto(one, k / M.MAKE.keys, d, i, p, 0);
        if (had) { const s = (Math.hypot(p[0] - had[0], p[1] - had[1], p[2] - had[2]) * M.MAKE.keys) / frames; if (s > worst) { worst = s; where = `${(k / M.MAKE.keys).toFixed(3)}, ${name} form`; } }
        had = [p[0], p[1], p[2]];
      }
    }
  }
  for (let k = 1; k <= 1.3 * 28800; k += 7) {
    const [a, b] = [scene(pair, (k - 1) / 28800).at, scene(pair, k / 28800).at];
    for (const g of [0, 1]) drift = Math.max(drift, Math.hypot(a[g].x - b[g].x, a[g].y - b[g].y) / 30);
    if (k > 3000) k += 60;
  }
  assert.ok(worst + drift < 0.06, `3 no grain jumps (${worst.toFixed(4)} of a radius a frame at ${where}, the hearts ${drift.toFixed(4)})`);
  // A flicker is a cell lit, dark, and lit again in three frames running; a grain that moves on doesn't come back.
  let most = 0; let at = 0;
  for (let k = 0; k < 70; k += 1) {
    const f = 0.03 + (k / 70) * 1.2;
    const now = scene(pair, f);
    const [one, two, three] = [0, 1, 2].map((q) => draw(pair, { ...now, f: f + q / 28800 }));
    let blinks = 0;
    for (let i = 0; i < one.p.length; i += 1) if ((one.p[i] === 0) === (three.p[i] === 0) && (one.p[i] === 0) !== (two.p[i] === 0)) blinks += 1;
    const part = blinks / Math.max(1, one.drawn.lit);
    if (part > most) { most = part; at = f; }
  }
  assert.ok(most < 0.02, `3 nothing flickers (${(100 * most).toFixed(1)}% of the cells blink in three frames at ${at.toFixed(3)})`);
  console.log(`3 no jump: a grain at most ${worst.toFixed(4)} of a radius a frame (60 a second, at ${where}), its heart ${drift.toFixed(4)}; at most ${(100 * most).toFixed(1)}% of the cells blink`);
}
// 4. the same twice
{
  const again = M.runPair(ASK);
  const fs = [0, 0.12, 0.26, 0.4, 0.55, 0.61, 0.77, 0.9, 1, 1.2, 1.3];
  const one = fs.map((f) => digest(draw(pair, scene(pair, f)).p));
  const two = [...fs].reverse().map((f) => { D.aheadOf(again, f + 0.01, [30, 27.6], 333); D.aheadOf(again, f, [30, 27.6], 90); return digest(draw(again, scene(again, f)).p); }).reverse();
  assert.deepEqual(one, two, '4 the same picture twice');
  console.log(`4 the same ${fs.length} pictures from two makes, backwards, with work done ahead`);
}
// 5. nothing outside
{
  const p = new Float64Array(4);
  let cells = 0;
  for (const f of [0.2, 0.27, 0.34, 0.5, 0.58, 0.66, 0.72, 0.8]) {
    const now = scene(pair, f);
    const near = new Uint8Array(W * H);
    for (const d of [0, 1]) {
      const g = pair.swapped ? 1 - d : d;
      const t = M.toScreen(pair.sides[d], now.stamps[g].flat, now.stamps[g].tilt);
      for (let i = 0; i < pair.sides[d].seeds.n; i += 1) {
        M.grainInto(pair, f, d, i, p, 0);
        const x = now.at[g].x + (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) * now.cells[g];
        const y = now.at[g].y + (t[3] * p[0] + t[4] * p[1] + t[5] * p[2]) * now.cells[g];
        for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) { const [q, r] = [Math.floor(x) + a, Math.floor(y) + b]; if (q >= 0 && r >= 0 && q < W && r < H) near[r * W + q] = 1; }
      }
    }
    const { p: picture, drawn } = draw(pair, now);
    let out = 0;
    picture.forEach((c, i) => { if (c !== 0 && near[i] === 0) out += 1; });
    cells += litOf(picture);
    // (the hearts are off their path by up to a cell or so before the first pass: the lean of a grain near the other galaxy)
    assert.ok(out <= 0.01 * drawn.lit, `5 every lit cell holds a grain (${out} of ${drawn.lit} do not, at ${f})`);
    assert.ok(litOf(picture) <= drawn.grains, `5 never more cells than grains (${litOf(picture)} against ${drawn.grains}, at ${f})`);
  }
  console.log(`5 nothing outside: ${cells} lit cells over eight moments, each a grain's, never more cells than grains`);
}
// 6. the burst
{
  const quiet = { ...pair, ask: { ...pair.ask, gas: 0 }, slots: [] };
  assert.equal(D.burstAt(pair, m.pass1 - 0.001), 0, '6 no burst before the first pass');
  const says = [];
  // (Judged with the new suns' own colour left out: that is lighter too, and would hide a burst that is only blue.)
  const { blue } = D.LOOK;
  D.LOOK.blue = 0;
  for (const f of [0.3, 0.62, 0.76]) {
    const [a, b] = [draw(pair, scene(pair, f)).p, draw(quiet, scene(pair, f)).p];
    let set = 0;
    a.forEach((c, i) => { if ((c === 0) !== (b[i] === 0)) set += 1; });
    assert.equal(set, 0, `6 the burst lights no cell more (${set} at ${f})`);
    const up = light(a) / light(b);
    assert.ok(up > (f < 0.5 ? 1.005 : 1.03), `6 the burst is brighter (${up.toFixed(3)} at ${f})`);
    says.push(`${up.toFixed(2)} at ${f}`);
  }
  D.LOOK.blue = blue;
  console.log(`6 the burst: the same cells, their light ${says.join(', ')} times the quiet pair's`);
}
// 7. slices
{
  const work = M.makePair(ASK);
  let [reads, walks, slices] = [0, 0, 0];
  for (;;) {
    count.reads = 0; count.path = 0;
    const r = work.next();
    slices += 1; reads = Math.max(reads, count.reads); walks = Math.max(walks, count.path);
    if (r.done) break;
  }
  assert.ok(reads <= 700 && walks <= 1000, `7 no slice is long (${reads} reads of the tide, ${walks} walks of the path)`);
  console.log(`7 made in ${slices} slices; the most in one: ${reads} reads of the tide, ${walks} walks of the path`);
}
// 8. let go
{
  const p = M.runPair(ASK);
  draw(p, scene(p, 0.4));
  const had = p.bytes;
  const left = D.freePair(p);
  assert.ok(p.tide === undefined && p.rem === undefined && p.sides === undefined && p.slots.length === 0, '8 a pair let go holds nothing');
  assert.ok(left.stamp.dens.length > 0 && p.bytes < 4096, '8 but its last stamp');
  console.log(`8 a pair takes ${(had / 1048576).toFixed(2)} MB; let go, ${p.bytes} bytes (its last stamp)`);
}
// 9. what is left of a disc
{
  const base = { ratio: 0.8, gas: 0.5, spin: 0.3, gap: 1.5, age: 0.4 };
  const less = (over, why) => assert.ok(M.discLeft({ ...base, ...over }) < M.discLeft(base), `9 ${why}`);
  less({ ratio: 1 }, 'the more equal the less is left'); less({ gas: 0.2 }, 'less gas, less left'); less({ spin: 1 }, 'turning with the pass, less left'); less({ gap: 1.2 }, 'a nearer pass, less left'); less({ age: 0.9 }, 'older, less left');
  const at = (i, q) => { const x = Math.sin(i * 12.9898 + q * 78.233) * 43758.5453; return x - Math.floor(x); };
  const all = Array.from({ length: 200 }, (_, i) => M.discLeft({ ratio: 0.12 + 0.88 * at(i, 1), gas: 0.3 + 0.7 * at(i, 2), spin: 2 * at(i, 3) - 1, gap: 1.25 + 0.5 * at(i, 4), age: at(i, 5) })).sort((a, b) => a - b);
  const q = [0, 20, 50, 100, 150, 180, 199].map((k) => all[k].toFixed(2));
  assert.ok(all[0] >= 0.05 && all[199] <= 0.9 && all[150] - all[50] > 0.15, `9 spread over 200 pairs (${q.join(' ')})`);
  assert.ok(new Set(all.map((v) => v.toFixed(3))).size > 120, '9 not all at the ends');
  console.log(`9 what is left of the disc over 200 pairs: least ${q[0]}, a tenth under ${q[1]}, a quarter ${q[2]}, half ${q[3]}, three quarters ${q[4]}, nine tenths ${q[5]}, most ${q[6]}`);
}
// 10. in front and behind
{
  const pure = [new Uint32Array(12).fill(px(255, 0, 0)), new Uint32Array(12).fill(px(0, 0, 255))];
  const quiet = { ...pair, ask: { ...pair.ask, gas: 0 }, slots: [] };
  const p = new Float64Array(4);
  const own = [0, 1].map((d) => M.shownOf(pair.sides[d], [30, 27.6][d]));
  let [right, shared] = [0, 0];
  for (const f of [0.56, 0.58, 0.6, 0.62, 0.64, 0.66, 0.68, 0.7]) {
    const now = scene(pair, f, pure);
    const picture = draw(quiet, now).p;
    const nearest = [new Map(), new Map()];
    const P6 = new Float64Array(6); pair.swing.path(f, P6);
    const apart = [0, 1, 2].reduce((s, q) => s + pair.axes[q][2] * (P6[3 + q] - P6[q]), 0) / 2200 * 30;
    for (const d of [0, 1]) {
      const t = M.toScreen(pair.sides[d], now.stamps[d].flat, now.stamps[d].tilt);
      for (let i = 0; i < own[d]; i += 1) {
        // (between two key moments, as it is drawn)
        M.grainInto(pair, f, d, i, p, 0);
        const c = [0, 3, 6].map((q) => (t[q] * p[0] + t[q + 1] * p[1] + t[q + 2] * p[2]) * now.cells[d]);
        const cell = Math.floor(now.at[d].y + c[1]) * W + Math.floor(now.at[d].x + c[0]);
        const deep = c[2] + (d === 1 ? apart : 0);
        nearest[d].set(cell, Math.min(nearest[d].get(cell) ?? Infinity, deep));
      }
    }
    for (const [cell, a] of nearest[0]) {
      const b = nearest[1].get(cell);
      const c = picture[cell];
      if (b === undefined || Math.abs(a - b) < 5 || (c & 255) === 0 || ((c >>> 16) & 255) === 0) continue;
      shared += 1;
      if ((c & 255) > ((c >>> 16) & 255) === a < b) right += 1;
    }
  }
  assert.ok(shared >= 20 && right / shared > 0.85, `10 the nearer has the most of the colour (${right} of ${shared} shared cells)`);
  console.log(`10 in front and behind: the nearer galaxy has the most of the colour in ${right} of ${shared} shared cells`);
}
// 11. every kind
{
  const c = 20;
  const list = [['a giant and a spiral', body('giant', 9, c, 0), body('spiral', 31, c * 0.9, 2.2)], ['a spiral and a dwarf', body('spiral', 23, c, 0.5), body('dwarf', 31, c * 0.4, 0)], ['two giants', body('giant', 9, c, 0), body('giant', 12, c * 0.9, 0, 0.9)], ['two dwarfs', body('dwarf', 9, 8, 0), body('dwarf', 12, 7, 0, 0.9)], ['a small one first', body('spiral', 6, c * 0.5, 1, 0.65), body('spiral', 5, c, 0.3, 1.2)], ['the short form', body('spiral', 11, c, 0.45), body('spiral', 23, c, 2.5), true]];
  const said = [];
  for (const [name, a, b, short] of list) {
    const q = M.runPair(askOf(a, b, { short: short === true }));
    assert.equal(q.swapped, name === 'a small one first', `11 ${name}: the heavier is the host`);
    for (let k = 0; k <= 13; k += 1) {
      const { p, drawn } = draw(q, scene(q, k / 10));
      assert.ok(drawn.lit > 10, `11 ${name} is drawn at ${k / 10}`);
      for (const v of p) assert.ok(v === 0 || v >>> 24 === 255, `11 ${name}: whole colours`);
    }
    const now = scene(q, 0);
    const map = new Uint32Array(W * H);
    for (const g of q.swapped ? [1, 0] : [0, 1]) ST.stampAt(map, W, H, now.at[g].x, now.at[g].y, now.stamps[g], now.cells[g], (t, s) => INKS[g][(s + 1) * 3 + t - 1], now.young[g]);
    assert.equal(differ(draw(q, now).p, map), 0, `11 ${name} begins as its stamps`);
    said.push(`${name} (disc left ${q.kept.toFixed(2)}, ${q.left.grown.toFixed(2)} as long)`);
  }
  console.log(`11 drawn all through, each from its own stamps: ${said.join('; ')}`);
}
// 12. from afar
{
  const small = M.runPair({ ...askOf(body('spiral', 6, 2, 1, 0.65), body('spiral', 5, 4, 0.3, 1.2)), dx: 14, dy: 4 });
  const far = (f, x) => { const p = new Uint32Array(W * H); const n = D.drawFar(p, W, H, small, f, [{ x: 50.2, y: 50.2 }, { x, y: 50.2 }], INKS, px(200, 222, 255)); assert.equal(litOf(p), n, '12 from afar only the cells it says'); return { p, n }; };
  assert.equal(far(0.1, 60).n, 2, '12 from afar: two cells');
  assert.equal(far(0.1, 60).p[50 * W + 50], INKS[0][3], '12 from afar: each its own ink');
  assert.ok(light(far(0.7, 60).p) > light(far(0.1, 60).p), '12 from afar: brighter in the burst');
  const end = far(1.1, 50.2);
  assert.ok(end.n === 1 && end.p[50 * W + 50] === INKS[1][4], "12 from afar: one cell at the end, the heavier's");
  console.log('12 from afar: two cells, brighter in the burst, one at the end in the ink of the heavier');
}
console.log('check-omega-pair-draw: passed');
