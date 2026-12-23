/*
 * STRAIGHT EDGES, found with no eye: the outline of a picture (a grid of numbers cut at a level) is walked round, and its longest straight piece is
 * measured against how wide the lump it belongs to is.
 *   straightest(field, n, level, suns) -> { share, long, wide, line }: the worst outline's longest straight piece over its lump's width (over 1: straight for longer than it is wide)
 * STRAIGHT: no point of it farther from the line between its ends than `OFF` of its own length (or `DOT` of a dot): so it is asked the same of small and great, and
 * ripples do not hide a cut. Nothing round is ever straight so: of a small ball's edge under half its width, of a great one's a fifth. A lump's WIDTH: the mean length of the lines through it, pi x area / outline
 * (Cauchy). Pieces that point at a sun are left out: the edge of a shadow is straight in truth.
 */
const { runs } = require('./drawn.cjs');
const OFF = 0.035;
const DOT = 0.55;
/** How much the picture changes across it, two and a half dots either side (of the most there is). */
const SHARP = 0.3;
/** Lumps with less outline than this, or thinner (a thread is long and thin in truth), are not asked (dots). */
const LEAST = 50;
const THREAD = 9;
/** The outlines of `field` (n x n) at `level`, each a ring of points between the dots, in dots. */
function outlines(field, n, level) {
  const at = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : field[j * n + i]);
  const next = new Map(), key = (h, i, j) => (j + 1) * (n + 3) * 2 + (i + 1) * 2 + h, points = new Map();
  // (h 0: between (i, j) and (i + 1, j); 1: between (i, j) and (i, j + 1).)
  const cut = (h, i, j) => { const k = key(h, i, j); if (!points.has(k)) { const a = at(i, j), b = h === 0 ? at(i + 1, j) : at(i, j + 1), t = (level - a) / (b - a); points.set(k, h === 0 ? [i + t, j] : [i, j + t]); } return k; };
  for (let j = -1; j < n; j += 1) for (let i = -1; i < n; i += 1) {
    const [a, b, c, d] = [at(i, j) >= level, at(i + 1, j) >= level, at(i + 1, j + 1) >= level, at(i, j + 1) >= level], word = Number(a) | (b << 1) | (c << 2) | (d << 3);
    if (word === 0 || word === 15) continue;
    const [top, right, low, left] = [() => cut(0, i, j), () => cut(1, i + 1, j), () => cut(0, i, j + 1), () => cut(1, i, j)];
    // (What is in lies on the right hand.)
    const go = (p, q) => next.set(p(), q());
    if (word === 1) go(top, left); else if (word === 2) go(right, top); else if (word === 3) go(right, left); else if (word === 4) go(low, right); else if (word === 5) { go(top, left); go(low, right); }
    else if (word === 6) go(low, top); else if (word === 7) go(low, left); else if (word === 8) go(left, low); else if (word === 9) go(top, low); else if (word === 10) { go(right, top); go(left, low); }
    else if (word === 11) go(right, low); else if (word === 12) go(left, right); else if (word === 13) go(top, right); else go(left, top);
  }
  const rings = [];
  while (next.size > 0) { const ring = []; let k = next.keys().next().value; while (next.has(k)) { ring.push(points.get(k)); const to = next.get(k); next.delete(k); k = to; } if (ring.length > 3) rings.push(ring); }
  return rings;
}
function straightest(field, n, level, suns = []) {
  let worst = { share: 0, long: 0, wide: 0, line: null };
  for (const ring of outlines(field, n, level)) {
    let [area, round] = [0, 0];
    ring.forEach(([x, y], k) => { const [p, q] = ring[(k + 1) % ring.length]; area += (x * q - p * y) / 2; round += Math.hypot(p - x, q - y); });
    if (round < LEAST) continue;
    const wide = (Math.PI * Math.abs(area)) / round, m = ring.length;
    if (wide < THREAD) continue;
    const off = (from, by) => { const [ax, ay] = ring[from % m], [bx, by2] = ring[(from + by) % m], l = Math.hypot(bx - ax, by2 - ay); if (l <= worst.share * wide) return Infinity; const most = Math.max(DOT, OFF * l); for (let k = 1; k < by; k += 1) { const [x, y] = ring[(from + k) % m]; if (Math.abs((x - ax) * (by2 - ay) - (y - ay) * (bx - ax)) / l > most) return Infinity; } return l; };
    for (let from = 0; from < m; from += 2) for (let by = Math.max(8, Math.floor(worst.share * wide)); by < Math.min(m - 1, 220); by += 2) {
      const long = off(from, by);
      if (long === Infinity) continue;
      const [a, b] = [ring[from], ring[(from + by) % m]];
      const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      if (suns.some(([x, y]) => Math.abs((x - cx) * uy - (y - cy) * ux) < 0.17 * Math.hypot(x - cx, y - cy))) continue;
      // (A cut is sharp: glow that thins away along a line is no edge.)
      let step = 0;
      for (let k = 1; k < 12; k += 1) { const [x, y] = [a[0] + ((b[0] - a[0]) * k) / 12, a[1] + ((b[1] - a[1]) * k) / 12], q = (s) => field[Math.max(0, Math.min(n - 1, Math.round(y + ux * s))) * n + Math.max(0, Math.min(n - 1, Math.round(x - uy * s)))]; step += Math.abs(q(2.5) - q(-2.5)) / 11; }
      if (step < SHARP) continue;
      worst = { share: long / wide, long, wide, line: [a, b] };
    }
  }
  return worst;
}
/** Each cloud from three sides: its straightest edge over its lump's width (`share`), and how drawn out its light is (`runs`, `drawn.cjs`: the mean of the three). `clouds`: as `deal` gives them; `L`: a loader. */
function measured(L, clouds, side = 48, n = 110, gas = false) {
  const V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts');
  // (`gas`: only how drawn out, and of the cloud's own gas, without the fine folds NEBULA LOOK reads into it as it is looked at (`folds.ts`): so small, and running every way among
  // themselves, they say nothing of what the great eddies drew. With them the same clouds are 0.33.)
  const { LOOK } = L.of('starfieldplus/nebula/march.ts'), was = { ...LOOK };
  if (gas) Object.assign(LOOK, { folds: 0, threads: 0, faces: 0 });
  const inks = { eye: LY.eyeOf('natural', Object.fromEntries(E.DYES.map((name) => [name, 0xffffffff]))), ground: 0, expose: 1 }, seen = KP.newSight();
  const all = clouds.map(({ suns, ...making }, c) => {
    const lamps = suns.map(([x, y, z, heat, power]) => ({ x, y, z, heat, power })), on = lamps.map(() => true), v = V.finish(M.makeNebula({ ...making, lamps, side }));
    V.finish(V.lightVolume(v, 0.2 + (c % 4) * 0.2));
    let [share, drawn] = [0, 0];
    for (const [yaw, up] of [[0.5, 0.1], [2.1, -0.1], [3.9, 0.4]]) {
      const [x, y, z] = [3 * Math.cos(up) * Math.sin(yaw), 3 * Math.sin(up), 3 * Math.cos(up) * Math.cos(yaw)], f = KP.outside(x, y, z, n), dust = new Float32Array(n * n), light = new Float32Array(n * n);
      for (let j = 0, at = 0; j < n; j += 1) for (let i = 0; i < n; i += 1, at += 1) {
        const a = f.left + ((i + 0.5) / n) * f.wide, b = f.low + ((j + 0.5) / n) * f.high, u = 1 / Math.sqrt(1 + a * a + b * b);
        KP.sight([{ v, on, x, y, z }], (f.nx + f.rx * a + f.ux * b) * u, (f.ny + f.uy * b) * u, (f.nz + f.rz * a + f.uz * b) * u, 0.5, inks, 1, seen);
        dust[at] = seen.hides;
        light[at] = seen.most;
      }
      const seenAt = lamps.map((s) => { const [p, q, r] = [s.x - x, s.y - y, s.z - z], ahead = p * f.nx + q * f.ny + r * f.nz; return [(((p * f.rx + r * f.rz) / ahead - f.left) / f.wide) * n - 0.5, (((p * f.ux + q * f.uy + r * f.uz) / ahead - f.low) / f.high) * n - 0.5]; });
      if (!gas) share = Math.max(share, straightest(dust, n, 0.5, seenAt).share, straightest(light, n, 0.3, seenAt).share);
      drawn += runs(light, n) / 3;
    }
    return { share, runs: drawn };
  });
  Object.assign(LOOK, was);
  return all;
}
/** The clouds asked: 240 of sixteen galaxies' own, of every kind (`deal.cjs` wrote them down). */
const deal = () => JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'clouds.json'), 'utf8'));
module.exports = { outlines, straightest, measured, deal };
/* By itself: how many of the 240, by kind, and how drawn out: node Temp/NEBULAE/straight.cjs [tree=<a folder with app/lib>] [kinds=birth,dark,...] [side=48] [dots=110] */
if (require.main === module) {
  const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), L = require('./loader.cjs').loader(opt.tree ?? require('node:path').join(__dirname, '..', '..')), all = deal();
  for (const kind of (opt.kinds ?? 'birth,dark,reflection,planetary,remnant').split(',')) {
    const clouds = all.filter((c) => c.kind === kind), found = measured(L, clouds, Number(opt.side ?? 48), Number(opt.dots ?? 110)), shares = found.map((f) => f.share);
    console.log(`${kind}, ${clouds.length}: ${[1, 1.5, 2, 2.5].map((m) => `${shares.filter((s) => s > m).length} over ${m}`).join(', ')}; the straightest ${shares.map((s, k) => [s, clouds[k].seed]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([s, seed]) => `${seed} (${s.toFixed(1)})`).join(', ')}; drawn out ${(found.reduce((a, f) => a + f.runs, 0) / found.length).toFixed(3)}`);
  }
}
