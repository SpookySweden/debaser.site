/**
 * RUNS (app/lib/backdrops/starfieldplus/closeup.ts `RUN`): on a banded planet far bigger than the screen eight cells are filled at once where nothing can change
 * between them. That is for speed alone, so:
 *   1. with runs and without, every picture is the same, cell for cell: 1,500 banded planets of 200 cells across its radius and up, at every light, tilt, turn,
 *      cap, air and number of bands, under one sun and two;
 *      And 20,000 rows laid on the hard place on purpose: the light, or a belt's or a map row's edge, at its height or its depth just inside a run, a hair off
 *      its border (chance alone met one in 300,000 pictures);
 *   2. and it is worth it: riding low over a gas giant most of its day side is filled that way (a margin made too wide once left 1 in 100, and nothing said so).
 *   3. in OMEGA a banded world has no hole at its north pole (a row of the map that isn't there: empty cells in the light); in STARFIELDPLUS, frozen, it is as it was.
 * `--plants`: each fault of the list is put in and must be caught, at the claim it is about.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANTS = {
  'no-room-for-the-day': [1, 'const one = Math.min(a.light, b.light) > 0.12 + room;', 'const one = Math.min(a.light, b.light) > 0.05;'],
  'a-second-sun-forgotten': [1, 'if (!other && Math.max(a.second, b.second) > -0.12 - room2) return 0;', ''],
  'the-wrong-suns-side': [1, '(two !== undefined && two.lit2 > two.lit1)) ? theirs : ours;', 'two !== undefined) ? theirs : ours;'],
  'no-room-for-the-second': [1, 'const other = Math.min(a.second, b.second) > 0.12 + room2;', 'const other = Math.min(a.second, b.second) > 0.05;'],
  'into-the-haze': [1, 'const whole = Math.min(1 - 1e-6, inside);', 'const whole = 1 - 1e-6;'],
  'twilight-as-night': [1, 'const nightFrom = -0.12 - thick * 1.2;', 'const nightFrom = -0.12;'],
  'over-a-row-of-the-map': [1, 'if (along !== ALONG[asinAt(-high)]) return 0;', ''],
  'over-a-column': [1, 'if (column !== Math.floor(Math.max(ua, ub) + aside)) return 0;', ''],
  'edges-not-dithered': [1, 'if (f > 0.14 && g < 0.86) runEven', 'if (f > 0 && g < 1) runEven'],
  'as-if-it-were-flat': [1, 'const jump = bend + ', 'const jump = '],
  'round-it-as-if-flat': [1, 'const aside = 0.02 + (jump / girth + (2 * bend) / girth ** 2) * PER_TURN + 0.3 * Math.abs(ua - ub);', 'const aside = 0;'],
  'a-hole-at-the-pole': [3, 'const topRow = PAGE.on ? 0 : -MAP_W;', 'const topRow = -MAP_W;'],
  'mended-where-it-is-frozen': [3, 'const topRow = PAGE.on ? 0 : -MAP_W;', 'const topRow = 0;'],
  'room-as-at-the-rim': [2, 'capStep[Math.min(CAP_BINS, ((out * CAP_BINS) | 0) + 1)]', 'capStep[CAP_BINS]'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [claim]] of Object.entries(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, RUNS_PLANT: name } });
    const said = (run.stderr.match(/AssertionError[^\n]*?: (\d+: [^\n]*)/) ?? [])[1] ?? '';
    const caught = run.status !== 0 && said.startsWith(`${claim}: `);
    if (!caught) bad += 1;
    console.log(`${caught ? 'caught' : 'MISSED'} ${name}: ${said.slice(0, 160) || run.stderr.slice(0, 300) || 'no claim failed'}`);
  }
  process.exit(bad === 0 ? 0 : 1);
}
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (file.endsWith('closeup.ts')) {
    const plant = PLANTS[process.env.RUNS_PLANT];
    if (plant !== undefined) {
      assert.equal(code.split(plant[1]).length, 2, `the plant finds its line once: ${plant[1]}`);
      code = code.replace(plant[1], () => plant[2]);
    }
  }
  const mod = { exports: {} };
  cache.set(file, mod);
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    const base = path.resolve(path.dirname(file), spec);
    return load([`${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f)));
  });
  return mod.exports;
}
const C = load(path.join(DIR, 'closeup.ts'));
let x = 777;
const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return x / 0x7fffffff; };
const way = () => { const v = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]; const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const [w, h] = [200, 90];
const FROM = C.RUN.from;
/** Every tone its own ink, so that no two can be taken for each other. */
const [COLOUR, NIGHT, WHITE] = [0xff4080c0, 0xff301005, 0xfff0ffe0];

