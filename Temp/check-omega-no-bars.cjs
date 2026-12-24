/*
 * NO BARS (docs/lanes/no-bars/BRIEF.md): WHOLE shows the universe once, and its edge is the edge of sight. OMEGA's own engine in plain node.
 *   line   where a tenth of the light is gone or more, no run of equal cells along a side longer than 12, and nothing at all past the chart, at every window shape
 *   twice  one marked black hole taken over the seam, side and top: never on two sides, gone at the seam, never more of it than there is
 *   weight the same hole in WEIGHT, a white disc
 *   even   the light falls evenly outward (on an even field), and the bright part comes to a twentieth from the near sides
 *   roll   the edge comes with the last roll, evenly: no picture changes far more than the others; both ways
 *   hand   in the dark nothing is named, clicked or marked, and a drag still goes through it; what is seen is named
 *   rest   the resting view, closer, and the crunch in WHOLE: main's (BEFORE), cell for cell
 *   --only <part>   --plant <name>: a fault put in on purpose (each is caught): line, twice, weight, even, roll, hand, rest
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { REPO, engine, random } = require('./THE-VIEW/load.cjs');
const BEFORE = '270d9c04b';
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const PLANTS = {
  line: ['survey.ts', '  closeIn(pixels, env, f, closed, floor, palette, glow);', '  closeIn(pixels, env, f, closed, floor, palette, glow);\n  for (let x = 0; x < w; x += 1) pixels[Math.max(0, y0 - 1) * w + x] = dye(palette, "moon-ink");'],
  twice: ['survey.ts', 'survey.own.sight = (x, y, r) => standing({ x0: 0, y0: 0, bw, bh }, x, y, r, closed);', 'survey.own.sight = undefined;'],
  weight: ['sim.ts', 'const left = main ? (state.root.sight?.(x, y, r) ?? 1) : 1;', 'const left = 1;'],
  even: ['sight.ts', 'sum >= 1 ? 0 : clamp01((1 - sum ** (1 / p)) / Math.max(1e-6, 1 - from))', 'sum >= 1 ? 0 : 0.5'],
  roll: ['survey.ts', 'drawChart(state, survey, values, chart, palette, env, closed);', 'drawChart(state, survey, values, chart, palette, env, closed < 0.6 ? 0.001 : closed);'],
  hand: ['survey.ts', 'lightAt(boxOf(env), x, y) < SIGHT.dark', 'false'],
  rest: ['sim.ts', 'main && state.root.sight !== undefined ? fadingHoles(state, state.root.sight,', 'main ? fadingHoles(state, () => 0.5,'],
};
const plant = opt('plant');
const planted = (file, source) => {
  if (plant === null || path.basename(file) !== PLANTS[plant][0] || !file.includes('cyclical')) return source;
  assert.equal(source.split(PLANTS[plant][1]).length, 2, `the plant "${plant}" still has its line`);
  return source.replace(PLANTS[plant][1], () => PLANTS[plant][2]);
};
let claims = 0;
const ok = (told, words) => { assert.ok(told, words); claims += 1; };
const only = opt('only');
const part = (name, run) => { if (only === null || only === name) run(); };

function skyOf(e, f, w, h, { detail = 'high', ground = 0, n = 460 } = {}) {
  const { V, clock, palette } = e;
  const values = e.values({ detail, minutes: 60, pointer: 'ignore' });
  clock.now = e.moment(n, f, 60);
  const env = { w, h, pointer: null, solids: [], random: random(7), ground };
  const state = V.surveyEngine.init(env, values);
  const run = { env, state, values };
  run.step = (k = 1, dt = 1000 / 60) => { for (let i = 0; i < k; i += 1) { clock.now += dt; V.surveyEngine.step(state, values, env); } };
  run.draw = () => { const px = new Uint32Array(w * h); V.surveyEngine.render(state, values, px, palette, env); return px; };
  run.act = (name) => V.surveyEngine.action(state, name, values, env);
  run.whole = () => { run.act('survey'); run.step(100); ok(V.charted(state), 'on the chart'); };
  run.step(2);
  return run;
}
const e = engine(planted);
const { V, S } = e;
const G = e.lib('cyclical/sight.ts');
const SHAPES = [[480, 270], [600, 323], [860, 360], [250, 350]];

part('line', () => {
  for (const [w, h] of SHAPES) for (const f of [0.03, 0.065, 0.15, 0.5, 0.78]) {
    const run = skyOf(e, f, w, h);
    run.whole();
    const px = run.draw();
    const { x0, y0, bw, bh } = V.fitBox(w, h);
    const left = G.sightOn(w, h, { x0, y0, bw, bh });
    let [past, longest] = [0, 0];
    for (let i = 0; i < px.length; i += 1) if (left[i] === 0 && px[i] !== 0) past += 1;
    const along = (count, across, at) => {
      for (let a = 0; a < count; a += 1) for (let b = 0, n = 0, was = 0; b < across; b += 1) {
        const i = at(a, b);
        const c = left[i] < 0.9 && px[i] !== 0xff000000 ? px[i] : 0; // (The ground's own ink is the ground.)
        n = c !== 0 && c === was ? n + 1 : c === 0 ? 0 : 1;
        was = c;
        longest = Math.max(longest, n);
      }
    };
    along(h, w, (y, x) => y * w + x);
    along(w, h, (x, y) => y * w + x);
    ok(past === 0, `${w} by ${h}, f ${f}: nothing past the edge of sight (${past} cells)`);
    ok(longest <= 12, `${w} by ${h}, f ${f}: no straight run (the longest ${longest})`);
  }
});

part('twice', () => {
  const run = skyOf(e, 0.78, 480, 270);
  run.whole();
  const { cosmos } = run.state;
  const { rails, cycle } = cosmos;
  const k = Array.from(rails.holeMass).reduce((best, m, i, all) => (m > all[best] ? i : best), 0);
  const { x0, y0, bw, bh } = V.fitBox(480, 270);
  const HOLE = 0xff000000;
  /** Its black cells about each place it can stand at. */
  const at = (dx, dy) => {
    cosmos.root.cam = { ...cosmos.root.cam, x: (rails.holeX[k] - dx + 1) % 1, y: (rails.holeY[k] - dy + 0.5) % 0.5 };
    cosmos.root.camTo = { ...cosmos.root.cam };
    const px = run.draw();
    const view = S.viewAt(bw, bh, cosmos.root.cam, e.spreadAt(rails.f));
    const [cx, cy] = [(((rails.holeX[k] * view.s - view.ox) % bw) + bw) % bw, (((rails.holeY[k] * view.s - view.oy) % bh) + bh) % bh];
    const sides = [];
    for (const ox of [-bw, 0, bw]) for (const oy of [-bh, 0, bh]) {
      let n = 0;
      for (let y = -14; y <= 14; y += 1) for (let x = -14; x <= 14; x += 1) {
        const [px2, py2] = [Math.floor(cx + ox + x) , Math.floor(cy + oy + y)];
        if (x * x + y * y < 196 && px2 >= 0 && py2 >= 0 && px2 < bw && py2 < bh && px[(py2 + y0) * 480 + px2 + x0] === HOLE) n += 1;
      }
      if (n > 0) sides.push(n);
    }
    return { all: sides.reduce((a, b) => a + b, 0), sides: sides.length };
  };
  const { all } = at(0, 0);
  ok(cycle.holes.length > k && all > 60, `the marked hole in the middle: ${all} cells`);
  for (const [name, way] of [['side', (s) => [0.5 * s, 0]], ['top', (s) => [0, 0.25 * s]]]) {
    const seen = [];
    for (let s = 0.7; s < 1.3; s += 0.02) seen.push([s, at(...way(s))]);
    ok(seen.every(([, one]) => one.sides <= 1), `over the ${name}: never on two sides (${seen.filter(([, one]) => one.sides > 1).length} places)`);
    ok(seen.every(([, one]) => one.all <= all * 1.1), `over the ${name}: never more of it than there is (${Math.max(...seen.map(([, one]) => one.all))} of ${all})`);
    ok(seen.filter(([s]) => Math.abs(s - 1) < 0.015).every(([, one]) => one.all === 0), `on the ${name} seam it is gone`);
    ok(seen.some(([, one]) => one.all > 0 && one.all < all * 0.9), `over the ${name}: it goes little by little`);
  }
});

