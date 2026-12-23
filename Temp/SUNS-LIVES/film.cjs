/**
 * SUNS' LIVES by the real engine, in the real galaxy: one sun from its prime to what is left of it, the camera drawing back as its shell runs out.
 * node Temp/SUNS-LIVES/film.cjs <out folder> <end> stills [today]     six to ten moments, one PNG
 * node Temp/SUNS-LIVES/film.cjs <out folder> <end> film <part> <parts> [today]   raw pictures of that part of the shot
 * ends: ring blast bare bared fades dark late (which sun it is, is looked for: the galaxies of cycle 420's web, till one has it well placed).
 */
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('../SPARKLE/kit.cjs');
const { crop, N } = require('../SPARKLE/sky.cjs');
const [folder, want, mode, a4, a5, a6] = process.argv.slice(2);
const today = process.argv.includes('today');
const [PW, PH, FPS, CYCLE] = [Number(process.env.PW || 320), Number(process.env.PH || 240), 30, 10];
const K = load(undefined, today ? 'today' : 'new');
K.at('cyclical/sparkle').SPARKLE.on = false;
const NOW = K.at('starfieldplus/sun-now');
NOW.SUNS_LIVE.on = !today;
const { END } = K.at('cyclical/sun-fate');
const { S, C, D, palette, ground } = K;
const St = K.at('starfieldplus/sim'), W = K.at('starfieldplus/whereabouts');

const along = (points, t) => { let i = 1; while (i < points.length - 1 && points[i][0] < t) i += 1; const [[a, va], [b, vb]] = [points[i - 1], points[i]]; const u = Math.max(0, Math.min(1, (t - a) / Math.max(1e-9, b - a))); return va + (vb - va) * u; };

