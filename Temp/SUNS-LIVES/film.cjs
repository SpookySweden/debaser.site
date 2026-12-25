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
const [PW, PH, FPS, CYCLE] = [Number(process.env.PW || 480), Number(process.env.PH || 270), 30, 10];
const K = load(undefined, today ? 'today' : 'new');
const NOW = K.at('starfieldplus/sun-now');
// NEBULAE as the site has them, but its helper in this same thread, answering between two pictures (so a film never has a rough one for want of time).
const pump = (() => {
  const H = K.at('starfieldplus/nebula/helper'), line = []; let it = null, hand = null; const out = [];
  if (process.env.NEB !== '0') H.nebulaThread.start = () => { hand = H.makeHelper((m) => out.push(m), () => Number(process.hrtime.bigint()) / 1e6); return (it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m) => line.push(structuredClone(m)), terminate: () => { line.length = 0; it = null; } }); };
  return () => { while (line.length > 0) hand.take(line.shift()); while (hand !== null && hand.more()) hand.goOn(); while (out.length > 0 && it !== null) it.onmessage?.({ data: out.shift() }); };
})();
NOW.SUNS_LIVE.on = !today;
if (process.env.HAND === 'mine') K.at('starfieldplus/draw-ends').GLIDE.on = false;
// (JITTER=0: every line of sight begins as deep as the one beside it, NEBULA LOOK's find.)
if (process.env.JITTER) Object.assign(K.at('starfieldplus/nebula/kept').ALIKE, { jitter: Number(process.env.JITTER) });
const { END } = K.at('cyclical/sun-fate');
const { S, C, D, palette, ground } = K;
const St = K.at('starfieldplus/sim'), W = K.at('starfieldplus/whereabouts');

const along = (points, t) => { let i = 1; while (i < points.length - 1 && points[i][0] < t) i += 1; const [[a, va], [b, vb]] = [points[i - 1], points[i]]; const u = Math.max(0, Math.min(1, (t - a) / Math.max(1e-9, b - a))); return va + (vb - va) * u; };