part('weight', () => {
  // WEIGHT draws a hole as a white disc: over the seam it is never on two sides either.
  const run = skyOf(e, 0.78, 480, 270);
  run.values.layer = 'weight';
  run.whole();
  const { rails, root } = run.state.cosmos;
  const k = Array.from(rails.holeMass).reduce((best, m, i, all) => (m > all[best] ? i : best), 0);
  const { x0, bw } = V.fitBox(480, 270);
  const white = (s) => {
    Object.assign(root.cam, { x: (rails.holeX[k] - 0.5 * s + 1) % 1, y: rails.holeY[k] });
    root.camTo = { ...root.cam };
    const px = run.draw();
    let [near, far] = [0, 0];
    for (let y = 120; y < 150; y += 1) for (let d = 0; d < 14; d += 1) {
      const lit = (x) => Math.min(px[y * 480 + x] & 255, (px[y * 480 + x] >>> 8) & 255, (px[y * 480 + x] >>> 16) & 255) > 60; // (Its white, though the edge dims it.)
      if (lit(x0 + d)) near += 1;
      if (lit(x0 + bw - 1 - d)) far += 1;
    }
    return [near, far];
  };
  const seam = white(1);
  ok(seam[0] < 5 && seam[1] < 5, `on the seam WEIGHT's disc is gone (${seam.join(' and ')} cells)`);
});

