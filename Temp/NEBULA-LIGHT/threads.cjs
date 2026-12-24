/*
 * WHERE THE THREADS GO: how drawn out a cloud's light is (`NEBULAE/drawn.cjs`), on the same star-birth clouds from the same three sides, with one part of the light left out at a time; and on the same
 * clouds made with no great eddies ("stones"), so that each number has its own nothing beside it.
 *   node Temp/NEBULA-LIGHT/pc.cjs --host gaming-pc --old <commit> -- ../NEBULA-LIGHT/threads.cjs OLD [every=3]
 */
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const { runs, ridges } = require('../NEBULAE/drawn.cjs'), { deal } = require('../NEBULAE/straight.cjs');
const HERE = path.join(__dirname, '..', '..'), [OLD, everyWord] = process.argv.slice(2), EVERY = Number((everyWord ?? 'every=3').split('=')[1]);
const MAKERS = 'app/lib/backdrops/starfieldplus/nebula/makers.ts';
const STONES = [['const ql = l + wx * 0.55;', 'const ql = l;'], ['const qu = y + wy * 0.5;', 'const qu = y;'], ['const qs = s + wz * 0.55;', 'const qs = s;'], ['ql * 2.6 + wx + ox', 'ql * 2.6 + ox'], ['qu * 2.6 + wy + oy', 'qu * 2.6 + oy'], ['qs * 2.6 + wz + oz', 'qs * 2.6 + oz']];
/** ...and folds that are lumps and not threads: the same noise with no crests. */
const FOLDS = 'app/lib/backdrops/starfieldplus/nebula/folds.ts', LUMPS = [['const crest = (1 - Math.abs(2 * v - 1)) ** 2;', 'const crest = v ** 2;']];
const QUIET = { folds: 0, threads: 0, faces: 0 };
const CASES = process.env.SET === '3' ? {
  'old: as it is, stones': ['old', {}], 'new: as it is, stones': ['new', { eddy: { push: 0 } }], 'new: small eddies, stones': ['new', {}],
  'old: folds still, stones': ['old', { look: QUIET }], 'new: folds still, stones': ['new', { look: QUIET, eddy: { push: 0 } }], 'new: small eddies, still, stones': ['new', { look: QUIET }],
  'old: close, lumps': ['old', {}, 'close'], 'new: close, lumps': ['new', {}, 'close'],
} : process.env.SET === '2' ? {
  'old: folds held still': ['old', { look: QUIET }], 'new: folds held still': ['new', { look: QUIET }], 'new: as it is': ['new', {}],
  'old: close, folds against lumps': ['old', {}, 'close'], 'new: close, folds against lumps': ['new', {}, 'close'], 'new: close, no rims': ['new', { look: { skin: 0, glow: 0 } }, 'close'],
} : {
  'old: all of its light': ['old', {}], 'old: hollows alone': ['old', { look: { skin: 0, glow: 0, light: 0 } }],
  'new: all of its light': ['new', {}],
  'new: no rims': ['new', { look: { skin: 0, glow: 0 } }],
  'new: no shadows': ['new', { hard: { spends: 0, stops: 0 } }],
  'new: no starlight on dust': ['new', { back: { much: 0 } }],
  'new: hollows alone, no shadows': ['new', { look: { skin: 0, glow: 0 }, hard: { spends: 0, stops: 0 }, back: { much: 0 } }],
  'new: rims alone': ['new', { look: { hollow: 0 }, back: { much: 0 } }],
  'new: the old curve': ['new', { ink: { stretch: 5, full: 5, pale: 6 } }],
};
/** The gas as it lay, at the nearest of its samples. */
const cellAt = (v, x, y, z) => { const [i, j, k] = [x, y, z].map((q) => Math.floor((q + 1) * 0.5 * v.n)); return i < 0 || j < 0 || k < 0 || i >= v.n || j >= v.n || k >= v.n ? 0 : (v.cells[((k * v.n + j) * v.n + i) * 2] * 8) / 65535; };
if (process.env.CASE) {
  const [name] = JSON.parse(process.env.CASE), [, set, close] = CASES[name];
  const { loader } = require('../NEBULAE/loader.cjs'), L = loader(process.env.TREE), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), KP = L.of('starfieldplus/nebula/kept.ts'), C = L.of('starfieldplus/nebula/march.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts');
  const knobs = { look: C.LOOK, hard: V.HARD, back: KP.BACK, ink: KP.INK, eddy: M.EDDY }; for (const [k, v] of Object.entries(set)) for (const [n, to] of Object.entries(v)) { if (knobs[k]?.[n] === undefined) throw new Error(`${name}: ${k}.${n}`); knobs[k][n] = to; }
  const inks = { eye: LY.eyeOf('natural', Object.fromEntries(E.DYES.map((d) => [d, 0xffffffff]))), ground: 0, expose: 1 }, seen = KP.newSight(), n = 110, each = [], clouds = deal().filter((c) => c.kind === 'birth').map((c, k) => [c, k]).filter(([, k]) => k % EVERY === 0);
  for (const [{ suns, ...making }, c] of clouds) {
    const lamps = suns.map(([x, y, z, heat, power]) => ({ x, y, z, heat, power })), on = lamps.map(() => true), v = V.finish(M.makeNebula({ ...making, lamps, side: 48 })); V.finish(V.lightVolume(v, 0.2 + (c % 4) * 0.2));
    for (const [yaw, up] of [[0.5, 0.1], [2.1, -0.1], [3.9, 0.4]]) {
      const [x, y, z] = [3 * Math.cos(up) * Math.sin(yaw), 3 * Math.sin(up), 3 * Math.cos(up) * Math.cos(yaw)], f = { ...KP.outside(x, y, z, n) }, light = new Float32Array(n * n), plain = new Float32Array(n * n), gas = new Float32Array(n * n);
      if (close) { const s = lamps.reduce((a, b) => (b.power > a.power ? b : a)), [p, q, r] = [s.x - x, s.y - y, s.z - z], ahead = p * f.nx + q * f.ny + r * f.nz, wide = f.wide * 0.3; f.left = (p * f.rx + r * f.rz) / ahead - wide / 2; f.low = (p * f.ux + q * f.uy + r * f.uz) / ahead - wide / 2; f.wide = f.high = wide; }
      for (let j = 0, at = 0; j < n; j += 1) for (let i = 0; i < n; i += 1, at += 1) { const a = f.left + ((i + 0.5) / n) * f.wide, b = f.low + ((j + 0.5) / n) * f.high, u = 1 / Math.sqrt(1 + a * a + b * b); const [dx, dy, dz] = [(f.nx + f.rx * a + f.ux * b) * u, (f.ny + f.uy * b) * u, (f.nz + f.rz * a + f.uz * b) * u]; KP.sight([{ v, on, x, y, z }], dx, dy, dz, 0.5, inks, 1, seen); light[at] = seen.most; plain[at] = Math.log(1 + 20 * Math.max(seen.r, seen.g, seen.b)); if (!close) { let g = 0; for (let t = 2; t < 4; t += 0.04) g += Math.min(2, cellAt(v, x + dx * t, y + dy * t, z + dz * t)) * 0.04; gas[at] = Math.log(1 + 20 * g); } }
      each.push(process.env.SET === '3' ? [runs(plain, n), ridges(plain, n, 1.2), ridges(plain, n, 2.5), ridges(light, n, 1.2)] : [light, plain, gas].map((q) => runs(q, n)));
    }
  }
  console.log(JSON.stringify(each));
} else {
  const os = require('node:os'), trees = { old: OLD, new: HERE };
  for (const k of ['old', 'new']) { const to = fs.mkdtempSync(path.join(os.tmpdir(), 'stones-')); fs.cpSync(path.join(trees[k], 'app', 'lib'), path.join(to, 'app', 'lib'), { recursive: true }); let s = fs.readFileSync(path.join(to, MAKERS), 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of STONES) { if (s.split(a).length !== 2) throw new Error(a); s = s.replace(a, b); } fs.writeFileSync(path.join(to, MAKERS), s); trees[k + '-stones'] = to; const too = fs.mkdtempSync(path.join(os.tmpdir(), 'lumps-')); fs.cpSync(path.join(trees[k], 'app', 'lib'), path.join(too, 'app', 'lib'), { recursive: true }); let q = fs.readFileSync(path.join(too, FOLDS), 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of LUMPS) { if (q.split(a).length !== 2) throw new Error(a); q = q.replace(a, b); } fs.writeFileSync(path.join(too, FOLDS), q); trees[k + '-lumps'] = too; }
  const jobs = Object.keys(CASES).flatMap((c) => [[c, false], [c, true]]), got = {}; let next = 0, left = jobs.length;
  const go = () => { if (next >= jobs.length) return; const [c, stones] = jobs[next++]; let said = ''; const p = spawn(process.execPath, [__filename, OLD, `every=${EVERY}`], { env: { ...process.env, CASE: JSON.stringify([c, stones]), TREE: trees[CASES[c][0] + (stones ? (CASES[c][2] ? '-lumps' : '-stones') : '')] } }); p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d)); p.on('close', () => { try { got[`${c}/${stones}`] = JSON.parse(said); } catch { console.log(c, said.slice(0, 500)); } left -= 1; go(); if (left === 0) done(); }); };
  const mean = (v, k) => v.reduce((a, q) => a + q[k], 0) / v.length;
  const done = () => { console.log('threads, stones, the gap, and how often a picture beats its own stones'); for (const c of Object.keys(CASES)) { const [a, b] = [got[`${c}/false`], got[`${c}/true`]]; if (a && b) console.log(`${c.padEnd(34)}  ${(process.env.SET === '3' ? ['runs', 'ridges 1.2', 'ridges 2.5', 'as shown 1.2'] : ['shown', 'no curve', 'the gas']).map((w, k) => `${w} ${mean(a, k).toFixed(3)} ${mean(b, k).toFixed(3)} ${(mean(a, k) - mean(b, k)).toFixed(3)} ${((100 * a.filter((q, m) => q[k] > b[m][k]).length) / a.length).toFixed(0)}%`).join('   ')}`); } for (const k of ['old-stones', 'new-stones', 'old-lumps', 'new-lumps']) fs.rmSync(trees[k], { recursive: true, force: true }); };
  for (let n = 0; n < 9; n += 1) go();
}
