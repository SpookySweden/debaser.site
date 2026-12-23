// PAPER FITS: the land the pictures stand on: LIVING GROUND's second chain (round2.cjs) with its fourth fineness put back for the pictures near the ground, and what
// lies on it as smooth shares, so that a border is a calm line at any fineness.
const fs = require('node:fs'); const path = require('node:path'); const Module = require('node:module');
const G = require('../living-ground/grid.cjs'); const { smooth, clamp, blur } = G;
/** round2.cjs with a fourth fineness, in memory only. */
function chain() {
  const file = path.join(__dirname, '../living-ground/round2.cjs'); let t = fs.readFileSync(file, 'utf8');
  const put = (a, b) => { if (!t.includes(a)) throw new Error('round2: ' + a); t = t.replace(a, () => b); };
  put('const ACROSS = [1, 4, 16];', 'const ACROSS = [1, 4, 16, 64];');
  put("const NAMES = ['WORLD', 'REGION', 'COUNTRY'];", "const NAMES = ['WORLD', 'REGION', 'COUNTRY', 'VALLEY'];");
  put('const ROUNDS = [8, TRY.solves, TRY.solves];', 'const ROUNDS = [8, TRY.solves, TRY.solves, 1];');
  put('const WORTH = [6, TRY.worth, TRY.worth]', 'const WORTH = [6, TRY.worth, TRY.worth, TRY.worth * 0.5]');
  put('[0, 0.0055, 0.0075][l]', '[0, 0.0055, 0.0075, 0.006][l]');
  put('classes: [1, 8]', 'classes: [1, 8, 22]');
  put('great: r.fields[1],', 'great: r.fields[1], main: r.fields[2],');
  put('([0, 7, 2.5][l] * 1300)', '([0, 7, 2.5, 1][l] * 1300)');
  const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(t, file); return m.exports.makeRound;
}
/** What lies on a place, by the contest's numbers: 0 bare soil, 1 crust, 2 moss, 3 grass, 4 needle wood, 5 broadleaf, 6 reed, 7 snow, 8 rock. */
const KINDS = 9; const OF = [0, 1, 2, 3, 4, 5, 6, 7, 0, 8];
function shares(p, N) {
  if (p.fit) return p.fit;
  // (The sea has no say on land: beside it the land's own kinds go on under the water, or every coast would have a rim of bare soil.)
  const dry = new Float32Array(N * N); for (let i = 0; i < N * N; i += 1) dry[i] = p.h[i] > 0 ? 1 : 0;
  const out = [[], []];
  for (const [n, r] of [[0, 1], [1, 3]]) { const all = blur(dry, N, r, 2); for (let k = 0; k < KINDS; k += 1) { let any = false; const m = new Float32Array(N * N); for (let i = 0; i < N * N; i += 1) if (dry[i] === 1 && OF[p.cover[i]] === k) { m[i] = 1; any = true; } if (!any) { out[n].push(null); continue; } const b = blur(m, N, r, 2); for (let i = 0; i < b.length; i += 1) b[i] = all[i] > 1e-4 ? b[i] / all[i] : 0; out[n].push(b); } }
  p.fit = out; return out;
}
function landOf(R, own, w, finest = 3) {
  const S = R.SPACING, N = R.N, W = R.world; const FROM = 1.6;
  const level = (wide) => { let l = 0; while (l < finest && S[l] > wide * FROM) l += 1; if (l === 0) return [0, 1]; return [l, l === finest && wide * FROM < S[l] ? 1 : smooth(S[l - 1] / FROM, (S[l - 1] / FROM) * 0.45, wide)]; };
  let lx = 9, ly = 9, lz = 9, ll = -1, last = null;
  const say = (l, q) => { if (l === ll && q[0] === lx && q[1] === ly && q[2] === lz) return last; lx = q[0]; ly = q[1]; lz = q[2]; ll = l; last = R.sayAt(l, q); return last; };
  const read = (name, soft, atWorld) => (q, wide) => { const [l, t] = level(wide); if (l === 0) return R.worldAt(atWorld, q); let v = 0; const calm = wide > S[l] * 1.3; for (const [p, x, y, k] of say(l, q)) v += k * G.read(p[calm ? soft : name], N, x, y); if (t < 1) { let was = 0; if (l === 1) was = R.worldAt(atWorld, q); else for (const [p, x, y, k] of R.sayAt(l - 1, q)) was += k * G.read(p[soft], N, x, y); v = was + (v - was) * t; } return v; };
  const steep = new Float32Array(W.h.length); for (let c = 0; c < W.h.length; c += 1) { const r = W.rec[c]; steep[c] = r < 0 ? 0 : Math.abs(W.h[c] - W.h[r]) / S[0]; }
  const land = read('h', 'soft', W.h), slope = read('slope', 'slope', steep);
  const F = S[finest]; const noise = (x, y, z) => own.snoise(w.hillNoise, x, y, z);
  const h = (q, wide) => { let v = land(q, wide); if (v <= 0 || wide > F) return v; const k = smooth(F, F * 0.4, wide), st = Math.min(1, slope(q, wide) / 20), s = F * 5; return Math.max(1e-4, v + k * (0.003 + 0.013 * st) * (noise(q[0] / s, q[1] / s, q[2] / s) + 0.4 * noise((q[0] / s) * 2.3 + 7, (q[1] / s) * 2.3, (q[2] / s) * 2.3))); };
  const line = (name) => (q, wide) => { const [l, t] = level(wide); if (l === 0) return -1; const use = t < 0.5 && l > 1 ? l - 1 : l; let v = 0; for (const [p, x, y, k] of say(use, q)) v += k * G.read(p[use < l ? (name === 'main' ? 'main' : 'great') : name], N, x, y); return v * S[use] * 0.8; };
  const sum = new Float64Array(KINDS); const Q = [0, 0, 0];
  /** The kind with most of the ground about, read as broad as the picture is there; under the last fineness its border wanders by the place's own noise. */
  const kind = (q, wide) => {
    let [l, t] = level(wide); if (l === 0) { l = 1; t = 1; } if (t < 0.5 && l > 1) l -= 1;
    let p0 = q; if (wide < S[l] * 0.7) { const g = S[l] * 2.6, a = S[l] * 0.7; Q[0] = q[0] + a * noise(q[0] / g, q[1] / g, q[2] / g); Q[1] = q[1] + a * noise(q[0] / g + 9, q[1] / g, q[2] / g); Q[2] = q[2] + a * noise(q[0] / g, q[1] / g + 9, q[2] / g); const n = Math.hypot(...Q); Q[0] /= n; Q[1] /= n; Q[2] /= n; p0 = Q; }
    const broad = wide > S[l] * 0.9 ? 1 : 0; sum.fill(0);
    for (const [p, x, y, k] of R.sayAt(l, p0)) { const f = shares(p, N)[broad]; for (let i = 0; i < KINDS; i += 1) if (f[i] !== null) sum[i] += k * G.read(f[i], N, x, y); }
    let best = 0; for (let i = 1; i < KINDS; i += 1) if (sum[i] > sum[best]) best = i; return best;
  };
  return { h, slope, kind, line: line('line'), great: line('great'), main: line('main'), S, level };
}
module.exports = { chain, landOf, KINDS };