/** Where the sun is: found once and kept (a galaxy's dot, a sun's number), so that every part of a shot is of the same one. */
function cast() {
  const file = path.join(folder, `cast-${want}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const cycle = K.R.makeCycle(0, N, { detail: 'high' }), places = K.P.placesOf(cycle);
  const fit = []; for (let i = 0; i < cycle.matter.n; i += 1) if (places.kind[i] === 1 && places.home[i] === 0 && cycle.ignite[i] < 0.36 && cycle.swallow[i] > 0.6) fit.push(i);
  const met = new Set(); let best = null; const until = Date.now() + 45_000;
  for (let n = 0; n < fit.length && Date.now() < until && !(best && best.score > 3.5); n += 1) {
    const i = fit[(n * 7919) % fit.length];
    const inside = enter({ dot: i }, 30);
    if (met.has(inside.state.seed)) continue;
    met.add(inside.state.seed);
    const g = inside.galaxy, book = NOW.livedBy(g)?.book; if (!book) continue;
    g.systems.forEach((s, k) => {
      const e = want === 'late' ? book.late[k] < book.until - 40 : book.end[k] === END[want];
      if (!e || book.born[k] < 0 || book.dies[k] > book.until - 50) return;
      const hole = Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
      const score = Math.min(4, s.planets.length) + (hole > 30 ? 1 : -4) + (Math.hypot(s.x, s.y, s.z) > 0.25 * g.portrait.radius ? 1 : 0) - (s.companions && want !== 'bared' && want !== 'late' ? 2 : 0) - (want === 'ring' ? Math.abs(book.mass[k] / 1000 - 1.2) : 0);
      if (best === null || score > best.score) best = { dot: i, sun: k, score, name: s.name, born: book.born[k], dies: want === 'late' ? book.late[k] : book.dies[k], first: book.dies[k], mass: book.mass[k] / 1000, metal: book.metal[k], years: book.years[k], end: book.end[k], marks: book.marks[k] };
    });
  }
  if (best === null) throw new Error(`no sun that ends as ${want}`);
  fs.writeFileSync(file, JSON.stringify(best));
  return best;
}
let now = 0;
const moment = (step) => C.CYCLE_EPOCH + (N + step / 1200) * CYCLE * 60_000;
S.CYCLICAL_CLOCK.now = () => now;
function enter({ dot }, step, w = 60, h = 60) {
  const { OMEGA_DEFAULT } = K.at('cyclical/looks');
  const values = { ...OMEGA_DEFAULT, minutes: CYCLE, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0 };
  now = moment(step * 20);
  let seed = 7;
  const env = { w, h, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
  const state = D.omegaEngine.init(env, values);
  const go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
  go(1); D.dive(state, dot, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
  for (let k = 0; k < 400 && !today && NOW.livedBy(state.galaxy) === null; k += 1) go(1);
  return { state, values, env, go, galaxy: state.galaxy };
}
/** The shot: [second, the book's step], and [second, how many of the galaxy's units from the sun]. */
function planOf(c) {
  const life = c.dies - c.born, great = c.mass >= 8, swells = want === 'late' ? 16 : NOW.swellsFor(life, great), d = c.dies;
  const steps = [[0, d - swells - 2], [2, d - swells], [11, d - 0.3], [12.5, d + 1.4], [15, d + 9], [18, d + 24]];
  const near = [[0, 0.62], [6, great ? 0.9 : 0.62], [11.4, great ? 0.9 : 0.62], [13, great ? 1.2 : 0.8], [18, great ? 2.6 : 1.35]]; // (as the zoom of a visit)
  return { secs: 18, steps, near };
}
function shot(c, t0) {
  const p = planOf(c);
  const v = enter(c, along(p.steps, t0) / 20, PW, PH);
  const { state, values, env, go, galaxy: g } = v;
  const pixels = new Uint32Array(PW * PH);
  St.goTo(g, c.sun, D.galaxyValues(state, values));

  const s = g.systems[c.sun];
  const hold = (t) => { if (g.visit === null) return; const zoom = Math.exp(along(p.near.map(([a, u]) => [a, Math.log(u)]), t)); Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z) + 0.5 + 0.012 * t, pitch: -0.42 }); };
  for (let k = 0; k < 300; k += 1) { hold(t0); go(4); }
  if (g.visit === null || g.visit.arrive < 1) throw new Error(`the camera is not there yet: ${g.visit?.arrive}`);
  const draw = () => { pixels.fill(0); D.omegaEngine.render(state, values, pixels, palette, env); };
  for (let k = 0; k < 12; k += 1) { hold(t0); go(1); draw(); }
  return { p, g, frame(t, steps = 2, from = t) { for (let j = 1; j <= steps; j += 1) { const u = from + ((t - from) * j) / steps; now = moment(along(p.steps, u)); hold(u); go(1); } const t1 = process.hrtime.bigint(); draw(); return { cells: pixels, ms: Number(process.hrtime.bigint() - t1) / 1e6 }; } };
}
const bytes = (cells) => { const buf = Buffer.alloc(PW * PH * 3); for (let i = 0; i < cells.length; i += 1) { const c = cells[i] || ground; buf[i * 3] = c & 255; buf[i * 3 + 1] = (c >>> 8) & 255; buf[i * 3 + 2] = (c >>> 16) & 255; } return buf; };
(async () => {
  fs.mkdirSync(folder, { recursive: true });
  const c = cast();
  if (mode === 'cast') { console.log(want, JSON.stringify(c)); return; }
  if (mode === 'stills') {
    const sharp = require('sharp');
    const at = [1, 4, 6.5, 8.2, 10.6, 11.6, 12.6, 13.6, 15, 17.8];
    const v = shot(c, at[0]); const tiles = []; let last = at[0]; const ms = [];
    for (let k = 0; k < at.length; k += 1) { const f = v.frame(at[k], 40, last); last = at[k]; ms.push(f.ms.toFixed(0)); tiles.push({ input: await sharp(bytes(f.cells), { raw: { width: PW, height: PH, channels: 3 } }).resize(PW * 2, PH * 2, { kernel: 'nearest' }).png().toBuffer(), left: (k % 5) * (PW * 2 + 4), top: Math.floor(k / 5) * (PH * 2 + 4) }); }
    await sharp({ create: { width: 5 * (PW * 2 + 4), height: 2 * (PH * 2 + 4), channels: 3, background: '#888' } }).composite(tiles).png().toFile(path.join(folder, `stills-${want}${today ? '-today' : ''}.png`));
    console.log(want, c.name, `born with ${c.mass}, gas ${c.metal}, ${c.years / 1e3} million years, end ${c.end}, marks ${c.marks}; step ${c.born} to ${c.dies}; ms a picture ${ms.join(' ')}`);
    return;
  }
  const { secs } = planOf(c); const [part, parts] = [Number(a4), Number(a5)]; const all = Math.round(secs * FPS), from = Math.floor((all * part) / parts), to = Math.floor((all * (part + 1)) / parts);
  const v = shot(c, from / FPS); const out = fs.openSync(path.join(folder, `${want}${today ? '-today' : ''}-${part}.raw`), 'w');
  for (let k = from; k < to; k += 1) fs.writeSync(out, bytes(v.frame(k / FPS, 2, Math.max(0, (k - 1) / FPS)).cells));
  fs.closeSync(out);
})().catch((e) => { console.error(e); process.exitCode = 1; });
void a6;
