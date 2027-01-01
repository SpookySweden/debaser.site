/*
 * Does a ring visibly flow, and quicker inside? The heaviest holes that stand alone and feed, near by, the camera held on each, two seconds at 30 pictures a second (a minute of the hour is ten seconds), WITHOUT the rim's dots (it stands still by its nature). Every cell of the picture is given its place in the
 * ring (the ring's own plane, thrown onto the picture and bent as its stars are); in each of three bands the light by angle is held against itself a few pictures later, turned: the turn that fits best is the speed one sees. `fits`: how well (1: all of it goes round);
 * `uneven`: how lumpy it is, for an even ring turns unseen.
 *   node Temp/black-holes/flows.cjs <universe> <minute> [zoom]
 */
'use strict';
const { page, w, h } = require('./kit.cjs');
const [N, M, Z = 5.5] = process.argv.slice(2).map(Number);
const p = page(true, N, M - 0.02);
const O = p.own.lib('cyclical/one-hole.ts');
const { bendOf } = p.own.lib('cyclical/one-hole-light.ts');
O.RIM.light = 0;
const { cycle, rails } = p.state.cosmos;
p.go(M - 0.01, null);
const holes = [...rails.holeMass].map((m, k) => k).filter((k) => rails.holeMass[k] > 1).sort((a, b) => rails.holeMass[b] - rails.holeMass[a]);
const BANDS = [[1.45, 1.8], [1.8, 2.3], [2.3, 3]];
const PARTS = 120;
let done = 0;
for (const k of holes) {
  if (done >= 3) break;
  const cam = () => ({ x: rails.holeX[k], y: rails.holeY[k], z: Z });
  p.go(M, cam());
  const at = p.map.LAST.shown.map((s) => s.rings[0]?.hole).filter((x) => x !== undefined && Math.hypot(x.x - w / 2, x.y - h / 2) < 8)[0];
  if (at === undefined || at.pair != null || at.r < 9) continue;
  done += 1;
  const { plane: f, r } = at;
  const room = O.roomAt(r);
  // (Which band and which part of the way round each cell shows: the near half of the ring lies over the far one.)
  const cells = new Map();
  for (const front of [false, true]) for (let n = 0; n < 1440; n += 1) for (let rho = BANDS[0][0]; rho < BANDS[2][1]; rho += 0.4 / r) {
    const [a, b] = [rho * O.cosTurn(n / 1440), rho * O.sinTurn(n / 1440)];
    const [x, y, z] = [a * f.ax + b * f.bx, a * f.ay + b * f.by, a * f.az + b * f.bz];
    if (z >= 0 !== front) continue;
    const beta = Math.hypot(x, y);
    const R = Math.hypot(beta, z);
    const far = ((beta + Math.sqrt(beta * beta + 4 * bendOf(0.5 - (0.5 * z) / R, R))) / 2) * room * r;
    if (!front && far < r + 1) continue;
    cells.set(Math.floor((y / beta) * far) * 4096 + Math.floor((x / beta) * far), [BANDS.findIndex(([, to]) => rho < to), Math.floor((n * PARTS) / 1440)]);
  }
  const luma = (c) => (3 * (c & 255) + 6 * ((c >>> 8) & 255) + ((c >>> 16) & 255)) / 10;
  const all = [];
  for (let q = 0; q < 60; q += 1) {
    const px = p.go(M + q / 300, cam());
    const now = p.map.LAST.shown.flatMap((s) => s.rings).map((x) => x.hole).filter((x) => Math.hypot(x.x - w / 2, x.y - h / 2) < 8)[0];
    const [cx, cy] = [Math.floor(now.x), Math.floor(now.y)];
    const light = BANDS.map(() => new Float64Array(PARTS));
    const many = BANDS.map(() => new Float64Array(PARTS));
    for (const [key, [band, part]] of cells) {
      const dy = Math.round(key / 4096), dx = key - dy * 4096;
      const [x, y] = [cx + dx, cy + dy];
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      light[band][part] += luma(px[y * w + x]);
      many[band][part] += 1;
    }
    all.push(light.map((row, b) => row.map((v, n) => v / Math.max(1, many[b][n]))));
  }
  const say = BANDS.map(([lo, hi], b) => {
    // (What never moves is taken off: a side that is brighter stays brighter.)
    const mean = new Float64Array(PARTS);
    for (const rows of all) rows[b].forEach((v, n) => { mean[n] += v / all.length; });
    const whole = mean.reduce((s, v) => s + v, 0) / PARTS;
    const rows = all.map((rows) => rows[b].map((v, n) => v - mean[n]));
    let uneven = 0;
    for (const row of rows) uneven += Math.sqrt(row.reduce((s, v) => s + v * v, 0) / PARTS) / rows.length;
    // A turn of `s` parts a second: held against itself 3 to 8 pictures later.
    let [best, turn] = [-2, 0];
    for (let s = -60; s <= 60; s += 0.5) {
      let [top, one, two] = [0, 0, 0];
      for (const later of [3, 5, 8]) for (let q = 0; q + later < rows.length; q += 1) for (let n = 0; n < PARTS; n += 1) {
        const to = n + (s * later) / 30;
        const k0 = Math.floor(to), u = to - k0;
        const v = rows[q + later][((k0 % PARTS) + PARTS) % PARTS] * (1 - u) + rows[q + later][(((k0 + 1) % PARTS) + PARTS) % PARTS] * u;
        top += rows[q][n] * v;
        one += rows[q][n] * rows[q][n];
        two += v * v;
      }
      const c = top / Math.sqrt(one * two);
      if (c > best) [best, turn] = [c, s / PARTS];
    }
    const mid = (lo + hi) / 2;
    return `${lo} to ${hi}: ${Math.abs(turn).toFixed(3)} turns a second (by the law ${O.turning(mid).toFixed(3)}), fits ${best.toFixed(2)}, uneven ${(uneven / whole).toFixed(2)}`;
  });
  console.log(`FLOWS ${N} ${M}:00 hole ${k}, half width ${r.toFixed(0)}: ${say.join(' | ')}`);
}
