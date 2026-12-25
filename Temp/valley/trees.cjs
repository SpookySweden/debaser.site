// ONE VALLEY: BUSHES AND TREES, grown and not drawn. One kind, a tree of wet ground such as an alder: where it stands well it is a tree, where it is crowded, dry or young it is a bush.
//   stand(land)      who stands where: a seed in every square of 4 m; whether it came up goes by water, soil, slope and the river's floods; how old it is by its own number; who stands in a bigger one's shade stays small or is gone.
//   grow(tree, near) one of them, year by year: each bud asks how much light comes to it past everything over it; what light a branch earns decides how much it may grow; a branch that earns too little is let go. It turns to the light, and the
//                    wind bends it. (After Palubicki and others, "Self-organizing tree models for image synthesis", 2009: the published way, our own sums: only + - * / and the root.)
const { rnd, hash, clamp, smooth, noise } = require('./num.cjs');
const NET = 4, WAYX = [1, 12 / 13, 4 / 5, 8 / 17, 0, -8 / 17, -4 / 5, -12 / 13, -1, -12 / 13, -4 / 5, -8 / 17, 0, 8 / 17, 4 / 5, 12 / 13], WAYY = [0, 5 / 13, 3 / 5, 15 / 17, 1, 15 / 17, 3 / 5, 5 / 13, 0, -5 / 13, -3 / 5, -15 / 17, -1, -15 / 17, -3 / 5, -5 / 13];
const T = 9; // (numbers a tree: x, y, z, years, how high it will be, how wide its crown, its own number, 1 dead, water)

function stand(land) {
  if (land.W.life < 3) return new Float64Array(0);
  const { L } = land, seed = land.seed, HALF = 1180, n = Math.floor((2 * HALF) / NET), o = {}, at = new Map(), all = [];
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
    const r = rnd(i, j, seed + 701), x = -HALF + (i + 0.1 + 0.8 * rnd(i, j, seed + 702)) * NET, y = -HALF + (j + 0.1 + 0.8 * rnd(i, j, seed + 703)) * NET; if (r > 0.5) continue; // (Half the seeds never come up anywhere.)
    const c = land.channel(x, y), beside = c.reach >= 0; land.matter(x, y, o); if (o.soil < 0.22 || o.snow > 0.2 || (beside && land.wetAt(x, y) > -0.4)) continue;
    const a = land.high(x + 1.5, y) - land.high(x - 1.5, y), b = land.high(x, y + 1.5) - land.high(x, y - 1.5), steep = Math.sqrt(a * a + b * b) / 3; if (steep > 0.85) continue;
    // (Seeds come with the water and with each other: groves, and gaps between them. Beside running water every other one that can; in wet hollows of the slopes some; elsewhere one here and there.)
    const grove = noise(x / 47, y / 47, seed + 704) + 0.5 * noise(x / 17, y / 17, seed + 705), near = beside ? 1 : 0, wet = smooth((o.wet - 0.42) / 0.3) * (1 - 0.75 * smooth((o.wet - 0.86) / 0.1)), slope = smooth((steep - 0.14) / 0.2);
    const come = 0.55 * (near * smooth((grove + 0.5) / 0.5) * 0.95 + slope * wet * smooth((grove - 0.05) / 0.4) * 0.8 + (1 - slope) * wet * smooth((grove - 0.62) / 0.3) * 0.5 + 0.006); if (r > come) continue;
    const luck = rnd(i, j, seed + 706), years = 4 + Math.floor(15 * luck * (0.55 + 0.45 * rnd(i, j, seed + 707))), good = clamp(0.5 + 0.5 * wet + 0.25 * near) * clamp(0.45 + o.soil), high = (0.75 + years * 0.58) * good;
    const t = { x, y, z: land.ground(x, y).z, years, high, wide: high * 0.36 + 0.35, no: hash(i, j, seed + 708) & 0xffffff, dead: years > 13 && rnd(i, j, seed + 709) < 0.16 ? 1 : 0, wet: good, i, j }; at.set(j * n + i, t); all.push(t);
  }
  // (The bigger ones first: whoever stands under one of them is kept small, and right beneath it does not live.)
  all.sort((a, b) => b.high - a.high || a.no - b.no); const out = [];
  for (const t of all) { let shade = 0; for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) { const q = at.get((t.j + b) * n + t.i + a); if (!q || q === t || !q.lives || q.dead) continue; const d = Math.sqrt((q.x - t.x) * (q.x - t.x) + (q.y - t.y) * (q.y - t.y)); shade = Math.max(shade, clamp(1.15 - d / (q.wide + 0.6 * t.wide)) * clamp(q.high / t.high - 0.8)); } if (shade > 0.55) continue; t.lives = true; const k = 1 - 0.6 * shade; t.high *= k; t.wide *= k; t.years = Math.max(4, Math.round(t.years * k)); out.push(t.x, t.y, t.z, t.years, t.high, t.wide, t.no, t.dead, t.wet); }
  void L; return Float64Array.from(out);
}

