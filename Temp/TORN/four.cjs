/* A GALAXY TORN: the four moments of TORN.png out of the engine, on the live map, at 384, 1,000 and 3,000 stars, beside torn.cjs's own 42,000.
     node Temp/TORN/four.cjs [out folder] [--stars 384,1000,3000] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { load, ROOT } = require('../SPARKLE/kit.cjs'), { spawnSync } = require('node:child_process');
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(ROOT, 'docs/lanes/torn-galaxy');
const at = process.argv.indexOf('--stars'), LIST = (at < 0 ? '384,1000,3000' : process.argv[at + 1]).split(',').map(Number);
const lay = require(path.join(ROOT, 'docs/lanes/torn-galaxy/torn.cjs'));
const HOOKED = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/sim.ts'), 'utf8').includes("'./torn-");
const K = load(ROOT, 'now', null, HOOKED ? [] : [['cyclical/sim.ts', "import type { Values } from '../knobs';", "import type { Values } from '../knobs';\nimport './torn-draw';"]]);
const { S, D, C, E } = K, HL = K.at('cyclical/hole-look'), A = K.at('cyclical/torn'), B = K.at('cyclical/torn-draw');
if (process.env.DOTS) B.TORN_LOOK.dots = B.TORN_LOOK.most = Number(process.env.DOTS); if (process.env.PAST) B.TORN_LOOK.past = Number(process.env.PAST); if (process.env.LOOSE) B.TORN_LOOK.loose = Number(process.env.LOOSE);
const [w, h] = [588, 330], LEN = 3600_000, [n, k, f, z] = [497, 10, 0.6, 25.8]; let now = C.CYCLE_EPOCH + (n + f) * LEN; S.CYCLICAL_CLOCK.now = S.CYCLICAL_CLOCK.perf = () => now;
const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: 60, detail: 'high', cell: 4, moments: 0, spin: 0, drift: 0, flybys: 0 }, env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: K.ground, still: false };
const s = D.omegaEngine.init(env, values); D.omegaEngine.step(s, values, env); const c = s.cosmos; const cam = { x: c.rails.holeX[k], y: c.rails.holeY[k], z }; Object.assign(c.root, { cam: { ...cam }, camTo: { ...cam }, roamed: true });
const sky = new Uint32Array(w * h); D.omegaEngine.step(s, values, env); D.omegaEngine.render(s, values, sky, K.palette, env);
const hole = S.holesWhole(c, env).find((q) => q.id === k), tilt = HL.tiltOfHole(c.cycle.holes[k].id), P = E.pixel, white = P(255, 246, 228), floor = K.ground;
const ink = (a) => { const stops = [[0, [150, 175, 255]], [0.35, [205, 215, 255]], [0.5, [235, 200, 70]], [0.75, [235, 190, 60]], [0.9, [255, 236, 180]], [1, [255, 236, 180]]]; let q = 0; while (q < stops.length - 2 && a > stops[q + 1][0]) q += 1; const u = Math.min(1, Math.max(0, (a - stops[q][0]) / (stops[q + 1][0] - stops[q][0]))); return stops[q][1].map((v, m) => v + (stops[q + 1][1][m] - v) * u); };
const SEED = Number(process.env.SEED ?? 12), T = [28, 37.5, 84, 520], rows = [];
// (The measure and the sky never change: made once, kept by what makes them, read again after.)
const kept = (key, make) => { const file = path.join(require('node:os').tmpdir(), `torn-${require('node:crypto').createHash('sha1').update(key).digest('hex').slice(0, 16)}.bin`); if (fs.existsSync(file)) { const b = fs.readFileSync(file); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } const px = make(); fs.writeFileSync(file, Buffer.from(px.buffer, px.byteOffset, px.byteLength)); return px; };
let g = null; const law = fs.readFileSync(path.join(ROOT, 'docs/lanes/torn-galaxy/torn.cjs'), 'utf8') + ink + sky.join();
rows.push(['torn.cjs, 42,000', T.map((t) => kept(`${law}${t}`, () => { g ??= lay({ stars: 42000 }); g.to(t); const px = sky.map((p) => p || floor); lay.lay(g, { px, w, h, cx: hole.x, cy: hole.y, r: hole.r, tilt, ink: (a) => ink(a), dust: [40, 52, 110] }); return px; }))]);
for (const stars of LIST) { const t0 = performance.now(), torn = A.makeTorn({ seed: SEED, kind: 'spiral', size: 0.5, bearing: 0.5, slant: 0.75 + (A.spinOf('spiral', SEED) < 0 ? Math.PI : 0), stars }), ms = performance.now() - t0; let draw = 0;
  rows.push([`${stars}`, T.map((t) => { const px = sky.map((p) => p || floor); const v = { w, h, cx: hole.x, cy: hole.y, r: hole.r, tilt, turn: 0, side: 1 }, i = { ink: (a) => P(...ink(a).map(Math.round)), dust: P(40, 52, 110), white, floor, light: 1 }; for (let q = 0; q < 20; q += 1) B.drawTorn(sky.slice(), torn, t, v, i); const a = performance.now(); B.drawTorn(px, torn, t, v, i); draw += performance.now() - a; return px; })]);
  console.log(`${stars} stars: made in ${ms.toFixed(0)} ms, drawn in ${(draw / 4).toFixed(2)} ms, kept ${((torn.rho.length * 6) / 1000).toFixed(0)} kB; lost in the hole ${[...torn.gone].filter((q) => q < 999).length}`); }
const [W, H] = [w * 4 + 9, (h + 3) * rows.length], sheet = Buffer.alloc(W * H * 3, 60);
rows.forEach(([, four], y0) => four.forEach((px, x0) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const p = px[y * w + x], q = ((y0 * (h + 3) + y) * W + x0 * (w + 3) + x) * 3; sheet[q] = p & 255; sheet[q + 1] = (p >>> 8) & 255; sheet[q + 2] = (p >>> 16) & 255; } }));
const ppm = path.join(out, 'four.ppm'); fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), sheet])); spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', ppm, '-update', '1', path.join(out, 'four.png')]); fs.rmSync(ppm);
console.log(rows.map((r) => r[0]).join(' | ')); process.exit(0);
