/**
 * WHAT A DEAD SUN LETS GO OF IS ONE THING AT EVERY DISTANCE (app/lib/backdrops/starfieldplus/draw-ends.ts GLIDE, shellnear.ts `smaller`), as the coordinator set it, 2026-12-24 and 25:
 *   1. how large it is drawn: as large as it is, smaller by its true share with every roll, never a jump; a small one is drawn at two or three cells, and only its heart's cell of that is left where it is truly smaller than a cell;
 *   2. over a roll of forty steps from its own worlds out to where its galaxy is seen, for a ring and for a blast, with time standing: it is drawn at every step, at its true size or as one cell; while there is
 *      room for a shape (twelve cells to its rim) that lies on the step before's by more than 80 in 100, and a cell of it is as bright as close by; its inks keep their order from the ember out, to the last. And the one
 *      before you is made whole in time, however many far ones there are;
 *   3. small: it is the large one seen smaller, neighbouring shells run together, cell by cell; its light is the same wherever it falls between the cells; a ring's spark is blue in its heart and warm round it;
 *   4. a blast is mostly holes: its middle is dark beside its rim, most of what is behind its middle is seen, and there is more of it on one side than on the other.
 *   5. ONE STAR (2026-12-25: squares of nine cells at full strength lay on galaxies fifty long): truly smaller than a cell it is one cell, no brighter than a star is there, and darkens nothing; it grows out of that cell
 *      without a jump; in GASES and HEAT it has their inks at every size, not NATURAL's; and with HEARTH's light whole there is none of it.
 *   6. a sun's CRADLE, the clump and the ring it is born in: for the sun you are at it is drawn large enough to be seen, but never wider than the ways of its worlds, so it goes with them as you roll out; close by not a cell is
 *      another than when it was held at its least size however far off you were (2026-12-25: a red oval over the whole galaxy), and where that lets go it only shrinks, never at a leap. A sun not yet gathering is not there at
 *      all; one that gathers far off is one cell. And a blast's flash fills the sky of its own worlds, not of a galaxy you have rolled half out of.
 * Plants (SHELL_PLANT=name, or --plants): each must fail at the claim named. `todays-gap`: its true size and no other, as it was.
 * Run: node Temp/check-omega-one-shell.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const os = require('node:os');
const { load } = require('./SPARKLE/kit.cjs');
const ENDS = 'starfieldplus/draw-ends.ts', SHELL = 'starfieldplus/shellnear.ts', SYSTEMS = 'starfieldplus/draw-systems.ts';
const PLANTS = {
  'todays-gap': ['2', ENDS, 'GLIDE = { on: true as boolean', 'GLIDE = { on: false as boolean'],
  'a-jump': ['1', ENDS, 'return more * (1 + (less / more) ** turns) ** (1 / turns);', 'return size > 8 ? size : spark;'],
  'refuses-to-shrink': ['1', ENDS, 'const { spark, turns } = GLIDE;', 'const { turns } = GLIDE, spark = 60;'],
  'stays-large-far-off': ['2', ENDS, 'glided(Math.max(1e-3, truly)) / widest', 'glided(Math.max(30, truly)) / widest'],
  'another-shape': ['2', ENDS, 'const form = lobes ? burst : before ? breath : shell;', "const form = lobes ? burst : before ? breath : widest * unit < 60 ? { ...shell, seed: shell.seed ^ 77, kind: shell.kind === 'ring' ? 'torn' : 'ring' } : shell;"],
  'dims-on-the-way': ['2', ENDS, 'lightLeft(s.veil, hearth)', '(widest * unit < 40 ? 0.3 : 1)'],
  'out-of-sight-far-off': ['2', SYSTEMS, 'gd <= farSys || (GLIDE.on && !rush && sun.puffs > 0)', 'gd <= farSys && gd < 100'],
  'other-inks': ['2', SHELL, 'to.data[o + c] = (from.data[a + c]', 'to.data[o + (n === 0 ? [2, 1, 0, 3][c] : c)] = (from.data[a + c]'],
  'bent-out-of-shape': ['2', ENDS, 'widest * unit < SPARK_TO', 'widest * unit < 0'],
  'a-full-middle': ['4', SHELL, 'bright: 3.6, face: 0.1 }', 'bright: 3.6, face: 1 }'],
  'a-closed-stone': ['4', SHELL, 'thread: 22, bright: 3.6, face: 0.1 }', 'thread: 1, bright: 1.4, face: 0.6 }'],
  'squares-outside': ['5', SHELL, '(from === undefined ? 1 : from.star) : wide;', '(from === undefined ? 1 : from.star) : 1;'],
  'too-bright-outside': ['5', SHELL, '(from === undefined ? 1 : from.star) : wide;', '1 : wide;'],
  'the-same-in-every-way': ['5', ENDS, "if (layer === null || layer === 'natural') return null;", 'if (layer !== null) return null;'],
  'stays-wide-outside': ['2', ENDS, '(1 - smooth(0, 0.6, out))', '1'],
  'rim-stays-in-the-galaxy': ['2', ENDS, 'wide: smooth(GLIDE.wide[0], GLIDE.wide[1], truly)', 'wide: 1'],
  'stays-in-the-hearth': ['5', ENDS, 'veil * bodyLeft(hearth)', 'veil'],
  'red-oval': ['6', 'starfieldplus/cradle.ts', 'Math.min(CRADLE.least, way / CRADLE.ring)', 'CRADLE.least'],
  'crosses-for-the-unborn': ['6', SYSTEMS, 'if (glows > 0.02) farCell(', 'if (glows > -1) farCell('],
  'flash-at-any-distance': ['6', ENDS, 's.near ? smooth(0.02, 0.15, (s.cells * system.reach) / Math.max(w, h)) : 0', 's.near ? 1 : 0'],
  'too-small-close-by': ['6', 'starfieldplus/cradle.ts', 'Math.min(CRADLE.least, way / CRADLE.ring)', '0'],
  'met-and-missed': ['3', SHELL, 'smaller(sum, Math.max(0, Math.min(4, Math.ceil(Math.log2(side / (2 * far) / 1.25)))))', 'smaller(sum, 0)'],
};
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS);
  const next = () => {
    const name = left.shift();
    if (name === undefined) return;
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, SHELL_PLANT: name } });
    let err = '';
    run.stderr.on('data', (d) => (err += d));
    run.on('close', (code) => {
      const said = (err.match(/AssertionError[^\n]*/) || [err.slice(-300)])[0];
      const caught = code !== 0 && said.includes(`: ${PLANTS[name][0]}: `);
      console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${said.slice(0, 240)})`);
      if (!caught) process.exitCode = 1;
      next();
    });
  };
  for (let k = 0; k < Math.max(1, Math.min(4, os.cpus().length - 1)); k += 1) next();
  return;
}
const plant = process.env.SHELL_PLANT;
const K = load(undefined, 'now', plant ? PLANTS[plant].slice(1) : null);
const on = (part) => !plant || PLANTS[plant][0] === part;
let claims = 0;
const ok = (cond, what) => { assert.ok(cond, what); claims += 1; };
const EN = K.at('starfieldplus/draw-ends'), SH = K.at('starfieldplus/shellnear');

if (on('1')) {
  const { spark } = EN.GLIDE;
  let was = Infinity;
  for (let size = 900; size > 1e-4; size *= 0.98) {
    const drawn = EN.glided(size);
    ok(drawn <= was * 1.0001 && (was === Infinity || drawn > was * 0.97), `1: ${size.toFixed(3)} cells in truth: going out it never grows, and never jumps (${was.toFixed(2)} to ${drawn.toFixed(2)})`);
    ok(drawn >= Math.max(size, spark) && drawn < 1.13 * Math.max(size, spark), `1: ${size.toFixed(3)} cells in truth: as large as it is, or a spark (${drawn.toFixed(2)})`);
    if (size > 2 * spark) ok(drawn < 1.01 * size, `1: ${size.toFixed(3)} cells in truth: no larger than it is (${drawn.toFixed(2)})`);
    was = drawn;
  }
  ok(spark >= 1.4 && spark <= 2, `1: a spark is two or three cells (${spark} to its rim)`);
}
/** A drawing of shells by itself: how much light it adds, cell by cell. */
const lightOf = (px, w, h) => { const out = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)]; const g = K.ground; for (let i = 0; i < w * h; i += 1) if (px[i] !== 0 && px[i] !== g) for (let c = 0; c < 3; c += 1) out[c][i] = Math.max(0, ((px[i] >>> (8 * c)) & 255) - ((g >>> (8 * c)) & 255)); return out; };
/** Of a drawing round (cx, cy), `r` cells to its rim: its light a cell (of all it covers), its shape on a plate of 40 by 40, and how blue it is, by how far out. */
function measured(px, w, h, cx, cy, r) {
  const [red, green, blue] = lightOf(px, w, h), N = 40, OUT = 1.3, plate = new Float32Array(N * N), many = new Float32Array(N * N), bands = Array.from({ length: 5 }, () => [0, 0]);
  let [sum, cells] = [0, 0];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const [u, v] = [(x + 0.5 - cx) / r, (y + 0.5 - cy) / r], q = Math.hypot(u, v);
    if (Math.abs(u) >= OUT || Math.abs(v) >= OUT) continue;
    const l = red[y * w + x] + green[y * w + x] + blue[y * w + x];
    if (q < 1) { sum += l; cells += 1; const b = bands[Math.min(4, Math.floor(q * 5))]; b[0] += red[y * w + x]; b[1] += blue[y * w + x]; }
    // (A cell may be many places of the plate, or a small part of one: each place takes what lies over it.)
    const half = 0.5 / r;
    for (let j = Math.max(0, Math.floor(((v - half + OUT) * N) / (2 * OUT))); j <= Math.min(N - 1, Math.floor(((v + half + OUT) * N) / (2 * OUT) - 1e-9)); j += 1) for (let i = Math.max(0, Math.floor(((u - half + OUT) * N) / (2 * OUT))); i <= Math.min(N - 1, Math.floor(((u + half + OUT) * N) / (2 * OUT) - 1e-9)); i += 1) { plate[j * N + i] += l; many[j * N + i] += 1; }
  }
  for (let i = 0; i < N * N; i += 1) plate[i] /= Math.max(1, many[i]);
  return { light: sum / Math.max(1, cells), plate, blues: bands.map(([a, b]) => b / Math.max(1, a + b)) };
}
/** How much two shapes lie on each other: what is lit in both, of what is lit in either (lit: a sixth of its brightest places). */
const overlap = (a, b) => { const lit = (p) => { const top = [...p].sort((q, s) => s - q)[40]; return p.map((q) => (q > top / 6 ? 1 : 0)); }; const [m, n] = [lit(a), lit(b)]; let [both, either] = [0, 0]; for (let i = 0; i < m.length; i += 1) { both += m[i] & n[i]; either += m[i] | n[i]; } return both / Math.max(1, either); };

/** The marks of the unborn, and a flash, by how far off one is. (Asked of the engine that draws the suns. In OMEGA's own picture a faint round glow is left at such a sun, of 17 by 16 cells and two tones, older than this and not found yet, 2026-12-25.) */
function marks(g, k, draw, palette, ground) {
  const NOW = K.at('starfieldplus/sun-now'), P = K.at('starfieldplus/powers'), W = K.at('starfieldplus/whereabouts'), [w, h] = [480, 270], { book, f } = NOW.livedBy(g), now = f * 1200, other = (a, b) => a.reduce((n, c, i) => n + Number(c !== b[i]), 0), s = g.systems[k];
  // (Of another sun than the one you are at: with that one gone the whole view is another. One that shines on the picture now, and what is seen of it is one place.)
  const e0 = W.galaxyCameraOf(g), on = (q) => { const [x, y, z] = [q.x - e0.x, q.y - e0.y, q.z - e0.z], d = x * e0.fx + y * e0.fy + z * e0.fz; return d <= 1 ? null : [w / 2 + ((x * e0.rx + y * e0.ry + z * e0.rz) / d) * e0.focal, h / 2 - ((x * e0.ux + y * e0.uy + z * e0.uz) / d) * e0.focal, d]; };
  const j = g.systems.findIndex((q, i) => { const p = i === k ? null : on(q); return p !== null && p[2] > 60 && p[0] > 40 && p[0] < w - 40 && p[1] > 30 && p[1] < h - 60 && g.sb.how[i] === 0; });
  ok(j >= 0, '6: there is another sun on the picture to ask it of');
  const pic = (born) => { const mine = { ...book, born: Int32Array.from(book.born), dies: Int32Array.from(book.dies) }; mine.born[j] = born; mine.dies[j] = born + 300; NOW.livesIn(g, mine, f); const px = new Uint32Array(w * h); draw(px); return px; }, was = g.sb.how[j];
  const [later, gathering] = [pic(Math.round(now) + 200), pic(Math.round(now) + 5)]; g.sb.how[j] = P.GONE; const without = pic(Math.round(now) + 200); g.sb.how[j] = was; NOW.livesIn(g, book, f);
  const eye = W.galaxyCameraOf(g), flash = (cells) => { const px = new Uint32Array(w * h), sun = Object.assign(NOW.newSunNow(), { ...NOW.sunHere(g, k), flash: 1, puffs: 0, state: 'gone' }); NOW.livesIn(g, { ...book, end: Uint8Array.from(book.end, (e, i) => (i === k ? K.at('cyclical/sun-fate').END.blast : e)), dies: Int32Array.from(book.dies, (d, i) => (i === k ? Math.floor(now) : d)), mass: Int32Array.from(book.mass, (m, i) => (i === k ? 12000 : m)) }, f); EN.noEnds(g); EN.endSeen(k, sun, 10, 240, 135, cells, 1, true); EN.drawEnds(g, px, w, h, eye, ground, palette.white, true, 0, palette); NOW.livesIn(g, book, f); return px.filter((c) => c !== 0).length / (w * h); };
  const [near, far] = [flash((0.25 * w) / s.reach), flash((0.004 * w) / s.reach)];
  console.log(`6: a sun born long after now changes ${other(later, without)} cells, one that gathers ${other(gathering, without)}; (sun ${j}); a flash takes ${(100 * near).toFixed(0)} in 100 of the picture among its worlds, ${(100 * far).toFixed(1)} from far off`);
  ok(other(later, without) === 0, `6: a sun not yet gathering is not there (${other(later, without)} cells)`); ok(other(gathering, without) <= 1, `6: one that gathers far off is one cell (${other(gathering, without)})`); ok(near > 0.4 && far < 0.06, `6: a flash fills the sky of its own worlds and not a galaxy's (${near.toFixed(2)}, ${far.toFixed(3)})`);
}
/** The cradle of sun `k`, just before it lights and while it clears, as you roll away from it. */
function cradle(g, k) {
  const { CRADLE } = K.at('starfieldplus/cradle'), W = K.at('starfieldplus/whereabouts'), NOW = K.at('starfieldplus/sun-now'), [w, h] = [480, 270], s = g.systems[k], eye = W.galaxyCameraOf(g), had = CRADLE.least; let [alike, close, worst] = [0, 0, 0]; const said = [];
  for (const [half, sun] of [['all', { gathers: 0.9, clears: 0 }], ['back', { gathers: 1, clears: 0.7 }], ['front', { gathers: 1, clears: 0.7 }]]) for (let r = 6; r > 1e-4; r *= 0.8) {
    const px = new Uint32Array(w * h), full = new Uint32Array(w * h), now = Object.assign(NOW.newSunNow(), sun), way = (r / s.radius) * s.reach; EN.cradleOf(g, px, w, h, k, now, 240.4, 135.3, r, eye, K.ground, half, true); EN.cradleOf(g, full, w, h, k, now, 240.4, 135.3, Math.max(r, had), eye, K.ground, half, false);
    let far = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) far = Math.max(far, Math.hypot((i % w) + 0.5 - 240.4, Math.floor(i / w) + 0.5 - 135.3));
    if (way >= had * CRADLE.ring) { close += 1; alike += Number(px.every((c, i) => c === full[i])); } worst = Math.max(worst, far - Math.max(way, r * CRADLE.ring)); if (half === 'all' && said.length < 40) said.push([way, far]);
  }
  console.log(`6: the clump, its worlds' ways against how far out it is drawn: ${said.filter((_, n) => n % 5 === 0).map(([way, far]) => `${way.toFixed(1)}: ${far.toFixed(1)}`).join('; ')}; alike close by ${alike} of ${close}`);
  { let [was, leap] = [Infinity, 0]; for (let r = 3; r > 0.002; r *= 0.98) { const px = new Uint32Array(w * h); EN.cradleOf(g, px, w, h, k, Object.assign(NOW.newSunNow(), { gathers: 0.9 }), 240.5, 135.5, r, eye, K.ground, 'all', true); let far = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) far = Math.max(far, Math.hypot((i % w) + 0.5 - 240.5, Math.floor(i / w) + 0.5 - 135.5)); if (was !== Infinity) leap = Math.max(leap, Math.abs(far - was)); was = far; } ok(leap < 2.6, `6: rolling out a fiftieth at a time a cradle's edge never leaps by more than ${leap.toFixed(1)} cells (2.6: its rim is ragged)`); }
  ok(close >= 9 && alike === close, `6: close by not a cell of a cradle is another (${alike} of ${close} alike)`); ok(worst < 1.5, `6: no cradle is drawn wider than the ways of its worlds (by ${worst.toFixed(1)} cells)`); ok(said.at(-1)[1] === 0, '6: from far off there is none of it');
}
if (on('2') || on('6')) {
  const { S, C, D, palette, ground } = K, St = K.at('starfieldplus/sim'), W = K.at('starfieldplus/whereabouts'), NOW = K.at('starfieldplus/sun-now');
  const [w, h, N, CYCLE] = [480, 270, 2520, 10];
  let moment = C.CYCLE_EPOCH + (N + 0.5) * CYCLE * 60_000;
  S.CYCLICAL_CLOCK.now = () => moment;
  NOW.SUNS_LIVE.on = true;
  // What is drawn of the sun looked at, by itself on an empty picture too; and once left out, to see that it is in the picture.
  const draw = SH.drawShells, saw = EN.endSeen, truth = { cells: 0, out: 0 };
  EN.endSeen = (k, sun, depth, x, y, cells, ...rest) => { if (k === met.of) [truth.cells, truth.out] = [cells, 1 - rest[0]]; saw(k, sun, depth, x, y, cells, ...rest); };
  const met = { of: -1, px: new Uint32Array(w * h), at: null, out: false };
  SH.drawShells = (px, ww, hh, cx, cy, cells, id, ...rest) => { if (id === met.of) { if (met.out) return; const [, , outs] = rest; met.px.fill(0); draw(met.px, ww, hh, cx, cy, cells, id, ...rest); met.at = { cx, cy, r: Math.max(...outs.map((o) => o.wide)) * cells, true: Math.max(...outs.map((o) => o.wide)) * truth.cells }; } draw(px, ww, hh, cx, cy, cells, id, ...rest); };
  for (const [name, on_, from] of [['ring', 30, 1.25], ['blast', 14, 2.8]]) {
    const { dot, sun } = require(`./SUNS-LIVES/cast/cast-${name}.json`);
    const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: CYCLE, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0 };
    let seed = 7;
    // (Motion off while it is measured: each picture is made whole by itself.)
    const env = { w, h, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
    const state = D.omegaEngine.init(env, values), go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
    go(1); D.dive(state, dot, values, env);
    for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
    for (let k = 0; k < 400 && NOW.livedBy(state.galaxy) === null; k += 1) go(1);
    const g = state.galaxy, s = g.systems[sun], { book } = NOW.livedBy(g);
    moment = C.CYCLE_EPOCH + (N + (book.dies[sun] + on_) / 1200) * CYCLE * 60_000;
    St.goTo(g, sun, D.galaxyValues(state, values), -1);
    const hold = (zoom) => { if (g.visit !== null) Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z) + 0.5, pitch: -0.42 }); };
    for (let k = 0; k < 300 && (k < 10 || g.visit === null || g.visit.arrive < 1); k += 1) { hold(from); go(4); }
    met.of = sun;
    // (On the page it is made a little a picture; a dozen far ones may not take that from it.)
    let pictures = 0;
    for (const px = new Uint32Array(w * h); pictures < 400 && !SH.shellMade(sun * 3); pictures += 1) { hold(from); px.fill(0); D.omegaEngine.render(state, values, px, palette, env); }
    console.log(`2: ${name}: made whole in ${pictures} pictures, ${EN.endsDrawn.shells} shells in view`);
    ok(pictures > 0 && pictures <= 75, `2: a ${name}: the shell before you is made whole in ${pictures} pictures`);
    const steps = []; let gone = 0;
    for (let k = 0; k <= 40; k += 1) {
      hold(from * (1500 / from) ** (k / 40));
      go(1);
      env.still = true;
      const [with_, without] = [new Uint32Array(w * h), new Uint32Array(w * h)];
      met.at = null;
      Object.assign(g, { clock: 1000, t: 1000 });
      D.omegaEngine.render(state, values, with_, palette, env);
      met.out = true;
      D.omegaEngine.render(state, values, without, palette, env);
      met.out = false;
      env.still = false;
      const eye = W.galaxyCameraOf(g), far = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z), at = `2: a ${name}, step ${k} of 40 (${far.toFixed(1)} units off)`;
      // (From outside HEARTH's light takes its place.)
      if (met.at === null && truth.out > 0) { gone += 1; continue; }
      ok(met.at !== null, `${at}: it is drawn`);
      const { cx, cy, r } = met.at;
      const outside = truth.out;
      if (outside > 0) ok(r > 1.4 && r <= Math.max(1.85, met.at.true * 1.02) && (outside < 0.6 || r < 1.7), `${at}: ${outside.toFixed(2)} outside its galaxy it is no larger than it is, or a spark (${met.at.true.toFixed(2)} cells in truth, ${r.toFixed(2)} drawn)`);
      else ok(met.at.true > 4 ? Math.abs(r / met.at.true - 1) < 0.02 : r < 4.2 && r > 1.4, `${at}: as large as it is, or a spark (${met.at.true.toFixed(2)} cells in truth, ${r.toFixed(2)} drawn)`);
      // (A spark sits whole on its cells: up to half a cell from where its sun is, each way.)
      const out = r < 4 ? 2.4 : r * 0.9;
      let [other, all] = [0, 0];
      for (let y = Math.max(0, Math.floor(cy - out)); y < Math.min(h, cy + out); y += 1) for (let x = Math.max(0, Math.floor(cx - out)); x < Math.min(w, cx + out); x += 1) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < out) { all += 1; if (with_[y * w + x] !== without[y * w + x]) other += 1; }
      const truly = met.at.true * (outside > 0 ? 0 : 1);
      // (One cell, and the one it stands in: not where a small hole beside it bends the sky to.)
      if (truly < 0.8 && outside <= 0 && name === 'blast') ok(with_[Math.floor(cy) * w + Math.floor(cx)] !== without[Math.floor(cy) * w + Math.floor(cx)], `${at}: it is the cell it stands in`);
      ok(truly < 0.8 ? other <= 1 : truly < 1.9 || other >= (r < 4 ? 3 : 0.3 * all), `${at}: and in the picture (${r.toFixed(1)} cells to its rim, ${other} of ${all} cells other than without it)`);
      steps.push({ at, r, outside, other, truly, ...measured(met.px, w, h, cx, cy, r) });
    }
    // From outside, asked of the drawing itself: the same shell, ten cells and more to its rim by the ruler, as the view rises out of its galaxy, and as HEARTH's light comes.
    {
      const eye = W.galaxyCameraOf(g), white = palette.white, risen = (share, hearth) => { const px = new Uint32Array(w * h); met.at = null; SH.shellsMayBeMade(1); EN.noEnds(g); EN.endSeen(sun, NOW.sunHere(g, sun), 10, 240.4, 135.3, 0.6, share, false, 1, 1);
        EN.drawEnds(g, px, w, h, eye, ground, white, true, hearth, palette); EN.sparksTo(-Infinity, px, w, h, eye, ground, true); return { r: met.at === null ? 0 : met.at.r, lit: px.filter((c) => c !== 0 && c !== ground).length }; };
      const way = Array.from({ length: 21 }, (_, k) => risen(1 - k / 20, 0)), lost = risen(1, 1);
      console.log(`2: ${name}, rising out of its galaxy: ${way.filter((_, k) => k % 4 === 0).map((q) => `${q.r.toFixed(1)} cells to its rim, ${q.lit} lit`).join('; ')}; with HEARTH whole ${lost.lit}`);
      ok(way[0].r > 5 && way[0].lit > 40, `2: a ${name}: among its suns it is as large as it is (${way[0].r.toFixed(1)} cells)`);
      way.forEach((q, k) => ok(k === 0 || q.r <= way[k - 1].r + 1e-6, `2: a ${name}: rising out of its galaxy it never grows (${q.r.toFixed(2)} at ${k} of 20)`));
      ok(way[20].lit === 1, `2: a ${name}: from outside its galaxy it is one cell (${way[20].lit})`); ok(lost.lit === 0, `2: a ${name}: with HEARTH's light whole there is none of it (${lost.lit})`);
    }
    if (on('6')) { cradle(g, sun); marks(g, sun, (px) => { env.still = true; Object.assign(g, { clock: 1000, t: 1000 }); St.starfieldplusEngine.render(g, D.galaxyValues(state, values), px, palette, env); env.still = false; }, palette, ground); }
    const first = steps[0], room = steps.filter((q) => q.r > 12);
    console.log(`2: ${name}: ${steps.filter((_, k) => k % 4 === 0).map((q) => `${q.r.toFixed(1)} cells, light ${(q.light / first.light).toFixed(2)}${q.outside > 0 ? ` (${q.outside.toFixed(2)} outside, ${q.other} cells)` : q.truly < 1.9 ? ` (${q.truly.toFixed(2)} in truth, ${q.other} cells)` : ''}`).join('; ')}; least on the step before, while over twelve cells: ${Math.min(...room.slice(1).map((q, k) => overlap(q.plate, room[k].plate))).toFixed(2)}`);
    ok(first.r > 60 && room.length >= 5 && steps.at(-1).r < 2 && steps.some((q) => q.truly < 0.8 && q.outside <= 0), `2: a ${name}: from ${first.r.toFixed(0)} cells to its rim down to one star, ${gone} steps where HEARTH has taken its place, ${room.length} steps with room for a shape`);
    steps.forEach((q, k) => {
      if (q.truly >= 1.9) ok(q.light >= (q.r > 12 ? 0.6 : 0.2) * first.light, `${q.at}: its light is ${(q.light / first.light).toFixed(2)} of what it is close by (${q.r.toFixed(1)} cells to its rim)`);
      if (k > 0 && q.r > 12) ok(overlap(q.plate, steps[k - 1].plate) > 0.8, `${q.at}: its shape lies on the step before's by ${overlap(q.plate, steps[k - 1].plate).toFixed(2)}`);
      if (q.r > 12) ok(q.blues.every((b, n) => Math.abs(b - first.blues[n]) < 0.1), `${q.at}: the same inks from the ember out (blue ${q.blues.map((b) => b.toFixed(2)).join(' ')}; near ${first.blues.map((b) => b.toFixed(2)).join(' ')})`);
      if (name === 'ring' && q.r > 12) ok(q.blues.slice(1).every((b, n) => b < q.blues[n] + 0.03) && q.blues[0] > 0.6 && q.blues[4] < 0.45, `${q.at}: blue by the ember, warm at the rim (${q.blues.map((b) => b.toFixed(2)).join(' ')})`);
    });
  }
}
if (on('3')) {
  const f = (() => { const yaw = 0.6, p = -0.45, d = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; return { fx: d[0], fy: d[1], fz: d[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2] }; })();
  // (All of it is measured and said before any of it is asked.)
  const asked = [], ask = (cond, what) => void asked.push([cond, what]);
  const [w, h] = [240, 240];
  for (const kind of ['ring', 'torn']) {
    const form = { seed: 11, kind, axis: [0.3, 0.9, 0.3], waist: kind === 'ring' ? 0.2 : 0, uneven: kind === 'ring' ? 0.2 : 0.7 };
    const one = (r, dx = 0, dy = 0) => { const px = new Uint32Array(w * h); SH.shellsMayBeMade(1); SH.drawShell(px, w, h, 120 + dx, 120 + dy, r, 40, 0, form, { lit: 1, age: 0.4 }, 1, f, K.ground, 0, true); return measured(px, w, h, 120 + dx, 120 + dy, r); };
    // (The large one, each cell of it given to the cell of a smaller picture it would fall in.)
    const drawn = (r, dx, dy) => { const px = new Uint32Array(w * h); SH.shellsMayBeMade(1); SH.drawShell(px, w, h, 120 + dx, 120 + dy, r, 40, 0, form, { lit: 1, age: 0.4 }, 1, f, K.ground, 0, true); return lightOf(px, w, h); };
    const whole = drawn(84, 0, 0);
    const against = (r, dx, dy) => { const small = drawn(r, dx, dy), by = 84 / r; let [off, all] = [0, 0]; for (let y = Math.floor(120 + dy - r); y <= 120 + dy + r; y += 1) for (let x = Math.floor(120 + dx - r); x <= 120 + dx + r; x += 1) for (let c = 0; c < 3; c += 1) { let [sum, n] = [0, 0]; for (let v = Math.max(0, Math.ceil((y - 120 - dy) * by + 119.5)); v + 0.5 < (y + 1 - 120 - dy) * by + 120 && v < h; v += 1) for (let u = Math.max(0, Math.ceil((x - 120 - dx) * by + 119.5)); u + 0.5 < (x + 1 - 120 - dx) * by + 120 && u < w; u += 1) { sum += whole[c][v * w + u]; n += 1; } if (n === 0) continue; off += Math.abs(small[c][y * w + x] - sum / n); all += sum / n; } return off / all; };
    const large = one(80), said = [];
    for (const r of [40, 24, 14, 9, 6, 4]) {
      const falls = [[0, 0], [0.25, 0.1], [0.5, 0.5], [0.7, 0.3], [0.1, 0.8]].map(([x, y]) => one(r, x, y)), lights = falls.map((q) => q.light);
      const [least, most] = [Math.min(...lights), Math.max(...lights)], mean = lights.reduce((a, b) => a + b, 0) / lights.length;
      said.push(`${r}: ${(mean / large.light).toFixed(2)} (${(least / mean).toFixed(2)} to ${(most / mean).toFixed(2)})`);
      const off = Math.max(against(r, 0, 0), against(r, 0.5, 0.5), against(r, 0.3, 0.7));
      said[said.length - 1] += ` off ${off.toFixed(3)}`;
      // (Measured at six cells: a ring 0.092, a blast 0.238, for it is all threads; taken from between the places of the plate, not averaged, 0.144 and 0.552.)
      if (r === 6) ask(off < (kind === 'ring' ? 0.12 : 0.35), `3: a ${kind} of ${r} cells is the large one seen smaller, cell by cell (${off.toFixed(3)} off)`);
      ask(most / least < (r < 9 ? 1.3 : 1.12), `3: a ${kind} of ${r} cells: as bright wherever it falls between the cells (${lights.map((q) => q.toFixed(0)).join(' ')})`);
      ask(mean > 0.75 * large.light && mean < 1.3 * large.light, `3: a ${kind} of ${r} cells: a cell of it as bright as when it is large (${(mean / large.light).toFixed(2)})`);
      if (kind === 'ring') ask(falls.every((q) => (q.blues[0] + q.blues[1]) / 2 > (q.blues[3] + q.blues[4]) / 2 + 0.1), `3: a ${kind} of ${r} cells: bluer in its middle than at its rim`);
    }
    console.log(`3: ${kind}, by its size: ${said.join('; ')}`);
  }
  for (const [cond, what] of asked) ok(cond, what);
}
if (on('3')) {
  const ways = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 }, px = new Uint32Array(400);
  SH.shellsMayBeMade(1);
  SH.drawShell(px, 20, 20, 10.3, 9.8, EN.GLIDE.spark, 41, 0, { seed: 11, kind: 'ring', axis: [0.3, 0.9, 0.3], waist: 0.2, uneven: 0.2 }, { lit: 1, age: 0.4 }, 1, ways, K.ground);
  const of = (x, y) => [0, 8, 16].map((c) => ((px[y * 20 + x] || K.ground) >>> c) & 255), heart = of(10, 9), rim = [9, 10, 11].flatMap((x) => [8, 9, 10].filter((y) => x !== 10 || y !== 9).map((y) => of(x, y)));
  ok(heart[2] > heart[0] + 40 && rim.every((c) => c[0] > c[2] + 40) && px.filter((c) => c !== 0).length === 9, `3: a ring's spark: a blue heart (${heart}) and eight warm cells round it (${rim[0]})`);
}
if (on('5')) {
  const L = K.at('seeing/layers'), pic = (kind, out, way, sky = 0) => { L.SEEING.layer = way; const px = new Uint32Array(400).fill(sky); SH.shellsMayBeMade(1);
    const [form, ways] = [{ seed: 11, kind, axis: [0.3, 0.9, 0.3], waist: 0.2, uneven: 0.2 }, { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 }];
    SH.drawShells(px, 20, 20, 10.3, 9.8, EN.GLIDE.spark, 41, 0, form, [{ wide: 1, lit: 1, age: 0.4, much: EN.GLIDE.faint }], ways, K.ground, 0, true, { wide: 1 - out, star: 1 - 0.5 * out, inks: EN.inksSeen(K.palette, kind) }); L.SEEING.layer = 'natural'; return px; };
  const parts = (c) => [0, 8, 16].map((n) => ((c || K.ground) >>> n) & 255), base = parts(0), said = [], asked = [], ask = (c, what) => void asked.push([c, what]);
  for (const kind of ['ring', 'torn', 'lobes', 'late']) {
    const inks = {};
    for (const way of ['natural', 'gases', 'heat']) {
      const px = pic(kind, 1, way), lit = [...px].filter((c) => c !== 0 && c !== K.ground), own = parts(px[9 * 20 + 10]); inks[way] = own;
      ask(lit.length === 1 && px[9 * 20 + 10] !== 0, `5: a ${kind} from outside in ${way}: one cell (${lit.length})`);
      const add = own.map((c, k) => c - base[k]); ask(Math.max(...add) > (way === 'natural' ? 24 : 8) && Math.max(...add) < 0.56 * 255, `5: a ${kind} from outside in ${way}: seen, and no brighter than a sun that is seen from there (${own})`);
      // (Before a bright disc.)
      const sky = K.E === undefined ? 0xffd0b090 : K.E.pixel(144, 176, 208), over = pic(kind, 1, way, sky); ask([...over].every((c) => parts(c).every((v, k) => v >= parts(sky)[k])), `5: a ${kind} from outside in ${way} darkens nothing before a bright disc`);
    }
    for (const way of ['gases', 'heat']) ask(Math.max(...inks[way].map((v, k) => Math.abs(v - inks.natural[k]))) > 15, `5: a ${kind} in ${way} has its ink, not NATURAL's (${inks[way]} and ${inks.natural})`);
    let [was, most] = [pic(kind, 0, 'natural'), 0]; for (let k = 1; k <= 40; k += 1) { const px = pic(kind, k / 40, 'natural'); for (let i = 0; i < 400; i += 1) most = Math.max(most, ...parts(px[i]).map((v, c) => Math.abs(v - parts(was[i])[c]))); was = px; }
    ask(most < 16, `5: a ${kind}: rising out of its galaxy no cell changes by more than ${most} of 255 at a fortieth of the way`); said.push(`${kind} ${JSON.stringify(inks)}, ${most} a fortieth`);
  }
  const left = K.at('starfieldplus/hearth-live').bodyLeft;
  ask(left(0) === 1 && left(1) === 0, '5: the grains are whole without HEARTH and gone with it');
  ask(EN.lightLeft(1, 0) === 1 && EN.lightLeft(0.5, 0) === 0.5 && EN.lightLeft(1, 1) === 0, '5: with HEARTH whole there is none of it');
  console.log(`5: one star: ${said.join('; ')}`); for (const [c, what] of asked) ok(c, what);
}
if (on('4')) {
  const [w, h, r] = [240, 240, 84], f = { rx: 0.825, ry: 0, rz: -0.565, ux: 0.246, uy: 0.9, uz: 0.359, fx: 0.508, fy: -0.435, fz: 0.743 };
  const said = [];
  for (const seed of [11, 4711, 90210, 31337, 77, 1234]) {
    const px = new Uint32Array(w * h);
    SH.shellsMayBeMade(1);
    SH.drawShell(px, w, h, 120, 120, r, 60 + (seed % 17), 0, { seed, kind: 'torn', axis: [0, 1, 0], waist: 0, uneven: 0.55 + (0.45 * ((seed >>> 5) % 97)) / 97 }, { lit: 1, age: 0.4 }, 1, f, K.ground, 0, true);
    const [red, green, blue] = lightOf(px, w, h), quarters = new Float64Array(8);
    let [mid, midN, rim, rimN, open] = [0, 0, 0, 0, 0];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const [u, v] = [(x + 0.5 - 120) / r, (y + 0.5 - 120) / r], q = Math.hypot(u, v), l = red[y * w + x] + green[y * w + x] + blue[y * w + x];
      if (q < 0.5) { mid += l; midN += 1; if (l < 40) open += 1; } else if (q > 0.8 && q < 1.15) { rim += l; rimN += 1; }
      if (q > 0.7) quarters[Math.floor(((Math.atan2(v, u) + Math.PI) / (2 * Math.PI)) * 8) % 8] += l;
    }
    said.push({ seed, mid: mid / midN / (rim / rimN), open: open / midN, side: Math.min(...quarters) / Math.max(...quarters) });
  }
  console.log(`4: ${said.map((s) => `${s.seed}: middle ${s.mid.toFixed(2)} of the rim, ${(100 * s.open).toFixed(0)}% of it open, thinnest eighth ${s.side.toFixed(2)} of the brightest`).join('; ')}`);
  const mean = (key) => said.reduce((n, s) => n + s[key], 0) / said.length;
  ok(mean('mid') < 0.6, `4: a blast's middle is dark beside its rim (${mean('mid').toFixed(2)} of its light)`);
  ok(mean('open') > 0.5, `4: and most of its middle lets through what is behind it (${(100 * mean('open')).toFixed(0)}%)`);
  ok(mean('side') < 0.35, `4: more on one side than on the other (${mean('side').toFixed(2)})`);
}
console.log(`ok: ${claims} claims`);
