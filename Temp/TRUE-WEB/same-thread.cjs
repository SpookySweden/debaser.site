/* FAR AND NEAR: is a thread of the one-step web the same thread under gravity? See MISS.md.
   node --max-old-space-size=9000 Temp/TRUE-WEB/same-thread.cjs --n 670 [--minutes 27] [--places 3] [--deep 4] [--steps 24] [--share 0.4] [--dots 900000] [--tame 0] [--planted 1] [--out dir] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), K = require('./kit.cjs');
const { site, web, opt, at, say } = K, R = site('rails'), BL = site('block-life'), RI = web('web-ripples'), H = web('web-hull'), Z = web('web-zoom'), C = web('web-cloth');
const n = +opt('n', 670), deep = +opt('deep', 4), many = +opt('places', 3), steps = +opt('steps', 24), planted = +opt('planted', 0), dots = +opt('dots', 900000), strength = +opt('share', 0.4) / 0.4;
const tame = +opt('tame', 0); Z.FALL.tame = tame;
const cycle = R.makeCycle(0, n), m = cycle.matter, rip = RI.makeRipples(cycle); say('ripples of', n);
const other = planted ? RI.makeRipples(R.makeCycle(0, n + 1)) : rip;
const room = Z.newRoom(1024), law = Z.lawOf(rip.at[2], rip.amp, (k) => R.hash(R.CYCLICAL_SEED, 53, 0, n, k), room);
const SIZE = [1, 0.5, 0.5], L = RI.LATTICES[2], [nx, ny, nz] = L.dim, near = (d, s) => d - s * Math.round(d / s), fold = (v, s) => ((v % s) + s) % s;
const Q = new Float64Array(m.n * 3); for (let i = 0; i < m.n; i++) { Q[i * 3] = m.qx[i]; Q[i * 3 + 1] = m.qy[i]; Q[i * 3 + 2] = BL.standOf(0, n, i)[0]; }
/** The one-step web: how far what began at q has gone. */
function hullAt(top, from = other) {
  const g = H.gatherAtOnce(from.at[2], (top * from.amp) / (L.cell * L.cell), L, L.reach, C.KEEP.room), off = g.off, F = L.cell / H.FINE;
  const go = (x, y, z, o) => { const u = fold(x, 1) / L.cell, v = fold(y, 0.5) / L.cell, w = fold(z + 0.25, 0.5) / L.cell, a = Math.floor(u), b = Math.floor(v), c = Math.floor(w), fu = u - a, fv = v - b, fw = w - c; o[0] = o[1] = o[2] = 0;
    for (let q = 0; q < 8; q++) { const j = ((((c + (q >> 2)) % nz) * ny + ((b + ((q >> 1) & 1)) % ny)) * nx + ((a + (q & 1)) % nx)) * 3, s = (q & 1 ? fu : 1 - fu) * ((q >> 1) & 1 ? fv : 1 - fv) * (q >> 2 ? fw : 1 - fw) * F; o[0] += off[j] * s; o[1] += off[j + 1] * s; o[2] += off[j + 2] * s; } return o; };
  return { go, far: g.far };
}
/** A gravity run asked the same: NaN where it doesn't hold that piece. */
function asker(run) {
  const wide = run.d * run.r, per = SIZE.map((s) => Math.round(s / wide)), ids = new Map(), key = (a, b, c) => ((a + 1e5) * 2e5 + (b + 1e5)) * 2e5 + (c + 1e5); for (let i = 0; i < run.count / run.r ** 3; i++) ids.set(key(run.q[i * 3], run.q[i * 3 + 1], run.q[i * 3 + 2]), i);
  return (x, y, z, o) => { const s = [x, y, z].map((v) => Math.floor(v / run.d)), p = s.map((v) => Math.floor(v / run.r)), sub = s.map((v, c) => v - p[c] * run.r);
    for (let w = 0; w < 27; w++) { const e = [(w % 3) - 1, (Math.floor(w / 3) % 3) - 1, Math.floor(w / 9) - 1], id = ids.get(key(p[0] + e[0] * per[0], p[1] + e[1] * per[1], p[2] + e[2] * per[2])); if (id === undefined) continue;
      const j = (id * run.r ** 3 + (sub[2] * run.r + sub[1]) * run.r + sub[0]) * 4; for (let c = 0; c < 3; c++) o[c] = run.dots[j + c] + run.middle[c] - ((s[c] + e[c] * per[c] * run.r) + 0.5) * run.d; return o; }
    o[0] = NaN; return o; };
}
const began = (run, f) => { const { q, r, d } = run; for (let i = 0, j = 0; i < q.length; i += 3) for (let z = 0; z < r; z++) for (let y = 0; y < r; y++) for (let x = 0; x < r; x++, j++) f(j, (q[i] * r + x + 0.5) * d, (q[i + 1] * r + y + 0.5) * d, (q[i + 2] * r + z + 0.5) * d); };
/** A box of squares, closed round or not, laid with dots, softened 1 2 1. */
function soften(a, dim, times = 1) { for (let t = 0; t < times; t++) for (const [s, k] of [[1, dim[0]], [dim[0], dim[1]], [dim[0] * dim[1], dim[2]]]) { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { const c = Math.floor(i / s) % k; o[i] = (a[c === k - 1 ? i - (k - 1) * s : i + s] + 2 * a[i] + a[c === 0 ? i + (k - 1) * s : i - s]) / 4; } a = o; } return a; }
const alike = (a, b, use) => { let c = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0; for (let i = 0; i < a.length; i++) if (use === null || use[i]) { const u = Math.log(a[i] + 0.1), v = Math.log(b[i] + 0.1); c++; x += u; y += v; xx += u * u; yy += v * v; xy += u * v; } return (xy / c - (x * y) / c / c) / Math.sqrt((xx / c - (x / c) ** 2) * (yy / c - (y / c) ** 2)); };
const r1 = (v, d = 1) => +v.toFixed(d), results = [];
{ // The ruler itself: at hardly any growth nothing has met, so both laws must say the same.
  for (const [name, steps0] of [['straight on', [0.01999, 0.02]], ['grown from 0.06 of it', Array.from({ length: 13 }, (_, s) => 0.02 * 0.06 ** (1 - s / 12))]]) { const top = 0.02, far = hullAt(top, rip), run = Z.wholeRun(law, steps0, 256), ask = asker(run), a = [0, 0, 0], b = [0, 0, 0], off = []; let ab = 0, aa = 0; for (let i = 0; i < m.n; i += 3) { far.go(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2], a); ask(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2], b); off.push(480 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); for (let c = 0; c < 3; c++) { ab += a[c] * b[c]; aa += a[c] * a[c]; } } say(`the ruler, ${name}: apart, middle`, r1(at(off, 0.5), 3), 'nine in ten', r1(at(off, 0.9), 3), 'cells; gravity goes', r1(ab / aa, 3), 'as far'); results.push({ n, tame, ruler: name, middle: r1(at(off, 0.5), 3), asFar: r1(ab / aa, 3) }); } }