let [cells, planets] = [0, 0];
for (let n = 0; n < 1500; n += 1) {
  const r = FROM + rnd() ** 2 * 2600;
  // (Some of its face on the screen: from its very middle out to its edge.)
  const [off, round] = [Math.sqrt(rnd()) * r, rnd() * Math.PI * 2];
  const [cx, cy] = [w / 2 + off * Math.cos(round), h / 2 + off * Math.sin(round)];
  const [light, second, a, b] = [way(), way(), way(), way()];
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const q = b.map((v, i) => v - a[i] * dot);
  const ql = Math.hypot(...q) || 1;
  const u = q.map((v) => v / ql);
  const frame = Float32Array.from([...a, ...u, a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]]);
  const cap = rnd() < 0.7 ? 0.05 + rnd() * 1.45 : Math.PI / 2;
  const two = rnd() < 0.3 ? { x: second[0], y: second[1], z: second[2], cut1: rnd() * 0.4, cut2: rnd() * 0.4, lit1: rnd() < 0.5 ? 1 : 0.4 + rnd() * 0.6, lit2: rnd() < 0.3 ? 1 : 0.2 + rnd() * 0.8, ink: 0xff20c0ff } : undefined;
  const [bands, air] = [1 + Math.floor(rnd() * 14), rnd() < 0.75 ? 0.008 + rnd() * 0.06 : 0];
  const [spin, which] = [rnd() * 4000 - 2000, Math.floor(rnd() * 4000)];
  const [plain, runs] = [Infinity, FROM].map((from) => {
    C.RUN.from = from;
    const px = new Uint32Array(w * h);
    C.bandedDisc(px, w, h, cx, cy, r, ...light, COLOUR, NIGHT, bands, 0.3, spin, which, WHITE, air, cap, frame, two);
    return px;
  });
  C.RUN.from = FROM;
  let differ = 0;
  for (let i = 0; i < plain.length; i += 1) { if (plain[i] !== runs[i]) differ += 1; if (plain[i] !== 0) cells += 1; }
  planets += 1;
  assert.equal(differ, 0, `1: planet ${n} (radius ${r.toFixed(0)}, cap ${cap.toFixed(2)}, air ${air.toFixed(3)}, ${bands} bands, ${two === undefined ? 'one sun' : 'two suns'}): ${differ} cells are not what they are one by one`);
}
assert.ok(cells > planets * 4000, `1: planets were looked at (${cells} cells)`);
console.log(`  ok  ${planets} planets, ${cells} cells: the same with runs and without`);

