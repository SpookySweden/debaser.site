// Does a round world hold together? node Temp/living-ground/round-check.cjs [--plant] [--out folder]
// ORDER the same piece asked for first or last; FINGERPRINT for comparing machines; JOINTS inside a face and over a cube's edge; RIVERS of the parent in the
// child; LEVELS how far one fineness lies from the next; FOLLOW one river down; COUNT what a landing needs. `--plant`: a piece is told nothing of its parent's water.
const fs = require('node:fs'); const path = require('node:path'); const crypto = require('node:crypto');
const { terrain, follow, makeRound } = require('./round-world.cjs');
const args = process.argv.slice(2); const OUT = path.resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : 'Temp/living-ground/out/round');
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'report.txt'), '');
const say = console.log; console.log = (t) => { say(t); fs.appendFileSync(path.join(OUT, 'report.txt'), `${t}\n`); };
const T = terrain(); const w = T.worldOf();
const t0 = Date.now(); const R = makeRound(T, w);
console.log(`WORLD: the whole net ${((Date.now() - t0) / 1000).toFixed(1)} s, highest ${Math.max(...R.world.h).toFixed(2)}, water ${w.water.toFixed(2)}`);
const way = follow(R);
for (const s of way) console.log(`FOLLOW ${R.NAMES[s.l]}: water ${s.water.toExponential(2)}, ${s.off.toFixed(2)} of the parent's samples from where the parent had it${s.lost ? ' LOST' : ''}`);
const spot = way[3].q;
const print = (p) => { const h = crypto.createHash('sha1'); for (const n of ['h', 'cover', 'line']) h.update(Buffer.from(p[n].buffer, p[n].byteOffset, p[n].byteLength)); return h.digest('hex').slice(0, 12); };
const V = R.pieceOf(3, spot);
// ORDER: a fresh world, asked for the spot's neighbours first and in another order.
const B = makeRound(T, w); const near = []; for (const d of [[1, 0], [-1, 1], [0, -1], [1, 1]]) near.push(B.pieceOf(3, R.point(V.f, V.a0 + V.side * (0.5 + d[0]), V.b0 + V.side * (0.5 + d[1])))); B.pieceOf(2, R.point((V.f + 2) % 6, 0.3, 0.2));
const again = B.pieceOf(3, spot);
console.log(`ORDER: ${print(V)} and ${print(again)}: ${print(V) === print(again) ? 'the same to the bit' : 'DIFFERENT'}`);
console.log(`FINGERPRINT ${process.platform} node ${process.version}: world ${crypto.createHash('sha1').update(Buffer.from(R.world.h.buffer)).digest('hex').slice(0, 12)} region ${print(R.pieceOf(1, spot))} country ${print(R.pieceOf(2, spot))} valley ${print(V)}`);
// JOINTS.
const joint = (name, p, o, along) => {
  let sum = 0, worst = 0, n = 0, kind = 0, land = 0, step = 0;
  for (let k = R.PAD + 2; k < R.N - R.PAD - 2; k += 1) { const q = along(p, k); const [x, y] = R.inPiece(p, q), [u, v] = R.inPiece(o, q); const G = require('./grid.cjs'); const a = G.read(p.h, R.N, x, y), b = G.read(o.h, R.N, u, v); if (a <= 0 && b <= 0) continue; const d = Math.abs(a - b); sum += d; worst = Math.max(worst, d); n += 1; step += Math.abs(G.read(p.h, R.N, x + 1, y) - a); if (p.cover[Math.round(y) * R.N + Math.round(x)] !== o.cover[Math.round(v) * R.N + Math.round(u)]) kind += 1; land += 1; }
  if (n > 20) console.log(`JOINT ${name}: apart ${(sum / n).toFixed(4)} mean, ${worst.toFixed(4)} worst (a sheet is 0.1); a sample's own step ${(step / n).toFixed(4)}; another cover on ${((100 * kind) / land).toFixed(0)}%`);
  return n > 20 ? [sum / n, worst] : null;
};
for (const l of [1, 2, 3]) { const p = R.pieceOf(l, spot); const right = R.pieceOf(l, R.point(p.f, p.a0 + p.side * 1.02, p.b0 + p.side / 2)), up = R.pieceOf(l, R.point(p.f, p.a0 + p.side / 2, p.b0 + p.side * 1.02)); joint(`${R.NAMES[l]} right`, p, right, (a, k) => R.point(a.f, a.a0 + a.side, a.b0 + ((k - R.PAD) / R.CORE) * a.side)); joint(`${R.NAMES[l]} ahead`, p, up, (a, k) => R.point(a.f, a.a0 + ((k - R.PAD) / R.CORE) * a.side, a.b0 + a.side)); }
// (Over a cube's edge, where the two pieces' nets lie askew: the first place on such an edge with land.)
let edges = 0; for (let f = 0; f < 6 && edges < 3; f += 1) for (let b = -0.85; b < 0.9 && edges < 3; b += 0.24) { const q = R.point(f, 0.9999, b), z = R.point(f, 1.0001, b); if (R.worldAt(R.world.h, q) < 0.06) continue; const p = R.pieceOf(2, q), o = R.pieceOf(2, z); if (p.f === o.f) continue; if (joint(`COUNTRY over a cube's edge ${f}`, p, o, (a, k) => R.point(a.f, a.a0 + a.side, a.b0 + ((k - R.PAD) / R.CORE) * a.side)) !== null) edges += 1; }
// RIVERS: each great river of the parent, is there a river of the child within two of the parent's samples of it, with at least half its water?
for (const l of [2, 3]) {
  const p = R.pieceOf(l - 1, spot), least = l === 2 ? 60 : 60; let had = 0, all = 0;
  const c = R.pieceOf(l, spot); const reach = Math.ceil((R.SPACING[l - 1] / R.SPACING[l]) * 2);
  for (let y = R.PAD + 2; y < R.N - R.PAD - 2; y += 2) for (let x = R.PAD + 2; x < R.N - R.PAD - 2; x += 2) { const i = y * R.N + x; const area = c.area; void area; const P = i; if (p.h[P] <= 0.004 || p.area[P] < least * p.rad * p.rad * 0.3) continue; const q = R.point(p.f, p.a0 + ((x - R.PAD) / R.CORE) * p.side, p.b0 + ((y - R.PAD) / R.CORE) * p.side); const o = R.pieceOf(l, q); if (o !== c && all > 400) continue; const [u, v] = R.inPiece(o, q).map(Math.round); let most = 0; for (let b = Math.max(0, v - reach); b <= Math.min(R.N - 1, v + reach); b += 1) for (let a = Math.max(0, u - reach); a <= Math.min(R.N - 1, u + reach); a += 1) most = Math.max(most, o.area[b * R.N + a]); all += 1; if (most > p.area[P] * 0.5) had += 1; if (all > 700) break; }
  console.log(`RIVERS ${R.NAMES[l - 1]} to ${R.NAMES[l]}: ${had} of ${all} places on the parent's rivers have the river in the child (${((100 * had) / Math.max(1, all)).toFixed(0)}%)`);
}
// LEVELS: the two finenesses, both read over one of the parent's samples.
for (const l of [1, 2, 3]) { const p = R.pieceOf(l, spot); const k = Math.round(R.SPACING[l - 1] / R.SPACING[l]); let s = 0, a = 0, n = 0; for (let y = R.PAD; y < R.N - R.PAD - k; y += k) for (let x = R.PAD; x < R.N - R.PAD - k; x += k) { let m = 0; for (let v = 0; v < k; v += 1) for (let u = 0; u < k; u += 1) m += p.h[(y + v) * R.N + x + u]; m /= k * k; const q = R.point(p.f, p.a0 + ((x + (k - 1) / 2 - R.PAD) / R.CORE) * p.side, p.b0 + ((y + (k - 1) / 2 - R.PAD) / R.CORE) * p.side); const was = l === 1 ? R.worldAt(R.world.h, q) : R.mixed(R.sayAt(l - 1, q), 'h'); if (m <= 0 && was <= 0) continue; s += m - was; a += Math.abs(m - was); n += 1; } console.log(`LEVELS ${R.NAMES[l - 1]} to ${R.NAMES[l]}: higher by ${(s / n).toFixed(3)}, apart ${(a / n).toFixed(3)} (heights; a sheet is 0.1)`); }
// COUNT.
const C = makeRound(T, w); const e = [spot[2], 0, -spot[0]], m = [spot[1] * e[2], spot[2] * e[0] - spot[0] * e[2], -spot[1] * e[0]];
const about = (l, r) => { for (let y = -4; y <= 4; y += 1) for (let x = -4; x <= 4; x += 1) if (x * x + y * y <= 17) C.sayAt(l, spot.map((v, i) => v + (r * (x * e[i] + y * m[i])) / 4)); };
about(1, 0.35); about(2, 0.12); about(3, 0.035);
const by = [0, 0, 0, 0], ms = [0, 0, 0, 0]; for (const p of C.kept.values()) { by[p.l] += 1; ms[p.l] += p.ms; }
console.log(`COUNT to land at the spot: ${[1, 2, 3].map((l) => `${by[l]} ${R.NAMES[l]} (${(ms[l] / by[l]).toFixed(0)} ms each here)`).join(', ')}`);
// Plans, one a fineness, the spot in the middle.
(async () => {
  const sharp = require('sharp'); fs.mkdirSync(OUT, { recursive: true });
  const INK = [[205, 180, 140], [165, 150, 110], [150, 160, 130], [170, 185, 90], [30, 80, 55], [60, 125, 55], [70, 140, 120], [235, 238, 245], [0, 0, 0], [140, 125, 118]];
  const M = 480; const wide = [2.4, 0.5, 0.125, 0.031]; const px = Buffer.alloc(M * 4 * M * 3);
  for (let l = 0; l < 4; l += 1) for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const u = ((x + 0.5) / M - 0.5) * wide[l], v = (0.5 - (y + 0.5) / M) * wide[l]; const q0 = way[l].q; const el = Math.hypot(q0[2], q0[0]); const E = [q0[2] / el, 0, -q0[0] / el], U = [q0[1] * E[2], q0[2] * E[0] - q0[0] * E[2], -q0[1] * E[0]];
    const o = (y * M * 4 + l * M + x) * 3; const rr = u * u + v * v; let c = [0, 0, 0];
    const q = q0.map((s, i) => (l === 0 ? s * Math.sqrt(Math.max(0, 1 - rr)) : s) + u * E[i] + v * U[i]); const n = Math.hypot(...q); for (let i = 0; i < 3; i += 1) q[i] /= n;
    if (l > 0 || rr < 1) {
      const s = R.SPACING[l] * 0.7; const h = (z) => (l === 0 ? R.worldAt(R.world.h, z) : R.mixed(R.sayAt(l, z), 'h'));
      const a = h(q); const b = h(q.map((z, i) => z - s * E[i] + s * U[i])); const light = Math.max(0.5, Math.min(1.45, 1 + ((a - b) / s) * [0.05, 0.02, 0.009, 0.006][l]));
      if (a <= 0) c = [30, 60 + 60 * Math.max(0, 1 + a * 3), 130]; else if (l === 0) c = [150, 155, 115].map((z) => z * light);
      else { const say = R.sayAt(l, q); say.sort((g, k) => k[3] - g[3]); const [p, gx, gy] = say[0]; c = INK[p.cover[Math.round(gy) * R.N + Math.round(gx)]].map((z) => z * light); const G = require('./grid.cjs'); let line = 0; for (const [k, kx, ky, kw] of say) line += kw * G.read(k.line, R.N, kx, ky); if (line > 0) c = [90, 150, 170]; }
      if (l === 0 && R.world.area[R.cellAt(q)] > 6e-3 && a > 0) c = [90, 150, 170];
    }
    for (let i = 0; i < 3; i += 1) px[o + i] = Math.min(255, c[i]);
  }
  await sharp(px, { raw: { width: M * 4, height: M, channels: 3 } }).png().toFile(path.join(OUT, 'plans.png'));
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${R.count()} pieces grown for all this`);
})();
