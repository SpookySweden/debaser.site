/*
 * PROOF 3c, the fall by THE WHOLE's own gravity, made fast (`fall.c`). `gatherAt` as in Temp/WHOLE/nested.cjs: the same ripples from the same numbers, the same steps, the same laws.
 *   node Temp/FAST/fallfast.cjs <out folder> <the options of Temp/WHOLE/fall.cjs> [--long]     (--long: by the old way)
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const N = require('../WHOLE/nested.cjs'), B = require('../WHOLE/fabric.cjs'), { random } = require('../THE-VIEW/load.cjs');
const { R, W, H } = B, TAU = 2 * Math.PI, now = () => performance.now(), gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(TAU * r()), wave = (i, n, span) => (TAU * (i < n / 2 ? i : i - n)) / span;
const flip = (n) => { const bits = Math.log2(n), a = new Int32Array(n); for (let i = 0; i < n; i += 1) { let r = 0; for (let b = 0; b < bits; b += 1) if (i & (1 << b)) r |= 1 << (bits - 1 - b); a[i] = r; } return a; };
function push(re, im, w, h, sx, sy) { const pr = new Float64Array(w * h), pi = new Float64Array(w * h); for (let y = 0; y < h; y += 1) { if (y === h / 2) continue; const ky = wave(y, h, sy); for (let x = 0; x < w; x += 1) { if (x === w / 2) continue; const kx = wave(x, w, sx), k2 = kx * kx + ky * ky, i = y * w + x; if (k2 === 0) continue; const a = re[i] / k2, b = im[i] / k2; pr[i] = -kx * b - ky * a; pi[i] = kx * a - ky * b; } } B.fft(pr, pi, w, h, true); return { x: pr, y: pi, w, h }; }
/** A grid that goes round, asked on a lattice of `n` by `m`: added to `to`. */
function add(a, u0, v0, d, e, n, m, to) { const { w, h } = a, X = new Int32Array(n * 2), F = new Float64Array(n); for (let i = 0; i < n; i += 1) { const u = u0 + i * d, k = Math.floor(u); X[2 * i] = ((k % w) + w) % w; X[2 * i + 1] = (X[2 * i] + 1) % w; F[i] = u - k; } for (let j = 0; j < m; j += 1) { const v = v0 + j * e, k = Math.floor(v), f = v - k, o = (((k % h) + h) % h) * w, q = ((((k + 1) % h) + h) % h) * w; for (let i = 0; i < n; i += 1) { const p = X[2 * i], r = X[2 * i + 1], g = F[i], t = j * n + i; to.x[t] += (a.x[o + p] * (1 - g) + a.x[o + r] * g) * (1 - f) + (a.x[q + p] * (1 - g) + a.x[q + r] * g) * f; to.y[t] += (a.y[o + p] * (1 - g) + a.y[o + r] * g) * (1 - f) + (a.y[q + p] * (1 - g) + a.y[q + r] * g) * f; } } }
function gatherFast(cycle, { place, NX = 1024, M = 512, deep = 3, share = 8, wide = 1, steps = 70, first = 0.03, hairs = B.HAIRS, when, stick = 0, cool = 0.5, /* `RM`: the grid the ripples are dealt on. A coarser run (`M` less) takes the finer run's own ripples and leaves out only what is too small for its dots: so its threads are the same ones. */ RM = M }, out) {
  let t = now(); const took = {}, mark = (k) => { took[k] = (took[k] ?? 0) + now() - t; t = now(); };
  const NY = NX / 2, amp = R.AMP.base * cycle.constants.gravity, L0 = B.finerRipples(cycle, NX, NY, hairs), pushes = [push(L0.re, L0.im, NX, NY, W, H)], smooth = R.SPECTRUM.smooth / R.GW, n0 = R.GW * R.GH, k1 = TAU * hairs.from; let sum = 0;
  for (let iy = 0; iy < R.GH; iy += 1) for (let ix = 0; ix < R.GW; ix += 1) { const kx = wave(ix, R.GW, W), ky = wave(iy, R.GH, H), k2 = kx * kx + ky * ky; if (k2 > 0) sum += R.power(Math.sqrt(k2)) * Math.exp(-k2 * smooth * smooth); }
  const own = []; /* a lattice's own ripples, as much of them as its dots can hold */
  const levels = [{ NX, NY, side: W, sideY: H, qx0: 0, qy0: 0 }];
  for (let k = 1; k <= deep; k += 1) {
    const side = W / share ** k / wide, over = k === 1 ? (Math.PI * NX) / W : (Math.PI * RM) / (side * share), n = RM * RM, re = new Float64Array(n), im = new Float64Array(n), r = random(R.hash(R.CYCLICAL_SEED, 42, cycle.u, cycle.n, k, Math.floor(place.x * 4096), Math.floor(place.y * 4096))); for (let i = 0; i < n; i += 1) re[i] = gauss(r);
    B.fft(re, im, RM, RM); const by = Math.sqrt((((n0 / sum) * n) / n0) * ((W * H) / (side * side)));
    for (let iy = 0; iy < RM; iy += 1) for (let ix = 0; ix < RM; ix += 1) { const kx = wave(ix, RM, side), ky = wave(iy, RM, side), i = iy * RM + ix; if (Math.abs(kx) < over && Math.abs(ky) < over) { re[i] = 0; im[i] = 0; continue; } const kk = Math.sqrt(kx * kx + ky * ky), g = by * Math.sqrt(R.power(kk) * (1 + (kk / k1) ** 2) ** (hairs.more / 2)); re[i] *= g; im[i] *= g; }
    if (RM > M) { const most = (Math.PI * M) / side, a = Float64Array.from(re), b = Float64Array.from(im); for (let iy = 0; iy < RM; iy += 1) for (let ix = 0; ix < RM; ix += 1) if (Math.abs(wave(ix, RM, side)) >= most || Math.abs(wave(iy, RM, side)) >= most) a[iy * RM + ix] = b[iy * RM + ix] = 0; own[k] = push(a, b, RM, RM, side, side); }
    pushes.push(push(re, im, RM, RM, side, side)); levels.push({ NX: M, NY: M, side, sideY: side, qx0: place.x - side / 2, qy0: place.y - side / 2 });
  }
  mark('ripples');
  const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname, 'fall.wasm')))).exports, G = 2 * M, sizes = [[NX, NY], ...Array.from({ length: deep }, () => [G, G])];
  x.begin(Math.max(NX * NY, G * G), place.x, place.y); const at = levels.map((l) => { const n = l.NX * l.NY; l.area = (l.side * l.sideY) / n; const p = x.level(n, l.area); return [...new Uint32Array(x.memory.buffer, p, 6)]; }), tabs = sizes.map(([w, h]) => { const p = x.grid(w, h); return [...new Uint32Array(x.memory.buffer, p, 8)]; });
  const F = (p, n) => new Float32Array(x.memory.buffer, p, n);
  levels.forEach((l, k) => {
    const n = l.NX * l.NY, to = { x: new Float64Array(n), y: new Float64Array(n) }, dx = l.side / l.NX, dy = l.sideY / l.NY, qx = l.qx0 + 0.5 * dx, qy = l.qy0 + 0.5 * dy, next = levels[k + 1], X = F(at[k][0], n), Y = F(at[k][1], n), VX = F(at[k][2], n), VY = F(at[k][3], n), skip = new Uint8Array(x.memory.buffer, at[k][5], n);
    for (let j = 0; j <= k; j += 1) { const p = (j === k && own[k]) || pushes[j], q = levels[j]; add(p, ((qx - q.qx0) / q.side) * p.w - 0.5, ((qy - q.qy0) / q.sideY) * p.h - 0.5, (dx / q.side) * p.w, (dy / q.sideY) * p.h, l.NX, l.NY, to); }
    for (let i = 0; i < n; i += 1) { const u = B.near(qx + (i % l.NX) * dx - place.x, W), v = B.near(qy + ((i / l.NX) | 0) * dy - place.y, H); VX[i] = amp * to.x[i]; VY[i] = amp * to.y[i]; X[i] = B.near(u + first * VX[i], W); Y[i] = B.near(v + first * VY[i], H); skip[i] = next && Math.abs(u) < next.side / 2 && Math.abs(v) < next.side / 2 ? 1 : 0; }
  });
  const order = new Map(); sizes.forEach(([w, h], m) => { for (const [n, k] of [[w, 6], [h, 7]]) { if (!order.has(n)) order.set(n, flip(n)); const a = F(tabs[m][k], 2 * n); for (let i = 0; i < n; i += 1) { a[2 * i] = Math.cos((TAU * i) / n); a[2 * i + 1] = -Math.sin((TAU * i) / n); } } });
  mark('beginnings');
  const middle = (k) => { const l = levels[k], n = l.NX * l.NY, X = F(at[k][0], n), Y = F(at[k][1], n), xs = [], ys = []; for (let i = 0; i < n; i += 37) { xs.push(X[i]); ys.push(Y[i]); } const mid = (a) => Float64Array.from(a).sort()[a.length >> 1], mx = mid(xs), my = mid(ys), far = Float64Array.from(xs, (v, i) => Math.max(Math.abs(v - mx), Math.abs(ys[i] - my))).sort(); return { x: mx, y: my, reach: Math.max(far[(far.length * 0.9) | 0], l.side / 40) }; };
  const marks = when.map((g) => +Math.max(first, g).toFixed(6)), top = Math.max(...marks), stops = [...new Set([...Array.from({ length: steps }, (_, k) => +(first * (top / first) ** ((k + 1) / steps)).toFixed(6)), ...marks])].sort((a, b) => a - b).filter((g) => g > first); let g = first;
  for (const to of stops) {
    const mid = Math.sqrt(g * to), keep = (g / to) ** 1.5, by = (1 - keep) / mid, over = Math.log(to / g); x.drift(mid - g); mark('moving'); let wideOf = 0;
    sizes.forEach(([w, h], m) => {
      let sx = W, sy = H, rs = (1.4 * W) / NX; if (m === 0) x.put(0, -place.x, -place.y, W, H); else { const c = middle(m); sx = sy = Math.min(1.5 * levels[m].side, 2.4 * c.reach); rs = (1.4 * sx) / G; x.put(m, c.x - sx / 2, c.y - sy / 2, sx, sy); }
      const last = m === sizes.length - 1, fw = order.get(w), fh = order.get(h), [kx, ky, ax, ay, bx, b2] = tabs[m].slice(0, 6).map((p, k) => F(p, k & 1 ? h : w));
      for (const [n, f, s, K, A_, B_] of [[w, fw, sx, kx, ax, bx], [h, fh, sy, ky, ay, b2]]) for (let i = 0; i < n; i += 1) { const k = f[i], v = wave(k, n, s); K[i] = v; A_[i] = k === n / 2 ? 0 : last ? 1 : Math.exp(-v * v * rs * rs); B_[i] = k === n / 2 || m === 0 ? 0 : Math.exp(-v * v * wideOf); }
      mark('grids set'); x.lay(m); mark('laying'); x.pull(m); mark('the pull'); wideOf = rs * rs;
    });
    x.kick(keep, by, stick * over, Math.exp(-cool * over)); mark('the kick'); x.drift(to - mid); mark('moving'); g = to;
    marks.forEach((m, k) => { if (m !== to) return; levels.forEach((l, z) => { const n = l.NX * l.NY; l.x = Float64Array.from(F(at[z][0], n), (v) => v + place.x); l.y = Float64Array.from(F(at[z][1], n), (v) => v + place.y); l.vx = F(at[z][2], n).slice(); l.vy = F(at[z][3], n).slice(); l.hot = F(at[z][4], n).slice(); l.skip = new Uint8Array(x.memory.buffer, at[z][5], n).slice(); }); console.log(`GATHERED in ${Object.values(took).reduce((a, b) => a + b, 0).toFixed(0)} ms (${stops.length} steps, ${levels.reduce((a, l) => a + l.NX * l.NY, 0)} dots): ${Object.entries(took).map(([q, v]) => `${q} ${v.toFixed(0)}`).join(' · ')}; memory ${(x.memory.buffer.byteLength / 1048576).toFixed(0)} MB`); out(k, levels); t = now(); });
  }
}
module.exports = { gatherFast };
if (require.main !== module) return;
const RM = Number(process.argv[process.argv.indexOf('--RM') + 1]) || 0, quick = (c, o, f) => gatherFast(c, process.argv.includes('--RM') ? { ...o, RM } : o, f), old = N.gatherAt; N.gatherAt = process.argv.includes('--long') ? (c, o, f) => { const t = now(); let once = true; old(c, o, (k, l) => { if (once) console.log(`GATHERED the old way in ${(now() - t).toFixed(0)} ms`); once = false; f(k, l); }); } : quick;
const out = process.argv[2]; require('../WHOLE/fall.cjs');
// Painted without the galaxies that are dealt onto it, as the other falls here.
fs.rmSync(path.join(out, 'dealt.json'), { force: true }); process.argv = [process.argv[0], 'stills', out, 'woven', out, '384', '2']; require('../WHOLE/stills.cjs'); for (const f of fs.readdirSync(out)) if (f.endsWith('.gz')) fs.rmSync(path.join(out, f));