const G = 36, shadow = new Float32Array(G * G * G);
/** `near`: the crowns round about it (x, y, high over its foot, wide), which take light from it on their side. Gives branches (x, y, z, r, to x, y, z, r, from the foot) and leaves (x, y, z, way out x, y, z, light, own number). */
function grow(t, near = []) {
  const no = t.no, years = t.years, bush = t.high < 3.4, step = clamp(t.high / 17, 0.13, 0.42), cell = Math.max(0.3, t.high / 24), mid = G / 2; shadow.fill(0);
  const X = [], Y = [], Z = [], DX = [], DY = [], DZ = [], from = [], next = [], side = [], bud = [], axil = [], turnOf = [], gone = [];
  const cellOf = (x, y, z) => { const i = Math.floor(x / cell + mid), j = Math.floor(y / cell + mid), k = Math.floor(z / cell); return i < 0 || j < 0 || k < 0 || i >= G || j >= G || k >= G ? -1 : (k * G + j) * G + i; };
  const shade = (x, y, z, by) => { const i = Math.floor(x / cell + mid), j = Math.floor(y / cell + mid), k = Math.floor(z / cell); let a = by; for (let q = 0; q < 7; q += 1) { const kk = k - q; if (kk < 0) break; if (kk < G) for (let b = Math.max(0, j - q); b <= Math.min(G - 1, j + q); b += 1) for (let c = Math.max(0, i - q); c <= Math.min(G - 1, i + q); c += 1) shadow[(kk * G + b) * G + c] += a; a *= 0.62; } };
  // (Neighbours stand there from the first: their crowns are put into the same air.)
  for (const [nx, ny, high, wide] of near) for (let a = 0; a < 26; a += 1) { const w = (hash(a, no, 721) & 15), r = wide * rnd(a, no, 722), z = high * (0.35 + 0.6 * rnd(a, no, 723)); shade(nx + WAYX[w] * r, ny + WAYY[w] * r, z, 0.16); }
  const lightAt = (x, y, z) => { const k = cellOf(x, y, z); return k < 0 ? 1 : Math.max(0, 1 - shadow[k]); };
  const node = (p, x, y, z, dx, dy, dz, turn) => { const n = X.length; X.push(x); Y.push(y); Z.push(z); DX.push(dx); DY.push(dy); DZ.push(dz); from.push(p); next.push(-1); side.push(-1); bud.push(1); axil.push(1); turnOf.push(turn); gone.push(0); shade(x, y, z, 0.17); return n; };
  /** The way a side shoot sets out: leaned from its branch, the next one always more than a third of a turn round. */
  const sideWay = (n) => { let [ux, uy, uz] = Math.abs(DZ[n]) < 0.9 ? [DY[n], -DX[n], 0] : [1, 0, 0]; let l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l; const vx = DY[n] * uz - DZ[n] * uy, vy = DZ[n] * ux - DX[n] * uz, vz = DX[n] * uy - DY[n] * ux, w = turnOf[n], c = WAYX[w], s = WAYY[w], k = 0.8 + 0.35 * rnd(no, n, 724); const x = DX[n] * 0.72 + (ux * c + vx * s) * k, y = DY[n] * 0.72 + (uy * c + vy * s) * k, z = DZ[n] * 0.72 + (uz * c + vz * s) * k; l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; };
  const stems = bush ? 2 + (no % 4) : no % 5 === 0 ? 2 : 1; const roots = [];
  for (let s = 0; s < stems; s += 1) { const w = (no + s * 6) & 15, out = stems === 1 ? 0.06 : 0.42, l = Math.sqrt(1 + out * out); roots.push(node(-1, WAYX[w] * 0.05 * s, WAYY[w] * 0.05 * s, step * 0.5, (WAYX[w] * out) / l, (WAYY[w] * out) / l, 1 / l, w)); }
  const lead = bush ? 0.5 : 0.545, more = 1.45 + 1.1 * t.wet, Q = [], V = [];
  for (let y = 0; y < years && X.length < 1500; y += 1) {
    const n = X.length; Q.length = n; V.length = n;
    // LIGHT, from the tips to the foot.
    const count = new Int32Array(n); for (let k = n - 1; k >= 0; k -= 1) { if (gone[k]) { Q[k] = 0; continue; } let q = 0; const l = lightAt(X[k], Y[k], Z[k] + cell * 0.6); if (bud[k]) q += l; if (axil[k]) q += l * 0.6; count[k] += 1; if (next[k] >= 0) { q += Q[next[k]]; count[k] += count[next[k]]; } if (side[k] >= 0) { q += Q[side[k]]; count[k] += count[side[k]]; } Q[k] = q; }
    // A BRANCH that earns too little for its length is let go.
    for (let k = 0; k < n; k += 1) if (side[k] >= 0 && count[side[k]] > 3 && Q[side[k]] / count[side[k]] < 0.17) { const drop = [side[k]]; while (drop.length) { const d = drop.pop(); gone[d] = 1; if (next[d] >= 0) drop.push(next[d]); if (side[d] >= 0) drop.push(side[d]); } side[k] = -1; }
    // GROWTH, from the foot to the tips: more to whoever has more light, and a little more to the leader.
    for (const r of roots) V[r] = more * Math.min(Q[r], 90) * (0.85 + 0.3 * rnd(no, y, 725));
    for (let k = 0; k < n; k += 1) {
      if (gone[k]) continue; const v = V[k], l = lightAt(X[k], Y[k], Z[k] + cell * 0.6), qm = next[k] >= 0 ? Q[next[k]] : bud[k] ? l : 0, qs = side[k] >= 0 ? Q[side[k]] : axil[k] ? l * 0.6 : 0, sum = lead * qm + (1 - lead) * qs; if (sum <= 0) continue; const vm = (v * lead * qm) / sum, vs = v - vm;
      const shoot = (p, power, dir) => { const m = Math.min(3, Math.floor(power)); if (m < 1) return -1; const long = step * Math.min(1.25, 0.75 + (power / m) * 0.25); let [first, last, dx, dy, dz] = [-1, p, ...dir];
        for (let a = 0; a < m; a += 1) {
          // (Toward the light: the brightest of the ways about it; a little up; a little with the wind; and its own will.)
          let [best, bx, by, bz] = [-1, 0, 0, 0]; for (let w = 0; w < 10; w += 1) { const q = (w * 2 + (no & 1)) & 15, cx = w < 8 ? WAYX[q] : 0, cy = w < 8 ? WAYY[q] : 0, cz = w < 8 ? 0.35 : 1, li = lightAt(X[last] + (dx + cx) * cell * 1.3, Y[last] + (dy + cy) * cell * 1.3, Z[last] + (dz + cz) * cell * 1.3) + 0.02 * rnd(no + w, last, 726); if (li > best) { best = li; bx = cx; by = cy; bz = cz; } }
          const g = bush ? 0.05 : 0.10, will = 0.26; dx += bx * 0.24 + 0.045 + (rnd(no, last * 3 + a, 727) - 0.5) * will; dy += by * 0.24 + 0.034 + (rnd(no, last * 3 + a, 728) - 0.5) * will; dz += bz * 0.16 + g + (rnd(no, last * 3 + a, 729) - 0.5) * will * 0.7; const l2 = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l2; dy /= l2; dz /= l2;
          const z = Math.max(0.08, Z[last] + dz * long), c = node(last, X[last] + dx * long, Y[last] + dy * long, z, dx, dy, dz, (turnOf[last] + 6 + (hash(no, last, 730) & 1)) & 15); if (first < 0) first = c; else next[last] = c; if (last !== p) bud[last] = 0; last = c;
        } return first; };
      if (next[k] >= 0) V[next[k]] = vm; else if (bud[k] && vm >= 1) { const c = shoot(k, vm, [DX[k], DY[k], DZ[k]]); if (c >= 0) { next[k] = c; bud[k] = 0; } }
      if (side[k] >= 0) V[side[k]] = vs; else if (axil[k] && vs >= 1) { const c = shoot(k, vs, sideWay(k)); if (c >= 0) { side[k] = c; axil[k] = 0; } }
    }
  }
  // HOW THICK: each branch as much wood as all it carries.
  const n = X.length, R2 = new Float64Array(n), twig = 0.0042; for (let k = n - 1; k >= 0; k -= 1) { if (gone[k]) continue; if (R2[k] === 0) R2[k] = twig * twig; if (from[k] >= 0) R2[from[k]] += R2[k] * 1.04; }
  // (It is as high as such a tree is at that age: what it lacks or has too much is a matter of how long its shoots are.)
  let top = 0.1; for (let k = 0; k < n; k += 1) if (!gone[k] && Z[k] > top) top = Z[k]; const size = clamp(t.high / top, 0.6, 1.5);
  const wood = [], leaves = [];
  for (let k = 0; k < n; k += 1) {
    if (gone[k] || (t.dead && R2[k] < twig * twig * 2.5)) continue; const p = from[k], r1 = Math.sqrt(R2[k]) * size, r0 = p < 0 ? r1 * 1.5 : Math.min(Math.sqrt(R2[p]) * size, r1 * 1.5); wood.push(p < 0 ? X[k] * size : X[p] * size, p < 0 ? Y[k] * size : Y[p] * size, p < 0 ? -0.15 : Z[p] * size, r0, X[k] * size, Y[k] * size, Z[k] * size, r1);
    if (t.dead || R2[k] > twig * twig * 9) continue; const li = lightAt(X[k], Y[k], Z[k] + cell * 0.6), many = 2 + (R2[k] < twig * twig * 3 ? 3 : 0); if (li < 0.05) continue;
    for (let q = 0; q < many; q += 1) { const h = hash(no, k * 8 + q, 731), w = h & 15, f = rnd(no, k * 8 + q, 732), out = 0.06 + 0.13 * rnd(no, k * 8 + q, 733), x = X[k] - DX[k] * step * f + WAYX[w] * out, y = Y[k] - DY[k] * step * f + WAYY[w] * out, z = Z[k] - DZ[k] * step * f + 0.05 * (((h >>> 4) & 15) / 15 - 0.3); let [ox, oy, oz] = [x * 0.9 + WAYX[w] * 0.35, y * 0.9 + WAYY[w] * 0.35, (Z[k] - top * 0.42) * 0.8 + 0.5]; const l = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1; leaves.push(x * size, y * size, z * size, ox / l, oy / l, oz / l, li, h & 0xffffff); }
  }
  return { wood, leaves };
}
module.exports = { stand, grow, T };
if (require.main === module) { const land = require('./land.cjs')(require('./make.cjs').kept(3)); let t0 = performance.now(); const S = stand(land); console.log('stand', S.length / T, 'trees', Math.round(performance.now() - t0), 'ms'); const hist = {}; let [w, l, m] = [0, 0, 0]; t0 = performance.now(); for (let k = 0; k < 60; k += 1) { const q = Math.floor((k * S.length) / T / 60) * T, t = { x: S[q], y: S[q + 1], years: S[q + 3], high: S[q + 4], wide: S[q + 5], no: S[q + 6], dead: S[q + 7], wet: S[q + 8] }, g = grow(t); w += g.wood.length / 8; l += g.leaves.length / 8; m = Math.max(m, g.leaves.length / 8); if (k % 6 === 0) console.log(t.years, t.high.toFixed(1), 'wood', g.wood.length / 8, 'leaves', g.leaves.length / 8); void hist; } console.log('a tree', (performance.now() - t0) / 60, 'ms; wood', w / 60, 'leaves', l / 60, m); }
