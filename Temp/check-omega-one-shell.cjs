/**
 * WHAT A DEAD SUN LETS GO OF IS ONE THING AT EVERY DISTANCE (app/lib/backdrops/starfieldplus/draw-ends.ts GLIDE, shellnear.ts `smaller`), as the coordinator set it, 2026-12-24:
 *   1. how large it is drawn: close by its true size; going out never larger again, never a jump, and never under the smaller of what it is held at and what it is at the galaxy's scale;
 *   2. over a roll of forty steps from its own worlds out to where its galaxy is seen, for a ring and for a blast, with time standing: it is in the picture at every step; its light, a cell of it, is never under 60 in
 *      100 of the brighter end's; its shape, brought to one size, lies on the step before's by more than 80 in 100, and on the very first's by more than 70; and its inks keep their order from the ember out. And the one before you is made whole in time, however many far ones there are;
 *   3. small: it is the large one seen smaller, neighbouring shells run together, cell by cell; its light is the same wherever it falls between the cells, and there is always as much of it, a cell, as when it is large; at the end a small disc, bluer in its middle than at its rim (a ring).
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
  'a-jump': ['1', ENDS, 'return more * (1 + (less / more) ** turns) ** (1 / turns);', 'return near * runs > 0.4 * h ? near : mid;'],
  'grows-again': ['1', ENDS, 'const mid = ((held * h) / runs)', 'const mid = (1 + 0.5 / (1 + far)) * ((held * h) / runs)'],
  'another-shape': ['2', ENDS, 'lobes ? burst : before ? breath : shell, outs', "lobes ? burst : before ? breath : unit > 1.5 * s.cells ? { ...shell, seed: shell.seed ^ 77, kind: shell.kind === 'ring' ? 'torn' : 'ring' } : shell, outs"],
  'dims-on-the-way': ['2', ENDS, '(GLIDE.on ? s.veil : s.share)', '(unit > 1.5 * s.cells ? 0.4 : 1)'],
  'out-of-sight-far-off': ['2', SYSTEMS, 'gd <= farSys || (GLIDE.on && !rush && sun.puffs > 0)', 'gd <= farSys && gd < 100'],
  'other-inks': ['2', SHELL, 'to.data[o + c] = (from.data[a + c]', 'to.data[o + (n === 0 ? [2, 1, 0, 3][c] : c)] = (from.data[a + c]'],
  'shared-with-all': ['2', ENDS, 'shellShare(large(s) ? Math.max(0.25, 1 / many) : nth++ === mine.turn ? 0.5 : 0);', 'shellShare(0.25);'],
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
  const { held } = EN.GLIDE;
  for (const [runs, name] of [[30, 'a ring'], [72, 'a blast']]) {
    // (As the engine has them: a unit of its own ruler is 48 times as wide close by, and 11,000 of them are one of the galaxy's.)
    let was = Infinity;
    for (let far = 1e-1; far < 4000; far *= 1.02) {
      const gal = 264 / far, gear = 1 + 47 / (1 + (far / 0.4) ** 3), near = (264 * gear) / (far * 11_000), size = runs * EN.glided(near, gal, runs, 270);
      ok(size <= was * 1.0001 && size > 0, `1: ${name}, ${far.toFixed(2)} off: going out it never grows (${was.toFixed(1)} to ${size.toFixed(1)} cells)`);
      ok(was === Infinity || size > was * 0.9, `1: ${name}, ${far.toFixed(2)} off: no jump (${was.toFixed(1)} to ${size.toFixed(1)} cells)`);
      ok(size >= runs * near && size > 0.88 * Math.min(held * 270, runs * gal), `1: ${name}, ${far.toFixed(2)} off: never under its true size, what it is held at, or its size at the galaxy's scale (${size.toFixed(1)})`);
      if (runs * near > 2 * held * 270) ok(size < runs * near * 1.01, `1: ${name}, ${far.toFixed(2)} off: close by it is as large as it is (${(runs * near).toFixed(1)}, ${size.toFixed(1)})`);
      was = size;
    }
  }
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

if (on('2')) {
  const { S, C, D, palette, ground } = K, St = K.at('starfieldplus/sim'), W = K.at('starfieldplus/whereabouts'), NOW = K.at('starfieldplus/sun-now');
  const [w, h, N, CYCLE] = [480, 270, 2520, 10];
  let moment = C.CYCLE_EPOCH + (N + 0.5) * CYCLE * 60_000;
  S.CYCLICAL_CLOCK.now = () => moment;
  NOW.SUNS_LIVE.on = true;
  // What is drawn of the sun looked at, by itself on an empty picture too; and once left out, to see that it is in the picture.
  const draw = SH.drawShells, met = { of: -1, px: new Uint32Array(w * h), at: null, out: false };
  SH.drawShells = (px, ww, hh, cx, cy, cells, id, ...rest) => { if (id === met.of) { if (met.out) return; const [, , outs] = rest; met.px.fill(0); draw(met.px, ww, hh, cx, cy, cells, id, ...rest); met.at = { cx, cy, r: Math.max(...outs.map((o) => o.wide)) * cells }; } draw(px, ww, hh, cx, cy, cells, id, ...rest); };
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
    const steps = [];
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
      ok(met.at !== null, `${at}: it is drawn`);
      const { cx, cy, r } = met.at;
      let [other, all] = [0, 0];
      for (let y = Math.max(0, Math.floor(cy - r * 0.9)); y < Math.min(h, cy + r * 0.9); y += 1) for (let x = Math.max(0, Math.floor(cx - r * 0.9)); x < Math.min(w, cx + r * 0.9); x += 1) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r * 0.9) { all += 1; if (with_[y * w + x] !== without[y * w + x]) other += 1; }
      ok(r > 4 && other > 0.5 * all, `${at}: and in the picture (${r.toFixed(1)} cells to its rim, ${other} of ${all} cells other than without it)`);
      steps.push({ at, r, ...measured(met.px, w, h, cx, cy, r) });
    }
    const [first, last] = [steps[0], steps[40]], bright = Math.max(first.light, last.light);
    console.log(`2: ${name}: ${[0, 5, 10, 20, 30, 35, 40].map((k) => `${steps[k].r.toFixed(0)} cells, light ${(steps[k].light / bright).toFixed(2)}`).join('; ')}; least light ${Math.min(...steps.map((q) => q.light / bright)).toFixed(2)}, least on the step before ${Math.min(...steps.slice(1).map((q, k) => overlap(q.plate, steps[k].plate))).toFixed(2)}, on the first ${Math.min(...steps.map((q) => overlap(q.plate, first.plate))).toFixed(2)}; blue from the ember out, near ${first.blues.map((q) => q.toFixed(2)).join(' ')}, far ${last.blues.map((q) => q.toFixed(2)).join(' ')}`);
    steps.forEach((q, k) => {
      ok(q.light >= 0.6 * bright, `${q.at}: its light is ${(q.light / bright).toFixed(2)} of the brighter end's`);
      if (k > 0) ok(overlap(q.plate, steps[k - 1].plate) > 0.8, `${q.at}: its shape lies on the step before's by ${overlap(q.plate, steps[k - 1].plate).toFixed(2)}`);
      ok(overlap(q.plate, first.plate) > 0.7, `${q.at}: its shape lies on the first's by ${overlap(q.plate, first.plate).toFixed(2)}`);
      ok(q.blues.every((b, n) => Math.abs(b - first.blues[n]) < 0.1), `${q.at}: the same inks from the ember out (blue ${q.blues.map((b) => b.toFixed(2)).join(' ')}; near ${first.blues.map((b) => b.toFixed(2)).join(' ')})`);
      if (name === 'ring') ok(q.blues.slice(1).every((b, n) => b < q.blues[n] + 0.03) && q.blues[0] > 0.6 && q.blues[4] < 0.45, `${q.at}: blue by the ember, warm at the rim (${q.blues.map((b) => b.toFixed(2)).join(' ')})`);
    });
  }
}
if (on('3')) {
  const f = (() => { const yaw = 0.6, p = -0.45, d = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; return { fx: d[0], fy: d[1], fz: d[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2] }; })();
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
      // (Measured: 0.092 and 0.130 at six cells; taken from between the places of the plate, not averaged, 0.144 and 0.243.)
      if (r === 6) ok(off < (kind === 'ring' ? 0.12 : 0.19), `3: a ${kind} of ${r} cells is the large one seen smaller, cell by cell (${off.toFixed(3)} off)`);
      ok(most / least < (r < 9 ? 1.3 : 1.12), `3: a ${kind} of ${r} cells: as bright wherever it falls between the cells (${lights.map((q) => q.toFixed(0)).join(' ')})`);
      ok(mean > 0.75 * large.light && mean < 1.3 * large.light, `3: a ${kind} of ${r} cells: a cell of it as bright as when it is large (${(mean / large.light).toFixed(2)})`);
      if (kind === 'ring') ok(falls.every((q) => (q.blues[0] + q.blues[1]) / 2 > (q.blues[3] + q.blues[4]) / 2 + 0.1), `3: a ${kind} of ${r} cells: bluer in its middle than at its rim`);
    }
    console.log(`3: ${kind}, by its size: ${said.join('; ')}`);
  }
}
console.log(`ok: ${claims} claims`);
