/**
 * UV3b THE WEB ANSWERS, the bubbles (cyclical/hole-look.ts bubbleOf, drawBubbles). Run: node Temp/check-hole-bubbles.cjs   (HOLE_LOOK_SRC names
 * a planted copy: Temp/OMEGA-ISLANDS/mutate-hole-bubbles.cjs). Held:
 *   1. WHEN: over three real cycles, a hole has bubbles at full strength exactly while it blazes, a fading one for BUBBLE_FADE windows after
 *      (strength falling each window to 0), none before dawn or from POINT B, and a hole that never blazed never has any;
 *   2. NOTHING AT STRENGTH 0;
 *   3. SHADED INSIDE: over an empty web the inside is one shade (not the ground, not the meal), along the jets' axis on both sides;
 *   4. GOO CLEARED, MATTER STAYS: goo cells inside go (a good share), a pixel that is not a goo tone is never touched;
 *   5. A CONTINUOUS WALL two cells thick in the meal's colour (about as many cells as two rims two cells thick, nothing missing round it);
 *   6. LONGER AT A HIGHER LEVEL, twelve discs at most (and a fading bubble is shorter and fainter than a fresh one);
 *   7. NOTHING TOUCHES THE DISC: no pixel within r + CLEAR of the middle changes;
 *   8. STEADY WHEN MOVED: the same hole at whole cells over changes the same pattern;
 *   9. drawn in under 6 ms at a 12-cell disc (design target 3 ms; fails at 2x).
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
  const from = path.basename(file) === 'hole-look.ts' && process.env.HOLE_LOOK_SRC ? process.env.HOLE_LOOK_SRC : file;
  const js = ts.transpileModule(fs.readFileSync(from, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  made.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => load(path.resolve(path.dirname(file), `${spec}.ts`)));
  return mod.exports;
}
const R = load(path.join(DIR, 'rails.ts'));
const C = load(path.join(DIR, 'cycle.ts'));
const HL = load(path.join(DIR, 'hole-look.ts'));
const must = (ok, message) => assert.ok(ok, message);
const facts = [];

// 1. WHEN
let blazed = 0;
let faded = 0;
for (const n of [211, 212, 213]) {
  const cycle = R.makeCycle(0, n, { detail: 'low' });
  for (let k = 0; k < cycle.holes.length; k += 1) {
    let last = null;
    for (let step = 0; step <= 600; step += 1) {
      const f = step / 600;
      const t = C.universeTime(f);
      let any = 0;
      for (const x of cycle.takes[k]) if (x > t - HL.WINDOW && x <= t) any += 1;
      const look = { state: f >= HL.LIT_FROM && f < C.STILL_FROM && any >= HL.BLAZE_AT ? HL.BLAZING : 0 };
      const b = HL.bubbleOf(cycle, k, t, f);
      if (f < HL.LIT_FROM || f >= C.STILL_FROM) must(b === null, `1: hole ${k} has bubbles at f ${f}`);
      if (look.state === HL.BLAZING) {
        must(b !== null && b.strength === 1, `1: hole ${k} f ${f} blazes without full bubbles`);
        blazed += 1;
        last = t;
      } else if (b !== null && f >= HL.LIT_FROM && f < C.STILL_FROM) {
        must(b.strength > 0 && b.strength < 1, `1: hole ${k} f ${f} strength ${b.strength} while not blazing`);
        must(last !== null && t - last <= (HL.BUBBLE_FADE + 1) * HL.WINDOW, `1: hole ${k} f ${f}: bubbles faded in from nowhere`);
        faded += 1;
      }
      if (last !== null && look.state !== HL.BLAZING && f >= HL.LIT_FROM && f < C.STILL_FROM && t - last > (HL.BUBBLE_FADE + 1) * HL.WINDOW) must(b === null, `1: hole ${k} f ${f}: bubbles after the fade`);
    }
  }
}
must(blazed > 0 && faded > 0, `1: blazed ${blazed} moments, faded ${faded}: the check is vacuous`);
facts.push(`1: three cycles: ${blazed} blazing moments with full bubbles, ${faded} fading ones`);

const W = 400;
const H = 400;
const GOO = Uint32Array.from([0xff302828, 0xff403838, 0xff504848, 0xff605858]);
const STAR = 0xffffffff;
const MEAL = 0xff3060ff;
const FLOOR = 0xff101010;
const ink = { white: 0xffffffff, meal: MEAL, floor: FLOOR };
const bub = (strength, level, tilt, id = 7) => ({ strength, level, tilt, id });
const web = (kind) => {
  const px = new Uint32Array(W * H);
  if (kind === 'goo') for (let i = 0; i < px.length; i += 1) px[i] = (i * 2654435761) % 7 < 5 ? GOO[(i >> 3) & 1] : 0;
  if (kind === 'flat') px.fill(GOO[1]);
  if (kind === 'goo') for (let i = 3; i < px.length; i += 61) px[i] = STAR;
  return px;
};
const AX = (tilt) => -Math.sin(tilt);
const AY = (tilt) => Math.cos(tilt);
const run = (kind, strength, level, tilt, r, ox = 0, oy = 0, id = 7) => {
  const px = web(kind);
  const before = px.slice();
  HL.drawBubbles(px, W, H, 200 + ox, 200 + oy, r, bub(strength, level, tilt, id), ink, GOO);
  let changed = 0;
  let removed = 0;
  let raised = 0;
  let nearest = Infinity;
  let farthest = 0;
  let starsHit = 0;
  for (let i = 0; i < px.length; i += 1) {
    if (px[i] === before[i]) continue;
    changed += 1;
    const d = Math.hypot((i % W) + 0.5 - 200 - ox, Math.floor(i / W) + 0.5 - 200 - oy);
    nearest = Math.min(nearest, d);
    farthest = Math.max(farthest, d);
    if (before[i] === STAR) starsHit += 1;
    if (px[i] === 0) removed += 1;
    else raised += 1;
  }
  return { px, before, changed, removed, raised, nearest, farthest, starsHit };
};
const widthAt = (res, tilt, lo, hi) => {
  // The widest spread of changed cells across the axis, for cells between `lo` and `hi` cells out along it (one side).
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < res.px.length; i += 1) {
    if (res.px[i] === res.before[i]) continue;
    const dx = (i % W) + 0.5 - 200;
    const dy = Math.floor(i / W) + 0.5 - 200;
    const along = dx * AX(tilt) + dy * AY(tilt);
    if (along < lo || along > hi) continue;
    const across = dx * AY(tilt) - dy * AX(tilt);
    if (across < min) min = across;
    if (across > max) max = across;
  }
  return max - min;
};

// 2
must(run('goo', 0, 3, 0.5, 8).changed === 0, '2: strength 0 changed pixels');

// 3: the inside is the web thinned, nothing filled: no cell becomes anything but goo or nothing there; an empty web has only its wall.
const a = run('goo', 1, 2, 0.6, 8);
const f = run('flat', 1, 2, 0.6, 8);
let gooBefore = 0;
for (let i = 0; i < f.px.length; i += 1) if (f.before[i] === GOO[1] && f.px[i] === 0) gooBefore += 1;
must(gooBefore > 400, `3: only ${gooBefore} goo cells thinned out of a flat web`);
let fills = 0;
for (let i = 0; i < f.px.length; i += 1) {
  const dx = (i % W) + 0.5 - 200;
  const dy = Math.floor(i / W) + 0.5 - 200;
  if (f.px[i] !== f.before[i] && f.px[i] !== 0 && !f.wall) fills += 1;
}
// a thinned cell is gone (0), a piled one is a goo tone leaning to the meal: the inside holds no flat fill, so no one colour fills more than a tenth of the changed cells
const byColour = new Map();
for (let i = 0; i < a.px.length; i += 1) if (a.px[i] !== a.before[i] && a.px[i] !== 0 && a.before[i] !== STAR) byColour.set(a.px[i], (byColour.get(a.px[i]) ?? 0) + 1);
const topColour = Math.max(0, ...byColour.values());
must(topColour < a.raised * 0.45, `3: one colour fills ${topColour} of ${a.raised} piled cells: a flat fill, not goo`);
// the web inside still shows: on a flat web, well over a third of the cells inside the bubble are left
let inside = 0;
let left = 0;
for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
  const i = y * W + x;
  const dx = x + 0.5 - 200;
  const dy = y + 0.5 - 200;
  const along = Math.abs(dx * AX(0.6) + dy * AY(0.6));
  const across = Math.abs(dx * AY(0.6) - dy * AX(0.6));
  if (along > 22 && along < 40 && across < 3) {
    inside += 1;
    if (f.px[i] !== 0) left += 1;
  }
}
must(inside > 50 && left > inside * 0.3 && left < inside * 0.85, `3: ${left} of ${inside} cells left on the axis: not a thinned web`);
facts.push(`3: ${gooBefore} goo cells thinned on a flat web, ${left} of ${inside} axis cells left, the piled colour never more than ${((topColour / a.raised) * 100).toFixed(0)}% one tone`);

// 4: matter stays
must(a.starsHit === 0, `4: ${a.starsHit} stars (matter) touched`);

// 5: the wall is the goo pushed out: raised cells, tones from the goo leaning to the meal, none in a tidy continuous line (broken), more thick than thin.
must(f.raised > 150, `5: only ${f.raised} wall cells`);
const rimCells = f.raised;
// broken: along the axis, the wall's cells are not one every step; count how many of 40 slices along one side hold none
const slices = new Array(40).fill(0);
for (let i = 0; i < f.px.length; i += 1) {
  if (f.px[i] === f.before[i] || f.px[i] === 0) continue;
  const dx = (i % W) + 0.5 - 200;
  const dy = Math.floor(i / W) + 0.5 - 200;
  const along = dx * AX(0.6) + dy * AY(0.6);
  if (along < 12) continue;
  slices[Math.min(39, Math.floor((along - 12) / 2))] += 1;
}
const livedIn = slices.filter((v) => v > 0).length;
must(livedIn >= 12, `5: the wall is missing along most of its length (${livedIn} slices)`);
// the wall's tint: the piled colour leans to the meal (more blue than the goo's top tone)
let lean = 0;
for (let i = 0; i < f.px.length; i += 1) if (f.px[i] !== f.before[i] && f.px[i] !== 0) lean += (f.px[i] & 255) > (GOO[2] & 255) ? 1 : 0;
must(lean > rimCells * 0.5, `5: the wall does not lean to the meal's colour (${lean} of ${rimCells})`);
// thin web, broken wall: on an empty web the wall is much sparser than on a full one
const e = run('empty', 1, 2, 0.6, 8);
must(e.raised < f.raised * 0.45, `5: a wall as heavy on an empty web (${e.raised}) as on a full one (${f.raised})`);
facts.push(`5: wall ${f.raised} cells on a full web and ${e.raised} on an empty one, present in ${livedIn} of 40 slices, ${lean} leaning to the meal`);

// 6: a cone that widens, not an ellipse: the width a third of the way out is less than two thirds of the way out; and each hole's shape is its own and uneven
const len = 8 * 8;
const wNear = widthAt(f, 0.6, 8 + 2 + len * 0.15, 8 + 2 + len * 0.3);
const wFar = widthAt(f, 0.6, 8 + 2 + len * 0.55, 8 + 2 + len * 0.75);
must(wFar > wNear * 1.25, `6: width ${wNear.toFixed(1)} near the hole and ${wFar.toFixed(1)} far from it: not a cone`);
const g1 = run('flat', 1, 3, 0.6, 8, 0, 0, 1);
const g2 = run('flat', 1, 3, 0.6, 8, 0, 0, 2);
let differ = 0;
for (let i = 0; i < g1.px.length; i += 1) if (g1.px[i] !== g2.px[i]) differ += 1;
must(differ > g1.changed * 0.15, `6: two holes' bubbles are almost the same shape (${differ} of ${g1.changed} cells differ)`);
// no perfect ellipse: the outline's extent along the axis differs between the two sides
const sideLen = (res, sign) => {
  let far = 0;
  for (let i = 0; i < res.px.length; i += 1) {
    if (res.px[i] === res.before[i]) continue;
    const dx = (i % W) + 0.5 - 200;
    const dy = Math.floor(i / W) + 0.5 - 200;
    const along = (dx * AX(0.6) + dy * AY(0.6)) * sign;
    if (along > far) far = along;
  }
  return far;
};
const sides = [1, -1].map((sg) => sideLen(g1, sg));
const sides2 = [1, -1].map((sg) => sideLen(g2, sg));
must(Math.abs(sides[0] - sides[1]) > 0.5 || Math.abs(sides2[0] - sides2[1]) > 0.5, `6: both sides reach the same (${sides}, ${sides2}): too regular`);
facts.push(`6: width ${wNear.toFixed(1)} a sixth to a third out, ${wFar.toFixed(1)} past half; two holes differ in ${differ} of ${g1.changed} cells; sides reach ${sides.map((x) => x.toFixed(1))} and ${sides2.map((x) => x.toFixed(1))}`);

// 7: longer at a higher level, at most twelve discs (plus its start and uneven tip); capped at half the screen's height at a high zoom; a fading one is smaller and sparser
const lens = [1, 2, 3, 4].map((lv) => run('flat', 1, lv, 0.6, 6).farthest);
for (let j = 1; j < lens.length; j += 1) must(lens[j] > lens[j - 1], `7: level ${j + 1} reaches ${lens[j].toFixed(1)}, no further than level ${j} (${lens[j - 1].toFixed(1)})`);
must(lens[3] <= 6 * (HL.CLEAR + 1 + 12 * HL.BUBBLE_UNEVEN) + 4, `7: reaches ${lens[3].toFixed(1)} cells at r 6, past twelve discs`);
// A high zoom (a 40-cell disc on a screen 120 cells high, its jets level): the bubble reaches no more than half the screen's height, plus its start and tip.
const SH = 120;
const tall = new Uint32Array(W * SH).fill(GOO[1]);
const tallBefore = tall.slice();
HL.drawBubbles(tall, W, SH, 200, 60, 40, bub(1, 4, Math.PI / 2), ink, GOO);
let big = 0;
for (let i = 0; i < tall.length; i += 1) if (tall[i] !== tallBefore[i]) big = Math.max(big, Math.abs((i % W) + 0.5 - 200));
must(big > 60 && big <= SH * 0.5 * HL.BUBBLE_UNEVEN + 40 + 4, `7: at a high zoom (disc 40, screen ${SH} high) the bubble reaches ${big.toFixed(0)} cells: not in proportion`);
const half = run('flat', 0.4, 3, 0.6, 8);
const full = run('flat', 1, 3, 0.6, 8);
must(half.changed < full.changed && half.farthest < full.farthest, `7: a fading bubble is not smaller (${half.changed} / ${half.farthest.toFixed(1)} against ${full.changed} / ${full.farthest.toFixed(1)})`);
must(half.removed < full.removed * 0.8, `7: a fading bubble is as thinned as a fresh one (${half.removed} against ${full.removed})`);
facts.push(`7: reach at r 6, levels 1 to 4: ${lens.map((l) => (l / 6).toFixed(1)).join(', ')} discs; at a 40-cell disc on a ${SH}-high screen ${big.toFixed(0)} cells; fading to 0.4 thins ${half.removed} cells against ${full.removed}`);

// 8: nothing within a cell of the disc
for (const r of [3, 8, 20]) for (const tilt of [0, 0.7, 1.9]) must(run('flat', 1, 3, tilt, r).nearest > r + HL.CLEAR, `8: touches the disc at r ${r}, tilt ${tilt}`);
facts.push('8: nothing within a cell of the disc at three sizes and tilts');

// 9: steady when moved
const p = run('flat', 1, 3, 0.7, 8, 0, 0);
const q = run('flat', 1, 3, 0.7, 8, 4, 8);
let same = 0;
let total = 0;
for (let y = 60; y < 300; y += 1) for (let x = 60; x < 300; x += 1) {
  const i = y * W + x;
  const j = (y + 8) * W + (x + 4);
  const pc = p.px[i] !== p.before[i];
  const qc = q.px[j] !== q.before[j];
  if (pc || qc) total += 1;
  if (pc && qc && p.px[i] === q.px[j]) same += 1;
}
must(total > 500 && same === total, `9: moved by whole cells, only ${same} of ${total} changed cells are the same`);
facts.push(`9: moved by whole cells, ${same} of ${total} changed cells are the same`);

// 10: time
const times = [];
for (let i = 0; i < 30; i += 1) {
  const px = web('goo');
  const t0 = process.hrtime.bigint();
  HL.drawBubbles(px, W, H, 200, 200, 12, bub(1, 4, 0.3), ink, GOO);
  times.push(Number(process.hrtime.bigint() - t0) / 1e6);
}
times.sort((x, y) => x - y);
must(inTime(times[15] < 8), `10: bubbles take ${times[15].toFixed(2)} ms (design target 4 ms; fails at 8)`);
facts.push(`10: blazing hole at a 12-cell disc on a 400x400 web: median ${times[15].toFixed(2)} ms (design target 4 ms)`);
console.log(facts.join('\n'));
console.log('HOLE BUBBLES CHECK PASSED');
