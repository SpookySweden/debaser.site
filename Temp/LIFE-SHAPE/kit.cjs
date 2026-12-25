/* THE LIFE OF THE SHAPE, the bench: one cycle's round whole made once and kept (`kept/`, never committed), its points at a minute, and a picture of them from outside. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), crypto = require('node:crypto'), view = require('../THE-VIEW/load.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, KEPT = path.join(__dirname, 'kept'), APP = path.join(__dirname, '../../app/lib/backdrops/cyclical'), t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${s}`);
const FILES = ['life-ripples.ts', 'life-block.ts', 'life-cloth.ts', 'life-round-kernel.ts', 'web-ripples.ts', 'web-gather.ts', 'web-gather-kernel.ts', 'web-points.ts', 'web-points-fast.ts', 'web-points-kernel.ts', 'web-cloth.ts'];
/** The bench on the site's own files. `set`: numbers of `ROUND` and `CHART` changed for a try. */
function bench({ n = 480, set = {}, planted = null } = {}) {
  const e = view.engine(planted), lib = (f) => e.lib(`cyclical/${f}`), P = lib('life-ripples.ts'), C = lib('life-cloth.ts'), D = lib('life-dark.ts'), B = lib('life-block.ts'), K = lib('life-look.ts'), W = lib('web-paint.ts'); Object.assign(P.ROUND, set.round); Object.assign(C.CHART, set.chart);
  fs.mkdirSync(KEPT, { recursive: true }); const key = crypto.createHash('sha1').update(FILES.map((f) => { const at = path.join(APP, f), s = fs.readFileSync(at, 'utf8'); return planted === null ? s : planted(at, s); }).join() + JSON.stringify([n, P.ROUND, C.CHART])).digest('hex').slice(0, 10);
  const kept = (what, make) => { const f = path.join(KEPT, `${key}-${what}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const t = Date.now(), got = make(); fs.writeFileSync(`${f}.${process.pid}`, v8.serialize(got)); fs.renameSync(`${f}.${process.pid}`, f); say(`${what} made in ${((Date.now() - t) / 1000).toFixed(1)} s`); return got; };
  let round = null; const amp = () => kept('amp', () => lib('block-fields.ts').makeFields(lib('rails.ts').makeCycle(0, n, { detail: 'low' })).amp);
  /** The ripples, turned so that the heaviest great knot at 27:00 is the pole. */
  const ripples = () => { if (round !== null) return round; const r = P.makeRound({ u: 0, n, amp: amp() }, P.ROUND.radius * 0.0105); say('ripples'); const c = kept('centre', () => centreOf(C, P, r)); r.rot = P.turnedTo(c.place); r.mass = c.mass; const cyc = lib('rails.ts').makeCycle(0, n, { detail: 'low' }), own = kept('block', () => { const its = lib('web-ripples.ts').makeRipples(cyc, { alone: true }).at[1]; return B.calmBlock(its, [256, 128, 128]); }); B.blockSide(lib('life-dark.ts').sideOf(cyc)); const said = B.layIn(r, { a: own, dim: [256, 128, 128], level: 0 }, c.place, view.random(n)); say(`the block laid in: unlike ${said.unlike.map((v) => v.toFixed(2)).join(', then ')}`); const pushes = C.pushesOf(r); C.letGo(r); say('pushes'); return (round = { r, pushes }); };
  const points = (minute, more = {}, name = '') => kept(`points-${minute}${name}`, () => { const { r, pushes } = ripples(); return C.roundCloth(r, pushes, minute, more); });
  return { e, lib, P, C, D, B, K, W, n, ripples, points, kept, key };
}
/** The heaviest great knot, weighed over a good tenth of a map; and where in the cloth what lies there began. */
function centreOf(C, P, r) {
  const pts = C.coarsely(() => C.roundCloth(r, C.pushesOf(r, false), 27, { mass: 0, near: false, read: { some: 1, thin: 14 } })), m = 32, at = (v) => Math.min(m - 1, Math.floor((v + 1) * m / 2)); let a = new Float32Array(m ** 4), b = new Float32Array(m ** 4);
  for (let i = 0; i < pts.count; i += 1) a[((at(pts.at[i * 4 + 3]) * m + at(pts.at[i * 4 + 2])) * m + at(pts.at[i * 4 + 1])) * m + at(pts.at[i * 4])] += pts.much[i];
  const passes = Math.max(1, Math.round((1.5 * (0.07 / P.ROUND.radius) ** 2) / ((2 / m) ** 2))); for (let p = 0; p < passes; p += 1) for (const s of [1, m, m * m, m ** 3]) { for (let i = 0; i < a.length; i += 1) { const k = Math.floor(i / s) % m; b[i] = ((k > 0 ? a[i - s] : 0) + a[i] + (k < m - 1 ? a[i + s] : 0)) / 3; } [a, b] = [b, a]; }
  let best = 0; for (let i = 0; i < a.length; i += 1) if (a[i] > a[best]) best = i; const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; let c = unit([0, 1, 2, 3].map((q) => ((Math.floor(best / m ** q) % m) + 0.5) * 2 / m - 1));
  for (let k = 0; k < 12; k += 1) { const s = [0, 0, 0, 0]; for (let i = 0; i < pts.count; i += 1) { const d = 1 - (c[0] * pts.at[i * 4] + c[1] * pts.at[i * 4 + 1] + c[2] * pts.at[i * 4 + 2] + c[3] * pts.at[i * 4 + 3]), w = 1 - 2 * d / (0.06 / P.ROUND.radius) ** 2; if (w > 0) for (let q = 0; q < 4; q += 1) s[q] += w * pts.much[i] * pts.at[i * 4 + q]; } c = unit(s); }
  // (In the turned skin it is the pole; its mass begins there too: the knot has hardly moved as a whole.)
  return { place: c, mass: [0, 0, 0, 1] };
}
module.exports = { bench, opt, say, view };
