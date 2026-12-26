/**
 * UV3a THE HOLE'S STATES (cyclical/hole-look.ts). Run: node Temp/check-hole-look.cjs   (HOLE_LOOK_SRC names a planted copy:
 * Temp/OMEGA-ISLANDS/mutate-hole-look.cjs). Held, over three real cycles swept from f 0 to 1:
 *   1. NONE BEFORE DAWN, NONE FROM POINT B: every hole is QUIET below f 0.25 and from f 0.85 (STILL_FROM) on;
 *   2. THE STATES COME FROM THE TAKES: a hole is not quiet exactly when `takes` holds a take in the window before t; a feeding hole's
 *      level goes up with how much it took, counted at the moment the look is of, at most a fifth of the window ago; both FEEDING and BLAZING turn up somewhere (the check is not vacuous);
 *   3. THE SAME FOR EVERY VISITOR: looking twice, and from a second made copy of the same cycle, gives the same looks;
 *   4. A QUIET HOLE DRAWS NOTHING (it stays dot for dot today's): its light leaves a buffer untouched;
 *   5. NOTHING TOUCHES THE DISC: no pixel within r + CLEAR of the middle changes, in any state, at any tilt;
 *   6. THE RING IS MADE OF THE MEAL: the ring's outer pixels are nearer the meal's colour than a wrong meal's, and the lit state shows
 *      more pixels at each step up; a blazing hole also throws jets (pixels well past the ring) and a feeding one does not;
 *   7. a hole's light is drawn in under 4 ms at a 24-cell disc (design target 2 ms; fails at 2x that).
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
const facts = [];
const must = (ok, message) => assert.ok(ok, message);

const seen = { quiet: 0, feeding: 0, blazing: 0 };
const levels = new Set();
for (const n of [211, 212, 213]) {
  const cycle = R.makeCycle(0, n, { detail: 'low' });
  const twin = R.makeCycle(0, n, { detail: 'low' });
  for (let step = 0; step <= 200; step += 1) {
    const f = step / 200;
    const t = C.universeTime(f);
    for (let k = 0; k < cycle.holes.length; k += 1) {
      const look = HL.holeLookOf(cycle, k, t, f);
      if (f < HL.LIT_FROM || f >= C.STILL_FROM) must(look.state === HL.QUIET, `1: hole ${k} not quiet at f ${f}`);
      const list = cycle.takes[k];
      let any = 0;
      for (let j = 0; j < list.length; j += 1) if (list[j] > t - HL.WINDOW && list[j] <= t) any += 1;
      if (f >= HL.LIT_FROM && f < C.STILL_FROM) {
        must((look.state !== HL.QUIET) === (any > 0), `2: hole ${k} f ${f}: state ${look.state} but ${any} takes in the window`);
        // (How much it takes is held for a fifth of the window, the same fifth for everybody, 2026-12-26: counted at the moment the look says it is of.)
        if (any > 0) {
          must(t - look.at >= 0 && t - look.at <= HL.WINDOW / 5 + 1e-12, `2: hole ${k} f ${f}: a look of ${t - look.at} ago`);
          any = 0;
          for (let j = 0; j < list.length; j += 1) if (list[j] > look.at - HL.WINDOW && list[j] <= look.at) any += 1;
          must(any > 0, `2: hole ${k} f ${f}: read where nothing was taken`);
        }
        if (any > 0) must(look.taken === any, `2: taken ${look.taken} != ${any}`);
        if (any >= HL.BLAZE_AT) must(look.state === HL.BLAZING, `2: ${any} takes but not blazing`);
        if (any > 0 && any < HL.BLAZE_AT) must(look.state === HL.FEEDING, `2: ${any} takes but not feeding`);
      }
      if (look.state === HL.QUIET) seen.quiet += 1;
      else if (look.state === HL.FEEDING) seen.feeding += 1;
      else seen.blazing += 1;
      if (look.state !== HL.QUIET) levels.add(look.level);
      const again = HL.holeLookOf(cycle, k, t, f);
      const other = HL.holeLookOf(twin, k, t, f);
      must(JSON.stringify(again) === JSON.stringify(look) && JSON.stringify(other) === JSON.stringify(look), `3: hole ${k} f ${f} differs between looks`);
    }
  }
}
must(seen.feeding > 0 && seen.blazing > 0, `2: no ${seen.feeding > 0 ? 'blazing' : 'feeding'} hole in three cycles (${JSON.stringify(seen)})`);
must(levels.size >= 3, `2: only ${levels.size} brightness steps turned up`);
facts.push(`1-3: three cycles, 201 moments, every hole: ${seen.quiet} quiet, ${seen.feeding} feeding, ${seen.blazing} blazing; brightness steps seen ${[...levels].sort().join(',')}; quiet outside dawn..POINT B; same twice and on a made copy`);

// The drawing
const W = 220;
const Hh = 220;
const WHITE = 0xffffffff;
const MEAL = 0xff3060ff;
const WRONG = 0xffff8030;
const FLOOR = 0xff101010;
const SENT = 0xff00aa00;
const look = (state, level, tilt) => ({ state, level, taken: state === 2 ? 25 : 2, galaxies: 2, gooShare: 0, left: 0.5, tilt });
const draw = (state, level, tilt, r, meal = MEAL) => {
  const px = new Uint32Array(W * Hh).fill(SENT);
  const before = px.slice();
  HL.drawHoleLight(px, W, Hh, 110, 110, r, look(state, level, tilt), { white: WHITE, meal, floor: FLOOR }, 7, 3.3);
  let changed = 0;
  let nearest = Infinity;
  let farthest = 0;
  for (let i = 0; i < px.length; i += 1) {
    if (px[i] === before[i]) continue;
    changed += 1;
    const d = Math.hypot((i % W) + 0.5 - 110, Math.floor(i / W) + 0.5 - 110);
    nearest = Math.min(nearest, d);
    farthest = Math.max(farthest, d);
  }
  return { px, changed, nearest, farthest };
};
const q = draw(0, 0, 0.4, 12);
must(q.changed === 0, `4: a quiet hole's light changed ${q.changed} pixels`);
let prev = 0;
for (let tilt = 0; tilt < Math.PI; tilt += 0.4) {
  for (const state of [1, 2]) {
    for (const level of [1, 2, 3, 4]) {
      for (const r of [3, 12, 24]) {
        const d = draw(state, level, tilt, r);
        must(d.changed > 0, `5: nothing drawn (state ${state}, level ${level}, r ${r})`);
        must(d.nearest > r + HL.CLEAR, `5: light at ${d.nearest.toFixed(2)} cells, within r ${r} + CLEAR of the disc (state ${state})`);
      }
    }
  }
}
facts.push('4-5: quiet changes 0 pixels; in every state, level, tilt and three sizes nothing is within a cell of the disc');
const counts = [1, 2, 3, 4].map((lv) => draw(1, lv, 0.7, 20).changed);
for (let j = 1; j < counts.length; j += 1) must(counts[j] > counts[j - 1], `6: step ${j + 1} shows ${counts[j]} pixels, no more than step ${j} (${counts[j - 1]})`);
const d1 = (c, a) => Math.abs(((c >> 16) & 255) - ((a >> 16) & 255)) + Math.abs(((c >> 8) & 255) - ((a >> 8) & 255)) + Math.abs((c & 255) - (a & 255));
const ring = draw(1, 4, 0.7, 20);
let nearMeal = 0;
let nearWrong = 0;
for (let i = 0; i < ring.px.length; i += 1) {
  if (ring.px[i] === SENT) continue;
  const d = Math.hypot((i % W) + 0.5 - 110, Math.floor(i / W) + 0.5 - 110);
  if (d < 20 * 1.5) continue;
  if (d1(ring.px[i], MEAL) < d1(ring.px[i], WRONG)) nearMeal += 1;
  else nearWrong += 1;
}
must(nearMeal > 20 && nearMeal > nearWrong * 3, `6: the outer ring is not the meal's colour (${nearMeal} near the meal, ${nearWrong} near the wrong one)`);
const feedingReach = draw(1, 4, 0.7, 12).farthest;
const blazingReach = draw(2, 4, 0.7, 12).farthest;
must(blazingReach > feedingReach + 12 * 2, `6: no jets: a blazing hole reaches ${blazingReach.toFixed(0)} cells against feeding's ${feedingReach.toFixed(0)}`);
facts.push(`6: ring grows ${counts.join(' < ')} pixels over four steps; outer ring ${nearMeal} pixels the meal's colour against ${nearWrong} the wrong one; feeding reaches ${feedingReach.toFixed(0)} cells, blazing (jets) ${blazingReach.toFixed(0)}`);

const times = [];
for (let i = 0; i < 40; i += 1) {
  const px = new Uint32Array(W * Hh);
  const t0 = process.hrtime.bigint();
  HL.drawHoleLight(px, W, Hh, 110, 110, 24, look(2, 4, 0.3), { white: WHITE, meal: MEAL, floor: FLOOR }, 7, i);
  times.push(Number(process.hrtime.bigint() - t0) / 1e6);
}
times.sort((a, b) => a - b);
const median = times[20];
must(inTime(median < 4), `7: blazing hole's light takes ${median.toFixed(2)} ms (design target 2 ms; fails at 4)`);
facts.push(`7: blazing hole at a 24-cell disc: median ${median.toFixed(2)} ms (design target 2 ms)`);

console.log(facts.join('\n'));
console.log('HOLE LOOK CHECK PASSED');
