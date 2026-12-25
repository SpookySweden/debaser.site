/* DO THE MAP AND THE WEB LIE ON EACH OTHER? How far each of the map's galaxies is from the nearest lit thread of the web at depth 0, in cells at 600 x 323 (a map is 600 of them wide), the web gathered `GROW` 2 and 1; beside it as many places dealt by dice.
   node --max-old-space-size=6000 Temp/ONE-MORE-ROLL/law.cjs [--n 480] [--minutes 10,20,27,35] [--grow 2,1,1+ (`+`: then drawn together in the two small steps, `web-gather.ts`, as the page's own is: `2+`)] [--deep 0.01 (half the layer about depth 0, map widths)] [--lit 0.12 (that share of the cells is lit: the thickest)] */
'use strict'; { const r = process.argv.indexOf('--reach'); if (r > 0) process.reach = process.argv[r + 1].split(':').map(Number); }
const K = require('../WEB-DEPTH/kit.cjs'), { opt } = K, view = require('../THE-VIEW/load.cjs'), n = Number(opt('n', 480)), W = 600, H = 300, deep = Number(opt('deep', 0.01)), share = Number(opt('lit', 0.12)), minutes = opt('minutes', '10,20,27,35').split(',').map(Number), grows = opt('grow', '2+,1+').split(',');
/** A growth of so much, whatever the page's own is; and whether what has met draws together. */
const grown = (r, g) => ({ ...r, amp: (r.amp * g) / K.lib('cyclical/web-cloth.ts').GROW }), draws = (on) => { const { reach } = K.lib('cyclical/web-gather.ts').TOGETHER; reach.splice(0, 9, ...(on ? process.reach ?? [3, 2] : [])); };
const ripples = K.ripples(n), centre = K.centre(n);
/** How thick the web lies about depth 0 in each cell (1: even), by the block's own cloth, laid piece by piece between its dots. */
function layer(C, minute, grow, steps, half = deep, more = 3, own = null) {
  draws(steps); const l = K.lib('cyclical/web-ripples.ts').LATTICES[1], { off } = own === null ? C.gatherLattice(grown(ripples, grow), 1, minute, null) : { off: own }; const [X, Y, Z] = l.dim, a = new Float32Array(W * H), to = l.cell / 256, near = Math.ceil(half / l.cell) + 40;
  for (let z = Z / 2 - near; z < Z / 2 + near; z += 1) for (let y = 0; y < Y; y += 1) for (let x = 0; x < X; x += 1) {
    const id = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => ((((z + (q >> 2) + Z) % Z) * Y + ((y + ((q >> 1) & 1)) % Y)) * X + ((x + (q & 1)) % X)) * 3), lo = Math.min(...id.map((i) => off[i + 2])), hi = Math.max(...id.map((i) => off[i + 2])), z0 = l.from[2] + z * l.cell; if (z0 + hi * to + l.cell < -half || z0 + lo * to > half) continue;
    for (let s = 0; s < more ** 3; s += 1) { const u = [(s % more) / more, (((s / more) | 0) % more) / more, ((s / more / more) | 0) / more], p = [0, 0, 0]; for (let q = 0; q < 8; q += 1) { const w = (q & 1 ? u[0] : 1 - u[0]) * ((q >> 1) & 1 ? u[1] : 1 - u[1]) * (q >> 2 ? u[2] : 1 - u[2]); for (let c = 0; c < 3; c += 1) p[c] += w * off[id[q] + c]; }
      const pz = z0 + u[2] * l.cell + p[2] * to; if (Math.abs(pz) > half) continue; const px = ((((l.from[0] + (x + u[0]) * l.cell + p[0] * to) * W) % W) + W) % W, py = ((((l.from[1] + (y + u[1]) * l.cell + p[1] * to) * W) % H) + H) % H; a[Math.floor(py) % H * W + Math.floor(px) % W] += 1; }
  }
  // (Softened by a cell each way: single points are no holes in a thread.)
  const b = new Float32Array(W * H); let all = 0; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let s = 0; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) s += a[((y + j + H) % H) * W + ((x + i + W) % W)] * (2 - Math.abs(i)) * (2 - Math.abs(j)); b[y * W + x] = s / 16; all += s / 16; } for (let i = 0; i < b.length; i += 1) b[i] *= b.length / all; return b;
}
const cut = (a, part) => Float32Array.from(a).sort()[Math.floor(a.length * (1 - part))];
/** From every cell to the nearest lit one, round and round. */
function far(lit) { const at = [], R = 60; for (let y = -R; y <= R; y += 1) for (let x = -R; x <= R; x += 1) if (Math.hypot(x, y) <= R) at.push([Math.hypot(x, y), x, y]); at.sort((p, q) => p[0] - q[0]); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y); for (const [d, i, j] of at) if (lit[(((Y + j) % H + H) % H) * W + ((X + i) % W + W) % W]) return d; return R; }; }
const says = (l) => { l.sort((a, b) => a - b); return `${l[l.length >> 1].toFixed(1).padStart(5)} ${l[Math.floor(l.length * 0.9)].toFixed(1).padStart(5)}`; };
/** The map's galaxies at a minute, as the page has them, in map widths. */
function galaxies(minute) { const R = K.lib('cyclical/rails.ts'), cycle = R.makeCycle(0, n), s = R.stateAt(cycle, minute / 60), out = []; for (let i = 0; i < cycle.matter.n; i += 1) if (s.matterIn[i] !== 1) out.push([s.matterX[i], s.matterY[i]]); return { list: out, all: cycle.matter.n }; }
module.exports = { n, W, H, layer, cut, far, galaxies, ripples, centre, K, opt, view };
if (require.main === module) {
  console.log(`cycle ${n}, the web within ${deep} map widths of depth 0, the thickest ${share * 100} in 100 of the cells lit; the middle galaxy and nine in ten, in cells\nminute  growth  galaxies      by dice       lit from (1: even)   of the web's matter there   of the galaxies on a lit cell`);
  const G = new Map(minutes.map((m) => [m, galaxies(m)]));
  for (const g of grows) { const C = K.lib('cyclical/web-cloth.ts'); for (const minute of minutes) { const a = layer(C, minute, parseFloat(g), g.endsWith('+')), t = cut(a, share), lit = a.map((v) => (v >= t && v > 0 ? 1 : 0)), d = far(lit), r = view.random(5), { list } = G.get(minute), mine = list.map(([x, y]) => d(x * W, y * W)), on = mine.filter((v) => v === 0).length / mine.length; let sum = 0, all = 0; a.forEach((v, i) => { all += v; sum += lit[i] * v; }); console.log(`${String(minute).padStart(5)}  ${g.padStart(5)}   ${says(mine)}   ${says(list.map(() => d(r() * W, r() * H)))}   ${t.toFixed(2).padStart(6)}   ${(100 * sum / all).toFixed(0).padStart(12)} in 100   ${(100 * on).toFixed(0).padStart(12)} in 100   (${list.length} galaxies out)`); } }
}
