// ONE LAND AT EVERY HEIGHT (Luke, 2026-12-23: "when zooming in a lot of structure changes and pops in"), measured on the maps and not on pictures.
// Places round the spot one lands at, as far about as one sees at each scale, are asked in the map of that scale and in the next finer one:
//   SAME    the share where the same thing lies;  FAMILY  wood / open / bare / cold / water;  STAYS  of the pieces wide enough to be seen (five samples each way), the share still the same one scale finer
//   RIVER   of the river samples of a map, the share with river within two of its samples in the next finer one;  HILL  how far the land's height is off between the two (of a great step)
//   node Temp/paper-fits/one-land.cjs --out dir
const fs = require('node:fs'); const path = require('node:path'); const args = process.argv.slice(2); const OUT = path.resolve(args[args.indexOf('--out') + 1] || 'Temp/paper-fits/out');
const { terrain, spotOf } = require('../living-ground/round-world.cjs'); const { chain, landOf } = require('./land.cjs'); const { makeMaps, K, isWet, CORE, M, G, cellOf } = require('./maps.cjs');
const own = terrain(), w = own.worldOf(), R = chain()(own, w), land = landOf(R, own, w); const c0 = spotOf(R), spot = [R.world.at[c0 * 3], R.world.at[c0 * 3 + 1], R.world.at[c0 * 3 + 2]];
const maps = makeMaps(own, land, spot, { walls: 1 }); const FAM = [2, 2, 1, 1, 0, 0, 1, 3, 2, 4, 4, 4, 4]; let s = 5; const roll = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const el = Math.hypot(spot[0], spot[2]), X = [spot[2] / el, 0, -spot[0] / el], Y = [spot[1] * X[2], spot[2] * X[0] - spot[0] * X[2], -spot[1] * X[0]];
const at = (n, q) => { own.faceOf(q[0], q[1], q[2]); const f = own.FA[0], k = 2 ** n, N = 2 * k; const x = Math.min(N - 1, Math.max(0, Math.round((own.FA[1] + 1) * k - 0.5))), y = Math.min(N - 1, Math.max(0, Math.round((own.FA[2] + 1) * k - 0.5))); const i = (x / CORE) | 0, j = (y / CORE) | 0, t = maps.raw(n, f, i, j); return [t, (y - j * CORE + M) * G + x - i * CORE + M]; };
const rows = []; const t0 = Date.now();
for (let n = 7; n <= 13 && Date.now() - t0 < 240000; n += 1) {
  const reach = Math.min(0.7, 70 * cellOf(n)); let all = 0, same = 0, fam = 0, big = 0, stays = 0, river = 0, kept = 0, off = 0, dry = 0;
  for (let p = 0; p < 1600; p += 1) {
    const a = roll() * 6.283185, r = reach * Math.sqrt(roll()); const q0 = spot.map((v, i) => v + (X[i] * Math.cos(a) + Y[i] * Math.sin(a)) * r), l = Math.hypot(...q0), q = q0.map((v) => v / l);
    const [t, c] = at(n, q), [u, d] = at(n + 1, q); const k = t.kind[c], m = u.kind[d]; all += 1; if (k === m) same += 1; if (FAM[k] === FAM[m]) fam += 1;
    let whole = true; for (let b = -2; b <= 2 && whole; b += 1) for (let e = -2; e <= 2; e += 1) if (t.kind[c + b * G + e] !== k) { whole = false; break; } if (whole) { big += 1; if (FAM[k] === FAM[m]) stays += 1; }
    if (k === K.WATER) { river += 1; let near = false; for (let b = -4; b <= 4 && !near; b += 1) for (let e = -4; e <= 4; e += 1) { const o = d + b * G + e; if (o >= 0 && o < G * G && isWet(u.kind[o])) { near = true; break; } } if (near) kept += 1; }
    if (!isWet(k) && !isWet(m)) { dry += 1; off += Math.abs(t.plain[c] - u.plain[d]); }
  }
  const pc = (x, y) => (y === 0 ? '-' : (100 * x / y).toFixed(0) + '%'); rows.push({ 'cell (radians)': cellOf(n).toExponential(1), 'and half that': '', SAME: pc(same, all), FAMILY: pc(fam, all), 'STAYS (wide pieces)': pc(stays, big), RIVER: pc(kept, river), 'river samples': river, 'HILL (steps off)': (off / Math.max(1, dry) / 0.42).toFixed(3) }); console.log(JSON.stringify(rows[rows.length - 1]));
}
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'one-land.json'), JSON.stringify(rows, null, 1)); console.table(rows);
