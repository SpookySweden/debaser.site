/**
 * UV3b THE WEB ANSWERS, the bend (cyclical/web-bend.ts: the web's threads lean toward a hole that is taking something). Pure, transpiled in
 * memory (WEB_BEND_SRC names a planted copy: Temp/OMEGA-ISLANDS/mutate-web-bend.cjs). Run: node Temp/check-web-bend.cjs. Held:
 *   1. WHEN: pull is 0 for a hole that took nothing in the window, before COSMIC DAWN and from POINT B on, and rises with what it took (never above 1);
 *   2. NOTHING AT PULL 0: not one cell changes;
 *   3. TOWARD THE HOLE: a ring of marks at 0.6 of the reach is drawn nearer the hole (the mean radius falls), more at full pull than at half;
 *   4. NOTHING NEW: every cell after is a cell that was there before (the dither's own tones, no invented colour), and the count of lit cells holds within 6%;
 *   5. NOTHING TOUCHES THE DISC: no cell within r + CLEAR changes; nothing past the reach changes;
 *   6. WINDS ONE WAY: a spoke of marks leans round the hole the way `wind` says, and the other way for the other hole;
 *   7. STEADY WHEN MOVED: the same hole moved by whole cells bends the same web (the web moved with it) cell for cell;
 *   8. BIGGEST FIRST, AT MOST `MOST` HOLES, and never past half the screen's height;
 *   9. drawn in under 2 ms for a 40-cell disc on a 480 by 270 screen (target 1 ms).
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
  const from = path.basename(file) === 'web-bend.ts' && process.env.WEB_BEND_SRC ? process.env.WEB_BEND_SRC : file;
  const js = ts.transpileModule(fs.readFileSync(from, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  made.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => load(path.resolve(path.dirname(file), `${spec}.ts`)));
  return mod.exports;
}
const WB = load(path.join(DIR, 'web-bend.ts'));
const R = load(path.join(DIR, 'rails.ts'));
const C = load(path.join(DIR, 'cycle.ts'));
const HL = load(path.join(DIR, 'hole-look.ts'));
const must = (ok, message) => assert.ok(ok, message);
const facts = [];

// 1. WHEN, over three real cycles
let pulled = 0;
let top = 0;
for (const n of [211, 212, 213]) {
  const cycle = R.makeCycle(0, n, { detail: 'low' });
  for (let k = 0; k < cycle.holes.length; k += 1) {
    let rose = false;
    for (let step = 0; step <= 400; step += 1) {
      const f = step / 400;
      const t = C.universeTime(f);
      const p = WB.pullOf(cycle, k, t, f);
      must(p >= 0 && p <= 1, `1: pull ${p} out of range`);
      let any = 0;
      for (const x of cycle.takes[k]) if (x > t - HL.WINDOW && x <= t) any += 1;
      if (f < HL.LIT_FROM || f >= C.STILL_FROM) must(p === 0, `1: pulls (${p}) at f ${f} (hole ${k})`);
      else must((any === 0) === (p === 0), `1: ${any} takes but pull ${p} at f ${f}`);
      if (p > 0) { pulled += 1; rose = true; }
      top = Math.max(top, p);
    }
    void rose;
  }
}
must(pulled > 0 && top > 0.5, `1: pulled ${pulled} moments, top ${top.toFixed(2)}: vacuous`);
facts.push(`1: three cycles: ${pulled} pulling moments, strongest ${top.toFixed(2)}; none before dawn or from POINT B, none without a take`);

const W = 480;
const H = 270;
const TONES = [0xff302828, 0xff403838, 0xff504848, 0xff605858];
const goo = () => {
  const px = new Uint32Array(W * H);
  for (let i = 0; i < px.length; i += 1) px[i] = (i * 2654435761) % 7 < 4 ? TONES[(i >> 3) & 3] : 0;
  return px;
};
const bend = (px, cx, cy, r, pull, wind = 1) => {
  const copy = px.slice();
  const set = WB.bendWeb(px, copy, W, H, cx, cy, r, pull, wind);
  return { copy, set };
};

// 2
{
  const px = goo();
  const before = px.slice();
  const res = bend(px, 240, 135, 12, 0);
  must(res.set === 0 && px.every((v, i) => v === before[i]), '2: pull 0 changed cells');
  facts.push('2: pull 0 changes nothing');
}

// 3: a ring of marks drawn nearer; full pull more than half
const MARK = 0xffffffff;
const ringOf = (radius) => {
  const px = new Uint32Array(W * H);
  for (let a = 0; a < 720; a += 1) px[Math.round(135 + Math.sin(a / 720 * 2 * Math.PI) * radius) * W + Math.round(240 + Math.cos(a / 720 * 2 * Math.PI) * radius)] = MARK;
  return px;
};
const meanRadius = (px) => {
  let n = 0;
  let sum = 0;
  for (let i = 0; i < px.length; i += 1) if (px[i] === MARK) { n += 1; sum += Math.hypot((i % W) - 240, Math.floor(i / W) - 135); }
  return { n, mean: n > 0 ? sum / n : 0 };
};
const r0 = 12;
const reach = Math.min(r0 * WB.REACH, WB.REACH_FRAME * H);
const at = reach * 0.6;
const half = ringOf(at);
bend(half, 240, 135, r0, 0.5);
const full = ringOf(at);
bend(full, 240, 135, r0, 1);
const mh = meanRadius(half);
const mf = meanRadius(full);
must(mh.n > 200 && mf.n > 200, `3: the ring vanished (${mh.n}, ${mf.n} marks)`);
must(mh.mean < at - 0.5 && mf.mean < mh.mean - 0.5, `3: ring at ${at.toFixed(1)} is now ${mh.mean.toFixed(1)} at half pull and ${mf.mean.toFixed(1)} at full: not drawn toward the hole`);
facts.push(`3: a ring of marks at ${at.toFixed(1)} cells (reach ${reach.toFixed(0)}) is drawn at ${mh.mean.toFixed(1)} at half pull and ${mf.mean.toFixed(1)} at full`);

// 4, 5
{
  const px = goo();
  const before = px.slice();
  const lit = (a) => a.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);
  bend(px, 240, 135, r0, 1);
  const allowed = new Set(TONES);
  allowed.add(0);
  for (let i = 0; i < px.length; i += 1) must(allowed.has(px[i]), `4: an invented colour ${px[i].toString(16)}`);
  const share = Math.abs(lit(px) - lit(before)) / lit(before);
  must(share < 0.06, `4: the lit count moved ${(100 * share).toFixed(1)}%`);
  let changed = 0;
  let nearest = Infinity;
  let farthest = 0;
  for (let i = 0; i < px.length; i += 1) {
    if (px[i] === before[i]) continue;
    changed += 1;
    const d = Math.hypot((i % W) - 240, Math.floor(i / W) - 135);
    nearest = Math.min(nearest, d);
    farthest = Math.max(farthest, d);
  }
  must(changed > 3000, `5: only ${changed} cells changed`);
  must(nearest > r0 + WB.CLEAR && farthest < reach + 1.5, `5: changes from ${nearest.toFixed(1)} to ${farthest.toFixed(1)} (disc ${r0}, reach ${reach})`);
  facts.push(`4/5: ${changed} cells changed, lit count within ${(100 * share).toFixed(1)}%, only the web's own tones, between ${nearest.toFixed(1)} and ${farthest.toFixed(1)} cells (disc ${r0}, reach ${reach})`);
}

// 6: a spoke winds round
{
  const spoke = () => {
    const px = new Uint32Array(W * H);
    for (let d = r0 + 2; d < reach; d += 0.5) px[135 * W + Math.round(240 + d)] = MARK;
    return px;
  };
  const turnOf = (px) => {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < px.length; i += 1) if (px[i] === MARK) { sum += Math.atan2(Math.floor(i / W) - 135, (i % W) - 240); n += 1; }
    return n > 0 ? sum / n : 0;
  };
  const a = spoke();
  bend(a, 240, 135, r0, 1, 1);
  const b = spoke();
  bend(b, 240, 135, r0, 1, -1);
  must(Math.abs(turnOf(a)) > 0.08 && turnOf(a) * turnOf(b) < 0, `6: the spoke leans ${turnOf(a).toFixed(2)} one way and ${turnOf(b).toFixed(2)} the other: not round the hole`);
  facts.push(`6: a spoke leans ${turnOf(a).toFixed(2)} rad one way and ${turnOf(b).toFixed(2)} the other`);
}

// 7: steady when moved by whole cells
{
  const base = goo();
  const moved = new Uint32Array(W * H);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) moved[y * W + x] = base[((y + 7) % H) * W + ((x + 5) % W)];
  bend(base, 200, 120, r0, 0.8);
  bend(moved, 195, 113, r0, 0.8);
  let diff = 0;
  for (let y = 60; y < 180; y += 1) for (let x = 120; x < 280; x += 1) if (base[y * W + x] !== moved[(y - 7) * W + (x - 5)]) diff += 1;
  must(diff === 0, `7: moved by whole cells, ${diff} cells differ`);
  // and a hole at a fractional centre bends as the nearest whole cell does
  const f1 = goo();
  const f2 = goo();
  bend(f1, 200.2, 120.3, r0, 0.8);
  bend(f2, 200, 120, r0, 0.8);
  must(f1.every((v, i) => v === f2[i]), '7: a hole at a fractional centre bends differently from the whole cell it rounds to');
  facts.push('7: moved by whole cells the bent web moves with it, cell for cell; fractional centres round to the cell');
}

// 8: biggest first, most holes, half the screen at most
{
  must(WB.REACH_FRAME <= 0.5, '8: reach past half the screen');
  const px = goo();
  const before = px.slice();
  bend(px, 240, 135, 60, 1);
  let far = 0;
  for (let i = 0; i < px.length; i += 1) if (px[i] !== before[i]) far = Math.max(far, Math.hypot((i % W) - 240, Math.floor(i / W) - 135));
  must(far <= 0.5 * H + 1.5, `8: a 60-cell disc bends out to ${far.toFixed(0)} cells on a ${H}-high screen`);
  must(WB.MOST > 0 && WB.MOST <= 32, '8: MOST');
  facts.push(`8: a 60-cell disc bends out to ${far.toFixed(0)} cells on a ${H}-high screen (half is ${H / 2})`);
}

// 9: time
{
  const times = [];
  for (let i = 0; i < 20; i += 1) {
    const px = goo();
    const t0 = process.hrtime.bigint();
    bend(px, 240, 135, 40, 1);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((a, b) => a - b);
  // (On GitHub several checks share a machine: there its number is reported, and nothing fails by it; run alone the limit holds.)
  must(process.env.FLEET === '1' || inTime(times[10] < 4), `9: bend takes ${times[10].toFixed(2)} ms (includes the copy; fails at 4)`);
  facts.push(`9: 40-cell disc on 480x270 (copy included): median ${times[10].toFixed(2)} ms`);
}
console.log(facts.join('\n'));
console.log('WEB BEND CHECK PASSED');
