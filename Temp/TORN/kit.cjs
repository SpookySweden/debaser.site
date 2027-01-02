/* A GALAXY TORN: the real engine in Node with the switch on, its stars made on the spot. `sky(cycle, f)` opens a map; `at(f)` sets its moment. */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), v8 = require('node:v8'), { createHash } = require('node:crypto'), { spawnSync } = require('node:child_process'), { load, ROOT } = require('../SPARKLE/kit.cjs');
function open(o = {}) {
  const K = load(o.root ?? ROOT, 'now', o.plant ?? null), { S, D, C, R } = K, has = fs.existsSync(`${o.root ?? ROOT}/app/lib/backdrops/cyclical/torn-live.ts`), T = has ? K.at('cyclical/torn') : null, L = has ? K.at('cyclical/torn-live') : null, H = has ? K.at('cyclical/torn-helper') : null;
  // (Made once for all runs: kept by what is asked and by the very code that makes it.)
  const code = has ? createHash('sha1').update(['torn', 'layout', 'hearth-sums'].map((f) => fs.readFileSync(`${o.root ?? ROOT}/app/lib/backdrops/cyclical/${f}.ts`)).join() + (o.plant?.[0] === 'cyclical/torn.ts' ? o.plant.join() : '')).digest('hex') : '', store = path.join(os.tmpdir(), 'torn-made'); fs.mkdirSync(store, { recursive: true });
  const making = (ask) => { const file = path.join(store, createHash('sha1').update(code + JSON.stringify(ask)).digest('hex')); if (fs.existsSync(file)) return v8.deserialize(fs.readFileSync(file)); const torn = T.makeTorn(ask); fs.writeFileSync(`${file}.${process.pid}`, v8.serialize(torn)); fs.renameSync(`${file}.${process.pid}`, file); return torn; };
  // (HOLES=1: with ONE BLACK HOLE on.)
  if (process.env.HOLES === '1') K.at('cyclical/one-hole-switch').ONE_HOLE.on = true;
  if (has) { T.TORN.on = o.on ?? process.env.TORN !== '0'; H.tornThread.here = o.here === false ? null : making; }
  const { w = 600, h = 323, minutes = 60, detail = 'high' } = o, LEN = minutes * 60_000, clock = { now: 0 }; S.CYCLICAL_CLOCK.now = S.CYCLICAL_CLOCK.perf = () => clock.now;
  const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes, detail, cell: 4, moments: 0, spin: 0, drift: 0, flybys: 0 }, env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: K.ground, still: false }, px = new Uint32Array(w * h);
  const sky = (cycle, f) => { clock.now = C.CYCLE_EPOCH + (cycle + f) * LEN; const s = D.omegaEngine.init(env, values); D.omegaEngine.step(s, values, env); const c = s.cosmos;
    const it = { s, c, cycle, env, values, px, clock, step: (n = 1, ms = 0) => { for (let k = 0; k < n; k += 1) { clock.now += ms; D.omegaEngine.step(s, values, env); } }, at: (g) => { clock.now = C.CYCLE_EPOCH + (cycle + g) * LEN; }, draw: () => { px.fill(0); D.omegaEngine.render(s, values, px, K.palette, env); return px; },
      cam: (cam) => { Object.assign(c.root, { cam: { lift: 0, ...cam }, camTo: { lift: 0, ...cam }, roamed: true }); }, onHole: (k, r, from = Number(process.env.FROM ?? 2)) => { let z = from; for (; z < 48; z *= 1.04) { it.cam({ x: c.rails.holeX[k], y: c.rails.holeY[k], z }); if ((S.holesWhole(c, env).find((q) => q.id === k)?.r ?? 0) >= r) break; } return z; },
      falls: () => { const was = H.tornThread.here; H.tornThread.here = null; for (let k = 0; k < 4000 && L.fallsOf(c).length === 0; k += 1) L.tornStep(c, env, { w, h, x: 0.5, y: 0.25, height: 1, seen: 1, k: 1 }); H.tornThread.here = was; return L.fallsOf(c); } };
    return it; };
  return { ...K, T, L, H, sky, w, h, LEN, floor: K.ground };
}
function sheet(file, cells, cols, w, h, floor, gap = 3) { const rows = Math.ceil(cells.length / cols), W = cols * (w + gap), Hh = rows * (h + gap), b = Buffer.alloc(W * Hh * 3, 70); cells.forEach((px, n) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const p = px[y * w + x] || floor, q = ((Math.floor(n / cols) * (h + gap) + y) * W + (n % cols) * (w + gap) + x) * 3; b[q] = p & 255; b[q + 1] = (p >>> 8) & 255; b[q + 2] = (p >>> 16) & 255; } }); fs.writeFileSync(`${file}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${Hh} 255\n`), b])); spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', `${file}.ppm`, '-update', '1', file]); fs.rmSync(`${file}.ppm`); }
module.exports = { open, sheet, ROOT };
