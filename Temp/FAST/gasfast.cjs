/*
 * PROOF 2, a galaxy's gas: THINK GALAXY's `make` (Temp/GALAXY/gas.cjs) against the same laws in `gas.c`, four numbers at a time. The beginnings (arms, old suns, the gas as it
 * comes) are made here from the site's own arms, by the same lines; what moves is the kernel's.
 *   node Temp/FAST/gasfast.cjs <out folder> [--patch 5974] [--M 256] [--dots 40000] [--steps 300] [--times 3] [--old] [--hash]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { lib, random } = require('../THE-VIEW/load.cjs');
const G = require('../GALAXY/gas.cjs'), { who } = require('../GALAXY/who.cjs');
const TAU = Math.PI * 2, { BOX, unitOf, blur } = G, now = () => performance.now();
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const RUN = { M: 256, dots: 40000, steps: 300, dt: 0.012, hidden: 0.11, shine: 0.5, gasy: 0.03, cold: 0.045, arm: 0.03, core: 0.12, turnOver: 0.98, thick: 1.6, births: 0.9, blow: 0.18, brake: 12, longest: 0.05, /* as in `gas.cjs`: a crowd's luck; the life */ great: 0, gasTo: 0, blowTo: 0, fade: 0, young: 0, armsFrom: 0, armsBy: 0.4 };
/* THE SAME FOR EVERYBODY. Browsers may differ in the last digit of a sine. So every beginning is rounded once, to a millionth: far coarser than that digit, far finer than anything seen. */
const once = process.argv.includes('--unrounded') ? (v) => v : (v) => Math.round(v * 1048576) / 1048576;
const wasm = () => new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname, 'gas.wasm')))).exports;

