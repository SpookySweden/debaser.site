/*
 * STORM FAST's flights: the two of `docs/lanes/storm-inside/` (water 40 s, gas 20 s), at the laptop's grid (480 x 270), by the sky's own code, no browser.
 *   node Temp/storm-fast/flight.cjs <water|gas> [--copy tree] [--off]            how long a picture takes, second by second (median; the storm's own part of it)
 *   ... --still <folder>    the picture at eight moments, as raw cells, with a clock that ticks the same every time (so two trees can be laid side by side: stills.cjs), and one every half second in one long file
 *   ... --again 4,15,22    at those seconds the storm alone, the same picture looked through 150 times over: its own middle time
 *   ... --json <file>       the numbers
 * Compile first: `node -e "require('./Temp/storm-inside/bench.cjs').compile('tree')"`.
 */
const fs = require('node:fs');
const path = require('node:path');
const { ENV } = require('../weather/place.cjs');
const argv = process.argv.slice(2);
const flag = (n, or = null) => { const i = argv.indexOf(`--${n}`); return i < 0 ? or : argv[i + 1]; };
const which = argv[0];
const still = flag('still');
Object.assign(ENV, { w: Number(flag('w', 480)), h: Number(flag('h', 270)) });
// (As the page draws it: a picture a step, sixty a second. A still's run draws every other one, as the films do, unless `--sixty`.)
const PER = still && !argv.includes('--sixty') ? 30 : 60;
const real = () => Number(process.hrtime.bigint()) / 1e6;
if (still) { let t = 1000; performance.now = () => (t += 0.001); let seed = 7; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const B = require('../storm-inside/bench.cjs');
const FILMS = {
  water: { place: [23, 1, 4], wait: 880, name: 'NEREL', seconds: 40, before: [[360, 'ride']], at: [[24, 'storm:'], [24.1, 'up*3'], [25.5, 'up*3'], [27, 'up*3'], [29, 'up*3'], [31, 'up*3'], [33, 'up*3'], [35, 'up*3'], [37, 'up*3']] },
  gas: { place: [3, 0, 1], wait: 600, name: '-', seconds: 20, before: [[290, 'ride']], at: [] },
};
/** The eight moments looked at (seconds in), and between them a flash's own pictures come by themselves. */
const MOMENTS = { water: [0, 3, 6, 10, 15, 20, 26, 33], gas: [0, 2, 4, 6.5, 9, 12, 15, 19] };
const F = FILMS[which];
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out', flag('copy', 'tree'), 'backdrops');
const need = (f) => require(path.join(OUT, `${f}.js`));
const I = need('starfieldplus/inside');
I.INSIDE.on = !argv.includes('--off');
if (flag('shared')) I.SHARED.most = Number(flag('shared'));
if (flag('thin')) I.THIN.on = flag('thin') === 'on';
if (flag('soft') && I.SOFT) Object.assign(I.SOFT, JSON.parse(flag('soft')));
// (The keeper of time in the code stands: neither run sheds any of its work.)
need('starfieldplus/grand').CARE.now = () => 0;
const spent = {};
const wrap = (file, name) => { const m = need(file); const was = m[name]; spent[name] = 0; m[name] = (...a) => { const t = real(); try { return was(...a); } finally { spent[name] += real() - t; } }; };
const PARTS = { 'starfieldplus/inside': ['drawInside', 'groundSeen'], 'starfieldplus/draw-behind': ['drawBehind'], 'starfieldplus/draw-gas': ['drawGas'], 'starfieldplus/draw-systems': ['drawSystems'], 'starfieldplus/draw-sparkle': ['drawSparkle'], 'starfieldplus/draw-bodies': ['drawBodies'], 'starfieldplus/draw-last': ['drawLast'], 'starfieldplus/terrain/globe': ['terrainDraw'], 'starfieldplus/closeup': ['bandedDisc', 'cloudDisc'], 'starfieldplus/ground': ['nightTexture'], 'starfieldplus/giants': ['cloudTops'] };
if (!still) for (const [f, names] of Object.entries(PARTS)) for (const n of names) wrap(f, n);
if (still) { fs.mkdirSync(still, { recursive: true }); fs.rmSync(path.join(still, `${which}.strip`), { force: true }); }
const k = B.open(OUT, F.place);
k.run(F.wait);
const storms = () => k.s.galaxy.storms;
let { name } = F;
const press = (key) => {
  const [what, times] = key.split('*');
  if (what === 'ride') { if (name === '-') name = storms().list.filter((o) => !o.over && o.light >= 1).sort((a, b) => b.top - a.top)[0].name; k.act(`storm:${name}`); }
  else for (let n = 0; n < Number(times ?? 1); n += 1) k.act(what);
};
for (const [steps, key] of F.before) { press(key); for (let n = 0; n < steps; n += 1) { k.run(1); if (n % 6 === 0 || !still) k.draw(); } }
/** `--breath`: how much contrast there is in each picture, seen from a step back; and how much of that comes and goes from one to the next (a pulse), second by second. */
const breath = [];
let sunNow = 0;
if (argv.includes('--sun')) { const was = I.drawInside; I.drawInside = (...a) => { const v = a[5]; const e = v.camera ? [v.camera.px, v.camera.py, v.camera.pz] : v.rays ? Array.from(v.rays.eye) : [0, 0, 1]; const l = Math.hypot(...e); const f = v.frame; sunNow = [0, 1, 2].reduce((n, i) => n + (f[i * 3] * v.lx + f[i * 3 + 1] * v.ly + f[i * 3 + 2] * v.lz) * e[i] / l, 0); return was(...a); }; }
const todo = [...F.at];
const again = flag('again')?.split(',').map((v) => Math.round(Number(v) * (still && !argv.includes('--sixty') ? 30 : 60))) ?? [];
let asked = null;
if (again.length > 0) { const was = I.drawInside; I.drawInside = (...a) => { asked = [a, a[2].slice()]; return was(...a); }; }
const mid = (l, q = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))];
const rows = [];
let row = [];
const want = MOMENTS[which].map((s) => Math.round(s * PER));
for (let n = 0; n < F.seconds * PER; n += 1) {
  while (todo.length > 0 && n / PER >= todo[0][0]) press(todo.shift()[1]);
  k.run(60 / PER);
  for (const key of Object.keys(spent)) spent[key] = 0;
  const t = real();
  k.draw();
  row.push({ ms: real() - t, ...spent });
  if (argv.includes('--mark')) console.log(`== ${(n / PER).toFixed(2)} ${row.at(-1).ms.toFixed(0)}`);
  if (argv.includes('--spikes') && row.at(-1).ms > 33) console.log(`spike at ${(n / PER).toFixed(2)} s:`, Object.entries(row.at(-1)).filter(([, v]) => v > 1).map(([a, v]) => `${a} ${v.toFixed(0)}`).join(', '));
  if (again.includes(n)) {
    const [args, under] = asked;
    const inner = [];
    if (I.WORK) for (const key of Object.keys(I.WORK)) I.WORK[key] = 0;
    for (let r = 0; r < Number(flag('times', 150)); r += 1) { args[2].set(under); const from = real(); I.drawInside(...args); inner.push(real() - from); }
    console.log(`${which} at ${n / PER} s: ${mid(inner).toFixed(2)} ms (the quickest ${Math.min(...inner).toFixed(2)})`, I.WORK ? Object.entries(I.WORK).map(([a, v]) => `${a} ${Math.round(v / inner.length)}`).join(', ') : '');
    if (n === again.at(-1)) process.exit();
  }
  if (argv.includes('--breath')) { const [p, W] = [k.pixels, ENV.w]; const G = (c) => (c >>> 8) & 255; let sum = 0; for (let y = 8; y < ENV.h - 8; y += 8) for (let x = 0; x < W - 24; x += 8) { let d = 0; for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) { const o = (y + j) * W + x + i; d += G(p[o + 16]) - G(p[o]); } sum += Math.abs(d) / 64; } breath.push(sum); }
  if (argv.includes('--sun') && n % (PER / 2) === 0) console.log(n / PER, 'sun', sunNow.toFixed(3), 'shut', k.s.galaxy.storms.inside.far?.shut);
  if (still) {
    if (want.includes(n)) fs.writeFileSync(path.join(still, `${which}-${(n / PER).toFixed(1).padStart(4, '0')}.cells`), Buffer.from(k.pixels.buffer.slice(0)));
    if (n % (PER / 2) === 0) fs.appendFileSync(path.join(still, `${which}.strip`), Buffer.from(k.pixels.buffer.slice(0)));
  } else if (row.length === PER) {
    const one = { second: (n / PER) | 0, round: I.FELT.round, ms: mid(row.map((r) => r.ms)) };
    for (const key of Object.keys(spent)) one[key] = mid(row.map((r) => r[key]));
    one.worst = mid(row.map((r) => (r.drawInside ?? 0) + (r.groundSeen ?? 0)), 0.95);
    rows.push({ ...one, all: row });
    row = [];
  }
}
if (!still) {
  const all = rows.flatMap((r) => r.all.map((a) => a.ms));
  if (argv.includes('--table')) for (const { all: _, ...r } of rows) console.log(Object.entries(r).map(([a, v]) => `${a} ${a === 'second' ? v : v.toFixed(2)}`).join('  '));
  console.log(`${which} ${I.INSIDE.on ? 'on ' : 'off'}: the middle second ${mid(rows.map((r) => r.ms)).toFixed(1)} ms, 1 in 20 over ${mid(all, 0.95).toFixed(1)}, the worst second ${Math.max(...rows.map((r) => r.ms)).toFixed(1)}`);
  if (flag('json')) fs.writeFileSync(flag('json'), JSON.stringify(rows.map(({ all: every, ...r }) => ({ ...r, each: every.map((a) => Math.round(a.ms * 10) / 10) }))));
}
if (breath.length > 0) { const by = []; for (let s = 0; s + PER <= breath.length; s += PER) { let [j, c] = [0, 0]; for (let n = s + 1; n < s + PER - 1; n += 1) { j += Math.abs(breath[n] - (breath[n - 1] + breath[n + 1]) / 2); c += breath[n]; } by.push(((j / c) * 100).toFixed(2)); } console.log(`${which} pulse, % of the contrast, by second: ${by.join(' ')}`); }
