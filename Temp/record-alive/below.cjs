// WHAT COUNTRY SAYS, once for a world and kept: every one of its 1,536 pieces grown, and out of one growing the three things the measure and the table need:
//   ball-0..5.sum   the shares counted together (the very ones Temp/land-record/ball.cjs makes, byte for byte)
//   rivers.bin      its great rivers (as Temp/ball-map/courses.cjs)
//   low.bin         every sample's height, slope, height over its water, river; six bytes a sample, so that a table is learned without growing anything again
// Three helpers, two faces each (so that they share the REGION pieces above them).   node Temp/record-alive/below.cjs temperate:3 desert:2 ...
const fs = require('node:fs'), path = require('node:path'), { fork } = require('node:child_process'); const DIR = path.join(__dirname, '..', 'round-ground', 'out', 'squares'), LEAST = 2.5e9, SIX = 6, PIECE = 128 * 128 * SIX;
const dirOf = (name) => path.join(DIR, name.replace(':', '-')), has = (name) => ['low.bin', 'rivers.bin', ...[0, 1, 2, 3, 4, 5].map((f) => `ball-${f}.sum`)].every((n) => fs.existsSync(path.join(dirOf(name), n)));
const LOW = Math.log(1e-4), SPAN = Math.log(2e4), packG = (g) => (g <= 1e-4 ? 0 : Math.min(255, 1 + Math.round((254 * (Math.log(g) - LOW)) / SPAN))), G = Float32Array.from({ length: 256 }, (_, k) => (k === 0 ? 0 : Math.exp(LOW + ((k - 1) / 254) * SPAN)));
async function ready(name) {
  if (has(name)) return; const t = Date.now(), at = dirOf(name); fs.mkdirSync(at, { recursive: true }); const all = [];
  const hands = Math.min(3, +(process.env.LAND_HANDS ?? 3)); await Promise.all(Array.from({ length: hands }, (_, k) => k).map((k) => new Promise((ok, no) => { const c = fork(__filename, ['--hand', String(k), String(hands)], { env: { ...process.env, ROUND_WORLD: name }, serialization: 'advanced' }); c.on('message', (a) => { for (const v of a) all.push(v); }); c.on('exit', (e) => (e ? no(new Error(`${name}: a helper ended with ${e}`)) : ok())); })));
  const low = path.join(at, 'low.bin'), to = fs.openSync(`${low}.part`, 'w'); for (let f = 0; f < 6; f += 1) { fs.writeSync(to, fs.readFileSync(`${low}.${f}`)); fs.unlinkSync(`${low}.${f}`); } fs.closeSync(to); if (!fs.existsSync(path.join(at, 'rivers.bin'))) fs.writeFileSync(path.join(at, 'rivers.bin'), Buffer.from(Float32Array.from(all).buffer)); fs.renameSync(`${low}.part`, low); console.log(name, Date.now() - t, 'ms');
}
module.exports = { ready, has, dirOf, G, SIX, PIECE };
if (require.main === module && process.argv[2] === '--hand') {
  // (The bench keeps its ladder to itself: caught as it opens it, so nothing is grown twice.)
  const X = require('../metre/lib.cjs'), open = X.open, world = X.world, k = +process.argv[3]; let L = null, land = null; X.open = (...a) => (L = open(...a)); X.world = (...a) => { const w = world(...a); land = w.land; return w; };
  const W = require('../round-ground/world.cjs'), step = ((2 / 16) * 6.371e6) / 128, rivers = []; W.start(); const { aboveOf, riversOf } = L.DEEP;
  for (const f of [0, 1, 2, 3, 4, 5].filter((v) => Math.floor((v * +(process.argv[4] ?? 3)) / 6) === k)) { const low = Buffer.alloc(256 * PIECE), ball = new Float32Array(512 * 512 * 15);
    for (let J = 0; J < 4; J += 1) for (let I = 0; I < 4; I += 1) for (let v = 0; v < 4; v += 1) for (let u = 0; u < 4; u += 1) { const i = I * 4 + u, j = J * 4 + v, id = L.ball.nameOf(2, f, i, j); X.grow(L, land, id); const p = aboveOf(land, id), h = p.h, at = (j * 16 + i) * PIECE, r = riversOf(land, id, 30), cut = new Uint8Array(128 * 128), plain = new Float32Array(128 * 128);
      for (let c = 0; c < r.length; c += 8) { const q = r[c + 6]; if (q < 4e7) continue; const x0 = r[c] - 16, y0 = r[c + 1] - 16, x1 = r[c + 3] - 16, y1 = r[c + 4] - 16, len = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, Math.ceil(len * 2)), kind = q >= 1e9 ? 2 : 1; const put = (x, y) => (x >= -2 && y >= -2 && x < 126 && y < 126 ? (y + 2) * 128 + x + 2 : -1); for (let t = 0; t <= m; t += 1) { const o = put(Math.round(x0 + ((x1 - x0) * t) / m), Math.round(y0 + ((y1 - y0) * t) / m)); if (o >= 0) cut[o] = Math.max(cut[o], kind); } const o = put(Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)); if (o >= 0) plain[o] += (len * 2 * 0.0165 * Math.sqrt(q)) / step;
        const mx = (r[c] + r[c + 3]) / 2, my = (r[c + 1] + r[c + 4]) / 2; if (q >= LEAST && mx >= 15.5 && my >= 15.5 && mx < 143.5 && my < 143.5) rivers.push(f, x0 + i * 128, y0 + j * 128, x1 + i * 128, y1 + j * 128, q); }
      const slope = (c) => Math.hypot(h[c + 1] - h[c - 1], h[c + 160] - h[c - 160]) / (2 * step);
      for (let y = 0; y < 128; y += 1) for (let x = 0; x < 128; x += 1) { const o = at + (y * 128 + x) * SIX, c = (y + 14) * 160 + x + 14, z = h[c]; low.writeInt16LE(z <= 0 ? Math.floor(Math.max(-32000, z)) - (z > -1 ? 1 : 0) : Math.min(32000, Math.max(1, Math.round(z))), o); /* (two bytes: some real world has a top of 33 km) */ low[o + 2] = packG(slope(c)); low[o + 3] = Math.min(255, p.up ? Math.round(p.up[c] * p.upTo) : 255); low[o + 4] = cut[y * 128 + x]; low[o + 5] = Math.min(255, Math.round(plain[y * 128 + x] * 255)); } }
    fs.writeFileSync(path.join(W.KEPT, `low.bin.${f}`), low);
    if (!fs.existsSync(W.RECORD.ballOf(f))) { sums(f, ball); } }
  /** The bench's own sum. */
  function sums(f, ball) { for (let q = 0; q < 256; q += 1) { const i = q & 15, j = q >> 4, a = W.RECORD.sumOf(f, i, j); for (let y = 0; y < 32; y += 1) ball.set(a.subarray(y * 480, (y + 1) * 480), ((j * 32 + y) * 512 + i * 32) * 15); } const p = W.RECORD.ballOf(f); fs.writeFileSync(`${p}.${process.pid}`, Buffer.from(ball.buffer)); fs.renameSync(`${p}.${process.pid}`, p); }
  process.send(rivers, () => process.disconnect());
} else if (require.main === module) (async () => { for (const n of process.argv.slice(2)) await ready(n); })();