/** What stays where it is (once a galaxy): the arms' pull, the old suns, how readily suns are born. As `make` has it, for a spiral. */
function beginnings(g, o) {
  const { M } = o, L = lib('cyclical/layout.ts'), F = lib('cyclical/field.ts'), RU = unitOf(g.kind), arms = g.arms, cell = BOX / M, rnd = random((g.seed ^ 0x51f3) | 0);
  const pot = new Float32Array(M * M), old = new Float32Array(M * M), arm = new Float32Array(M * M), rich = new Float32Array(M * M).fill(0.5), waves = Array.from({ length: 26 }, () => { const a = rnd() * TAU, k = 7 + 34 * rnd(); return [Math.cos(a) * k, Math.sin(a) * k, rnd() * TAU, 1 / Math.sqrt(k)]; });
  const lump = (x, z) => { let s = 0; for (const [a, b, c, m] of waves) s += m * Math.sin(a * x + b * z + c); return s / 1.4; }, field = F.fieldFor(g.kind, g.seed, RU, 'young');
  const lines = Array.from({ length: arms.arms }, (_, k) => ({ k, sin: Math.sin((arms.each[k].pitch * Math.PI) / 180), bright: arms.each[k].bright, reach: arms.each[k].reach, from: Math.max(0.16, arms.bar) }));
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const i = y * M + x, X = (x + 0.5) * cell - BOX / 2, Z = (y + 0.5) * cell - BOX / 2, r = Math.hypot(X, Z), th = Math.atan2(Z, X); let pull = 0, bump = 0, wide = 1e-6, poor = 0.5e-6;
    for (const l of lines) { const alive = ease(l.from * 0.7, l.from * 1.5, r) * (1 - ease(l.reach * 0.96, l.reach + 0.18, r)); if (alive <= 0) continue; let d = th - L.armAngle(arms, l.k, r * RU, 1); d -= TAU * Math.round(d / TAU); const side = r * l.sin * d, w = 0.055 + 0.05 * r, b = alive * (0.45 + 0.55 * l.bright) * Math.exp(-(side * side) / (2 * w * w)), c = Math.exp(-(side * side) / 0.03) * alive; wide += c; poor += c * field.lump(l.k, r * RU); pull = Math.max(pull, b * (0.5 + 0.5 * ease(0.1, 0.5, r))); bump = Math.max(bump, b); }
    let bar = 0; if (arms.bar > 0) { const c = Math.cos(arms.turn), s = Math.sin(arms.turn), u = (X * c + Z * s) / arms.bar, v = ((Z * c - X * s) / arms.bar) * 2.6; bar = Math.exp(-(u * u + v * v) * 1.6); }
    pot[i] = -o.arm * pull - 0.05 * bar; arm[i] = bump; rich[i] = poor / wide; old[i] = Math.exp(-r / 0.3) * (0.62 + 0.75 * bump) * (1 - ease(0.95, 1.3, r)) + 0.5 * bar;
  }
  return { rnd, lump, pot, old, arm, rich };
}
function makeFast(g, opts = {}, took = {}) {
  const o = { ...RUN, ...opts }, { M } = o, N = o.dots; let t = now(); const mark = (k) => { took[k] = (took[k] ?? 0) + now() - t; t = now(); };
  const b = beginnings(g, o), { rnd, lump } = b, cell = BOX / M; mark('arms and old suns');
  const W = -(1 / Math.sqrt(o.turnOver * o.turnOver + o.core * o.core)), speed = (r) => r / Math.sqrt(r * r + o.core * o.core), x = wasm(); x.begin(M, N, 260000); const mem = () => x.memory.buffer, at = x.state(), I = () => new Int32Array(mem(), at, 7), P = (k) => new Uint32Array(mem(), at + 7 * 4 + 12 * 4, 32)[k];
  const f = (k, n) => new Float32Array(mem(), P(k), n), n = M * M;
  // In the kernel's own order: px pz vx vz lies pull still limit luck re im tr ti kr ki tw smooth tmp sx sz svx svz born bub.
  const [px, pz, vx, vz] = [0, 1, 2, 3].map((k) => f(k, N)), still = f(6, 2 * n), limit = f(7, n), luck = f(8, n), kr = f(13, n), ki = f(14, n), tw = f(15, M), normal = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(rnd() * TAU);
  const lumps = Array.from({ length: o.young ? 11 : 0 }, () => { const r = 0.12 + 0.8 * Math.sqrt(rnd()), t = rnd() * TAU, w = 0.055 + 0.11 * rnd() ** 1.5; return { x: r * Math.cos(t), z: r * Math.sin(t), w, much: w * (0.6 + rnd()), vx: normal() * 0.2, vz: normal() * 0.2, turns: 0.35 + 0.5 * rnd() }; }), all = lumps.reduce((q, l) => q + l.much, 0);
  for (let i = 0; i < N;) { if (o.young && rnd() < o.young) { let v = rnd() * all, k = 0; while (k < lumps.length - 1 && (v -= lumps[k].much) > 0) k += 1; const l = lumps[k], X = l.x + normal() * l.w, Z = l.z + normal() * l.w * 0.7, R = Math.hypot(X, Z) || 1e-6, V = -speed(R) * l.turns - W * R; px[i] = once(X); pz[i] = once(Z); vx[i] = once((-Z / R) * V + l.vx); vz[i] = once((X / R) * V + l.vz); i += 1; continue; }
    const r = Math.sqrt(rnd()) * 1.16, a = rnd() * TAU, X = r * Math.cos(a), Z = r * Math.sin(a); if (rnd() > Math.exp(-((r / 0.72) ** 2)) * ease(0.05, 0.2, r) + 0.1 * ease(0.1, 0.3, r) * (1 - ease(1, 1.16, r))) continue; if (rnd() > 0.55 + 0.45 * Math.tanh(1.6 * lump(X, Z))) continue; const R = Math.hypot(X, Z) || 1e-6, v = -speed(R) - W * R; px[i] = once(X); pz[i] = once(Z); vx[i] = once((-Z / R) * v + normal() * o.cold * 0.5); vz[i] = once((X / R) * v + normal() * o.cold * 0.5); i += 1; }
  mark('the gas as it comes');
  for (let y = 1; y < M - 1; y += 1) for (let u = 1; u < M - 1; u += 1) { const i = y * M + u; still[2 * i] = once(-(b.pot[i + 1] - b.pot[i - 1]) / (2 * cell)); still[2 * i + 1] = once(-(b.pot[i + M] - b.pot[i - M]) / (2 * cell)); }
  for (let k = 0; k < M / 2; k += 1) { tw[2 * k] = Math.cos((TAU * k) / M); tw[2 * k + 1] = -Math.sin((TAU * k) / M); }
  // The pull's kernel where the transform leaves things: both ways scrambled, and lying on its side.
  const bits = Math.log2(M), flip = (i) => { let r = 0; for (let q = 0; q < bits; q += 1) if (i & (1 << q)) r |= 1 << (bits - 1 - q); return r; }, wave = (i) => ((i < M / 2 ? i : i - M) * TAU) / BOX;
  for (let a = 0; a < M; a += 1) for (let c = 0; c < M; c += 1) { const kx = wave(flip(a)), kz = wave(flip(c)), k = Math.hypot(kx, kz), q = k === 0 ? 0 : ((TAU / k) * Math.exp(-k * 0.01)) / n; kr[a * M + c] = -kz * q; ki[a * M + c] = kx * q; }
  const cut = 1 - Math.exp(-o.brake * o.dt), each = o.gasy / N;
  const s = new Float32Array(mem(), at + 28, 12); new Uint32Array(mem(), at + 24, 1)[0] = (g.seed ^ 0x2f6e2b1) >>> 0 || 1;
  [BOX, o.dt, W, o.core * o.core, cut, Math.cos(-2 * W * o.dt), Math.sin(-2 * W * o.dt), each / (cell * cell), o.cold * o.cold, o.blow, 0, 0].forEach((v, k) => { s[k] = v; });
  x.lay(); x.forces();
  const smooth = f(16, n), rings = Math.round(34 * BOX), usual = new Float32Array(rings), many = new Float32Array(rings), ring = (y, u) => Math.min(rings - 1, (Math.hypot((u + 0.5) * cell - BOX / 2, (y + 0.5) * cell - BOX / 2) / (BOX / 2)) * rings) | 0;
  for (let y = 0; y < M; y += 1) for (let u = 0; u < M; u += 1) { const r = ring(y, u); usual[r] += smooth[y * M + u]; many[r] += 1; }
  for (let y = 0; y < M; y += 1) for (let u = 0; u < M; u += 1) { const i = y * M + u, r = ring(y, u); limit[i] = once(o.thick * (1.45 - 0.75 * b.rich[i]) * Math.max(0.0015, usual[r] / Math.max(1, many[r]))); luck[i] = once(o.births * o.dt * 0.35 * (o.great ? 0.05 + 2.1 * b.rich[i] ** 1.8 : 0.25 + 1.35 * b.rich[i])); }
  mark('tables');
  // What changes with time is set anew every few steps.
  const alive = o.gasTo || o.blowTo || o.fade || o.armsFrom || o.armsBy !== 0.4 || o.young, S0 = Float32Array.from(still), L0 = Float32Array.from(luck);
  const setAt = (time) => { const part = ease(o.armsFrom * 0.5, o.armsBy * 0.8, time), A = ease(o.armsFrom, o.armsBy, time), f12 = new Float32Array(mem(), at + 28, 12); if (o.gasTo) f12[7] = (each / (cell * cell)) * (1 + (o.gasTo / o.gasy - 1) * part); if (o.blowTo) f12[9] = o.blow + (o.blowTo - o.blow) * part; const st = f(6, 2 * n), lk = f(8, n), old = o.fade ? once(Math.exp(-time / o.fade)) : 1; for (let i = 0; i < 2 * n; i += 1) st[i] = S0[i] * A; if (o.fade) for (let i = 0; i < n; i += 1) lk[i] = L0[i] * old; };
  if (!alive) x.go(o.steps); else for (let k = 0; k < o.steps; k += 5) { setAt((k + 2.5) * o.dt); x.go(Math.min(5, o.steps - k)); } mark(`${o.steps} steps`);
  const born = Math.min(260000, I()[3]), ox = x.room(born * 4), oz = x.room(born * 4); x.suns(ox, oz, o.longest); mark('where the suns have gone');
  const bx = f(18, born), bz = f(19, born), crowd = (u, v, t) => { let q = Math.imul(Math.floor(u / 0.055) + 911, 374761393) ^ Math.imul(Math.floor(v / 0.055) + 577, 668265263) ^ Math.imul(Math.floor(t / 0.16), 1274126177) ^ g.seed; q = Math.imul(q ^ (q >>> 13), 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const X = new Float32Array(mem(), ox, born), Z = new Float32Array(mem(), oz, born), when = f(22, born), lies = f(4, 4 * n), time = new Float32Array(mem(), at + 28, 12)[10], to = { gas: new Float32Array(n), blue: new Float32Array(n), spark: new Float32Array(n), mid: new Float32Array(n) };
  for (let i = 0; i < n; i += 1) to.gas[i] = (lies[4 * i] * each) / (cell * cell); blur(to.gas, M, 1);
  const put = (a, u, v, m) => { const k = (u = (u / BOX + 0.5) * M - 0.5, v = (v / BOX + 0.5) * M - 0.5, Math.floor(v) * M + Math.floor(u)); if (!(u >= 0 && v >= 0 && u < M - 1 && v < M - 1)) return; const p = u - Math.floor(u), q = v - Math.floor(v); a[k] += m * (1 - p) * (1 - q); a[k + 1] += m * p * (1 - q); a[k + M] += m * (1 - p) * q; a[k + M + 1] += m * p * q; };
  for (let i = 0; i < born; i += 1) { const age = time - when[i], lot = o.great ? crowd(bx[i], bz[i], when[i]) : 0, a = o.great ? 0.4 + 2.6 * lot ** 3.4 : 1; put(to.blue, X[i], Z[i], once(ease(o.hidden * 0.3, o.hidden, age) * Math.exp(-age / o.shine) * a)); if (age < 0.05) put(to.spark, X[i], Z[i], once((1 - age / 0.05) * (o.great ? 0.12 + 7 * lot ** 8 : 1))); put(to.mid, X[i], Z[i], once(Math.exp(-age / 0.9) * a)); }
  blur(to.blue, M, 2); blur(to.mid, M, 5); blur(to.spark, M, 1); mark('the maps');
  const last = f(0, N), digest = crypto.createHash('sha1').update(Buffer.from(last.buffer, last.byteOffset, N * 4)).update(Buffer.from(X.buffer, X.byteOffset, born * 4)).digest('hex').slice(0, 12);
  return { M, H: M, box: BOX, old: b.old, arm: b.arm, hair: null, ...to, suns: born, digest };
}
module.exports = { makeFast, RUN };
if (require.main !== module) return;
const opt = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i === -1 ? or : process.argv[i + 1]; }, out = process.argv[2], g = who(456, Number(opt('patch', 5974))), over = {};
for (const k of ['M', 'dots', 'steps', 'longest', 'dt', 'gasy', 'great', 'gasTo', 'blowTo', 'blow', 'fade', 'young', 'armsFrom', 'armsBy', 'arm']) if (opt(k, null) !== null) over[k] = Number(opt(k));
const { png } = require('../THE-VIEW/load.cjs'), { packed, quick, S } = require('../GALAXY/fast.cjs'), { VIEWS, see } = require('../GALAXY/light.cjs'), { paint } = require('../GALAXY/looks.cjs');
fs.mkdirSync(out, { recursive: true });
/* `same`: the old way again, its gas a millionth warmer: how far two runs of the OLD way lie apart by themselves. */
const sides = opt('sides', process.argv.includes('--old') ? 'old,new' : 'new').split(','), all = { old: [], new: [], same: [] }, made = {}, parts = [];
for (let k = 0; k < Number(opt('times', 3)); k += 1) for (const s of sides) { const t = now(), took = {}; made[s] = s !== 'new' ? G.make(g, { ...RUN, ...over, hair: 0, ...(s === 'same' ? { cold: RUN.cold * 1.000001 } : {}) }) : makeFast(g, over, took); all[s].push(now() - t); if (s === 'new') parts.push(took); }
const mid = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
for (const s of sides) console.log(`${s}: ${mid(all[s]).toFixed(0)} ms whole (${all[s].map((v) => v.toFixed(0)).join(' ')}), ${made[s].suns} suns born`);
console.log(`   of it: ${Object.keys(parts[0]).map((k) => `${k} ${mid(parts.map((p) => p[k])).toFixed(0)}`).join(' · ')}`);
console.log(`   the same run's mark: ${made.new.digest} (${process.platform} ${process.arch}, node ${process.version}, ${require('node:os').cpus()[0].model.trim()})`);
if (process.argv.includes('--hash')) return;
/* How alike two galaxies are: each map run together over some squares, turned by turned rings. */
const soft = (a, M, n) => blur(Float32Array.from(a), M, n), like = (a, b) => { let x = 0, y = 0, xx = 0, yy = 0, xy = 0; const n = a.length; for (let i = 0; i < n; i += 1) { x += a[i]; y += b[i]; xx += a[i] * a[i]; yy += b[i] * b[i]; xy += a[i] * b[i]; } return (xy - (x * y) / n) / Math.sqrt((xx - (x * x) / n) * (yy - (y * y) / n)); };
const sorted = (a) => { const q = Float32Array.from(a).sort(); return [0.5, 0.9, 0.99, 0.999].map((v) => q[Math.floor(v * q.length)].toPrecision(3)).join(' '); }, first = made[sides[0]];
for (const s of sides) console.log(`${s}: gas like the first ${like(soft(first.gas, first.M, 24), soft(made[s].gas, first.M, 24)).toFixed(3)}, young light ${like(soft(first.blue, first.M, 24), soft(made[s].blue, first.M, 24)).toFixed(3)} (over some 10 squares); gas at 50, 90, 99, 99.9 of 100: ${sorted(made[s].gas)}`);
const built = g.built(), w = 384, h = 216;
for (const s of sides) { const m = { ...made[s], H: made[s].M, hair: new Float32Array(made[s].M ** 2).fill(0.0825) }, a = see(g, m, { w, h, fine: 1, one: true, view: VIEWS.whole({}), part: [-1, 1] }), map = packed(m, S), t = now(); quick(map, VIEWS.whole({}), w, h, a); const lit = now() - t; try { png(`${out}/gas-${s}.png`, paint(g, m, a, 'hearth', built), w, h, 3, 0); } catch (e) { console.log(`${s}: not painted: ${e.message}`); } console.log(`${s}: its light in ${lit.toFixed(1)} ms`); }
