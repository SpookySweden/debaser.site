/*
 * PROOF 5, what is round a great hole: the site's own `drawAround` as it is, against the same with its streams, crowd, streaks and smeared sky worked out by `grains.c`, four at a time.
 * One way in (40 of the hole's radii off to 3) and out again, both drawn picture by picture in turns; how many cells differ is counted.
 *   node Temp/FAST/hole.cjs <out folder> [--frames 240] [--size 384x216] [--plant]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { REPO, borrow, lib, engine, png } = require('../THE-VIEW/load.cjs');
const opt = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i === -1 ? or : process.argv[i + 1]; }, SF = 'starfieldplus/', text = (f) => fs.readFileSync(path.join(REPO, 'app/lib/backdrops', SF, f), 'utf8').replace(/\r\n/g, '\n');
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname, 'grains.wasm')))).exports;
const [w, h] = opt('size', '384x216').split('x').map(Number), out = process.argv[2]; fs.mkdirSync(out, { recursive: true });

/* The lists the file deals itself, laid number by number. */
function kernel() {
  x.out(400000); const lay = (cols) => { const n = (cols[0].length + 3) & ~3, p = x.room(n * cols.length * 4), a = new Float32Array(x.memory.buffer, p, n * cols.length); cols.forEach((c, k) => a.set(c, k * n)); return [p, n]; }, kept = new Map(), ways = new WeakMap();
  const of = (key, make) => { let v = kept.get(key); if (!v) { v = lay(make()); kept.set(key, v); } return v; }, f = (a, g) => Float32Array.from(a, g), TAU = Math.PI * 2;
  return {
    set(c, W, H, grand, plane, T, aside, beside, clear, dark, unseen) {
      const F = new Float32Array(x.memory.buffer, x.says(), 64); [grand.ex, grand.ey, grand.ez, grand.far, grand.ring, grand.hx, grand.hy, grand.front ? 1 : 0, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.fx, c.fy, c.fz, c.focal, W, H, plane.PX, plane.PZ, plane.QX, plane.QY, plane.QZ, plane.NX, plane.NY, plane.NZ, aside, beside ? 1 : 0, clear, dark, unseen ? 1 : 0, grand.edge].forEach((v, k) => { F[k] = v; });
      [T.imageA, T.imageC, T.imageS, T.twinC, T.twinS].forEach((a, k) => new Float32Array(x.memory.buffer, x.table(k), a.length).set(a)); x.begin(); x.arcBegin();
    },
    smear(sky, many) { const [p, n] = of('sky', () => [f(sky, (s) => s.x), f(sky, (s) => s.y), f(sky, (s) => s.z), f(sky, (s) => s.light), f(sky, (s) => (s.ink < 5 ? 6 + s.ink : 2))]); x.smear(p, n, many); },
    stream(grain, k, way, many, clock, most) { const [p, n] = of(`g${k}`, () => { const g = grain.filter((_, i) => i % 3 === k); return [f(g, (s) => s.at), f(g, (s) => s.aside), f(g, (s) => s.over), f(g, (s) => s.light), f(g, (s) => s.long)]; }); let at = ways.get(way); if (at === undefined) { at = x.room(way.length * 4); new Float32Array(x.memory.buffer, at, way.length).set(way); ways.set(way, at); } x.stream(at, p, n, many, clock, 3 + k, most); },
    crowd(star, many, clock) { const [p, n] = of('crowd', () => [f(star, (s) => s.off), f(star, (s) => s.at), f(star, (s) => s.pace), f(star, (s) => s.a[0]), f(star, (s) => s.a[1]), f(star, (s) => s.b[0]), f(star, (s) => s.b[1]), f(star, (s) => s.b[2]), f(star, (s) => s.light), f(star, (s) => (s.warm < 0.6 ? 1 : s.warm < 0.85 ? 0 : 2))]); x.crowd(p, n, many, clock); },
    streaks(streak, many, clock) { const [p, n] = of('streaks', () => [f(streak, (s) => s.off), f(streak, (s) => s.at), f(streak, (s) => s.pace), f(streak, (s) => s.long), f(streak, (s) => s.over), f(streak, (s) => s.light), Float32Array.from(streak, (s, j) => (s.warm < 0.75 ? 0 : s.warm < 0.9 ? 1 : 3 + (j % 3)))]); x.streaks(p, n, many, clock); },
    /** What came out: cells behind laid now, those in front handed to the file's own list; and the arcs. */
    give(inks, behind, front, arc) { const n = x.count(), at = new Int32Array(x.memory.buffer, x.outAts(), n), ink = new Int32Array(x.memory.buffer, x.outInks(), n); const m = x.arcCount(), a = new Float32Array(x.memory.buffer, x.arcList(), m * 4); for (let i = 0; i < m; i += 1) { const t = a[4 * i + 3] | 0; arc(a[4 * i], a[4 * i + 1], a[4 * i + 2], inks[t >> 5][t & 31]); } for (let i = 0; i < n; i += 1) { const t = ink[i], c = inks[(t & 0x3fffffff) >> 5][t & 31]; if (t >> 30) front(at[i], c); else behind(at[i], c); } return n; },
    TAU,
  };
}
const between = (s, a, b, to) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`not found: ${a.slice(0, 40)}`); return s.slice(0, i) + to + s.slice(j); };
const TABLES = '\nexport const TABLES = { imageA, imageC, imageS, twinC, twinS };\n';
function faster(s) {
  const none = s.includes('if (0) smeared('); s = s.replace('if (0) smeared(', 'smeared(');
  s = between(s, '  smeared(pixels, w, h, camera, near * part * Math.min(1, detail * 1.2));', '  // The streams.', `  const K = (globalThis as any).GRAINS;\n  K.set(camera, w, h, grand, GRAND_PLANE, TABLES, aside, beside, clear, dark, unseen);\n  { const all = ${none ? 0 : 1} * near * part * Math.min(1, detail * 1.2); if (all > 0 && grand.front && !unseen) { K.smear(skyStar, Math.round(SKY * all)); closest(pixels, w, h, camera, Math.round(SKY * all)); } }\n\n`);
  s = s.replace('for (let j = 0; j < many; j += 1) streamed(pixels, look, w, h, way, table, grain[j * 3 + k], dark, most);', 'void table; K.stream(grain, k, way, many, clock, most);');
  s = between(s, '  for (let j = 0; j < crowd; j += 1) {', '  // Those that swing close by.', `  K.crowd(star, crowd, clock);\n  K.streaks(streak, Math.round(STREAKS * near * share), clock);\n  K.give([hot, gold, pale, ...streamInk, ...skyInk], (i: number, c: number) => brighter(pixels, i, c), (i: number, c: number) => { if (fronts === frontAt.length) { const [a, b] = [new Int32Array(fronts * 2), new Uint32Array(fronts * 2)]; a.set(frontAt); b.set(frontCol); [frontAt, frontCol] = [a, b]; } frontAt[fronts] = i; frontCol[fronts] = c; fronts += 1; }, (a: number, b: number, c: number, d: number) => arc(pixels, w, h, a, b, c, d, black));\n\n`);
  // The last of the smear, right at the edge, stays as it is, in a function of its own.
  const i = s.indexOf('  // Right at the edge the sky is seen again and again'), j = s.indexOf('/** A star drawn out along a ring round the hole'), tail = s.slice(i, j);
  return s.replace('} from \'./grand\';', ', TABLES } from \'./grand\';').replace('WIND , TABLES', 'WIND, TABLES') + `\nfunction closest(pixels: Uint32Array, w: number, h: number, camera: Camera, many: number): void {\n  inFront = false;\n${tail}`;
}
const only = opt('only', ''), alone = (s) => { if (!only) return s; const off = { smear: ['  smeared(pixels', '  if (0) smeared(pixels'], stream: ['const many = Math.round(GRAINS *', 'const many = 0 * Math.round(GRAINS *'], crowd: ['const crowd = Math.round(', 'const crowd = 0 * Math.round('], streaks: ['const STREAKS = 900;', 'const STREAKS = 0;'] }; for (const [k, [a, b]] of Object.entries(off)) if (k !== only) { if (!s.includes(a)) throw new Error(k); s = s.replace(a, b).replace('const streak = Array.from({ length: STREAKS }', 'const streak = Array.from({ length: 900 }'); } return s; };
globalThis.GRAINS = kernel();
const load = (fast) => { borrow(`${SF}grand.ts`, text('grand.ts') + TABLES); borrow(`${SF}around.ts`, fast ? faster(alone(text('around.ts'))) : alone(text('around.ts'))); engine(process.argv.includes('--plant') && fast ? (file, s) => (file.endsWith('around.ts') ? s.replace('K.crowd(star, crowd, clock)', 'K.crowd(star, crowd, clock + 0.4)') : s) : null); return { G: lib(`${SF}grand.ts`), A: lib(`${SF}around.ts`) }; };
const L = { old: load(false), new: load(true) }, frames = Number(opt('frames', 240)), ink = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const suns = Array.from({ length: 60 }, (_, k) => ({ x: Math.cos(k * 2.4) * (9 + k * 1.3), y: Math.sin(k * 1.7) * 6, z: Math.sin(k * 2.4) * (9 + k * 1.3) })), colour = (k) => [ink(255, 176, 60), ink(255, 220, 160), ink(170, 200, 255)][k % 3];
const took = { old: [], new: [] }, off = []; let shots = {};
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
for (let round = 0; round < 3; round += 1) for (let n = 0; n < frames; n += 1) {
  const part = n / (frames - 1), k = part < 0.5 ? part * 2 : 2 - part * 2, far = 40 * (3 / 40) ** k, a = 0.7 + part * 0.8, from = [Math.cos(a) * far, 0.22 * far, Math.sin(a) * far], f = norm([-from[0] + 0.12 * far, -from[1], -from[2] + 0.05 * far]), r = norm(cross([0, 1, 0], f)), u = cross(f, r);
  const camera = { x: from[0], y: from[1], z: from[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: w * 0.55 }, px = {};
  for (const s of (n + round) % 2 ? ['old', 'new'] : ['new', 'old']) { const { G, A } = L[s], p = (px[s] = new Uint32Array(w * h).fill(ink(6, 8, 7))); G.setGrand(camera, 0, 0, 0, 2.598, w, h); A.setSources(suns, colour, 0, 0, 0, 1); const look = { camera, clock: 1500 + n / 60 + round * 7, colour: ink(255, 170, 70), white: ink(255, 250, 235), black: ink(6, 8, 7), part: 1 }, t = performance.now(); A.drawAround(p, w, h, look, true); A.drawAround(p, w, h, look, false); if (round > 0) took[s].push(performance.now() - t); }
  let d = 0, lit = 0; for (let i = 0; i < w * h; i += 1) { if (px.old[i] !== px.old[0] || px.new[i] !== px.new[0]) lit += 1; if (px.old[i] !== px.new[i]) d += 1; } if (round > 0) off.push([d, lit]);
  if (round === 2 && (n === (frames * 0.3 | 0) || n === frames >> 1)) shots[n] = px;
}
const at = (a, q) => [...a].sort((p, r) => p - r)[Math.min(a.length - 1, Math.floor(a.length * q))], say = (s) => `${at(took[s], 0.5).toFixed(2)} / ${at(took[s], 0.95).toFixed(2)}`;
const cells = off.reduce((s, [d]) => s + d, 0) / off.length / (w * h), oflit = off.reduce((s, [d]) => s + d, 0) / off.reduce((s, [, l]) => s + l, 0);
console.log(`${require('node:os').cpus()[0].model.trim()}, ${w} x ${h}: what is round the hole, middle / one in twenty: ${say('old')} -> ${say('new')} ms (${(at(took.old, 0.5) / at(took.new, 0.5)).toFixed(2)} and ${(at(took.old, 0.95) / at(took.new, 0.95)).toFixed(2)} times)`);
console.log(`cells that differ: ${(100 * cells).toFixed(2)} in 100 of the picture, ${(100 * oflit).toFixed(1)} in 100 of the lit ones; the most in one picture ${(100 * Math.max(...off.map(([d]) => d)) / (w * h)).toFixed(2)}`);
for (const [n, p] of Object.entries(shots)) for (const s of ['old', 'new']) png(`${out}/hole-${n}-${s}.png`, p[s], w, h, 3);