for (const minute of String(opt('minutes', '27')).split(',').map(Number)) {
  const top = C.movesAt(minute) * strength, gs = Array.from({ length: steps + 1 }, (_, s) => top * 0.06 ** (1 - s / steps));
  let t = performance.now(); const far = hullAt(top); say(`minute ${minute}: the one step ${r1((performance.now() - t) / 1000)} s, farthest ${r1(far.far)} of ${L.reach} squares`);
  t = performance.now(); const whole = Z.wholeRun(law, gs, 256); say(`gravity, the whole block ${r1((performance.now() - t) / 1000)} s`);
  const a = [0, 0, 0], b = [0, 0, 0], ask1 = asker(whole), F = new Float64Array(m.n * 3), G = new Float64Array(m.n * 3), apart = [];
  for (let i = 0; i < m.n; i++) { far.go(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2], a); ask1(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2], b); for (let c = 0; c < 3; c++) { F[i * 3 + c] = Q[i * 3 + c] + a[c]; G[i * 3 + c] = Q[i * 3 + c] + b[c]; } apart.push(480 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
  // Threads of each, on squares of 1/128 and 1/256 of a map.
  const dim = [128, 64, 64], lay = (f) => { const o = new Float32Array(dim[0] * dim[1] * dim[2]); began(whole, (j, x, y, z) => { const p = f(j, x, y, z); o[(Math.floor(fold(p[2] + 0.25, 0.5) * 128) % 64) * 8192 + (Math.floor(fold(p[1], 0.5) * 128) % 64) * 128 + (Math.floor(fold(p[0], 1) * 128) % 128)] += 1 / 8; }); return soften(o, dim); };
  const fp = [0, 0, 0], farLaid = lay((_, x, y, z) => { far.go(x, y, z, fp); fp[0] += x; fp[1] += y; fp[2] += z; return fp; }), gravLaid = lay((j) => { for (let c = 0; c < 3; c++) fp[c] = whole.dots[j * 4 + c] + whole.middle[c]; return fp; });
  const cf = at(farLaid, 0.9), cg = at(gravLaid, 0.9), sq = (P, i) => (Math.floor(fold(P[i * 3 + 2] + 0.25, 0.5) * 128) % 64) * 8192 + (Math.floor(fold(P[i * 3 + 1], 0.5) * 128) % 64) * 128 + (Math.floor(fold(P[i * 3], 1) * 128) % 128);
  let inFar = 0, inGrav = 0, both = 0, stands = 0; for (let i = 0; i < m.n; i++) { const u = farLaid[sq(F, i)] > cf, v = gravLaid[sq(G, i)] > cg; inFar += u; inGrav += v; both += u && v; stands += u && gravLaid[sq(F, i)] > cg; }
  const one = { n, tame, steps, minute, planted, depth: 1, middle: r1(at(apart, 0.5), 2), most: r1(at(apart, 0.9), 2), inFar: r1((100 * inFar) / m.n), inGravity: r1((100 * inGrav) / m.n), D: r1((100 * both) / inFar), farPlaceOnGravityThread: r1((100 * stands) / inFar), alike: r1(alike(farLaid, gravLaid, null), 3) }; results.push(one); say(JSON.stringify(one));
  // Ropes with our galaxies on them: galaxies in both webs' threads, dealt by number, no two within a fifth of a map.
  const seeds = []; for (let w = 0; w < 4000 && seeds.length < many; w++) { const i = R.hash(7, 11, n, w) % m.n; if (farLaid[sq(F, i)] > cf && gravLaid[sq(G, i)] > cg && seeds.every((j) => Math.hypot(near(G[i * 3] - G[j * 3], 1), near(G[i * 3 + 1] - G[j * 3 + 1], 0.5), near(G[i * 3 + 2] - G[j * 3 + 2], 0.5)) > 0.2)) seeds.push(i); }
  for (const g of planted ? [] : seeds) { let run = whole, ask = ask1;
    for (let k = 2; k <= deep; k++) { t = performance.now(); ask(Q[g * 3], Q[g * 3 + 1], Q[g * 3 + 2], b); if (b[0] !== b[0]) { say('lost the galaxy'); break; }
      const goal = [0, 1, 2].map((c) => Q[g * 3 + c] + b[c]), ball = 0.68 * 4 ** (1 - k), cell = 4 ** (1 - k) / 480; run = Z.nearer(law, run, goal, ball, gs, dots, [128, 128, 128], true); ask = asker(run); const took = (performance.now() - t) / 1000;
      // Every dot that ends in the ball: where each law puts it, from the middle of the ball.
      const N = run.count, X = [], Y = [], W0 = []; began(run, (j, x, y, z) => { const p = [run.dots[j * 4], run.dots[j * 4 + 1], run.dots[j * 4 + 2]]; if (Math.hypot(...p) > ball) return; far.go(x, y, z, a); X.push(p[0], p[1], p[2]); Y.push(x + a[0] - goal[0] - p[0], y + a[1] - goal[1] - p[1], z + a[2] - goal[2] - p[2]); });
      const cnt = X.length / 3, res = { n, tame, steps, minute, planted, depth: k, galaxy: g, dots: N, inBall: cnt, seconds: r1(took) };
      const tell = (name, list) => { res[name] = [r1(at(list, 0.5), 2), r1(at(list, 0.9), 2)]; };
      const matter = []; for (let i = 0; i < cnt; i += 7) matter.push(Math.hypot(Y[i * 3], Y[i * 3 + 1], Y[i * 3 + 2]) / cell); tell('matter', matter);
      // The galaxies of the map in the ball: the one step, and the coarse gravity run, against this run.
      const ours = []; const hullOff = [], runOff = []; for (let i = 0; i < m.n; i++) { ask(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2], b); if (b[0] !== b[0]) continue; const p = [0, 1, 2].map((c) => near(Q[i * 3 + c] + b[c] - goal[c], SIZE[c])); if (Math.hypot(...p) > ball) continue; const u = [0, 1, 2].map((c) => F[i * 3 + c] - Q[i * 3 + c] - b[c]), v = [0, 1, 2].map((c) => G[i * 3 + c] - Q[i * 3 + c] - b[c]); ours.push([p, u]); hullOff.push(Math.hypot(...u) / cell); runOff.push(Math.hypot(...v) / cell); }
      res.ours = ours.length; tell('B', hullOff); tell('coarseGravity', runOff);
      // The camera goes with its galaxy: one shift for all.
      const mean = [0, 1, 2].map((c) => at(ours.map((o) => o[1][c]), 0.5)); tell('oneShift', ours.map((o) => Math.hypot(...o[1].map((v, c) => v - mean[c])) / cell));
      // C: a smooth shift, over `cells` of the WHOLE MAP (Gaussian, by weight), and how much it stretches.
      for (const cells of [8, 16]) { const s = cells / 480, step = Math.max(s / 2, ball / 30), half = Math.ceil(ball / step) + 2, e = 2 * half + 1, n3 = e * e * e, A = [0, 1, 2, 3].map(() => new Float64Array(n3)), id = (p, c) => Math.floor(p / step + 0.5) + half;
        for (let i = 0; i < cnt; i++) { const j = (id(X[i * 3 + 2]) * e + id(X[i * 3 + 1])) * e + id(X[i * 3]); A[3][j]++; for (let c = 0; c < 3; c++) A[c][j] += Y[i * 3 + c]; }
        const reach = Math.min(half * 2, Math.ceil((3 * s) / step)), ws = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-(((i - reach) * step) ** 2) / (2 * s * s)));
        for (let c = 0; c < 4; c++) for (const st of [1, e, e * e]) { const o = new Float64Array(n3); for (let i = 0; i < n3; i++) { const at0 = Math.floor(i / st) % e; let v = 0; for (let w = -reach; w <= reach; w++) { const to = at0 + w; if (to >= 0 && to < e) v += A[c][i + w * st] * ws[w + reach]; } o[i] = v; } A[c] = o; }
        for (let i = 0; i < n3; i++) for (let c = 0; c < 3; c++) A[c][i] /= A[3][i] || 1;
        const bend = (p) => { const u = p.map((v) => Math.min(e - 1.001, Math.max(0, v / step + half))), f = u.map(Math.floor), o = [0, 0, 0]; for (let q = 0; q < 8; q++) { const d = [q & 1, (q >> 1) & 1, q >> 2], j = ((f[2] + d[2]) * e + f[1] + d[1]) * e + f[0] + d[0], w = d.reduce((v, x, c) => v * (x ? u[c] - f[c] : 1 - u[c] + f[c]), 1); for (let c = 0; c < 3; c++) o[c] += A[c][j] * w; } return o; };
        tell(`C${cells}`, ours.map(([p, u]) => { const s0 = bend(p); return Math.hypot(...u.map((v, c) => v - s0[c])) / cell; }));
        const st = []; for (let i = 0; i < cnt; i += Math.max(1, Math.floor(cnt / 4000))) { const p = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]], J = [0, 1, 2].map((c) => { const u = [...p], v = [...p]; u[c] += step / 2; v[c] -= step / 2; const x = bend(u), y = bend(v); return x.map((q, w) => (q - y[w]) / step + (w === c ? 1 : 0)); });
          let big = 0, small = 9; for (let w = 0; w < 60; w++) { const z = 1 - (2 * (w + 0.5)) / 60, rr = Math.sqrt(1 - z * z), d = [rr * Math.cos(w * 2.39996), rr * Math.sin(w * 2.39996), z], len = Math.hypot(...[0, 1, 2].map((q) => J[0][q] * d[0] + J[1][q] * d[1] + J[2][q] * d[2])); big = Math.max(big, len); small = Math.min(small, len); } st.push(Math.max(big, 1 / Math.max(0.01, small))); }
        res[`stretch${cells}`] = r1(at(st, 0.99), 2); }
      results.push(res); say(JSON.stringify(res)); } } }
if (opt('out')) { fs.mkdirSync(opt('out'), { recursive: true }); fs.writeFileSync(path.join(opt('out'), `same-${n}${planted ? '-planted' : ''}-t${tame}${opt('tag', '')}.json`), JSON.stringify(results, null, 1)); }