part('even', () => {
  for (const [w, h] of SHAPES) {
    const chart = V.fitBox(w, h);
    const left = G.sightOn(w, h, chart);
    const [sum, n] = [new Float64Array(10), new Float64Array(10)];
    for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
      const u = Math.abs((2 * (x + 0.5 - chart.x0)) / chart.bw - 1), v = Math.abs((2 * (y + 0.5 - chart.y0)) / chart.bh - 1);
      const out = (u ** G.SIGHT.round + v ** G.SIGHT.round) ** (1 / G.SIGHT.round);
      if (out < 0.9 || out >= 1) continue;
      const c = G.faded(0xffc8c8c8, left[i], G.dotOf(x, y), 0xff000000, null);
      sum[Math.floor((out - 0.9) * 100)] += (c & 255) / 200;
      n[Math.floor((out - 0.9) * 100)] += 1;
    }
    const light = Array.from(sum, (v, k) => v / n[k]);
    const steps = light.slice(1).map((v, k) => light[k] - v);
    ok(steps.every((d) => d > 0), `${w} by ${h}: less light at every step outward (${light.map((v) => v.toFixed(2)).join(' ')})`);
    ok(light[0] > 0.85 && light[9] < 0.06 && Math.max(...steps) < 0.24, `${w} by ${h}: from all to none with no jump (the largest step ${Math.max(...steps).toFixed(2)})`);
    const near = chart.bw === w ? w : h;
    const mid = Array.from({ length: near }, (_, k) => (chart.bw === w ? left[(chart.y0 + (chart.bh >> 1)) * w + k] : left[k * w + (w >> 1)]));
    ok(Math.abs(mid.findIndex((v) => v >= 1) / near - 0.05) < 0.01, `${w} by ${h}: bright to a twentieth from the near side`);
  }
});

part('roll', () => {
  for (const [w, h] of [[480, 270], [400, 200], [860, 360]]) {
    const run = skyOf(e, 0.03, w, h);
    const lit = (px) => px.reduce((sum, c) => sum + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), 0);
    for (const way of ['out', 'back']) {
      const seen = [lit(run.draw())];
      run.act('survey');
      for (let k = 0; k < 20; k += 1) { run.step(2); seen.push(lit(run.draw())); }
      const moves = seen.slice(1).map((v, k) => Math.abs(v - seen[k]));
      const all = Math.abs(seen[20] - seen[0]);
      ok(all > seen[0] * 0.05, `${w} by ${h}, ${way}: the light changes with the roll`);
      ok(Math.max(...moves) < all * 0.3, `${w} by ${h}, ${way}: evenly (the largest step ${((100 * Math.max(...moves)) / all).toFixed(0)} in 100 of it)`);
    }
  }
});