// The hard place, on purpose.
{
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const unit = (p) => { const l = Math.hypot(...p) || 1; return p.map((v) => v / l); };
  const [rw, rh] = [48, 1];
  let rows = 0;
  for (let n = 0; n < Number(process.env.ROWS ?? 20000); n += 1) {
    const r = FROM + rnd() ** 3 * 900;
    const cap = rnd() < 0.5 ? 0.1 + rnd() * 1.4 : Math.PI / 2;
    // (A place on the disc, more often near its rim, and the middle of the row laid on it.)
    const [d, round] = [Math.sqrt(1 - rnd() ** 2 * 0.999), rnd() * Math.PI * 2];
    const [px, py] = [d * Math.cos(round), d * Math.sin(round)];
    const [cx, cy] = [rw / 2 - px * r + rnd(), 0.5 - py * r];
    /** Where on the ball the place across from there by `s` lies. */
    const on = (s) => { const q = Math.min(0.999999, Math.hypot(px + s, py)); const a = Math.asin(q) * (cap / (Math.PI / 2)); const out = Math.sin(a) / q; return [(px + s) * out, py * out, -Math.cos(a)]; };
    const step = 0.5 / r;
    const [here, along] = [unit(on(0)), unit(on(step).map((v, i) => v - on(-step)[i]))];
    const aside = unit(cross(here, along));
    const [bands, air] = [1 + Math.floor(rnd() * 14), rnd() < 0.5 ? 0 : 0.008 + rnd() * 0.05];
    /** The way from which `here` stands at `level`, and it is the most (or the least) along the row. */
    const turned = (level) => { const l = Math.max(-0.999, Math.min(0.999, level + (rnd() - 0.5) * 10 ** (-2 - rnd() * 4))); const sign = rnd() < 0.5 ? 1 : -1; return here.map((v, i) => v * l + aside[i] * sign * Math.sqrt(1 - l * l)); };
    const light = turned([0.12, -0.12, -0.12 - air * 1.2][Math.floor(rnd() * 3)]);
    const bright = rnd() < 0.5 ? unit(here.map((v, i) => v + (rnd() - 0.5) * 0.3 * (i + 1))) : light;
    // (`bandedDisc` counts the light against the way it shines from: x and y as they are, z the other way about, as `on` has it.)
    // (Or a column of the map: its pole on the row's own way, where a place's longitude turns back, and that column's edge laid there.)
    const column = rnd() < 0.4;
    const lean = 0.15 + rnd() * 1.2;
    const flat = unit(along.map((v, i) => v - here[i] * (along[0] * here[0] + along[1] * here[1] + along[2] * here[2])));
    const north = column ? here.map((v, i) => v * Math.cos(lean) + flat[i] * Math.sin(lean)) : turned(rnd() < 0.5 ? Math.sin((Math.round((Math.asin(rnd() * 1.98 - 0.99) / Math.PI) * 64) / 64) * Math.PI) : 1 - (2 * Math.round(rnd() * bands * 8)) / 8 / bands);
    const [e1, e2] = (() => { const q = unit(cross(north, Math.abs(north[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])); return [q, cross(north, q)]; })();
    const [spin, which] = [column ? 0 : rnd() * 400, Math.floor(rnd() * 4000)];
    if (column) {
      // (`closeup.ts` hash: where this world's map begins; then turned about its pole till the edge lies here, a hair off.)
      const h1 = Math.sin(which * 127.1 + 311.7) * 43758.5453;
      const begins = (h1 - Math.floor(h1)) * 128;
      const dotOf = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      const now = Math.atan2(dotOf(e1, here), dotOf(e2, here));
      const by2 = (Math.round(now * (128 / (2 * Math.PI)) + begins) + (rnd() - 0.5) * 0.05 - begins) / (128 / (2 * Math.PI)) - now;
      const [cs, sn] = [Math.cos(by2), Math.sin(by2)];
      const [f1, f2] = [e1.map((v, i) => v * cs + e2[i] * sn), e2.map((v, i) => v * cs - e1[i] * sn)];
      for (let i = 0; i < 3; i += 1) [e1[i], e2[i]] = [f1[i], f2[i]];
    }
    const frame = Float32Array.from([...e1, ...north, ...e2]);
    // (For a column's edge it is plain day, or there is no run to go wrong.)
    const shine = column ? here : rnd() < 0.5 ? light : bright;
    // (Half of them under a second sun, on a hard place of its own.)
    const by = column || rnd() < 0.5 ? undefined : turned(rnd() < 0.5 ? 0.12 : -0.12);
    const pair = by === undefined ? undefined : { x: by[0], y: by[1], z: by[2], cut1: 0, cut2: 0, lit1: rnd() < 0.5 ? 1 : 0.6, lit2: rnd() < 0.5 ? 1 : 0.4, ink: 0xff20c0ff };
    const [plain, runs] = [Infinity, FROM].map((from) => {
      C.RUN.from = from;
      const px2 = new Uint32Array(rw * rh);
      C.bandedDisc(px2, rw, rh, cx, cy, r, ...shine, COLOUR, NIGHT, bands, 0.3, spin, which, WHITE, air, cap, frame, pair);
      return px2;
    });
    C.RUN.from = FROM;
    rows += 1;
    const differ = plain.reduce((m, v, i) => m + (v !== runs[i] ? 1 : 0), 0);
    assert.equal(differ, 0, `1: a row on the hard place ${n} (radius ${r.toFixed(0)}, ${d.toFixed(3)} of the way out, cap ${cap.toFixed(2)}, ${bands} bands): ${differ} cells are not what they are one by one`);
  }
  console.log(`  ok  ${rows} rows on the hard place: the same`);
}

// Riding: the numbers of the view low over a gas giant (galaxy 1, sun 0, planet 1), by day. How much of it is filled at once shows in how seldom a cell is asked alone.
{
  const [W, H] = [600, 323];
  const [cx, cy, r, cap, air] = [300, 1071, 938.65, 0.338, 0.017];
  const frame = Float32Array.from([0.96, 0, 0.28, 0, 1, 0, -0.28, 0, 0.96]);
  const asked = (cellsARun) => {
    // (Every cell worked out alone reads the frame's fourth number once, and so does each end of a run.)
    let reads = 0;
    const counted = new Proxy(frame, { get: (of, key) => { if (key === '3') reads += 1; return of[key]; } });
    C.RUN.from = cellsARun ? FROM : Infinity;
    C.bandedDisc(new Uint32Array(W * H), W, H, cx, cy, r, 0.98, -0.11, -0.15, COLOUR, NIGHT, 4, 0.2, 40, 2, WHITE, air, cap, counted, undefined);
    C.RUN.from = FROM;
    return reads;
  };
  const [alone, runs] = [asked(false), asked(true)];
  assert.ok(alone > 40000, `2: the planet fills much of the screen by day (${alone} cells asked)`);
  assert.ok(runs < alone * 0.6, `2: runs spare ${(100 - (runs / alone) * 100).toFixed(0)}% of the asking (${runs} of ${alone} left), less than they are for`);
  console.log(`  ok  low over a gas giant ${(100 - (runs / alone) * 100).toFixed(0)}% of the asking is spared`);
}
// The north pole, straight ahead and by day.
{
  const { PAGE } = load(path.join(DIR, 'on-page.ts'));
  const empty = (on, which) => {
    PAGE.on = on;
    const px = new Uint32Array(120 * 120);
    // (Its own north toward us: the frame's second way is the one straight at the camera.)
    C.bandedDisc(px, 120, 120, 60, 60, 50, 0, 0, -1, COLOUR, NIGHT, 5, 0, 3, which, WHITE, 0, Math.PI / 2, Float32Array.from([1, 0, 0, 0, 0, -1, 0, 1, 0]), undefined);
    PAGE.on = false;
    let holes = 0;
    for (let y = 0; y < 120; y += 1) for (let k = 0; k < 120; k += 1) if (Math.hypot(k + 0.5 - 60, y + 0.5 - 60) < 48 && px[y * 120 + k] === 0) holes += 1;
    return holes;
  };
  const [omega, plus] = [empty(true, 3), empty(false, 3)];
  assert.equal(omega, 0, `3: in OMEGA a banded world has ${omega} empty cells at its north pole`);
  assert.ok(plus > 0, '3: STARFIELDPLUS is frozen, its few empty cells there too');
  console.log(`  ok  no hole at the north pole in OMEGA (${plus} empty cells in STARFIELDPLUS, as it was)`);
}
console.log('check-starfieldplus-runs: 3 claims hold');
