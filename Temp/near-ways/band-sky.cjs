/**
 * One sun's sky by itself (no engine: `band-of.json` says of which galaxy, from where), measured: how long it takes, how its light goes round the plane, whether its dark lies along the plane or upright, how its grains are dealt. node Temp/near-ways/band-sky.cjs <case> [png of the way round] [from=>to in band-make.ts] ...
 */
const { load } = require('../SPARKLE/kit.cjs'), of = require('./band-of.json');
const [which, png = '-', ...edits] = process.argv.slice(2), DEG = Math.PI / 180;
/** `at(l, b)`: a table read in a direction (degrees round from the middle, over the plane). */
function reader(sky, S, o) {
  const home = Math.atan2(-o.x, -o.z);
  return (l, b, t = sky.old) => {
    const a = home + l * DEG, c = Math.cos(b * DEG), x = Math.sin(a) * c, y = Math.sin(b * DEG), z = Math.cos(a) * c, ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
    const [f, u, v] = ax >= ay && ax >= az ? [x > 0 ? 0 : 1, z / ax, y / ax] : ay >= az ? [y > 0 ? 2 : 3, x / ay, z / ay] : [z > 0 ? 4 : 5, x / az, y / az];
    return t[(f * S + Math.min(S - 1, ((v + 1) / 2) * S | 0)) * S + Math.min(S - 1, ((u + 1) / 2) * S | 0)];
  };
}
/** How dark each way is against those within 14 degrees along the plane, 1 degree apart; how far that goes on along it and across it (degrees until two ways have half in common no more); and how much of it is the same through the band's whole height (1: all of it is upright columns). */
function lanes(at) {
  const B = 13, half = (B - 1) / 2, V = Array.from({ length: B }, (_, j) => Array.from({ length: 360 }, (_, l) => Math.log(at(l, j - half) + 1e-3)));
  const D = V.map((row) => row.map((v, l) => { let s = 0; for (let k = -14; k <= 14; k += 1) s += row[(l + k + 360) % 360]; return v - s / 29; }));
  const co = (dl, db) => { let ab = 0, aa = 0, bb = 0; for (let j = 0; j + db < B; j += 1) for (let l = 0; l < 360; l += 1) { const p = D[j][l], q = D[j + db][(l + dl) % 360]; ab += p * q; aa += p * p; bb += q * q; } return ab / Math.sqrt(aa * bb); };
  const reach = (f) => { let last = 1; for (let k = 1; k < 13; k += 1) { const c = f(k); if (c < 0.5) return k - 1 + (last - 0.5) / (last - c); last = c; } return 13; };
  const mean = Array.from({ length: 360 }, (_, l) => D.reduce((s, r) => s + r[l], 0) / B), all = D.flat().reduce((s, v) => s + v * v, 0) / (360 * B), col = mean.reduce((s, v) => s + v * v, 0) / 360;
  return { along: reach((k) => co(k, 0)), across: reach((k) => co(0, k)), columns: col / all, deep: Math.sqrt(all), mean };
}
module.exports = { reader, lanes };
if (require.main === module) (async () => {
  const plant = edits.length === 0 ? null : ['starfieldplus/band-make.ts', ...edits.flatMap((e) => e.split(/=>(.*)/s, 2))], K = load(undefined, 'now', plant), M = K.at('starfieldplus/band-make'), F = K.at('cyclical/field'), o = of[which], f = F.fieldFor(o.kind, o.seed, o.radius, o.stage);
  const make = () => { const w = M.skySteps(f, o.radius, o.x, o.y, o.z, o.age); let s = w.next(); while (!s.done) s = w.next(); return s.value; };
  const t0 = process.hrtime.bigint(); let sky = make(); const t1 = process.hrtime.bigint(); sky = make(); const t2 = process.hrtime.bigint();
  const at = reader(sky, M.SIDE, o), L = lanes(at), n = sky.grains.reduce((s, g) => s + g.length / 6, 0);
  console.log(`${which} ${edits.join(' ')}: ${Number(t1 - t0) / 1e6 | 0} then ${Number(t2 - t1) / 1e6 | 0} ms; ${n} grains; dark goes on ${L.along.toFixed(1)} degrees along, ${L.across.toFixed(1)} across; same through the whole height ${L.columns.toFixed(2)}; deep ${L.deep.toFixed(2)}`);
  if (png !== '-') { const W = 1440, H = 160, b = Buffer.alloc(W * H); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) b[y * W + x] = Math.min(255, 200 * at(x / 4 - 180, (H / 2 - y) / 4) / sky.eye); await require('sharp')(b, { raw: { width: W, height: H, channels: 1 } }).png().toFile(png); }
})();