part('hand', () => {
  const run = skyOf(e, 0.5, 860, 360);
  run.whole();
  const { state, env, values } = run;
  const { cosmos } = state;
  const chart = V.fitBox(860, 360);
  const inside = { ...env, w: chart.bw, h: chart.bh };
  const find = (want) => { for (let i = 0; i < cosmos.cycle.matter.n; i += 1) { if (cosmos.rails.matterIn[i] === 1) continue; const at = S.dotAt(cosmos, i, inside); const x = at.x + chart.x0, y = at.y + chart.y0; if (want(G.lightAt(chart, x, y))) return { x, y }; } throw new Error('none there'); };
  const dark = find((v) => v < 0.02), seen = find((v) => v >= 1);
  ok(V.surveyEngine.probe(state, dark.x, dark.y, values, env) === null && V.surveyEngine.probe(state, 5, 180, values, env) === null, 'nothing is named in the dark');
  ok(V.surveyEngine.probe(state, seen.x, seen.y, values, env) !== null, 'what is seen is named');
  const click = (p) => { env.pointer = { ...p, down: true }; V.surveyEngine.press(state, p.x, p.y, values, env, false); run.step(3); env.pointer = { ...p, down: false }; run.step(3); };
  click(dark);
  ok(V.charted(state), 'a click in the dark goes nowhere');
  const { x } = cosmos.root.cam;
  env.pointer = { x: 5, y: 180, down: true };
  V.surveyEngine.press(state, 5, 180, values, env, false);
  for (let k = 0; k < 20; k += 1) { env.pointer = { x: 5 + k * 3, y: 180, down: true }; run.step(); }
  ok(Math.abs(cosmos.root.cam.x - x) > 0.05, 'a drag goes through it');
  env.pointer = null;
  run.step(60);
  const marks = V.surveyEngine.marks(state, values, env)?.marks ?? [];
  ok(marks.every((m) => G.lightAt(chart, m.x, m.y) >= G.SIGHT.dark), `no mark in the dark (of ${marks.length})`);
  env.pointer = { x: 5, y: 180, down: false };
  run.act('wheel-in');
  run.step(40);
  ok(!V.surveying(state), 'a roll in there goes in at the middle');
});

part('rest', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'no-bars-'));
  try {
    execFileSync('sh', ['-c', `git archive ${BEFORE} app/lib app/theme/tokens.css Temp/THE-VIEW | tar x -C "${dir}"`], { cwd: REPO });
    fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
    const old = require(path.join(dir, 'Temp', 'THE-VIEW', 'load.cjs')).engine();
    const pictures = (from) => {
      const out = [];
      for (const f of [0.0025, 0.03, 0.065, 0.3, 0.5, 0.78, 0.84]) {
        const run = skyOf(from, f, 480, 270);
        out.push([`f ${f} at rest`, run.draw()]);
        for (const [x, y, z] of [[0.99, 0.02, 1.5], [0.3, 0.1, 8]]) {
          Object.assign(run.state.cosmos.root, { roamed: true, cam: { x, y, z, lift: 0 }, camTo: { x, y, z, lift: 0 } });
          run.step(3);
          out.push([`f ${f} at zoom ${z}`, run.draw()]);
        }
      }
      for (const f of [0.95, 0.985, 0.995]) { const run = skyOf(from, f, 480, 270); run.act('survey'); run.step(100); out.push([`f ${f} the crunch in WHOLE`, run.draw()]); }
      return out;
    };
    const now = pictures(e);
    pictures(old).forEach(([name, px], k) => {
      let off = 0;
      for (let i = 0; i < px.length; i += 1) if (px[i] !== now[k][1][i]) off += 1;
      ok(off === 0, `${name}: main's picture (${off} cells differ)`);
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
console.log(`check-omega-no-bars${only ? ` ${only}` : ''}: ${claims} claims hold`);
