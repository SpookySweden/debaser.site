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
  const reach = Math.min(0.7, 70 * cellOf(n)); let all = 0, same = 0, fam = 0, big = 0, stays = 0, grew = 0, river = 0, kept = 0, off = 0, dry = 0; const into = {}; const NAME = Object.fromEntries(Object.entries(K).map(([a, b]) => [b, a]));
  for (let p = 0; p < 1600; p += 1) {
    const a = roll() * 6.283185, r = reach * Math.sqrt(roll()); const q0 = spot.map((v, i) => v + (X[i] * Math.cos(a) + Y[i] * Math.sin(a)) * r), l = Math.hypot(...q0), q = q0.map((v) => v / l);
    const [t, c] = at(n, q), [u, d] = at(n + 1, q); const k = t.kind[c], m = u.kind[d]; all += 1; if (k === m) same += 1; if (FAM[k] === FAM[m]) fam += 1;
    let whole = true; for (let b = -2; b <= 2 && whole; b += 1) for (let e = -2; e <= 2; e += 1) if (t.kind[c + b * G + e] !== k) { whole = false; break; } if (whole) { big += 1; if (FAM[k] === FAM[m]) stays += 1; else { if (m === K.WATER || m === K.MARSH) grew += 1; const e = NAME[k] + ' > ' + NAME[m]; into[e] = (into[e] || 0) + 1; } }
    if (k === K.WATER) { river += 1; let near = false; for (let b = -4; b <= 4 && !near; b += 1) for (let e = -4; e <= 4; e += 1) { const o = d + b * G + e; if (o >= 0 && o < G * G && isWet(u.kind[o])) { near = true; break; } } if (near) kept += 1; }
    if (!isWet(k) && !isWet(m)) { dry += 1; off += Math.abs(t.plain[c] - u.plain[d]); }
  }
  // WHAT IS LOST (THINK GROUND's demand: a share can be high with one lake gone): every piece of water, of land in water, and of each family of cover, of nine samples or more and whole within
  // the maps about the spot, is looked for one scale finer; lost if less than a quarter of its places is still that.
  const lost = { lake: [0, 0], island: [0, 0], wood: [0, 0], open: [0, 0], bare: [0, 0], snow: [0, 0] }; const gone = []; own.faceOf(spot[0], spot[1], spot[2]); const F0 = own.FA[0], A0 = own.FA[1], B0 = own.FA[2]; const V = new Float64Array(3); const k2 = 2 ** n, i0 = Math.floor(((A0 + 1) * k2) / CORE), j0 = Math.floor(((B0 + 1) * k2) / CORE), top = (2 * k2) / CORE;
  for (let j = Math.max(0, j0 - 1); j <= Math.min(top - 1, j0 + 1); j += 1) for (let i = Math.max(0, i0 - 1); i <= Math.min(top - 1, i0 + 1); i += 1) {
    const T = maps.raw(n, F0, i, j), seen = new Uint8Array(G * G); for (let s0 = 0; s0 < G * G; s0 += 1) { if (seen[s0]) continue; const fa = FAM[T.kind[s0]], st = [s0], mine = []; seen[s0] = 1; let rim = false, inWater = true; while (st.length) { const c = st.pop(); mine.push(c); const x = c % G, y = (c / G) | 0; if (x === 0 || y === 0 || x === G - 1 || y === G - 1) { rim = true; continue; } for (const e of [c + 1, c - 1, c + G, c - G]) { if (FAM[T.kind[e]] === fa) { if (!seen[e]) { seen[e] = 1; st.push(e); } } else if (FAM[T.kind[e]] !== 4) inWater = false; } }
      if (rim || mine.length < 9) continue; const m0 = mine[mine.length >> 1], mx = (m0 % G) - M, my = ((m0 / G) | 0) - M; if (mx < 0 || my < 0 || mx >= CORE || my >= CORE) continue; // (Counted once, in the tile its middle lies in.)
      let still = 0, asked = 0; for (const c of mine) { const x = c % G, y = (c / G) | 0; own.facePoint(F0, (i * CORE + x - M + 0.5) / k2 - 1, (j * CORE + y - M + 0.5) / k2 - 1, V); const [u, d] = at(n + 1, [V[0], V[1], V[2]]); asked += 1; if (FAM[u.kind[d]] === fa) still += 1; }
      const name = fa === 4 ? 'lake' : inWater ? 'island' : ['wood', 'open', 'bare', 'snow'][fa]; lost[name][1] += 1; if (still < asked * 0.25) { lost[name][0] += 1; if (gone.length < 6) gone.push(name + ' of ' + mine.length); } }
  }
  const pc = (x, y) => (y === 0 ? '-' : (100 * x / y).toFixed(0) + '%'); rows.push({ 'cell (radians)': cellOf(n).toExponential(1), 'and half that': '', SAME: pc(same, all), FAMILY: pc(fam, all), 'STAYS (wide pieces)': pc(stays, big), 'GREW IN (a river, a marsh)': pc(grew, big), RIVER: pc(kept, river), 'river samples': river, 'HILL (steps off)': (off / Math.max(1, dry) / 0.42).toFixed(3), LOST: Object.entries(lost).filter(([, v]) => v[1] > 0).map(([k, v]) => k + ' ' + v[0] + ' of ' + v[1]).join(', '), gone: gone.join(', '), 'what became what': Object.entries(into).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, b]) => a + ' ' + b).join(', ') }); console.log(JSON.stringify(rows[rows.length - 1]));
}
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'one-land.json'), JSON.stringify(rows, null, 1)); console.table(rows);