/** How long each sun's shot is in the film, and what is left off its beginning (of eighteen seconds). */
const SHOTS = { ring: { secs: 17, cut: 0.6 }, bare: { secs: 13, cut: 1.2 }, dark: { secs: 7, cut: 4.6 }, blast: { secs: 14, cut: 1 } };
/** Looks at a galaxy: minutes of its hour, how far out the camera stands (0 by a sun, 1 the web's edge). */
const VIEWS = { far: { view: 'whole', from: 18.9, to: 25, secs: 8, near: [[0, 0.61], [8, 0.61]], pitch: -0.95 }, among: { view: 'within', from: 19.5, to: 22.5, secs: 5, near: [[0, 0.36], [5, 0.36]], pitch: -0.5 }, home: { view: 'whole', of: 'ring', from: 0.4, to: 7.4, secs: 14, near: [[0, 0.58], [14, 0.58]], pitch: -0.95 }, heart: { view: 'within', of: 'ring', from: 1.6, to: 4.4, secs: 8, near: [[0, 0.36], [8, 0.3]], pitch: -0.5 }, old: { view: 'whole', from: 40, to: 42.5, secs: 3, near: [[0, 0.61], [3, 0.61]], pitch: -0.95 } };
/** (A cloud comes up over two seconds of the page's own: in stills of clouds those go by with the pictures, a sixtieth each, and enough of them are drawn.) */
const SLOW = /^hand|^blasttime|^farblast|^play|^roll/.test(want);
if (SLOW) { let ticks = 0; const from = performance.now(); performance.now = () => from + (ticks += 1) * 0.004; globalThis.__tick = () => { ticks += (mode === 'stills' ? 16.7 : 1000 / FPS) / 0.004; }; globalThis.__debaserDriveSeen = {}; }
/** Where the sun is: found once and kept (a galaxy's dot, a sun's number), so that every part of a shot is of the same one. */
function cast() {
  if (VIEWS[want]?.of !== undefined) { // (The galaxy of one of the suns filmed, its minutes counted from its first light.)
    const { dot } = JSON.parse(fs.readFileSync(path.join(__dirname, 'cast', `cast-${VIEWS[want].of}.json`), 'utf8')), lit = K.R.makeCycle(0, N, { detail: 'high' }).ignite[dot] * 60;
    return { ...VIEWS[want], from: lit + VIEWS[want].from, to: lit + VIEWS[want].to, dot, name: want, sun: -1, born: 0, dies: 0 };
  }
  if (VIEWS[want] !== undefined) { const { galaxy } = require('../SPARKLE/sky.cjs'); return { ...VIEWS[want], dot: galaxy(K, Number(process.env.NTH || 0)).dot, name: want, sun: -1, born: 0, dies: 0 }; }
  const file = path.join(__dirname, 'cast', `cast-${want === 'world' || ['life', 'birth', 'quiet', 'hand', 'handfar', 'handtime', 'playring', 'rollring'].includes(want) ? 'ring' : want === 'farblast' || want === 'rollblast' || want === 'blasttime' || want === 'playblast' || want === 'handblast' ? 'blast' : want}.json`);
  // (Which sun, from the file; its hour from its own book as it is now: when a galaxy lights is others' to change, 2026-12-24.)
  if (fs.existsSync(file)) { const c = JSON.parse(fs.readFileSync(file, 'utf8')); if (today) return c; const book = NOW.livedBy(enter({ dot: c.dot }, 30).galaxy)?.book; if (!book) throw new Error(`no book for ${want}`); const k = c.sun, late = /cast-late/.test(file); if (book.end[k] !== c.end) throw new Error(`${file}: that sun ends otherwise now (${c.end}, ${book.end[k]}): delete the file, and one is looked for`); return { ...c, born: book.born[k], dies: late ? book.late[k] : book.dies[k], first: book.dies[k], mass: book.mass[k] / 1000, metal: book.metal[k], years: book.years[k], marks: book.marks[k] }; }
  const cycle = K.R.makeCycle(0, N, { detail: 'high' }), places = K.P.placesOf(cycle);
  const fit = []; for (let i = 0; i < cycle.matter.n; i += 1) if (places.kind[i] === 1 && places.home[i] === 0 && cycle.ignite[i] < 0.36 && cycle.swallow[i] > 0.6) fit.push(i);
  const met = new Set(); let best = null; const until = Date.now() + 45_000;
  for (let n = 0; n < fit.length && Date.now() < until && !(best && best.score > (want === 'ours' ? 5.4 : 3.5)); n += 1) {
    const i = fit[(n * 7919) % fit.length];
    const inside = enter({ dot: i }, 30);
    if (met.has(inside.state.seed)) continue;
    met.add(inside.state.seed);
    const g = inside.galaxy, book = NOW.livedBy(g)?.book; if (!book) continue;
    g.systems.forEach((s, k) => {
      const e = want === 'late' ? book.late[k] < book.until - 40 : want === 'ours' ? book.end[k] === END.ring && Math.abs(book.mass[k] / 1000 - 1.05) < 0.25 && Math.abs(s.heat - 0.42) < 0.07 : book.end[k] === END[want];
      if (!e || book.born[k] < 0 || book.dies[k] > book.until - 50) return;
      const hole = Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
      const score = Math.min(4, s.planets.length) + (hole > 30 ? 1 : -4) + (Math.hypot(s.x, s.y, s.z) > 0.25 * g.portrait.radius ? 1 : 0) - (s.companions && want !== 'bared' && want !== 'late' ? 2 : 0) - (want === 'ring' ? Math.abs(book.mass[k] / 1000 - 1.2) : 0);
      if (best === null || score > best.score) best = { dot: i, sun: k, score, name: s.name, heat: s.heat, born: book.born[k], dies: want === 'late' ? book.late[k] : book.dies[k], first: book.dies[k], mass: book.mass[k] / 1000, metal: book.metal[k], years: book.years[k], end: book.end[k], marks: book.marks[k] };
    });
  }
  if (best === null) throw new Error(`no sun that ends as ${want}`);
  fs.writeFileSync(file, JSON.stringify(best));
  return best;
}
let now = 0;
/** What each picture took to draw, the helper's own work not counted. */
const TOOK = [];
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
  if (c.view !== undefined) return { secs: c.secs, steps: [[0, c.from * 20], [c.secs, c.to * 20]], near: c.near };
  const life = c.dies - c.born, great = c.mass >= 8, swells = want === 'late' ? 16 : NOW.swellsFor(life, great), d = c.dies;
  const steps = [[0, d - swells - 2], [2, d - swells], [11, d - 0.3], [12.5, d + 1.4], [15, d + 11], [18, d + 30]];
  const wide = want === 'dark' ? 1.45 : 0.9;
  // A whole life from close by: the quiet sun fills a third of the picture, and the camera draws back as it grows.
  if (want === 'life') return { secs: 41, steps: [[0, c.born - 11], [4, c.born + 0.2], [7.5, c.born + 10], [10, c.born + 0.7 * (d - swells - c.born)], [12, d - swells], [27.5, d - 0.3], [29.5, d + 2], [33.5, d + 11], [41, d + 36]], near: [[0, 0.02], [4, 0.0125], [7.5, 0.0075], [9.5, 0.0052], [11.6, 0.0062], [13.6, 0.03], [16.3, 0.2], [20.5, 0.2], [24, 0.5], [27.5, 0.62], [29.5, 0.8], [41, 1.3]] };
  // Where NEBULAE's cloud takes over from a dead sun's shell: a sun like ours, and a great one.
  if (want === 'hand') return { secs: 18, steps: [[0, d + 22], [18, d + 58]], near: [[0, 1.25], [18, 1.25]] };
  if (want === 'handblast') return { secs: 16, steps: [[0, d + 6], [16, d + 38]], near: [[0, 2.8], [16, 2.8]] };
  // The same moment from farther and farther off (HAND=mine, HAND=its, or both as the page has them).
  if (want === 'handfar') return { secs: 8, steps: [[0, d + 44], [8, d + 46]], near: [[0, 1.25], [1, 1.25], [2, 2], [3, 3.2], [4, 5], [5, 8], [6, 16], [7, 160], [8, 1500]] };
  if (want === 'handtime') return { secs: 8, steps: [[0, d - 2], [1, d - 1], [2, d + 2], [3, d + 5], [4, d + 9], [5, d + 14], [6, d + 25], [7, d + 42], [8, d + 57]], near: [[0, 420], [8, 420]] };
  if (want === 'farblast') return { secs: 8, steps: [[0, d + 20], [8, d + 22]], near: [[0, 2.8], [1, 2.8], [2, 4.2], [3, 6.5], [4, 10], [5, 16], [6, 32], [7, 260], [8, 1500]] };
  // Out to where its galaxy is seen, and in again (at half his speed: twenty steps in twenty seconds, so that the roll is seen and not its ageing).
  if (want === 'rollring') return { secs: 20, steps: [[0, d + 22], [20, d + 42]], near: [[0, 1.25], [1.5, 1.25], [6.5, 8], [9.5, 1500], [10.5, 1500], [13.5, 8], [18.5, 1.25], [20, 1.25]] };
  if (want === 'rollblast') return { secs: 20, steps: [[0, d + 6], [20, d + 26]], near: [[0, 2.8], [1.5, 2.8], [6.5, 32], [9.5, 1500], [10.5, 1500], [13.5, 32], [18.5, 2.8], [20, 2.8]] };
  // (At his own speed, a step in half a second: the first ten seconds of each, from outside.)
  if (want === 'playring') return { secs: 10, steps: [[0, d - 1], [10, d + 19]], near: [[0, 420], [10, 420]] };
  if (want === 'playblast') return { secs: 10, steps: [[0, d - 1], [10, d + 19]], near: [[0, 1100], [10, 1100]] };
  if (want === 'blasttime') return { secs: 8, steps: [[0, d - 2], [1, d - 1], [2, d + 1.5], [3, d + 3], [4, d + 6], [5, d + 12], [6, d + 20], [7, d + 30], [8, d + 39]], near: [[0, 1100], [8, 1100]] };
  if (want === 'birth') return { secs: 8, steps: [[0, c.born - 11], [4, c.born + 0.2], [8, c.born + 11]], near: [[0, 0.02], [4, 0.0125], [8, 0.0075]] };
  if (want === 'quiet') return { secs: 12, steps: [[0, c.born + 0.5 * (d - swells - c.born)], [12, d - swells - 2]], near: [[0, 0.0052], [6, 0.0036], [12, 0.0026]] };
  if (want === 'world') return { secs: 7, steps: [[0, d - swells * 0.34], [7, d - swells * 0.02]], near: [[0, 1.5], [7, 0.75]] };
  const near = [[0, 0.62], [6, great ? wide : 0.62], [11.4, great ? wide : 0.62], [13, great ? wide + 0.3 : 0.8], [18, great ? 2.8 : 1.3]]; // (as the zoom of a visit)
  // (`SECS`: the shot as long as this; `CUT`: from this second of its eighteen on.)
  const cut = SHOTS[want]?.cut ?? 0, secs = SHOTS[want]?.secs ?? 18, by = secs / (18 - cut);
  const fit = (list) => { const at = (q) => along(list.map(([a, v]) => [a, v]), q); return [[0, at(cut)], ...list.filter(([a]) => a > cut).map(([a, v]) => [(a - cut) * by, v])]; };
  return { secs, steps: fit(steps), near: fit(near) };
}
function shot(c, t0) {
  const p = planOf(c);
  // (A galaxy seen whole: drawn on a wider sheet, and cut out round its heart.)
  const [w, h] = c.view === 'whole' ? [900, 640] : [PW, PH];
  const v = enter(c, along(p.steps, t0) / 20, w, h);
  const { state, values, env, go, galaxy: g } = v;
  const pixels = new Uint32Array(w * h);
  const cut = () => { if (c.view !== 'whole') return pixels; const o = { sx: 0, sy: 0, depth: 0 }; K.at('starfieldplus/universe').project(St.galaxyCameraOf(g), 0, 0, 0, w, h, o); return crop(pixels, w, h, Math.round(o.sx) - (PW >> 1), Math.round(o.sy) - (PH >> 1), PW, PH); };
  if (c.sun < 0) { const R0 = g.portrait.radius, clear = (q) => Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) / Math.max(1, o.r))); const score = (q) => Math.abs(Math.hypot(q.x, q.y, q.z) / R0 - (c.view === 'within' ? 0.55 : 0.15)) + Math.max(0, 1 - clear(q) / 60); c.sun = g.systems.slice(0, 200).reduce((b, q, k) => (score(q) < score(g.systems[b]) ? k : b), 0); }
  // (From a world: the nearest its sun's skin will not reach.)
  const on = want === 'world' ? g.systems[c.sun].planets.map((q, n) => [q.a, n]).filter(([a, n]) => a > (g.systems[c.sun].radius * 200 * 1.12) / 52 && g.systems[c.sun].planets[n].gone !== true).sort((a, b) => a[0] - b[0])[0]?.[1] ?? 0 : -1;
  St.goTo(g, c.sun, D.galaxyValues(state, values), on);

  const s = g.systems[c.sun];
  const outTo = (far) => { const stars = W.starsOf(g) / W.sunIn(g); return St.ZOOM_SYSTEM * (St.zoomMost(g, g.visit, D.galaxyValues(state, values)) / stars / St.ZOOM_SYSTEM) ** far * stars; };
  const hold = (t) => { if (g.visit !== null && on >= 0) { const at = { x: 0, y: 0, z: 0 }, U = K.at('starfieldplus/universe'); U.placeOnOrbit(s.planets[on], K.at('starfieldplus/state').simTime(g), at); const zoom = along(p.near, t); Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-at.x, -at.z) + 0.62, pitch: Math.atan2(-at.y, Math.hypot(at.x, at.z)) + 0.06 }); return; } if (g.visit !== null && c.view !== undefined) { const zoom = outTo(along(p.near, t)); Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z), pitch: c.pitch }); return; } if (g.visit === null) return; const zoom = Math.exp(along(p.near.map(([a, u]) => [a, Math.log(u)]), t)); Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z) + 0.5 + 0.012 * t, pitch: -0.42 }); };
  for (let k = 0; k < 300; k += 1) { hold(t0); go(4); }
  if (g.visit === null || g.visit.arrive < 1) throw new Error(`the camera is not there yet: ${g.visit?.arrive}`);
  const draw = () => { globalThis.__tick?.(); pixels.fill(0); const t0 = process.hrtime.bigint(); D.omegaEngine.render(state, values, pixels, palette, env); TOOK.push(Number(process.hrtime.bigint() - t0) / 1e6); };
  Object.assign(g, { clock: 1000 + t0, t: 1000 + t0 });
  for (let k = 0; k < 24; k += 1) { hold(t0); go(1); draw(); pump(); }
  Object.assign(g, { clock: 1000 + t0, t: 1000 + t0 });
  const settle = mode === 'stills';
  return { p, g, frame(t, steps = 2, from = t) { for (let j = 1; j <= steps; j += 1) { const u = from + ((t - from) * j) / steps; now = moment(along(p.steps, u)); hold(u); go(1); } const t1 = process.hrtime.bigint(); draw(); pump(); if (settle) { for (let k = 0; k < (SLOW ? 170 : 44); k += 1) { draw(); pump(); } } return { cells: cut(), ms: Number(process.hrtime.bigint() - t1) / 1e6 }; } };
}
/** What it is doing, in a word or two. */
function sayOf(g, k) {
  const s = NOW.sunHere(g, k), e = NOW.OUTBURST;
  if (s === null) return '';
  if (s.state === 'unborn') return s.gathers > 0 ? 'A CLUMP OF GAS, FALLING IN' : 'GAS, NOT A SUN YET';
  if (s.state === 'shining') return s.clears > 0.06 ? 'IT LIGHTS, AND CLEARS ITS DUST' : 'SHINING, THE LONGEST PART';
  if (s.state === 'gone') return s.end === END.dark ? 'GONE DARK' : s.flash > 0 ? 'IT BLOWS UP' : 'ITS TORN SHELL';
  if (s.state === 'ember') return s.puff[s.puffs - 1]?.lit > 0.3 ? 'ITS SHELLS, LIT BY ITS HEART' : 'LAID BARE';
  if (s.end === END.ring) return s.last < 0.3 ? 'SWELLING' : s.last < 0.52 ? 'DRAWING BACK' : s.last < 0.74 ? 'SWELLING AGAIN' : 'PULSING, SHEDDING';
  if (s.end === END.bare && s.last > e) return 'ITS OWN LIGHT BLOWS IT BARE';
  return s.end === END.dark && s.last > 0.9 ? 'SINKING IN' : 'SWELLING';
}
const bytes = (cells) => { const buf = Buffer.alloc(PW * PH * 3); for (let i = 0; i < cells.length; i += 1) { const c = cells[i] || ground; buf[i * 3] = c & 255; buf[i * 3 + 1] = (c >>> 8) & 255; buf[i * 3 + 2] = (c >>> 16) & 255; } return buf; };
(async () => {
  fs.mkdirSync(folder, { recursive: true });
  const c = { ...cast() };
  if (mode === 'cast') { console.log(want, JSON.stringify(c)); return; }
  if (mode === 'stills') {
    const sharp = require('sharp');
    const whole = planOf(c).secs;
    const at = c.view !== undefined ? [0.2, 2, 4, 5.9].map((q) => q * c.secs / 6) : want === 'life' ? [1.2, 3.2, 4.6, 6.2, 9.6, 12.4, 13.4, 14.4, 16.3, 19, 27, 28.7, 32, 35.5, 40.8] : want === 'birth' ? [0.6, 2, 3.4, 3.9, 4.15, 4.6, 5.6, 7] : want === 'quiet' ? [1, 4, 7, 11] : ['handfar', 'farblast', 'handtime', 'blasttime'].includes(want) ? [1, 2, 3, 4, 5, 6, 7, 8] : want === 'hand' || want === 'handblast' ? [1, 3.5, 5, 6.5, 8, 10, 12.5, 15.5] : [1, 4, 6.5, 8.2, 10.6, 11.6, 12.6, 13.6, 15, 17.8].map((q) => (q * whole) / 18);
    const cols = c.view !== undefined || want === 'quiet' ? 2 : ['birth', 'hand', 'handblast', 'handfar', 'farblast', 'handtime', 'blasttime'].includes(want) ? 4 : 5;
    const v = shot(c, at[0]); const tiles = []; let last = at[0]; const ms = [];
    for (let k = 0; k < at.length; k += 1) { const f = v.frame(at[k], 40, last); last = at[k]; ms.push(f.ms.toFixed(0)); if (want.startsWith('hand') || want === 'blasttime' || want === 'farblast') { const g = v.g, u = g.systems[c.sun], cam = K.at('starfieldplus/whereabouts').galaxyCameraOf(g), D1 = K.at('starfieldplus/draw-ends'), off = Math.hypot(u.x - cam.x, u.y - cam.y, u.z - cam.z); console.log(`HANDFAR ${at[k]}: ${off.toFixed(1)} units off, gear ${(g.gear?.[c.sun] ?? NaN).toFixed(2)}, ${JSON.stringify(D1.endsDrawn)} ${JSON.stringify(globalThis.__debaserDriveSeen?.nebulae ?? null)} system ${c.sun}`); } tiles.push({ input: await sharp(bytes(f.cells), { raw: { width: PW, height: PH, channels: 3 } }).resize(PW * 2, PH * 2, { kernel: 'nearest' }).png().toBuffer(), left: (k % cols) * (PW * 2 + 4), top: Math.floor(k / cols) * (PH * 2 + 4) }); }
    await sharp({ create: { width: cols * (PW * 2 + 4), height: Math.ceil(at.length / cols) * (PH * 2 + 4), channels: 3, background: '#888' } }).composite(tiles).png().toFile(path.join(folder, `stills-${want}${today ? '-today' : ''}.png`));
    console.log(want, c.name, `born with ${c.mass}, gas ${c.metal}, ${c.years / 1e3} million years, end ${c.end}, marks ${c.marks}; step ${c.born} to ${c.dies}; ms a picture ${ms.join(' ')}`);
    return;
  }
  const { secs, steps } = planOf(c); const [part, parts] = [Number(a4), Number(a5)]; const all = Math.round(secs * FPS), from = Math.floor((all * part) / parts), to = Math.floor((all * (part + 1)) / parts);
  // (Each part begins a second and a half early, unseen, so the parts of a shot lie on each other; its clock is the shot's.)
  const early = from - 140, v = shot(c, Math.max(0, early) / FPS), gz = require('node:zlib').createGzip({ level: 3 }), file = fs.createWriteStream(path.join(folder, `${want}${today ? '-today' : ''}-${part}.gz`));
  gz.pipe(file); const words = [];
  for (let k = early; k < to; k += 1) { const f = v.frame(Math.max(0, k) / FPS, 2, Math.max(0, (k - 1) / FPS)); if (k < from) continue; words.push([k / FPS, along(steps, k / FPS), c.sun >= 0 && c.view === undefined && !today ? sayOf(v.g, c.sun) : '']); if (!gz.write(bytes(f.cells))) await new Promise((q) => gz.once('drain', q)); }
  const drew = TOOK.slice(-(to - from)).sort((a, b) => a - b); console.log(`DREW ${want} ${process.env.HAND ?? 'as it is'}: ${drew.length} pictures, the middle ${drew[drew.length >> 1].toFixed(2)} ms, one in twenty over ${drew[Math.floor(drew.length * 0.95)].toFixed(2)} ms`);
  gz.end(); await new Promise((q) => file.on('close', q));
  fs.writeFileSync(path.join(folder, `${want}${today ? '-today' : ''}-${part}.json`), JSON.stringify({ name: c.name, mass: c.mass, words }));
})().catch((e) => { console.error(e); process.exitCode = 1; });
void a6;
