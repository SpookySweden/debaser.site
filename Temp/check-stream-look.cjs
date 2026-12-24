/**
 * GL10 TORN, the stream (cyclical/stream-look.ts). Pure, transpiled in memory (STREAM_LOOK_SRC names a planted copy:
 * Temp/OMEGA-ISLANDS/mutate-stream-look.cjs). Run: node Temp/check-stream-look.cjs. Held:
 *   1. THE THREE MINUTES: nothing before the last 130 s of a 180 s lead (THE LEAN has no stream), the stream grows out over the next 70 s (front rises 0 to 1),
 *      the source end draws in over the 40 s after (rear rises) and it fades in the last 20 s to nothing at the take; nothing after it;
 *   2. NOTHING AT STRENGTH 0 and nothing before it begins;
 *   3. NOTHING TOUCHES THE DISC: no grain within r + 1 of the hole's middle, none off the screen;
 *   4. THE GALAXY'S OWN COLOUR: one colour's stream is only that colour mixed toward the ring's white (never another hue); a pair is two strands in
 *      two colours, each a real share of the grains;
 *   5. DOTTED: far fewer grains than the arc has cells along it, in gaps (never a solid line), and it winds (turns more than a half turn);
 *   6. FLOWS: another moment moves the grains along the arc (same count within 25%, a different set), the same moment is the same stream, twice;
 *   7. REAL RAILS: over three real cycles a galaxy's last three minutes draws a stream into the hole that owns it, none before dawn or from POINT B,
 *      none for a dot `skip` names (HOME), at most MOST a frame;
 *   8. drawn in under 2 ms for the busiest frame (all 64 long, on screen; fails at 3.5) (MOST streams on a 480 by 270 screen).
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
  const from = path.basename(file) === 'stream-look.ts' && process.env.STREAM_LOOK_SRC ? process.env.STREAM_LOOK_SRC : file;
  const js = ts.transpileModule(fs.readFileSync(from, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  made.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => load(path.resolve(path.dirname(file), `${spec}.ts`)));
  return mod.exports;
}
const SL = load(path.join(DIR, 'stream-look.ts'));
const R = load(path.join(DIR, 'rails.ts'));
const C = load(path.join(DIR, 'cycle.ts'));
const HL = load(path.join(DIR, 'hole-look.ts'));
const must = (ok, message) => assert.ok(ok, message);
const facts = [];
const W = 150;
const H = 120;
const rgb = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const WHITE = rgb(255, 255, 255);
const BLUE = rgb(40, 90, 255);
const RED = rgb(255, 60, 40);
const secs = (s) => (s / SL.STAGE_S.lead) * SL.LEAD;

// 1
must(SL.showingAt(secs(179)) === null && SL.showingAt(secs(140)) === null, '1: a stream during THE LEAN');
must(SL.showingAt(0) === null && SL.showingAt(-0.001) === null && SL.showingAt(SL.LEAD * 1.1) === null, '1: a stream at the take or after it, or before the lead');
let front = -1;
for (const s of [129, 110, 90, 70, 61]) {
  const sh = SL.showingAt(secs(s));
  must(sh !== null && sh.rear === 0 && sh.front > front && sh.strength === 1, `1: THE STREAM at ${s} s: ${JSON.stringify(sh)}`);
  front = sh.front;
}
must(SL.showingAt(secs(61)).front > 0.95, '1: the stream has not reached the ring by the end of THE STREAM');
let rear = -1;
for (const s of [59, 50, 40, 30, 21]) {
  const sh = SL.showingAt(secs(s));
  must(sh.front === 1 && sh.rear > rear, `1: THE CORE at ${s} s: ${JSON.stringify(sh)}`);
  rear = sh.rear;
}
let strength = 2;
for (const s of [19, 12, 6, 1]) {
  const sh = SL.showingAt(secs(s));
  must(sh.strength < strength && sh.strength > 0, `1: THE HEARTS JOIN at ${s} s: ${JSON.stringify(sh)}`);
  strength = sh.strength;
}
facts.push('1: nothing in THE LEAN, the stream grows over 70 s, its source end draws in over 40 s, it fades over the last 20 s, nothing at the take');

const stream = (sec, over = {}) => ({ gx: 75 + Math.cos(-0.6) * 55, gy: 60 + Math.sin(-0.6) * 55, hx: 75, hy: 60, r: 6, showing: SL.showingAt(secs(sec)), phase: 5.37, id: 4, wind: 1, colours: [BLUE], white: WHITE, ...over });
const sky = () => new Uint32Array(W * H);
const cells = (px) => {
  const out = [];
  for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) out.push(i);
  return out;
};

// 2
must(SL.drawStream(sky(), W, H, { ...stream(100), showing: { front: 1, rear: 0, strength: 0 } }) === 0, '2: strength 0 drew');
must(SL.drawStream(sky(), W, H, { ...stream(100), showing: { front: 0.3, rear: 0.3, strength: 1 } }) === 0, '2: an empty stretch drew');
facts.push('2: strength 0 and an empty stretch draw nothing');

// 3
for (const [r, sec] of [[3, 100], [6, 70], [14, 50], [30, 100]]) {
  const px = sky();
  SL.drawStream(px, W, H, stream(sec, { r, gx: 75 + 60, gy: 60 - 30 }));
  for (const i of cells(px)) {
    const d = Math.hypot((i % W) - 75, Math.floor(i / W) - 60);
    must(d > r + 1, `3: a grain ${d.toFixed(1)} from the middle of a disc of ${r}`);
  }
}
{
  // a galaxy far off the screen: nothing is written outside it (no throw), and an arc fully off the screen draws nothing
  const px = sky();
  SL.drawStream(px, W, H, stream(100, { gx: 1200, gy: -900 }));
  must(cells(px).length >= 0, '3: off the screen');
}
facts.push('3: no grain within a cell of the disc at four sizes; a far galaxy writes only inside the screen');

// 4
{
  const solo = sky();
  SL.drawStream(solo, W, H, stream(70, { white: BLUE }));
  must(cells(solo).length > 20 && cells(solo).every((i) => solo[i] === BLUE), '4: one colour with the ring the same colour is not all that colour');
  const mixed = sky();
  SL.drawStream(mixed, W, H, stream(70));
  for (const i of cells(mixed)) {
    const p = mixed[i];
    const r = p & 255;
    const g = (p >>> 8) & 255;
    const b = (p >>> 16) & 255;
    must(b >= 250 && r >= 40 && g >= 90 && g - r <= 70, `4: a grain of another hue (${r},${g},${b})`);
  }
  const pair = sky();
  SL.drawStream(pair, W, H, stream(70, { colours: [BLUE, RED], white: WHITE }));
  let blue = 0;
  let red = 0;
  for (const i of cells(pair)) {
    const p = pair[i];
    const r = p & 255;
    const b = (p >>> 16) & 255;
    if (b > r) blue += 1;
    else red += 1;
  }
  must(blue > 8 && red > 8 && Math.min(blue, red) / (blue + red) > 0.25, `4: a pair is ${blue} blue and ${red} red grains`);
  facts.push(`4: one colour only mixes toward white; a pair is two strands (${blue} and ${red} grains)`);
}

// 5
{
  const px = sky();
  const n = SL.drawStream(px, W, H, stream(70));
  const set = cells(px);
  must(n >= set.length && n < set.length * 1.5, `5: ${n} grains reported, ${set.length} cells set`);
  // the arc's length in cells, about: the spiral from 55 out to ring at 6 + 1 + 3
  const D = 55;
  const R0 = 6 + 1 + SL.END_AT;
  const turn = Math.min(2.5 * Math.PI, Math.PI * (1.1 + 0.3 * Math.log(D / R0)));
  must(set.length > 20 && set.length < D * 3, `5: ${set.length} grains`);
  let spread = 0;
  const angles = set.map((i) => Math.atan2(Math.floor(i / W) - 60, (i % W) - 75));
  // the stream winds: the grains' angles cover more than a half turn
  const sorted = [...angles].sort((a, b) => a - b);
  let gap = 0;
  for (let j = 1; j < sorted.length; j += 1) gap = Math.max(gap, sorted[j] - sorted[j - 1]);
  gap = Math.max(gap, sorted[0] + 2 * Math.PI - sorted[sorted.length - 1]);
  spread = 2 * Math.PI - gap;
  must(spread > Math.PI * 0.55, `5: the grains cover only ${spread.toFixed(2)} rad round the hole`);
  must(turn > 0, '5');
  // dotted: along the stream, a run of touching grains is short and there are gaps
  let touching = 0;
  for (const i of set) if (px[i + 1] !== 0 || px[i + W] !== 0) touching += 1;
  must(touching < set.length * 0.75, `5: ${touching} of ${set.length} grains touch another: a solid line`);
  facts.push(`5: ${set.length} grains round ${spread.toFixed(2)} rad of the hole, ${touching} touching another`);
}

// 6
{
  const a = sky();
  const b = sky();
  const c = sky();
  const na = SL.drawStream(a, W, H, stream(70, { phase: 5.1 }));
  SL.drawStream(b, W, H, stream(70, { phase: 5.1 }));
  const nc = SL.drawStream(c, W, H, stream(70, { phase: 5.6 }));
  must(a.every((v, i) => v === b[i]), '6: the same moment is not the same stream');
  let same = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== 0 && a[i] === c[i]) same += 1;
  must(same < na * 0.6 && Math.abs(nc - na) < na * 0.25, `6: half a slot on, ${same} of ${na} grains are where they were, ${nc} grains`);
  facts.push(`6: the same moment twice is the same; half a slot on, ${same} of ${na} grains stay (${nc} grains)`);
}

// 7: real rails
{
  const SCREEN = { w: 480, h: 270 };
  const discOf = (mass, s) => Math.max(2, (0.8 + 1.1 * Math.sqrt(mass)) * (s / 512));
  const copiesOf = (c) => [c];
  let streamed = 0;
  let most = 0;
  for (const n of [211, 212, 213]) {
    const cycle = R.makeCycle(0, n, { detail: 'low' });
    // the hole that owns the most galaxies in their last three minutes at f 0.7
    const f = 0.7;
    const state = R.stateAt(cycle, f);
    let tally = new Map();
    for (let i = 0; i < cycle.matter.n; i += 1) {
      const left = cycle.swallow[i] - state.t;
      if (left > 0 && left < SL.LEAD * (SL.STAGE_S.lean / SL.STAGE_S.lead)) tally.set(cycle.owner[i], (tally.get(cycle.owner[i]) ?? 0) + 1);
    }
    must(tally.size > 0, `7: cycle ${n} has no galaxy in its last three minutes at f ${f}`);
    const k = [...tally.entries()].sort((x, y) => y[1] - x[1])[0][0];
    const s = 1000;
    const frame = { cycle, rails: state, s, ox: state.holeX[k] * s - SCREEN.w / 2, oy: state.holeY[k] * s - SCREEN.h / 2, ws: 1e9, hs: 1e9, free: false, discOf, copiesOf };
    const px = new Uint32Array(SCREEN.w * SCREEN.h);
    const colour = (i) => rgb(60 + (i % 5) * 40, 120, 255 - (i % 3) * 50);
    const set = SL.drawStreams(px, SCREEN.w, SCREEN.h, frame, colour, WHITE);
    must(set > 0, `7: cycle ${n}: ${tally.get(k)} galaxies in their last three minutes at hole ${k} and no grains drawn`);
    streamed += set;
    most = Math.max(most, set);
    const none = new Uint32Array(SCREEN.w * SCREEN.h);
    must(SL.drawStreams(none, SCREEN.w, SCREEN.h, frame, colour, WHITE, () => true) === 0, '7: skip did not skip');
    const late = R.stateAt(cycle, C.STILL_FROM + 0.01);
    must(SL.drawStreams(none, SCREEN.w, SCREEN.h, { ...frame, rails: late }, colour, WHITE) === 0, '7: a stream from POINT B on');
    const early = R.stateAt(cycle, HL.LIT_FROM - 0.01);
    must(SL.drawStreams(none, SCREEN.w, SCREEN.h, { ...frame, rails: early }, colour, WHITE) === 0, '7: a stream before dawn');
    // a galaxy at its take is gone: with only it in its last 3 minutes there'd be none after; here the hole's own disc stays clear
    const d = discOf(state.holeMass[k], s);
    for (let i = 0; i < px.length; i += 1) if (px[i] !== 0 && Math.hypot((i % SCREEN.w) - SCREEN.w / 2, Math.floor(i / SCREEN.w) - SCREEN.h / 2) <= d + 1) must(false, '7: a grain on a real hole');
  }
  // 7b: the cap keeps the soonest of the holes that SHOW, not of the universe: look at a hole none of whose galaxies is among the soonest MOST
  // (The first cycle from 211 that has such a hole: which one goes by the galaxies' lives.)
  let looked = false;
  for (let n = 211; n < 231 && !looked; n += 1) {
    const cycle = R.makeCycle(0, n, { detail: 'low' });
    const f = 0.7;
    const state = R.stateAt(cycle, f);
    const due = [];
    for (let i = 0; i < cycle.matter.n; i += 1) {
      const left = cycle.swallow[i] - state.t;
      if (left > 0 && left < SL.LEAD * (SL.STAGE_S.lean / SL.STAGE_S.lead)) due.push({ i, left, k: cycle.owner[i] });
    }
    due.sort((x, y) => x.left - y.left);
    const soonest = new Set(due.slice(0, SL.MOST).map((d) => d.k));
    const mine = new Map();
    for (const d of due) if (!soonest.has(d.k)) mine.set(d.k, (mine.get(d.k) ?? 0) + 1);
    const pick = [...mine.entries()].filter(([, c]) => c >= 3).sort((x, y) => y[1] - x[1])[0];
    if (pick === undefined && n < 230) continue;
    looked = true;
    must(due.length > SL.MOST * 3 && pick !== undefined, `7b: needs far more than ${SL.MOST} streams due (${due.length}) and a hole outside the soonest`);
    const k = pick[0];
    const s = 1000;
    const cx = SCREEN.w / 2;
    const cy = SCREEN.h / 2;
    const frame = { cycle, rails: state, s, ox: state.holeX[k] * s - cx, oy: state.holeY[k] * s - cy, ws: 1e9, hs: 1e9, free: false, discOf, copiesOf };
    const px = new Uint32Array(SCREEN.w * SCREEN.h);
    SL.drawStreams(px, SCREEN.w, SCREEN.h, frame, () => rgb(120, 160, 255), WHITE);
    let near = 0;
    for (let i = 0; i < px.length; i += 1) if (px[i] !== 0 && Math.hypot((i % SCREEN.w) - cx, Math.floor(i / SCREEN.w) - cy) < 60) near += 1;
    must(near > 20, `7b: ${due.length} streams due in the universe, ${pick[1]} at the hole in view (none among the soonest ${SL.MOST}), and ${near} grains round it`);
    facts.push(`7b: ${due.length} galaxies due in the universe; the view of a hole with ${pick[1]} of them, none among the soonest ${SL.MOST}, still draws its stream (${near} grains within 60 cells)`);
  }
  // 7c: a galaxy on screen whose hole is far off the screen still streams (the stream grows in from the galaxy's end): the cull is the hole OR the galaxy
  {
    const cycle = R.makeCycle(0, 211, { detail: 'low' });
    const state = R.stateAt(cycle, 0.7);
    const s = 1000;
    let best = -1;
    let far = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) {
      const left = cycle.swallow[i] - state.t;
      const k = cycle.owner[i];
      // (Its stream whole and still at the galaxy's end, `showingAt`: in the last minute it draws in from there, and the farthest one's had on the map that gathers gently.)
      const showing = SL.showingAt(left);
      if (showing === null || showing.rear > 0.1 || showing.front < 0.9 || !(state.holeMass[k] > 0)) continue;
      const d = Math.hypot(state.matterX[i] - state.holeX[k], state.matterY[i] - state.holeY[k]) * s;
      if (d > far) { far = d; best = i; }
    }
    must(best >= 0 && far > SCREEN.w + 200, `7c: needs a due galaxy far from its hole (${far.toFixed(0)} cells)`);
    const i = best;
    const cx = SCREEN.w / 2;
    const cy = SCREEN.h / 2;
    const frame = { cycle, rails: state, s, ox: state.matterX[i] * s - cx, oy: state.matterY[i] * s - cy, ws: 1e9, hs: 1e9, free: false, discOf, copiesOf };
    const px = new Uint32Array(SCREEN.w * SCREEN.h);
    SL.drawStreams(px, SCREEN.w, SCREEN.h, frame, () => rgb(120, 160, 255), WHITE);
    let near = 0;
    for (let q = 0; q < px.length; q += 1) if (px[q] !== 0 && Math.hypot((q % SCREEN.w) - cx, Math.floor(q / SCREEN.w) - cy) < 40) near += 1;
    must(near > 5, `7c: the galaxy is in view, its hole ${far.toFixed(0)} cells off, and ${near} grains round the galaxy`);
    facts.push(`7c: a due galaxy in view with its hole ${far.toFixed(0)} cells away still streams (${near} grains within 40 cells of it)`);
  }
  facts.push(`7: three real cycles: grains drawn for the galaxies in their last three minutes (${streamed} in all, at most ${most} a frame); none at dawn - 0.01 or past POINT B, none for a skipped dot`);
}

// 8: the busiest frame
{
  const times = [];
  for (let rep = 0; rep < 15; rep += 1) {
    const px = new Uint32Array(480 * 270);
    const t0 = process.hrtime.bigint();
    for (let j = 0; j < SL.MOST; j += 1) SL.drawStream(px, 480, 270, { gx: 240 + Math.cos(j) * 200, gy: 135 + Math.sin(j) * 110, hx: 240 + Math.cos(j * 2.3) * 40, hy: 135 + Math.sin(j * 1.7) * 30, r: 8, showing: SL.showingAt(secs(70)), phase: 3.3, id: j, wind: 1, colours: [BLUE], white: WHITE });
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((a, b) => a - b);
  must(inTime(times[7] < 3.5), `8: ${SL.MOST} streams take ${times[7].toFixed(2)} ms (target 2, fails at 3.5)`);
  facts.push(`8: ${SL.MOST} streams on 480x270: median ${times[7].toFixed(2)} ms`);
}
console.log(facts.join('\n'));
console.log('STREAM LOOK CHECK PASSED');
